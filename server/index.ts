import { mkdirSync } from 'node:fs';
import { createApp } from './app';

mkdirSync('data', { recursive: true });
const port = Number(process.env.PORT ?? 8787);
createApp('data/vantage.db').listen(port, process.env.HOST ?? '127.0.0.1', () =>
  console.log(`Vantage API on http://localhost:${port}`),
);
