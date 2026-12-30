// Makes the desktop version.  node desktop/build.mjs [win|linux] [--no-zip]
// Needs: npm install (in desktop/), and an internet connection the first time, to fetch Electron.
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, renameSync, statSync, chmodSync, readdirSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as asar from '@electron/asar';
import { flipFuses, FuseVersion, FuseV1Options, getCurrentFuseWire } from '@electron/fuses';
import * as ResEdit from 'resedit';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')), ver = pkg.electron.version, sums = pkg.electron.sha256, what = process.argv[2] || 'win', plat = { win: 'win32-x64', linux: 'linux-x64' }[what]; if (!plat) throw new Error('win or linux');
const cache = join(here, '.cache'), out = join(here, 'dist', `DogDays-${what}`), zip = join(cache, `electron-v${ver}-${plat}.zip`), app = JSON.parse(readFileSync(join(here, 'app/package.json'), 'utf8')), hash = f => createHash('sha256').update(readFileSync(f)).digest('hex');

// ---------- Electron, checked against the fingerprint kept in package.json ----------
mkdirSync(cache, { recursive: true });
if (!existsSync(zip)) { console.log(`Fetching Electron ${ver} for ${plat}...`); const r = await fetch(`https://github.com/electron/electron/releases/download/v${ver}/electron-v${ver}-${plat}.zip`); if (!r.ok) throw new Error('download ' + r.status); await pipeline(Readable.fromWeb(r.body), createWriteStream(zip + '.part')); renameSync(zip + '.part', zip); }
if (hash(zip) !== sums[plat]) { rmSync(zip); throw new Error('That Electron download is not the one expected, so it was thrown away. Run this again.'); }
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
if (process.platform === 'win32') execFileSync(join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', out]); else execFileSync('unzip', ['-q', zip, '-d', out]);

for (const f of readdirSync(join(out, 'locales'))) if (!/^en-(GB|US)\.pak/.test(f)) rmSync(join(out, 'locales', f));      // the game's only in English

// ---------- the game, freshly built ----------
execFileSync(process.execPath, [join(root, 'build.mjs')], { stdio: 'inherit' });
const stage = join(cache, 'stage'); rmSync(stage, { recursive: true, force: true }); cpSync(join(here, 'app'), stage, { recursive: true });
for (const f of ['index.html', 'game.js', 'manifest.webmanifest', 'lib/three.js', 'lib/peerjs', 'img', 'voice', 'sfx', 'THIRD-PARTY-NOTICES.md', 'PRIVACY.md']) cpSync(join(root, f), join(stage, 'game', f), { recursive: true });
const steamLib = join(here, 'node_modules/steamworks.js'); let withSteam = false; if (JSON.parse(readFileSync(join(stage, 'store.json'), 'utf8')).steamAppId && existsSync(steamLib)) { cpSync(steamLib, join(stage, 'node_modules/steamworks.js'), { recursive: true, filter: f => !/[\\/]dist[\\/](?!(win64|linux64)([\\/]|$))/.test(f) && !(what === 'win' ? /dist[\\/]linux64/ : /dist[\\/]win64/).test(f) }); withSteam = true; }
const res = join(out, 'resources'); rmSync(join(res, 'default_app.asar'), { force: true }); await asar.createPackageWithOptions(stage, join(res, 'app.asar'), withSteam ? { unpack: '*.{node,dll,so,dylib,lib}' } : {});
cpSync(join(root, 'THIRD-PARTY-NOTICES.md'), join(out, 'THIRD-PARTY-NOTICES.txt')); cpSync(join(root, 'PRIVACY.md'), join(out, 'PRIVACY.txt')); renameSync(join(out, 'LICENSE'), join(out, 'LICENSE.electron.txt'));

// ---------- its own name and face ----------
const exe = join(out, what === 'win' ? 'DogDays.exe' : 'DogDays'); renameSync(join(out, what === 'win' ? 'electron.exe' : 'electron'), exe);
if (what === 'win') {
  const e = ResEdit.NtExecutable.from(readFileSync(exe)), r = ResEdit.NtExecutableResource.from(e), ico = ResEdit.Data.IconFile.from(readFileSync(join(here, 'icon.ico'))), groups = ResEdit.Resource.IconGroupEntry.fromEntries(r.entries); ResEdit.Resource.IconGroupEntry.replaceIconsForResource(r.entries, groups[0].id, groups[0].lang, ico.icons.map(i => i.data));
  const v = ResEdit.Resource.VersionInfo.fromEntries(r.entries)[0], [a, b, c] = app.version.split('.').map(Number), lang = v.getAllLanguagesForStringValues()[0]; v.setFileVersion(a, b, c, 0, lang.lang); v.setProductVersion(a, b, c, 0, lang.lang);
  v.setStringValues(lang, { ProductName: app.productName, FileDescription: app.productName, CompanyName: app.author, LegalCopyright: `© ${new Date().getFullYear()} ${app.author}`, OriginalFilename: 'DogDays.exe', InternalName: 'DogDays' }); v.outputToResourceEntries(r.entries); r.outputResource(e); writeFileSync(exe, Buffer.from(e.generate()));
} else chmodSync(exe, 0o755);
// shut the doors a game has no use for
await flipFuses(exe, { version: FuseVersion.V1, [FuseV1Options.RunAsNode]: false, [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false, [FuseV1Options.EnableNodeCliInspectArguments]: false, [FuseV1Options.OnlyLoadAppFromAsar]: true, [FuseV1Options.GrantFileProtocolExtraPrivileges]: false });
await getCurrentFuseWire(exe);
const size = d => readdirSync(d, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0); console.log(`${out}: ${Math.round(size(out) / 1e6)} MB${withSteam ? ', with Steam' : ''}`);
