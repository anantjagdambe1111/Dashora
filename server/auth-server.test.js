import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAuthServer } from './auth-server.js';

let server;
let endpoint;
let dataDirectory;
const email = 'ananya@example.com';
const password = 'freshAndFast2026';

before(async () => {
  dataDirectory = await mkdtemp(join(tmpdir(), 'dashora-auth-'));
  server = await createAuthServer({ usersFile: join(dataDirectory, 'users.json') });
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

test('rejects weak registration details and generic sign-in failures', async () => {
  const invalid = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'A', email, phone: '123', password: 'short' },
  });
  assert.equal(invalid.response.status, 400);

  const wrongPassword = await request('/api/auth/sign-in', {
    method: 'POST',
    body: { email, password: 'notThePassword' },
  });
  assert.equal(wrongPassword.response.status, 401);
  assert.equal(wrongPassword.data.error, 'Email or password is incorrect.');
});

test('registers, persists, edits, signs in, and signs out a customer securely', async () => {
  const created = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Ananya Sharma',
      email: 'Ananya@Example.com',
      phone: '9876543210',
      address: '12 Demo Street, Bengaluru',
      password,
    },
  });

  assert.equal(created.response.status, 201);
  assert.equal(created.data.user.email, email);
  assert.equal('passwordHash' in created.data.user, false);
  assert.match(created.response.headers.get('set-cookie'), /HttpOnly/);
  assert.match(created.response.headers.get('set-cookie'), /SameSite=Lax/);
  assert.equal(created.response.headers.get('cache-control'), 'no-store');

  const savedUsers = JSON.parse(await readFile(join(dataDirectory, 'users.json'), 'utf8'));
  assert.equal(savedUsers.length, 1);
  assert.notEqual(savedUsers[0].passwordHash, password);
  assert.notEqual(savedUsers[0].salt, savedUsers[0].passwordHash);

  const duplicate = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Another Person', email, phone: '9876543210', password },
  });
  assert.equal(duplicate.response.status, 409);

  const session = await request('/api/auth/session', { cookie: created.cookie });
  assert.equal(session.data.user.name, 'Ananya Sharma');

  const changedProfile = await request('/api/auth/profile', {
    method: 'PATCH',
    cookie: created.cookie,
    body: { name: 'Ananya S.', phone: '9123456789', address: '8 Market Road, Bengaluru' },
  });
  assert.equal(changedProfile.response.status, 200);
  assert.equal(changedProfile.data.user.address, '8 Market Road, Bengaluru');

  const signOut = await request('/api/auth/sign-out', { method: 'POST', cookie: created.cookie });
  assert.equal(signOut.response.status, 200);
  assert.match(signOut.response.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await request('/api/auth/session', { cookie: created.cookie })).data.user, null);
  assert.equal((await request('/api/auth/profile', {
    method: 'PATCH',
    cookie: created.cookie,
    body: { name: 'Ananya S.', phone: '9123456789' },
  })).response.status, 401);

  const signedIn = await request('/api/auth/sign-in', {
    method: 'POST',
    body: { email: 'ANANYA@example.com', password },
  });
  assert.equal(signedIn.response.status, 200);
  assert.equal(signedIn.data.user.name, 'Ananya S.');
  assert.notEqual(signedIn.cookie, created.cookie);
});

test('prevents two simultaneous registrations from creating the same account', async () => {
  const details = {
    name: 'Concurrent Customer',
    email: 'concurrent@example.com',
    phone: '9876543210',
    password,
  };
  const results = await Promise.all([
    request('/api/auth/register', { method: 'POST', body: details }),
    request('/api/auth/register', { method: 'POST', body: details }),
  ]);
  assert.deepEqual(results.map((result) => result.response.status).sort(), [201, 409]);
  const savedUsers = JSON.parse(await readFile(join(dataDirectory, 'users.json'), 'utf8'));
  assert.equal(savedUsers.filter((user) => user.email === details.email).length, 1);
});
