// A böngészőnek szánt külső csomagok egy fájlba (npm run vendor). Az eredmény a repóban van, a Pages-nek nem kell build.
import { build } from 'esbuild';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
await build({ stdin: { contents: "export { Peer } from 'peerjs'; export { default as QR } from 'qrcode';", resolveDir: process.cwd() }, bundle: true, minify: true, format: 'esm', target: 'es2020', platform: 'browser', legalComments: 'none', outfile: 'docs/vendor/net.js' });
let lic = ''; for (const [n, f] of [['peerjs', 'LICENSE'], ['qrcode', 'license'], ['@fontsource-variable/shantell-sans', 'LICENSE']]) lic += `=== ${n} ===\n\n${await readFile(`node_modules/${n}/${f}`, 'utf8')}\n\n`;
await writeFile('docs/vendor/LICENSES.txt', lic);
for (const k of ['', '-ext']) await copyFile(`node_modules/@fontsource-variable/shantell-sans/files/shantell-sans-latin${k}-full-normal.woff2`, `docs/fonts/shantell-sans-latin${k}-full-normal.woff2`);
