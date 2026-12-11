import 'dotenv/config';
import { createServer as createViteServer } from 'vite';
import express from 'express';
import apiApp from './api/index.js';

async function start() {
  const app = express();
  app.use(apiApp);

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  const port = Number(process.env.PORT) || 3001;
  app.listen(port, '0.0.0.0', () => {
    console.log(`LUXE Admin running at http://localhost:${port}`);
  });
}

start();
