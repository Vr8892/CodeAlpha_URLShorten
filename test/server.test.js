const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

let server;
let app;
let databasePath;

async function request(url, options) {
  return fetch(`http://127.0.0.1:${server.address().port}${url}`, options);
}

test.beforeEach(() => {
  databasePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shortline-')), 'test.db');
  app = createApp(databasePath);
  server = app.listen(0);
});

test.afterEach(() => {
  app.locals.closeDatabase();
  server.close();
  fs.rmSync(path.dirname(databasePath), { recursive: true, force: true });
});

test('shortens a URL and redirects to the stored destination', async () => {
  const originalUrl = 'https://www.example.com/articles/node?source=test';
  const response = await request('/api/shorten', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: originalUrl }) });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.original_url, originalUrl);
  assert.equal(body.short_code.length, 6);
  const redirect = await request(`/${body.short_code}`, { redirect: 'manual' });
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), originalUrl);
});

test('rejects invalid URLs', async () => {
  const response = await request('/api/shorten', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'example.com' }) });
  assert.equal(response.status, 400);
});

test('returns 404 for unknown codes', async () => {
  const response = await request('/missing');
  assert.equal(response.status, 404);
});
