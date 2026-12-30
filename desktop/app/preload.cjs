// The only door between the game and the computer: quit, full screen and the save file.
const { contextBridge, ipcRenderer } = require('electron');
const LOCAL = new Set(['bark_settings']), SEEN = 'dd_save_t';      // picture and sound settings belong to this computer, not to your account
const collect = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^bark_[\w-]{1,40}$/.test(k) && !LOCAL.has(k)) o[k] = localStorage.getItem(k); } return o; };
let last = '';
try {      // a newer save than the one here, from another computer by way of Steam Cloud, comes in before the game starts
  const f = ipcRenderer.sendSync('save:read'), seen = Number(localStorage.getItem(SEEN)) || 0;
  if (f && Number(f.t) > seen) { for (const k of Object.keys(collect())) if (!(k in f.data)) localStorage.removeItem(k); for (const [k, v] of Object.entries(f.data)) if (/^bark_[\w-]{1,40}$/.test(k) && !LOCAL.has(k) && typeof v === 'string') { try { JSON.parse(v); localStorage.setItem(k, v); } catch (e) {} } localStorage.setItem(SEEN, String(f.t)); last = JSON.stringify(collect()); }
} catch (e) {}
function save() { try { const d = collect(), s = JSON.stringify(d); if (s === last) return; const t = Date.now(); last = s; localStorage.setItem(SEEN, String(t)); ipcRenderer.send('save:write', JSON.stringify({ game: 'dogdays', v: 1, t, data: d })); } catch (e) {} }
setInterval(save, 4000); addEventListener('pagehide', save); addEventListener('beforeunload', save);
const fn = f => (typeof f === 'function' ? f : () => {});
contextBridge.exposeInMainWorld('dogdaysDesktop', {
  v: 1, quit: () => { save(); ipcRenderer.send('quit'); }, setFull: on => ipcRenderer.send('full', !!on), isFull: () => ipcRenderer.invoke('isFull'),
  onFull: f => { const g = fn(f); ipcRenderer.on('full', (e, on) => g(!!on)); }, onAway: f => { const g = fn(f); ipcRenderer.on('away', () => g()); },
});
