import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';

process.env.JWT_SECRET ??= 'test-only-secret-that-is-at-least-32-characters';
const { default: app } = await import('../src/app.js');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await once(server, 'close');
});

test('health endpoint reports the API as available', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    service: 'infinix-store-api',
  });
});

test('readiness endpoint reports when MongoDB is disconnected', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health/ready`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: 'unavailable',
    database: 'disconnected',
  });
});

test('invalid JSON returns a JSON 400 response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"name":',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid JSON body.' });
});

test('unknown endpoints return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/v1/not-a-route`);
  assert.equal(response.status, 404);
  assert.match((await response.json()).error, /Route not found/);
});

test('cart endpoints require an authenticated customer', async () => {
  const response = await fetch(`${baseUrl}/api/v1/cart`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error, 'Sign in to continue.');
});

test('product filters reject an inverted price range', async () => {
  const response = await fetch(`${baseUrl}/api/v1/products?minPrice=200&maxPrice=100`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'Validation failed.');
});

test('registration rejects malformed input before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'not-an-email', password: 'short' }),
  });
  assert.equal(response.status, 400);
});
