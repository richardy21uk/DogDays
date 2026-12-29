// =====================================================================
// CAT WAVES 8f. BARK COLOURS: everybody picks what colour their Bark Blaster fires, on the menu or on the joining screen
//     No red or orange: those mean danger. Bots take whatever nobody has picked, so a pack is always a mixture.
// =====================================================================
//   ink is the bark itself in linear light, so it can go past the usual brightest. hex is for the button, the flash and the splash
const BARK_COLOURS = [
  { name: 'Blue', hex: '#3f9dff', ink: [0.10, 0.46, 0.95] }, { name: 'Green', hex: '#35d06a', ink: [0.04, 0.72, 0.16] }, { name: 'Purple', hex: '#9a5cff', ink: [0.36, 0.10, 1.0] }, { name: 'Aqua', hex: '#2fe0d0', ink: [0.03, 0.72, 0.62] },
  { name: 'Pink', hex: '#ff6fc8', ink: [1.0, 0.16, 0.58] }, { name: 'Lime', hex: '#c4f03a', ink: [0.52, 0.86, 0.04] }, { name: 'White', hex: '#f2f6ff', ink: [0.80, 0.86, 0.95] }, { name: 'Rainbow', hex: '#ffffff', rainbow: 1 },
];
let myBark = clamp(load('bark', 0) | 0, 0, BARK_COLOURS.length - 1);
for (const C of BARK_COLOURS) { if (C.rainbow) continue; C.col = new THREE.Color(...C.ink); const m = (k, w) => { const c = new THREE.Color(C.hex); return (w ? c.lerp(new THREE.Color(0xffffff), k) : c.multiplyScalar(k)).getHex(); }; C.set = { hoop: [m(0.5, 1), m(1), m(0.72)], arc: m(0.55, 1) }; }
const RAINBOW = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const h = 0.09 + i * 0.09, c = new THREE.Color().setHSL(h, 1, 0.5), x = q => new THREE.Color().setHSL(h, 1, q).getHex(); return { col: c, set: { hoop: [x(0.76), x(0.6), x(0.48)], arc: x(0.78) } }; });
const barkOf = p => BARK_COLOURS[p && Number.isInteger(p.barkC) ? p.barkC : 0] || BARK_COLOURS[0];
const barkTint = (p, id) => { const C = barkOf(p); return C.rainbow ? RAINBOW[Math.abs(id | 0) % RAINBOW.length].col : C.col; }, barkSet = p => { const C = barkOf(p); return C.rainbow ? RAINBOW[Math.floor(performance.now() / 90) % RAINBOW.length].set : C.set; };
// the host decides who has which, and everybody else is told
const okBark = v => Number.isInteger(v) && v >= 0 && v < BARK_COLOURS.length;
function dealBarks() {
  if (netRole === 'client') { const p = localDog(); if (p) p.barkC = myBark; return; } const used = new Set(), left = []; for (const p of players) { let v = null; if (p.remotePeer) { const q = groom && groom.peers().find(x => x.peer === p.remotePeer); v = q && q.presence && okBark(q.presence.bc) ? q.presence.bc : 0; } else if (p.id === hostSlot && !isBotSlot[p.id]) v = myBark; if (v === null) left.push(p); else { p.barkC = v; used.add(v); } }
  const free = BARK_COLOURS.map((_, i) => i).filter(i => !used.has(i) && !BARK_COLOURS[i].rainbow); left.forEach((p, i) => { p.barkC = free.length ? free[i % free.length] : i % 7; });
}
{ let n = 0; onFrame(dt => { if (mode !== 'waves' || (n -= dt) > 0) return; n = 30; dealBarks(); }); }
{ const b = cwWave; cwWave = function (w) { dealBarks(); return b(w); }; }
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s && inAir()) s.cwH = players.map(p => p.barkC | 0); return s; }; }
{ const b = applySnap; applySnap = function (s) { const r = b(s); if (netRole === 'client' && s && Array.isArray(s.cwH)) players.forEach((p, i) => { if (i !== mySlot && okBark(s.cwH[i])) p.barkC = s.cwH[i]; }); return r; }; }

// ---------- picking one ----------
const barkRows = [];
function markBarks() { for (const r of barkRows) r.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === myBark); b.setAttribute('aria-pressed', i === myBark); }); }
function pickBark(i) { myBark = i; store('bark', i); markBarks(); dealBarks(); if (netRole === 'client' && groom) groom.presence({ bc: i }); playBark(localDog() ? localDog().id : 0, 'blaster', 0.7); }
function barkRow(label) { const d = mkEl('div', 'barkRow', `<b>${label}</b><span></span>`); BARK_COLOURS.forEach((C, i) => { const b = mkEl('button', C.rainbow ? 'rb' : ''); b.type = 'button'; b.title = C.name; b.setAttribute('aria-label', `${C.name} bark`); b.style.setProperty('--c', C.hex); b.addEventListener('click', e => { e.currentTarget.blur(); pickBark(i); }); d.lastChild.appendChild(b); }); barkRows.push(d); return d; }
const barkMenu = barkRow('Bark colour'); barkMenu.classList.add('hidden'); $('modeTip').after(barkMenu); { const j = $('joinTip'); if (j) j.after(barkRow('Bark colour in Cat Waves')); } markBarks();
onFrame(() => { const on = mode === 'waves' && state === 'menu'; if (barkMenu.classList.contains('hidden') === on) barkMenu.classList.toggle('hidden', !on); });
{ const st = document.createElement('style'); st.textContent = `
  .barkRow { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 10px; margin-top: 10px; } .barkRow.hidden { display: none; } .barkRow b { font-size: .88rem; } .barkRow span { display: flex; flex-wrap: wrap; gap: 5px; } @media (pointer: coarse) { .barkRow span button { width: 34px; height: 34px; } }
  .barkRow button { width: 23px; height: 23px; min-width: 0; padding: 0; border-radius: 50%; border: 2px solid rgba(12,9,32,.8); background: radial-gradient(circle at 50% 50%, #fff 0 10%, var(--c) 12% 30%, rgba(8,10,40,.55) 34% 42%, var(--c) 46% 100%) !important; transform: none !important; } .barkRow button.rb { background: conic-gradient(#ffd23f, #9df03a, #35d06a, #2fe0d0, #3f9dff, #9a5cff, #ff6fc8, #ffd23f) !important; } .barkRow button.sel { box-shadow: 0 0 0 3px #fff; } .barkRow button:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; } body.touch .barkRow button { width: 30px; height: 30px; }
`; document.head.appendChild(st); }
