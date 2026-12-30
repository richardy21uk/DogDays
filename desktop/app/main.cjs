// The desktop version: a window, a save file and Steam trophies round the same game that runs on the web page.
const { app, BrowserWindow, protocol, ipcMain, shell, session, dialog, powerSaveBlocker, screen } = require('electron');
const fs = require('node:fs'), path = require('node:path');
const GAME = path.join(__dirname, 'game'), HOST = 'dogdays', HOME = `app://${HOST}/index.html`, DEV = !app.isPackaged;
const LINKS = new Set(['github.com', 'richardy21uk.github.io', 'www.metered.ca', 'metered.ca']);      // the only sites a click may open
const KIND = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.md': 'text/plain; charset=utf-8' };

if (process.env.DOGDAYS_DATA && DEV) app.setPath('userData', process.env.DOGDAYS_DATA);
const DATA = app.getPath('userData'), SAVE = path.join(DATA, 'save.json'), VIEW = path.join(DATA, 'window.json'), LOG = path.join(DATA, 'log.txt');
const note = (...a) => { try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 2e5) fs.renameSync(LOG, LOG + '.old'); fs.appendFileSync(LOG, `${new Date().toISOString()} ${a.map(x => (x && x.stack) || String(x)).join(' ')}\n`); } catch (e) {} };
process.on('uncaughtException', e => note('main', e)); process.on('unhandledRejection', e => note('main', e));
// write beside it, then swap: a power cut can't leave half a file
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.tmp', fd = fs.openSync(tmp, 'w'); try { fs.writeSync(fd, text); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.renameSync(tmp, file); };
const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } };

// ---------- Steam, if this copy came from there ----------
let steam = null; const given = new Set();
function startSteam() {
  const id = Number((readJson(path.join(__dirname, 'store.json')) || {}).steamAppId) || 0; if (!id) return;
  try { const S = require('steamworks.js'); if (!DEV && S.restartAppIfNecessary && S.restartAppIfNecessary(id)) { app.exit(0); return; } steam = S.init(id); note('steam ready', id); } catch (e) { steam = null; note('steam not available', e && e.message); }
}
function giveTrophies(text) {
  if (!steam) return; try { const got = (JSON.parse((JSON.parse(text).data || {}).bark_trophies || '{}').got) || {}; for (const k of Object.keys(got)) if (/^[a-z0-9]{1,20}$/.test(k) && !given.has(k)) { given.add(k); if (!steam.achievement.isActivated('T_' + k.toUpperCase())) steam.achievement.activate('T_' + k.toUpperCase()); } } catch (e) { note('trophies', e); }
}

