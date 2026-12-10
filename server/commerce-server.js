import { createServer } from 'node:http';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { products as initialProducts } from '../src/data/products.js';

const ADMIN_COOKIE = 'dashora_admin_session';
const SESSION_DURATION = 8 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 32 * 1024;
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Packed', 'Out for delivery', 'Delivered', 'Cancelled'];

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, payload, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw new ApiError(413, 'Request is too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error('Invalid object');
    return body;
  } catch {
    throw new ApiError(400, 'Request body must be a valid JSON object.');
  }
}

function requiredText(value, label, min, max) {
  if (typeof value !== 'string') throw new ApiError(400, `${label} is required.`);
  const text = value.trim();
  if (text.length < min || text.length > max || /[\u0000-\u001f\u007f]/.test(text)) {
    throw new ApiError(400, `${label} must be between ${min} and ${max} characters.`);
  }
  return text;
}

function requiredInteger(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new ApiError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

function productIdFromName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function normalizeProduct(body, current = {}) {
  const name = requiredText(body.name ?? current.name, 'Product name', 2, 100);
  const detail = requiredText(body.detail ?? current.detail, 'Product detail', 2, 180);
  const category = requiredText(body.category ?? current.category, 'Category', 2, 70);
  const price = requiredInteger(body.price ?? current.price, 'Price', 1, 1000000);
  const originalPriceValue = body.originalPrice === undefined ? current.originalPrice : body.originalPrice;
  const originalPrice = originalPriceValue === undefined || originalPriceValue === '' || originalPriceValue === null ? undefined :
    requiredInteger(originalPriceValue, 'Original price', 1, 1000000);
  const image = requiredText(body.image ?? current.image, 'Image URL', 8, 500);
  let parsedImage;
  try {
    parsedImage = new URL(image);
  } catch {
    throw new ApiError(400, 'Image URL must be a valid HTTPS URL.');
  }
  if (parsedImage.protocol !== 'https:') throw new ApiError(400, 'Image URL must be a valid HTTPS URL.');
  const emoji = typeof (body.emoji ?? current.emoji) === 'string' ? (body.emoji ?? current.emoji).trim().slice(0, 12) : '';
  const tagValue = body.tag === undefined ? current.tag : body.tag;
  const tag = typeof tagValue === 'string' ? tagValue.trim().slice(0, 40) : '';
  const generatedId = productIdFromName(name).replace(/-+$/g, '') || `product-${randomUUID().slice(0, 8)}`;
  const id = current.id || (body.id === undefined ? generatedId : body.id);
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new ApiError(400, 'Product ID may contain lowercase letters, numbers, and single hyphens only.');
  }

  return {
    id,
    name,
    detail,
    category,
    price,
    ...(originalPrice ? { originalPrice } : {}),
    image,
    ...(emoji ? { emoji } : {}),
    ...(tag ? { tag } : {}),
  };
}

