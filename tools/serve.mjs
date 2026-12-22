// Helyi kipróbáláshoz: a docs mappa kiszolgálása úgy, ahogy a GitHub Pages is teszi.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../docs/', import.meta.url)), PORT = Number(process.env.PORT) || 3000;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
http.createServer(async (q, r) => {
  try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = normalize(join(ROOT, p)); if (!f.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(b); } catch { r.writeHead(404).end('Nincs ilyen oldal.'); }
}).listen(PORT, () => console.log(`Firkaliga: http://localhost:${PORT}`));
