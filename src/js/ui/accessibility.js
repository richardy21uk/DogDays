settings.textSize = settings.textSize || '100'; settings.shakeAmt = settings.shakeAmt ?? '100'; settings.reduceFlash = settings.reduceFlash || 'off'; settings.replays = settings.replays || 'on'; settings.rumble = settings.rumble || 'on';
function applyA11y() {
  document.documentElement.style.setProperty('--uiz', String(+((+settings.textSize || 100) / 100 * clamp(Math.min(innerWidth / 1700, innerHeight / 950), 1, 2.4)).toFixed(3)));   // big screens get bigger panels too
  { const z = parseFloat(document.documentElement.style.getPropertyValue('--uiz')) || 1; document.documentElement.style.setProperty('--uizm', String(innerWidth >= 1000 && innerHeight > 560 ? Math.max(1, Math.min(z, innerWidth / 1060, innerHeight / 640)).toFixed(3) : Math.min(z, 1.25))); }
  document.body.classList.toggle('calm', settings.reduceFlash === 'on');
}
addEventListener('resize', applyA11y);
{ const bSh = addShake; addShake = function (a) { return bSh(a * (+settings.shakeAmt / 100)); }; }
{ const bHF = hurtFlash; hurtFlash = function (n) { return bHF(settings.reduceFlash === 'on' ? n * 0.2 : n); }; }
{ const bHM = hitMarker; hitMarker = function (x, z, k) { return bHM(x, z, settings.reduceFlash === 'on' ? false : k); }; }
(function a11ySettings() {
  const grid = document.querySelector('#settings .sxGrid'); if (!grid) return;
  const box = document.createElement('div'); box.className = 'sxItem wide';
  const row = (id, label, opts) => `<div class="label">${label}</div><div class="row" id="${id}">${opts.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div>`;
  box.innerHTML = `<div class="sxSplit">
    <div>${row('setText', 'Text size', [['100', 'Normal'], ['125', 'Large'], ['150', 'Huge']])}${row('setShake', 'Screen shake', [['100', 'Full'], ['50', 'Half'], ['0', 'Off']])}</div>
    <div>${row('setFlash', 'Reduce flashing', [['off', 'Off'], ['on', 'On']])}</div>
    <div>${row('setReplay', 'Replay clips', [['on', '🎬 On'], ['off', 'Off']])}${row('setRumble', 'Controller rumble', [['on', 'On'], ['off', 'Off']])}</div></div>`;
  grid.insertBefore(box, grid.firstChild);
  const bind = (id, key) => { const r = $(id); const mark = () => r.querySelectorAll('button').forEach(b => b.classList.toggle('sel', String(settings[key]) === b.dataset.v)); mark(); r.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings[key] = b.dataset.v; saveSettings(); applyA11y(); mark(); }); };
  bind('setText', 'textSize'); bind('setShake', 'shakeAmt'); bind('setFlash', 'reduceFlash'); bind('setReplay', 'replays'); bind('setRumble', 'rumble');
  const lab = document.createElement('div'); lab.className = 'label'; lab.style.gridColumn = '1/-1'; lab.textContent = '';
})();
applyA11y();
{ const st = document.createElement('style'); st.textContent = `
  #hud, #menu .panel, .overlay > .panel, #padPanels { zoom: var(--uiz, 1); }
  body.calm #hurt, body.calm #vig { opacity: 0.25 !important; } body.calm #hitMark.kill { filter: none; }
  #emoWheel { position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 30; pointer-events: none; }
  #emoWheel.hidden { display: none; }
  #emoWheel .wc { position: absolute; transform: translate(-40px, -14px); width: 80px; text-align: center; font-weight: 800; color: #ffcc66; text-shadow: 0 2px 4px #000; }
  #emoWheel .we { position: absolute; width: 110px; height: 34px; display: flex; align-items: center; justify-content: center; background: rgba(10,12,22,0.82); border: 2px solid rgba(255,255,255,0.15); border-radius: 999px; font-size: 0.78rem; white-space: nowrap; }
  #emoWheel .we.on { background: #ff9a2e; color: #1d1004; border-color: #fff; transform-origin: center; }
  #replayToast { position: fixed; right: 16px; bottom: 16px; z-index: 31; background: rgba(10,12,22,0.9); border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; padding: 8px 12px; display: flex; gap: 8px; align-items: center; transform: translateY(140%); transition: transform .25s; }
  #replayToast.on { transform: none; } #replayToast button { border-radius: 999px; padding: 4px 10px; }
  #padPanels { position: fixed; left: 8px; right: 8px; bottom: 8px; display: flex; justify-content: space-between; gap: 8px; z-index: 12; pointer-events: none; }
  #padPanels .pcard { flex: 0 1 300px; background: rgba(10,12,22,0.7); border-left: 4px solid var(--c); border-radius: 10px; padding: 5px 9px; font-size: 0.75rem; }
  #padPanels .pcard b { color: var(--c); font-size: 0.9rem; } #padPanels .phb { height: 7px; background: rgba(255,255,255,0.12); border-radius: 4px; margin: 3px 0; overflow: hidden; } #padPanels .phb i { display: block; height: 100%; background: var(--c); }
  #padPanels .pp { display: block; opacity: 0.75; font-size: 0.66rem; margin-top: 2px; }
  .buyBtn { background: #3e2a12 !important; border-color: #ffcc66 !important; color: #ffcc66 !important; font-weight: 800; }
  .buyBtn:disabled { opacity: 0.4; } #wardrobeRows .peek { opacity: 0.6; } #wardrobeRows .peek.watching { opacity: 1; outline: 2px solid var(--gold); }
  body.posePeek #wardrobe { align-items: flex-end; } body.posePeek #wardrobe .panel { max-height: 46% !important; } .boneBal { color: #ffcc66; }
`; document.head.appendChild(st); }

// ================= SPEED PASS: merge static outer scenery into one draw per material =================
