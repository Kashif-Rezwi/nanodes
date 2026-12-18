import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const site = process.argv.includes('--site');
const root = resolve(site ? 'site/out' : '.');
const index = site ? '/index.html' : '/tests/generation.html';
const fixture = resolve(root, '.' + index);
const libraryOutput = resolve(root, 'dist') + sep;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  const file = resolve(root, '.' + (pathname === '/' ? index : pathname));
  if (!file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
  if (!site && file !== fixture && !file.startsWith(libraryOutput)) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain', 'Cache-Control': 'no-store' }).end(content);
  } catch { response.writeHead(404).end('Not found'); }
}).listen(site ? 4174 : 4173, '127.0.0.1');
