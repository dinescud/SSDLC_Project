import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const app = createApp();

test('GET /rooms returns an array of well-formed rooms', async () => {
  const res = await request(app).get('/rooms');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  for (const r of res.body) {
    assert.equal(typeof r.id, 'string');
    assert.equal(typeof r.name, 'string');
    assert.ok(Number.isInteger(r.capacity) && r.capacity > 0);
    assert.equal(typeof r.paid, 'boolean');
  }
});

test('catalogue has at least three rooms, one paid', async () => {
  const res = await request(app).get('/rooms');
  assert.ok(res.body.length >= 3);
  assert.ok(res.body.some((r) => r.paid));
});

test('GET /rooms/:id returns the room', async () => {
  const list = await request(app).get('/rooms');
  const res = await request(app).get(`/rooms/${list.body[0].id}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, list.body[0]);
});

test('GET /rooms/:id returns 404 for an unknown id', async () => {
  const res = await request(app).get('/rooms/nope-123');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'not_found' });
});

for (const [label, id] of [
  ['too long', 'a'.repeat(65)],
  ['uppercase', 'Boardroom'],
  ['underscore', 'a_b'],
  ['encoded dot', 'a%2Eb'],
  ['bare percent', '%'],
  ['truncated escape', '%E0%A4%A'],
  ['invalid utf-8 escape', '%FF'],
]) {
  test(`GET /rooms/:id rejects invalid id (${label}) with 400`, async () => {
    const res = await request(app).get(`/rooms/${id}`);
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'invalid_id' });
  });
}

test('a 64-character valid id passes validation (404, not 400)', async () => {
  const res = await request(app).get(`/rooms/${'a'.repeat(64)}`);
  assert.equal(res.status, 404);
});