// ---------- the game's own files, and nothing else on the computer ----------
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
async function serve(req) {
  let p; try { const u = new URL(req.url); if (u.host !== HOST) return new Response('', { status: 403 }); p = path.normalize(path.join(GAME, decodeURIComponent(u.pathname))); } catch (e) { return new Response('', { status: 400 }); }
  if (p !== GAME && !p.startsWith(GAME + path.sep)) return new Response('', { status: 403 });
  try { return new Response(await fs.promises.readFile(p), { headers: { 'content-type': KIND[path.extname(p).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' } }); } catch (e) { return new Response('', { status: 404 }); }
}

// ---------- the window ----------
let win = null, crashes = 0;
function openWindow() {
  const v = readJson(VIEW) || {}, area = screen.getPrimaryDisplay().workAreaSize, num = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : d);
  win = new BrowserWindow({ width: num(v.w, 960, area.width, Math.min(1600, area.width)), height: num(v.h, 540, area.height, Math.min(900, area.height)), minWidth: 960, minHeight: 540, fullscreen: v.full !== false, show: false, backgroundColor: '#15122e', title: 'DogDays', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, spellcheck: false, backgroundThrottling: false, devTools: DEV } });      // not slowed down behind another window: a host's friends would feel it
  win.removeMenu(); win.once('ready-to-show', () => win.show()); const W = win.webContents, keep = () => { if (!win) return; const [w, h] = win.getNormalBounds ? [win.getNormalBounds().width, win.getNormalBounds().height] : win.getSize(); try { put(VIEW, JSON.stringify({ w, h, full: win.isFullScreen() })); } catch (e) { note('window', e); } };
  const full = () => { keep(); W.send('full', win.isFullScreen()); }; win.on('enter-full-screen', full); win.on('leave-full-screen', full); win.on('minimize', () => W.send('away')); win.on('close', keep); win.on('closed', () => { win = null; });
  W.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || (k.key === 'Enter' && k.alt)) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } else if ((k.control || k.meta) && ['+', '-', '=', '0'].includes(k.key)) e.preventDefault(); });
  W.setVisualZoomLevelLimits(1, 1).catch(() => {}); W.on('will-navigate', (e, url) => { if (!url.startsWith(`app://${HOST}/`)) e.preventDefault(); }); W.on('will-attach-webview', e => e.preventDefault());
  W.setWindowOpenHandler(({ url }) => { try { const u = new URL(url); if (u.protocol === 'https:' && LINKS.has(u.hostname)) shell.openExternal(u.href); } catch (e) {} return { action: 'deny' }; });
  // the graphics driver or the game fell over: bring it back once or twice, then ask
  W.on('render-process-gone', async (e, d) => { note('game stopped', d.reason, d.exitCode); if (d.reason === 'clean-exit' || !win) return; if (++crashes <= 2) { W.reload(); return; } const r = await dialog.showMessageBox({ type: 'error', title: 'DogDays', message: 'DogDays keeps stopping.', detail: `Your progress is safe. Updating your graphics driver often fixes this. What happened is written in:\n${LOG}`, buttons: ['Try again', 'Quit'], defaultId: 0, cancelId: 1 }); if (r.response === 0) { crashes = 0; W.reload(); } else app.quit(); });
  W.on('console-message', d => { if (d.level === 'error') note('game', String(d.message).slice(0, 400)); }); W.on('did-fail-load', (e, c, m) => note('load', c, m)); win.loadURL(HOME);
}

// the save is asked for before the page has an address of its own, so an empty one counts too: nothing else can ever be loaded in this window
const mine = e => { if (!win || e.sender !== win.webContents) return false; const u = (e.senderFrame && e.senderFrame.url) || ''; return u === '' || u === 'about:blank' || u.startsWith(`app://${HOST}/`); };
ipcMain.on('save:read', e => { if (!mine(e)) { e.returnValue = null; return; } const ok = j => j && j.game === 'dogdays' && j.data && typeof j.data === 'object'; let j = readJson(SAVE); if (!ok(j)) j = readJson(SAVE + '.bak'); e.returnValue = ok(j) ? j : null; });
ipcMain.on('save:write', (e, text) => { if (!mine(e) || typeof text !== 'string' || text.length > 2e6) return; try { if (JSON.parse(text).game !== 'dogdays') return; try { const old = readJson(SAVE); if (old && old.game === 'dogdays') fs.copyFileSync(SAVE, SAVE + '.bak'); } catch (x) {} put(SAVE, text); giveTrophies(text); } catch (x) { note('save', x); } });
ipcMain.on('quit', e => { if (mine(e)) app.quit(); }); ipcMain.on('full', (e, on) => { if (mine(e)) win.setFullScreen(!!on); }); ipcMain.handle('isFull', e => !!(mine(e) && win.isFullScreen()));

app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit()); app.on('web-contents-created', (e, c) => { c.on('will-attach-webview', x => x.preventDefault()); });
  startSteam();
  app.whenReady().then(() => {
    protocol.handle('app', serve); const S = session.defaultSession, may = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'screen-wake-lock']);
    S.setPermissionRequestHandler((w, p, done) => done(may.has(p))); S.setPermissionCheckHandler((w, p) => may.has(p)); powerSaveBlocker.start('prevent-display-sleep'); openWindow();
  });
}