function adminToken(request) {
  const cookie = request.headers.cookie || '';
  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${ADMIN_COOKIE}=`));
  return entry?.slice(ADMIN_COOKIE.length + 1) || '';
}

function equalSecret(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function makeAdminCookie(token, secure) {
  return `${ADMIN_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION / 1000}${secure ? '; Secure' : ''}`;
}

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export async function createCommerceServer({
  dataFile,
  adminEmail = process.env.DASHORA_ADMIN_EMAIL,
  adminPassword = process.env.DASHORA_ADMIN_PASSWORD,
  secureCookies = process.env.NODE_ENV === 'production',
} = {}) {
  if (!dataFile) throw new Error('dataFile is required to start the commerce API.');

  let state;
  try {
    state = JSON.parse(await readFile(dataFile, 'utf8'));
    if (!Array.isArray(state.products) || !state.inventory || !Array.isArray(state.orders)) {
      throw new Error('Commerce store must contain products, inventory, and orders.');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error(`Could not load the commerce store: ${error.message}`, { cause: error });
    state = {
      products: initialProducts.map((product) => ({ ...product })),
      inventory: Object.fromEntries(initialProducts.map((product) => [product.id, { quantity: 20, updatedAt: new Date().toISOString() }])),
      orders: [],
    };
  }

  const sessions = new Map();
  const loginAttempts = new Map();
  let writeQueue = Promise.resolve();

  async function persist(nextState) {
    await mkdir(dirname(dataFile), { recursive: true });
    const temporaryFile = `${dataFile}.${process.pid}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(nextState, null, 2), { encoding: 'utf8', mode: 0o600 });
    await rename(temporaryFile, dataFile);
  }

  function updateState(mutator) {
    const write = writeQueue.then(async () => {
      const nextState = cloneState(state);
      const result = mutator(nextState);
      await persist(nextState);
      state = nextState;
      return result;
    });
    writeQueue = write.catch(() => {});
    return write;
  }

  function getAdmin(request) {
    const token = adminToken(request);
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      sessions.delete(token);
      return null;
    }
    return session.email;
  }

  function requireAdmin(request) {
    const email = getAdmin(request);
    if (!email) throw new ApiError(401, 'Admin sign-in is required.');
    return email;
  }

  function productWithStock(product, store = state) {
    return { ...product, stock: store.inventory[product.id]?.quantity ?? 0 };
  }

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const pathname = url.pathname;
      const method = request.method || 'GET';

      if (pathname === '/api/health' && method === 'GET') return sendJson(response, 200, { ok: true });

      if (pathname === '/api/admin/session' && method === 'GET') {
        const email = getAdmin(request);
        return sendJson(response, 200, { authenticated: Boolean(email), email: email || null });
      }

      if (pathname === '/api/admin/session' && method === 'POST') {
        if (!adminEmail || !adminPassword) throw new ApiError(503, 'Admin sign-in is not configured on this server.');
        const address = request.socket.remoteAddress || 'local';
        const attempts = (loginAttempts.get(address) || []).filter((time) => Date.now() - time < 15 * 60 * 1000);
        if (attempts.length >= 8) throw new ApiError(429, 'Too many admin sign-in attempts. Please try again later.');
        attempts.push(Date.now());
        loginAttempts.set(address, attempts);
        const body = await readJsonBody(request);
        if (!equalSecret(String(body.email || '').trim().toLowerCase(), adminEmail.trim().toLowerCase()) ||
            !equalSecret(body.password, adminPassword)) {
          throw new ApiError(401, 'Admin email or password is incorrect.');
        }
        loginAttempts.delete(address);
        const token = randomBytes(32).toString('hex');
        const email = adminEmail.trim().toLowerCase();
        sessions.set(token, { email, expiresAt: Date.now() + SESSION_DURATION });
        return sendJson(response, 200, { authenticated: true, email }, { 'Set-Cookie': makeAdminCookie(token, secureCookies) });
      }

      if (pathname === '/api/admin/session' && method === 'DELETE') {
        sessions.delete(adminToken(request));
        return sendJson(response, 200, { authenticated: false }, {
          'Set-Cookie': `${ADMIN_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookies ? '; Secure' : ''}`,
        });
      }

      if (pathname === '/api/products' && method === 'GET') {
        return sendJson(response, 200, { products: state.products.map((product) => productWithStock(product)) });
      }

      if (pathname === '/api/products' && method === 'POST') {
        requireAdmin(request);
        const body = await readJsonBody(request);
        const product = normalizeProduct(body);
        const created = await updateState((nextState) => {
          if (nextState.products.some((entry) => entry.id === product.id)) throw new ApiError(409, 'A product with this ID already exists.');
          nextState.products.push(product);
          nextState.inventory[product.id] = { quantity: 0, updatedAt: new Date().toISOString() };
          return productWithStock(product, nextState);
        });
        return sendJson(response, 201, { product: created });
      }

      const productMatch = pathname.match(/^\/api\/products\/([a-z0-9-]+)$/);
      if (productMatch) {
        const product = state.products.find((entry) => entry.id === productMatch[1]);
        if (method === 'GET') {
          if (!product) throw new ApiError(404, 'Product not found.');
          return sendJson(response, 200, { product: productWithStock(product) });
        }
        requireAdmin(request);
        if (method === 'PATCH') {
          if (!product) throw new ApiError(404, 'Product not found.');
          const body = await readJsonBody(request);
          const updated = normalizeProduct(body, product);
          await updateState((nextState) => {
            const index = nextState.products.findIndex((entry) => entry.id === product.id);
            nextState.products[index] = updated;
          });
          return sendJson(response, 200, { product: productWithStock(updated) });
        }
        if (method === 'DELETE') {
          if (!product) throw new ApiError(404, 'Product not found.');
          const deletedProduct = productWithStock(product);
          await updateState((nextState) => {
            nextState.products = nextState.products.filter((entry) => entry.id !== product.id);
            delete nextState.inventory[product.id];
          });
          return sendJson(response, 200, { product: deletedProduct });
        }
      }

      if (pathname === '/api/inventory' && method === 'GET') {
        requireAdmin(request);
        const inventory = state.products.map((product) => ({
          productId: product.id,
          productName: product.name,
          quantity: state.inventory[product.id]?.quantity ?? 0,
          updatedAt: state.inventory[product.id]?.updatedAt || null,
        }));
        return sendJson(response, 200, { inventory });
      }

      const inventoryMatch = pathname.match(/^\/api\/inventory\/([a-z0-9-]+)$/);
      if (inventoryMatch && method === 'PATCH') {
        requireAdmin(request);
        const product = state.products.find((entry) => entry.id === inventoryMatch[1]);
        if (!product) throw new ApiError(404, 'Product not found.');
        const body = await readJsonBody(request);
        const quantity = requiredInteger(body.quantity, 'Stock quantity', 0, 1000000);
        const updated = await updateState((nextState) => {
          const inventoryItem = { quantity, updatedAt: new Date().toISOString() };
          nextState.inventory[product.id] = inventoryItem;
          return { productId: product.id, productName: product.name, ...inventoryItem };
        });
        return sendJson(response, 200, { inventory: updated });
      }

      if (pathname === '/api/orders' && method === 'POST') {
        const body = await readJsonBody(request);
        const name = requiredText(body.name, 'Name', 2, 70);
        const address = requiredText(body.address, 'Address', 8, 240);
        const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : '';
        if (!/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.');
        if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) {
          throw new ApiError(400, 'An order must contain between 1 and 50 distinct products.');
        }
        const requestedItems = body.items.map((item) => {
          if (!item || typeof item.id !== 'string' || !/^[a-z0-9-]+$/.test(item.id)) throw new ApiError(400, 'Order item is invalid.');
          return { id: item.id, quantity: requiredInteger(item.quantity, 'Item quantity', 1, 99) };
        });
        if (new Set(requestedItems.map((item) => item.id)).size !== requestedItems.length) {
          throw new ApiError(400, 'Each product may only appear once in an order.');
        }

        const order = await updateState((nextState) => {
          const items = requestedItems.map(({ id, quantity }) => {
            const product = nextState.products.find((entry) => entry.id === id);
            if (!product) throw new ApiError(400, 'One or more products are no longer available.');
            const available = nextState.inventory[id]?.quantity ?? 0;
            if (available < quantity) throw new ApiError(409, `${product.name} has only ${available} left in stock.`);
            return { id, name: product.name, price: product.price, image: product.image, quantity };
          });
          for (const item of items) {
            nextState.inventory[item.id] = {
              quantity: nextState.inventory[item.id].quantity - item.quantity,
              updatedAt: new Date().toISOString(),
            };
          }
          const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
          const deliveryFee = subtotal === 0 || subtotal >= 299 ? 0 : 25;
          const createdOrder = {
            id: `DA-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`,
            name,
            phone,
            address,
            items,
            subtotal,
            deliveryFee,
            total: subtotal + deliveryFee,
            status: 'Pending',
            createdAt: new Date().toISOString(),
          };
          nextState.orders.unshift(createdOrder);
          return createdOrder;
        });
        return sendJson(response, 201, { order });
      }

      if (pathname === '/api/orders' && method === 'GET') {
        requireAdmin(request);
        return sendJson(response, 200, { orders: state.orders });
      }

      const orderMatch = pathname.match(/^\/api\/orders\/([A-Z0-9-]+)$/);
      if (orderMatch && method === 'PATCH') {
        requireAdmin(request);
        const body = await readJsonBody(request);
        if (!ORDER_STATUSES.includes(body.status)) throw new ApiError(400, 'Choose a valid order status.');
        const updated = await updateState((nextState) => {
          const order = nextState.orders.find((entry) => entry.id === orderMatch[1]);
          if (!order) throw new ApiError(404, 'Order not found.');
          if (order.status === 'Delivered' || order.status === 'Cancelled') {
            throw new ApiError(409, 'A completed or cancelled order cannot be changed.');
          }
          if (body.status === 'Cancelled') {
            for (const item of order.items) {
              const inventory = nextState.inventory[item.id];
              if (inventory) {
                inventory.quantity += item.quantity;
                inventory.updatedAt = new Date().toISOString();
              }
            }
          }
          order.status = body.status;
          return order;
        });
        return sendJson(response, 200, { order: updated });
      }

      return sendJson(response, 404, { error: 'Endpoint not found.' });
    } catch (error) {
      if (error instanceof ApiError) return sendJson(response, error.status, { error: error.message });
      console.error('Commerce API request failed:', error);
      return sendJson(response, 500, { error: 'The commerce service encountered an error.' });
    }
  });

  return server;
}
