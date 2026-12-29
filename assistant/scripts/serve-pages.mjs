/**
 * `npm run start:pages` — serves out/ the way GitHub Pages does, to try the
 * static build before it goes live: under the base path, folders redirect to
 * a trailing slash, and unknown addresses get 404.html.
 */

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve('out');
const base = (process.env.PAGES_BASE_PATH ?? '/Travelweb').replace(/\/$/, '');
const port = Number(process.env.PORT ?? 4000);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const kind = (path) => {
  const stat = statSync(path, { throwIfNoEntry: false });
  return stat?.isDirectory() ? 'folder' : stat?.isFile() ? 'file' : null;
};

createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const send = (status, file) => {
    response.writeHead(status, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  };
  const missing = () => send(404, join(root, '404.html'));

  if (url.pathname !== base && !url.pathname.startsWith(`${base}/`)) return missing();
  let path;
  try {
    path = resolve(join(root, decodeURIComponent(url.pathname.slice(base.length))));
  } catch {
    return missing();
  }
  if (path !== root && !path.startsWith(root + sep)) return missing();
  if (kind(path) === 'folder') {
    if (!url.pathname.endsWith('/')) {
      response.writeHead(301, { Location: `${url.pathname}/${url.search}` });
      return response.end();
    }
    path = join(path, 'index.html');
  }
  return kind(path) === 'file' ? send(200, path) : missing();
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
