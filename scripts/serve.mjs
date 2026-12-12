// A directory-index server for inspecting the static export. No SPA fallback.
import { createServer } from 'node:http';
import { readFileSync, statSync, createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve('out');
const { basePath } = JSON.parse(readFileSync(path.join(root, 'site.json'), 'utf8'));
const port = Number(process.env.PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8' };
export function createPreview(){
  return createServer((req, res) => {
  function fail() {
    res.writeHead(404, { 'Content-Type': types['.html'] });
    res.end(readFileSync(path.join(root, '404.html')));
  }
  try {
    const route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (route === basePath) return res.writeHead(301, {location: basePath + '/'}).end();
    if (!route.startsWith(basePath + '/') || /[\\:\0]/.test(route)) return fail();
    let target = path.resolve(root, '.' + route.slice(basePath.length));
    if (target !== root && !target.startsWith(root + path.sep)) return fail();
    if (statSync(target).isDirectory()) {
      if (!route.endsWith('/')) return res.writeHead(301, {location: encodeURI(route + '/')}).end();
      target = path.join(target, 'index.html');
    }
    if (!statSync(target).isFile()) return fail();
    res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(target).on('error', () => res.destroy()).pipe(res);
  } catch { fail(); }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) createPreview().listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${basePath}/`));
