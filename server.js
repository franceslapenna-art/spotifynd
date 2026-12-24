import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSong, searchSongs, UserError } from './lib/resolve.js';

const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const FILES = new Set(['index.html', 'app.js', 'style.css', 'icon.svg', 'manifest.webmanifest']);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
};
const HEADERS = {
  'x-content-type-options': 'nosniff',
  // YouTube's player refuses to run without a referrer.
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; script-src 'self' https://www.youtube.com; "
    + "style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; "
    + "media-src https:; frame-src https://www.youtube-nocookie.com https://www.youtube.com; base-uri 'none'; form-action 'self'",
};

const cache = new Map();
async function cached(key, make) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await make();
  if (!value.partial) {
    cache.set(key, { value, until: Date.now() + 24 * 3600e3 });
    if (cache.size > 1000) cache.delete(cache.keys().next().value);
  }
  return value;
}

export function makeServer(opts = {}) {
  return createServer(async (req, res) => {
    const send = (status, type, body) => { res.writeHead(status, { ...HEADERS, 'content-type': type }); res.end(body); };
    const json = (status, body) => send(status, 'application/json; charset=utf-8', JSON.stringify(body));
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'Not allowed.' });
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        const q = (url.searchParams.get('q') ?? '').trim().slice(0, 500);
        const c = url.searchParams.get('country') ?? '';
        const o = { youtubeKey: process.env.YOUTUBE_API_KEY, ...opts, country: /^[A-Z]{2}$/.test(c) ? c : 'US' };
        if (!q) throw new UserError('Paste a Spotify song link or type a song name.');
        if (url.pathname === '/api/song') return json(200, await cached(`s ${o.country} ${q}`, () => resolveSong(q, o)));
        if (url.pathname === '/api/search') return json(200, await cached(`q ${o.country} ${q.toLowerCase()}`, () => searchSongs(q, o)));
        return json(404, { error: 'Not found.' });
      }
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!FILES.has(file)) return send(404, 'text/plain', 'Not found');
      send(200, TYPES[extname(file)], await readFile(join(PUBLIC, file)));
    } catch (e) {
      if (e instanceof UserError) return json(e.status, { error: e.message });
      console.error(e);
      json(500, { error: 'Something went wrong. Try again.' });
    }
  });
}

// Settings can live in a file named .env beside this one.
try { process.loadEnvFile(fileURLToPath(new URL('.env', import.meta.url))); } catch { /* no .env: fine */ }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  // Hosting services set PORT and need an open bind; at home, stay on this computer.
  const host = process.env.HOST ?? (process.env.PORT ? '0.0.0.0' : 'localhost');
  makeServer().listen(port, host, () => {
    console.log(`Passalong is running: http://localhost:${port}`);
    if (!process.env.YOUTUBE_API_KEY) console.log('No YouTube key yet, so songs play as previews. README.md shows how to add one.');
  });
}
