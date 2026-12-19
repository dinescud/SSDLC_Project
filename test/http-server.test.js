import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { startServer, HOST } from '../src/http-server.js';

function listening(server) {
  return new Promise((resolve) => server.once('listening', resolve));
}

test('server binds to all IPv4 interfaces so the platform proxy can reach it', async () => {
  assert.equal(HOST, '0.0.0.0');
  const server = startServer(createApp(), { port: 0 });
  await listening(server);
  try {
    assert.equal(server.address().address, '0.0.0.0');
  } finally {
    server.close();
  }
});

test('keep-alive timeouts outlast the proxy idle timeout (avoids intermittent 502)', async () => {
  const server = startServer(createApp(), { port: 0 });
  await listening(server);
  try {
    // Reverse proxies (Render: 60 s) must never reuse a connection Node already closed.
    assert.ok(server.keepAliveTimeout > 60_000);
    assert.ok(server.headersTimeout > server.keepAliveTimeout);
  } finally {
    server.close();
  }
});

test('GET /health answers 200 {"status":"ok"} through a real listening server', async () => {
  const server = startServer(createApp({ version: 'v1' }), { port: 0 });
  await listening(server);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
