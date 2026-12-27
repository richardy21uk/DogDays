// Puts the game together: src/page.html + src/css + src/js (in the order listed in src/order.json) + src/img -> index.html
// Run with:  node build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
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
const page = read('page.html')
  .replace('/*STYLE*/', () => '\n' + read('css/game.css'))
  .replace('/*GAME*/', () => game)
  .replace(/\{\{(img\/[\w-]+\.(\w+))\}\}/g, (_, f, ext) => `data:image/${ext};base64,${readFileSync(join(src, f)).toString('base64')}`);
writeFileSync(join(root, 'index.html'), page);
console.log(`Built index.html: ${order.length} files, ${(page.length / 1e6).toFixed(2)} MB`);
