// =====================================================================
// CAT WAVES 8e. PICKING A CAMERA: V, the View button on a controller, the camera button on a phone, or Choose a wave on the menu.
//     When the camera stays with your dog, arrows round the edge point at whoever you can't see.
// =====================================================================
const CW_VIEW_KEYS = Object.keys(CW_VIEWS);
function setCwCam(k, quiet) { if (!own(CW_VIEWS, k)) return; settings.cwCam = k; saveSettings(); if (!quiet) { cwToast(`🎥 ${CW_VIEWS[k].name}. ${CW_VIEWS[k].say}`); fxLocal('pickup'); } cwCamBtns(); }
function nextCwCam() { if (!inAir() || uiOpen()) return; const L = CW_VIEW_KEYS.filter(k => cwAlone() || !CW_VIEWS[k].follow); setCwCam(L[(L.indexOf(cwView()) + 1) % L.length]); }
addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && cwAlone() && !chatOpen() && !(e.target && e.target.tagName === 'INPUT')) nextCwCam(); });
{ let was = false; onFrame(() => { if (!inAir()) { was = false; return; } const g = navigator.getGamepads ? navigator.getGamepads()[0] : null, on = !!(g && g.connected && g.buttons[8] && g.buttons[8].pressed); if (on && !was) nextCwCam(); was = on; }); }
// on the menu, under Choose a wave
const cwCamRow = mkEl('div', 'sLine cwCams', '<span class="sName"><b>Camera</b><i></i></span><span class="sCtl"></span>'); $('cwAuto').closest('label').before(cwCamRow);
for (const k of CW_VIEW_KEYS) { const b = mkEl('button', '', CW_VIEWS[k].name); b.type = 'button'; b.dataset.v = k; b.addEventListener('click', () => setCwCam(k, 1)); cwCamRow.lastChild.appendChild(b); }
function cwCamBtns() { const v = own(CW_VIEWS, settings.cwCam) ? settings.cwCam : 'classic'; cwCamRow.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); }); const s = `${CW_VIEWS[v].say}. ${touchMode ? 'Tap the camera button' : `Press ${padFor(players[0]) ? 'View' : 'V'}`} during a run to switch.`; cwCamRow.querySelector('i').textContent = s; }
cwCamBtns(); $('cwBtn').addEventListener('click', cwCamBtns);
// a button for phones
const cwCamBtn = mkEl('button', '', '🎥'); cwCamBtn.id = 'cwCamBtn'; cwCamBtn.setAttribute('aria-label', 'Change camera'); cwHud.appendChild(cwCamBtn); cwCamBtn.addEventListener('click', e => { e.stopPropagation(); cwCamBtn.blur(); nextCwCam(); }); for (const n of ['touchstart', 'pointerdown']) cwCamBtn.addEventListener(n, e => e.stopPropagation(), { passive: true });

// ---------- arrows for what's out of sight ----------
const cwEdge = mkEl('div', ''); cwEdge.id = 'cwEdge'; cwHud.prepend(cwEdge); const edgeP = Array.from({ length: 8 }, () => cwEdge.appendChild(mkEl('span', ''))); let edgeT = 0;
onFrame(function (dt) {
  const on = inAir() && CWC.follow && !cwBusy(); if (cwEdge._on !== on) { cwEdge._on = on; cwEdge.style.display = on ? 'block' : 'none'; } if (!on || (edgeT += dt) < 2) return; edgeT = 0; const W = innerWidth, H = innerHeight, L = [], me = localDog(); if (!me) return;
  const see = (x, z, c, w) => { const [sx, sy, ok] = project(x, 1, z); if (ok && sx > 8 && sx < W - 8 && sy > 4 && sy < H - 4) return; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1; L.push([dx / d, dz / d, c, d - w]); };
  for (const p of players) { const c = dogOf(p); if (p !== me && c.down > 0 && !c.out) see(p.x, p.z, 'pal', 99); } for (const f of foes) if (!f.dead && wayHit(f) && f.m !== 'dance' && f.z < CWF.bot + 3 && f.z > CWF.top - 2 && Math.abs(f.x) < CWF.x + 3) see(f.x, f.z, '', 0); L.sort((a, b) => a[3] - b[3]); const cx = W / 2, cy = H / 2, mx = cx - 34, my = cy - 60;
  edgeP.forEach((e, i) => { const q = L[i]; if (!q) { if (e.className) e.className = ''; return; } const k = Math.min(mx / Math.max(0.001, Math.abs(q[0])), my / Math.max(0.001, Math.abs(q[1]))); e.className = 'on ' + q[2]; e.style.transform = `translate(${Math.round(cx + q[0] * k)}px, ${Math.round(cy + q[1] * k)}px) translate(-50%, -50%) rotate(${(Math.atan2(q[1], q[0]) * 57.3).toFixed(0)}deg)`; });
});
{ const st = document.createElement('style'); st.textContent = `
  .cwCams .sCtl { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; } .cwCams button { padding: 7px 12px; border-radius: 10px; border: 2px solid rgba(150,160,240,.3); background: rgba(255,255,255,.07); color: #fff; font-weight: 700; font-size: .84rem; } .cwCams button.sel { background: var(--cyan); color: #0c0920; border-color: var(--cyan); } .cwCams button:focus-visible { outline: 2px solid var(--gold); }
  #cwCamBtn { display: none; pointer-events: auto; } body.touch #cwCamBtn { display: block; position: absolute; right: 8px; top: 112px; width: 44px; height: 44px; border-radius: 50%; border: 2px solid rgba(255,255,255,.35); background: rgba(12,9,32,.66); font-size: 1.15rem; padding: 0; } @media (max-height: 520px) { body.touch #cwCamBtn { top: 84px; right: 12px; } }
  #cwEdge { position: absolute; inset: 0; } #cwEdge span { position: absolute; left: 0; top: 0; width: 0; height: 0; opacity: 0; border: 9px solid transparent; border-left: 17px solid #ff5c6c; border-right: 0; filter: drop-shadow(0 0 2px #000) drop-shadow(0 0 5px #0008); } #cwEdge .on { opacity: .9; } #cwEdge .pal { border-left-color: #7dff8a; opacity: 1; }
`; document.head.appendChild(st); }
