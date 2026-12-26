// Runs the app on your own computer. Online, GitHub Pages serves the docs folder directly.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1).replace(/^(\w+\/)?$/, '$1index.html');
  try {
    if (!/^(\w+\/)?[\w-]+\.\w+$/.test(name)) throw new Error('not a file of the app');
    const body = await readFile(new URL(`docs/${name}`, import.meta.url));
    res.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, 'localhost', () => console.log(`Passalong is running: http://localhost:${port}`));
