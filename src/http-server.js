// Explicit IPv4 bind: platform proxies (Render) reach the container on 0.0.0.0.
export const HOST = '0.0.0.0';

// Node closes idle keep-alive sockets after 5 s by default, while the platform
// proxy keeps them for 60 s. Reusing a socket Node just closed gives the client
// a 502. Keep ours longer than the proxy's.
const KEEP_ALIVE_TIMEOUT_MS = 65_000;
const HEADERS_TIMEOUT_MS = 66_000;

export function startServer(app, { port, onListening } = {}) {
  const server = app.listen(port, HOST, onListening);
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
  server.headersTimeout = HEADERS_TIMEOUT_MS;
  return server;
}
