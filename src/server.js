import { createApp } from './app.js';
import { startServer } from './http-server.js';

const port = Number(process.env.PORT ?? 3000);

startServer(createApp(), {
  port,
  onListening: () => {
    console.log(JSON.stringify({ level: 'info', msg: 'listening', port }));
  },
});
