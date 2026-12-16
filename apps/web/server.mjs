// Production entry point for the web image.
//
// `vite build` (TanStack Start) emits a fetch handler in dist/server/server.js
// and static client assets in dist/client, but no HTTP listener. This small
// Node server fills that gap without extra dependencies: it serves files from
// dist/client directly and forwards every other request to the bundled
// server handler. Listens on $HOST:$PORT (Railway injects PORT; 3001 matches
// the Vite dev server port locally).

import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import serverEntry from './dist/server/server.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const clientDir = join(root, 'dist', 'client');
const port = Number(process.env['PORT'] ?? 3001);
const host = process.env['HOST'] ?? '0.0.0.0';

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

/** Serve a file from dist/client for `pathname`; return false on a miss. */
const serveStatic = async (pathname, res) => {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  const filePath = join(clientDir, normalize(decoded));
  if (filePath !== clientDir && !filePath.startsWith(clientDir + sep)) {
    return false;
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      return false;
    }
    const body = await readFile(filePath);
    const type = CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    const cache = decoded.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : 'no-cache';
    res.writeHead(200, { 'Cache-Control': cache, 'Content-Type': type });
    res.end(body);
    return true;
  } catch {
    return false;
  }
};

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return chunks.length === 0 ? undefined : Buffer.concat(chunks);
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const method = req.method ?? 'GET';

    if ((method === 'GET' || method === 'HEAD') && (await serveStatic(url.pathname, res))) {
      return;
    }

    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined) {
        headers.set(name, Array.isArray(value) ? value.join(', ') : value);
      }
    }

    const init = { headers, method };
    if (method !== 'GET' && method !== 'HEAD') {
      init.body = await readBody(req);
    }

    const response = await serverEntry.fetch(new Request(url, init));
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    if (response.body) {
      Readable.fromWeb(response.body).pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  }
});

server.listen(port, host, () => {
  console.log(`hireline-web listening on http://${host}:${port}`);
});
