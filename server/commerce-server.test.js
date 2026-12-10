import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCommerceServer } from './commerce-server.js';

let server;
let endpoint;
let dataDirectory;
let adminCookie;

before(async () => {
  dataDirectory = await mkdtemp(join(tmpdir(), 'dashora-commerce-'));
  server = await createCommerceServer({
    dataFile: join(dataDirectory, 'commerce.json'),
    adminEmail: 'admin@example.com',
    adminPassword: 'local-admin-password',
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  endpoint = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await rm(dataDirectory, { recursive: true, force: true });
});

async function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${endpoint}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    response,
    data: await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
  };
}

test('serves seeded catalogue and protects product, stock, and order management', async () => {
  const catalogue = await request('/api/products');
  assert.equal(catalogue.response.status, 200);
  assert.equal(catalogue.data.products.length, 23);
  assert.equal(catalogue.data.products.find((product) => product.id === 'bananas').stock, 20);
  assert.equal((await request('/api/inventory')).response.status, 401);
  assert.equal((await request('/api/orders')).response.status, 401);
  assert.equal((await request('/api/products', {
    method: 'POST',
    body: { name: 'Test Product', detail: 'Test detail', category: 'Snacks', price: 10, image: 'https://example.com/image.jpg' },
  })).response.status, 401);
});

test('admin can manage products and stock; validated orders deduct and restore inventory', async () => {
  const failedSignIn = await request('/api/admin/session', {
    method: 'POST',
    body: { email: 'admin@example.com', password: 'wrong-password' },
  });
  assert.equal(failedSignIn.response.status, 401);

  const signedIn = await request('/api/admin/session', {
    method: 'POST',
    body: { email: 'ADMIN@example.com', password: 'local-admin-password' },
  });
  assert.equal(signedIn.response.status, 200);
  assert.match(signedIn.response.headers.get('set-cookie'), /HttpOnly/);
  adminCookie = signedIn.cookie;

  const created = await request('/api/products', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      name: 'Demo Oats',
      detail: '500 g · Whole grain',
      category: 'Breakfast',
      price: 75,
      image: 'https://example.com/oats.jpg',
      emoji: '🥣',
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.product.stock, 0);

  const invalidProduct = await request('/api/products', {
    method: 'POST',
    cookie: adminCookie,
    body: { name: 'Bad Product', detail: 'Details', category: 'Food', price: -2, image: 'http://example.com/image.jpg' },
  });
  assert.equal(invalidProduct.response.status, 400);

  const edited = await request('/api/products/demo-oats', {
    method: 'PATCH',
    cookie: adminCookie,
    body: { price: 80, tag: 'New' },
  });
  assert.equal(edited.response.status, 200);
  assert.equal(edited.data.product.price, 80);

  const deleted = await request('/api/products/demo-oats', { method: 'DELETE', cookie: adminCookie });
  assert.equal(deleted.response.status, 200);
  assert.equal(deleted.data.product.stock, 0);
  assert.equal((await request('/api/products/demo-oats')).response.status, 404);

  const stockUpdate = await request('/api/inventory/bananas', {
    method: 'PATCH',
    cookie: adminCookie,
    body: { quantity: 2 },
  });
  assert.equal(stockUpdate.data.inventory.quantity, 2);

  const orderResult = await request('/api/orders', {
    method: 'POST',
    body: {
      name: 'Ananya Sharma',
      phone: '9876543210',
      address: '12 Demo Street, Bengaluru',
      items: [{ id: 'bananas', quantity: 2 }],
    },
  });
  assert.equal(orderResult.response.status, 201);
  assert.equal(orderResult.data.order.subtotal, 84);
  assert.equal(orderResult.data.order.total, 109);
  assert.equal(orderResult.data.order.status, 'Pending');

  const oversell = await request('/api/orders', {
    method: 'POST',
    body: {
      name: 'Ananya Sharma',
      phone: '9876543210',
      address: '12 Demo Street, Bengaluru',
      items: [{ id: 'bananas', quantity: 1 }],
    },
  });
  assert.equal(oversell.response.status, 409);

  const managedOrders = await request('/api/orders', { cookie: adminCookie });
  assert.equal(managedOrders.data.orders.length, 1);
  const cancelled = await request(`/api/orders/${orderResult.data.order.id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { status: 'Cancelled' },
  });
  assert.equal(cancelled.data.order.status, 'Cancelled');
  assert.equal((await request('/api/products/bananas')).data.product.stock, 2);

  const saved = JSON.parse(await readFile(join(dataDirectory, 'commerce.json'), 'utf8'));
  assert.equal(saved.orders.length, 1);
  assert.equal(saved.inventory.bananas.quantity, 2);

  const signedOut = await request('/api/admin/session', { method: 'DELETE', cookie: adminCookie });
  assert.equal(signedOut.response.status, 200);
  assert.equal((await request('/api/orders', { cookie: adminCookie })).response.status, 401);
});
