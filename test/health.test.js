import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('GET /health reports ok and the deployed version', async () => {
  const res = await request(createApp({ version: 'abc123' })).get('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok', version: 'abc123' });
});

test('unknown routes return a JSON 404', async () => {
  const res = await request(createApp()).get('/nope');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'not_found' });
});

test('security headers are set and x-powered-by is hidden', async () => {
  const res = await request(createApp()).get('/health');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});
