import { createServer } from 'node:http';
import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'dashora_session';
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 16 * 1024;
const PASSWORD_HASH_BYTES = 64;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function derivePassword(password, salt) {
  const hash = await scrypt(password, salt, PASSWORD_HASH_BYTES, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return hash.toString('hex');
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    createdAt: user.createdAt,
  };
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

function normalizeEmail(value) {
  const email = requiredText(value, 'Email', 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ApiError(400, 'Enter a valid email address.');
  return email;
}

function normalizePhone(value) {
  const phone = typeof value === 'string' ? value.replace(/\D/g, '') : '';
  if (!/^[6-9]\d{9}$/.test(phone)) throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.');
  return phone;
}

function sessionToken(request) {
  const cookie = request.headers.cookie || '';
  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return entry?.slice(SESSION_COOKIE.length + 1) || '';
}

function makeSessionCookie(token, secure) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION / 1000}${secure ? '; Secure' : ''}`;
}

function rateLimited(attempts, key, limit, now = Date.now()) {
  const active = (attempts.get(key) || []).filter((time) => now - time < 15 * 60 * 1000);
  attempts.set(key, active);
  if (active.length >= limit) return true;
  active.push(now);
  attempts.set(key, active);
  return false;
}

export async function createAuthServer({
  usersFile,
  secureCookies = process.env.NODE_ENV === 'production',
} = {}) {
  if (!usersFile) throw new Error('usersFile is required to start the authentication API.');

  let storedUsers;
  try {
    storedUsers = JSON.parse(await readFile(usersFile, 'utf8'));
    if (!Array.isArray(storedUsers)) throw new Error('User store must contain an array.');
  } catch (error) {
    if (error.code === 'ENOENT') storedUsers = [];
    else throw new Error(`Could not load the user store: ${error.message}`, { cause: error });
  }

  const users = new Map(storedUsers.map((user) => [user.email, user]));
  const sessions = new Map();
  const pendingEmails = new Set();
  const loginAttempts = new Map();
  const registrationAttempts = new Map();
  const dummySalt = randomBytes(16).toString('hex');
  const dummyHash = await derivePassword('not-a-real-password', dummySalt);
  let writeQueue = Promise.resolve();

  async function persistUsers(nextUsers) {
    await mkdir(dirname(usersFile), { recursive: true });
    const temporaryFile = `${usersFile}.${process.pid}.tmp`;
    await writeFile(temporaryFile, JSON.stringify([...nextUsers.values()], null, 2), { encoding: 'utf8', mode: 0o600 });
    await rename(temporaryFile, usersFile);
  }

  function saveUser(user) {
    const write = writeQueue.then(async () => {
      const nextUsers = new Map(users);
      nextUsers.set(user.email, user);
      await persistUsers(nextUsers);
      users.clear();
      for (const [email, savedUser] of nextUsers) users.set(email, savedUser);
    });
    writeQueue = write.catch(() => {});
    return write;
  }

  function getCurrentUser(request) {
    const token = sessionToken(request);
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      sessions.delete(token);
      return null;
    }
    return [...users.values()].find((user) => user.id === session.userId) || null;
  }

  function startSession(user, response) {
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_DURATION });
    response.setHeader('Set-Cookie', makeSessionCookie(token, secureCookies));
  }

  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      const method = request.method || 'GET';

      if (pathname === '/api/health' && method === 'GET') return sendJson(response, 200, { ok: true });

      if (pathname === '/api/auth/session' && method === 'GET') {
        const user = getCurrentUser(request);
        return sendJson(response, 200, { user: user ? publicUser(user) : null });
      }

      if (pathname === '/api/auth/register' && method === 'POST') {
        const addressKey = request.socket.remoteAddress || 'local';
        if (rateLimited(registrationAttempts, addressKey, 8)) throw new ApiError(429, 'Too many registration attempts. Please try again later.');
        const body = await readJsonBody(request);
        const name = requiredText(body.name, 'Name', 2, 70);
        const email = normalizeEmail(body.email);
        const phone = normalizePhone(body.phone);
        const password = requiredText(body.password, 'Password', 10, 128);
        const address = typeof body.address === 'string' ? body.address.trim().slice(0, 240) : '';
        if (users.has(email) || pendingEmails.has(email)) throw new ApiError(409, 'An account with this email already exists.');

        pendingEmails.add(email);
        try {
          const salt = randomBytes(16).toString('hex');
          const user = {
            id: randomUUID(),
            name,
            email,
            phone,
            address,
            salt,
            passwordHash: await derivePassword(password, salt),
            createdAt: new Date().toISOString(),
          };
          await saveUser(user);
          startSession(user, response);
          return sendJson(response, 201, { user: publicUser(user) });
        } finally {
          pendingEmails.delete(email);
        }
      }

      if (pathname === '/api/auth/sign-in' && method === 'POST') {
        const body = await readJsonBody(request);
        const email = normalizeEmail(body.email);
        const password = requiredText(body.password, 'Password', 1, 128);
        const addressKey = request.socket.remoteAddress || 'local';
        if (rateLimited(loginAttempts, addressKey, 12)) throw new ApiError(429, 'Too many sign-in attempts. Please try again later.');

        const user = users.get(email);
        const hash = await derivePassword(password, user?.salt || dummySalt);
        const expected = Buffer.from(user?.passwordHash || dummyHash, 'hex');
        const matches = expected.length === PASSWORD_HASH_BYTES && timingSafeEqual(Buffer.from(hash, 'hex'), expected);
        if (!user || !matches) throw new ApiError(401, 'Email or password is incorrect.');

        loginAttempts.delete(addressKey);
        startSession(user, response);
        return sendJson(response, 200, { user: publicUser(user) });
      }

      if (pathname === '/api/auth/sign-out' && method === 'POST') {
        sessions.delete(sessionToken(request));
        response.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookies ? '; Secure' : ''}`);
        return sendJson(response, 200, { user: null });
      }

      if (pathname === '/api/auth/profile' && method === 'PATCH') {
        const currentUser = getCurrentUser(request);
        if (!currentUser) throw new ApiError(401, 'Sign in to update your profile.');
        const body = await readJsonBody(request);
        const updatedUser = {
          ...currentUser,
          name: requiredText(body.name, 'Name', 2, 70),
          phone: normalizePhone(body.phone),
          address: typeof body.address === 'string' ? body.address.trim().slice(0, 240) : '',
        };
        await saveUser(updatedUser);
        return sendJson(response, 200, { user: publicUser(updatedUser) });
      }

      return sendJson(response, 404, { error: 'Endpoint not found.' });
    } catch (error) {
      if (error instanceof ApiError) return sendJson(response, error.status, { error: error.message });
      console.error('Authentication API request failed:', error);
      return sendJson(response, 500, { error: 'The authentication service encountered an error.' });
    }
  });

  return server;
}
