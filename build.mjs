// Puts the game together: src/page.html + src/css + src/js (in the order listed in src/order.json) + src/img -> index.html
// Run with:  node build.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), read = f => readFileSync(join(src, f), 'utf8');
const order = JSON.parse(read('order.json'));
const calls = readdirSync(join(root, 'voice')).filter(f => /^call-[\w-]+\.mp3$/.test(f)).map(f => `'${f.slice(0, -4)}'`).join(', ');      // the announcer's call-outs that have been recorded so far
const sfxHas = {}; for (const f of readdirSync(join(root, 'sfx')).sort()) { const m = /^(\w+)-\d+\.(mp3|wav|ogg)$/.exec(f); if (m) (sfxHas[m[1]] = sfxHas[m[1]] || []).push(f); }      // real recordings that take over from the made-up sounds
const game = order.map(n => read(`js/${n}.js`)).join('').replace(/\n$/, '').replace('/*CALLS*/', () => calls).replace('/*SFX*/', () => ` ${Object.entries(sfxHas).map(([k, L]) => `${k}: ${JSON.stringify(L)}`).join(', ')} `);

// a typing mistake should stop here, not on somebody's screen
const check = join(tmpdir(), 'dogdays-check.mjs'); writeFileSync(check, game);
try { execFileSync(process.execPath, ['--check', check], { stdio: 'pipe' }); } catch (e) {
  const line = +(/:(\d+)\n/.exec(String(e.stderr)) || [])[1]; let at = 1, where = '';
  for (const n of order) { const len = read(`js/${n}.js`).split('\n').length - 1; if (line < at + len) { where = `src/js/${n}.js, line ${line - at + 1}`; break; } at += len; }
  console.error(`Not built. ${where}\n${String(e.stderr).split('\n').slice(1, 5).join('\n').slice(0, 600)}`); process.exit(1);
}
// ---------- one file with everything in it, for the tests:  node build.mjs --single somewhere.html ----------
const css = '\n' + read('css/game.css'), kb = n => `${Math.round(n / 1024)} KB`, single = process.argv.indexOf('--single');
if (single > 0) {
  const page = read('page.html').replace('/*STYLE*/', () => css).replace('/*GAME*/', () => game).replace(/\{\{(img\/[\w-]+\.(\w+))\}\}/g, (_, f, ext) => `data:image/${ext};base64,${readFileSync(join(src, f)).toString('base64')}`);
  writeFileSync(process.argv[single + 1], page); console.log(`Built index.html: ${order.length} files, ${(page.length / 1e6).toFixed(2)} MB`); process.exit(0);
}
// ---------- the real thing: a small page, the game, and the 3D library, each fetched side by side and remembered by the browser ----------
// esbuild makes the code smaller. Without it (npm install) the game still builds, only bigger
const esbuild = await import('esbuild').catch(() => null), need = !process.argv.includes('--plain'); if (!esbuild && need) { console.error('esbuild is missing. Run: npm install   (or: node build.mjs --plain)'); process.exit(1); }
const small = async (code, loader) => esbuild ? (await esbuild.transform(code, { loader, minify: true, target: loader === 'js' ? 'es2022' : undefined, format: loader === 'js' ? 'esm' : undefined, legalComments: 'none', charset: 'utf8' })).code : code;
const tag = b => createHash('md5').update(b).digest('hex').slice(0, 8), out = (f, d) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), d); return `./${f}?v=${tag(d)}`; };
const pics = {}, pic = s => s.replace(/\{\{(img\/[\w-]+\.\w+)\}\}/g, (_, f) => pics[f] || (pics[f] = out(f, readFileSync(join(src, f)))));
let body = game, libUrl = './lib/three/three.module.min.js', libTag = '';
if (esbuild) {
  // only the parts of three.js that the game mentions, with its add-ons, in one file
  const names = [...new Set([...game.matchAll(/\bTHREE\.([A-Za-z]\w*)/g)].map(m => m[1]))].sort(), adds = [], three = join(root, 'lib/three');
  body = game.replace(/^import \{ ([^}]+) \} from 'three\/addons\/([^']+)';\n/gm, (_, what, from) => { adds.push(`export { ${what} } from '${join(three, 'addons', from)}';`); return ''; });
  const extra = adds.flatMap(a => /\{ ([^}]+) \}/.exec(a)[1].split(', ')), lib = await esbuild.build({ stdin: { contents: `export { ${names.join(', ')} } from 'three';\n${adds.join('\n')}`, resolveDir: root }, bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', alias: { three: join(three, 'three.module.min.js') }, logLevel: 'error' });
  libUrl = out('lib/three.js', '/* three.js r160, MIT licence: see lib/three/LICENSE */\n' + lib.outputFiles[0].text);
  body = body.replace(/^import \* as THREE from 'three';\n/m, () => `import * as THREE from '${libUrl}';\nimport { ${extra.join(', ')} } from '${libUrl}';\n`); libTag = `<link rel="modulepreload" href="${libUrl}">`;
}
const gameUrl = out('game.js', await small(pic(body), 'js')), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('page.html: ' + a); return s.replace(a, () => b); };
let page = pic(read('page.html')); page = swap(page, '/*STYLE*/', await small(css, 'css')); page = page.replace(/<script type="module">\s*\/\*GAME\*\/\s*<\/script>/, () => `<script type="module" src="${gameUrl}"></script>`);
if (esbuild) { page = page.replace(/<script type="importmap">.*?<\/script>\n/, '').replace(/<link rel="modulepreload"[^>]*>\n/, ''); page = swap(page, '</title>', `</title>\n${libTag}<link rel="modulepreload" href="${gameUrl}">`); }
const peer = './lib/peerjs/peerjs.min.js'; page = swap(page, `<script src="${peer}"></script>`, `<script defer src="${peer}"></script>`);
// what the page may load, and from where: its own scripts (the ones written into the page are known by their fingerprints), and the online services
const prints = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
const policy = `default-src 'self'; script-src 'self' blob: ${prints}; worker-src blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://*.metered.live https://0.peerjs.com wss://0.peerjs.com https://*.googleapis.com https://*.firebaseio.com https://*.firebasedatabase.app; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'`;
page = swap(page, '<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">`);
writeFileSync(join(root, 'index.html'), page); const size = f => { const b = readFileSync(join(root, f)); return `${f} ${kb(b.length)} (${kb(gzipSync(b).length)} sent)`; };
console.log(`Built from ${order.length} files: ${['index.html', 'game.js', ...(esbuild ? ['lib/three.js'] : [])].map(size).join(', ')}`);
