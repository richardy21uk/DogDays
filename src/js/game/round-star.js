// =====================================================================
// THE WINNER'S CLOSE-UP. When a round's over and the last knockout has been shown, the camera goes in on whoever won it, in all
// their finery. It fills the pause that was already there, so rounds take no longer
// =====================================================================
const STAR = { pod: null, p: null, t: 0, seen: 0, a: 0, cam: [[0, 0, 0], [0, 0, 0]] };
const starTag = mkEl('div', 'hidden', '<b></b><span></span>'); starTag.id = 'starTag'; $('hud').appendChild(starTag);
const starName = (k, c) => { const i = c && c[k] && c[k] !== 'none' && COS[k].find(q => q.id === c[k]); return i ? i.name.replace(/^[^\w]+/, '') : ''; };
function starWho() {
  const up = players.filter(p => p.alive && p.model); if (!up.length || !['lds', 'potato', 'teams'].includes(mode) || practice) return null; if (mode !== 'teams' && up.length > 1) return null;
  const over = mode === 'teams' ? Math.max(...teamScore) >= WIN_ROUNDS : up[0].score >= WIN_ROUNDS; if (over) return null;      // the podium's next, so no need
  const real = up.filter(p => p.netName || localHuman(p)), L = real.length ? real : up; return L.reduce((a, b) => (b.frags > a.frags ? b : a));
}
function starStart(p, t) {
  const keep = podium, conf = confetti; confetti = []; podium = null; let v = null;
  try { buildPodium([{ id: p.id, cfg: p.cfg, team: p.team, breedIdx: p.breedIdx, cos: { ...(p.cos || {}) } }]); confetti.forEach(c => scene.remove(c.mesh)); v = podium; } finally { if (podium && podium !== v) scene.remove(podium.group); podium = keep; confetti = conf; }
  if (!v) return; const d = v.dogs[0]; [...v.group.children].forEach(c => { if (c !== d.group && c !== d.floorT) v.group.remove(c); }); v.flat = true;
  // the way in with the clearest view, starting from the side the dog's already facing
  const E = HALF - 1.6, x = clamp(p.x, -E, E), z = clamp(p.z, -E, E), from = { x, y: 1.6, z }; let best = -1, at = p.angle || 0; for (let i = 0; i < 12; i++) { const a = (p.angle || 0) + (i & 1 ? -1 : 1) * Math.ceil(i / 2) * 0.5236, q = clearTo(from, { x: x + Math.sin(a) * 6.4, y: 2.5, z: z + Math.cos(a) * 6.4 }, 0.35) - i * 0.012; if (q > best + 0.001) { best = q; at = a; } }
  STAR.d = clamp(best + 0.1, 0.45, 1) * 6; STAR.a = at; STAR.pod = v; STAR.p = p; STAR.t0 = t; STAR.at = [x, z]; v.group.position.set(x, -d.home.y, z); v.group.rotation.y = at; hideCenter(); hideDog(p, true); clearShot();
  const c = p.cos || {}, wear = ['hat', 'glasses', 'band', 'back'].map(k => starName(k, c)).filter(Boolean); starTag.querySelector('b').textContent = p.netName || dogLabel(p); starTag.querySelector('span').textContent = wear.join(' · '); starTag.style.setProperty('--c', ringHex(p)); starTag.classList.remove('hidden'); document.body.classList.add('star');
}
// nobody, and nothing, wanders between the camera and the winner: the postman, a pickup, a prop right by the lens
function clearShot() {
  const [x, z] = STAR.at, [[cx, , cz]] = starOv(), dx = cx - x, dz = cz - z, L2 = dx * dx + dz * dz || 1, off = (ox, oz) => { const u = clamp(((ox - x) * dx + (oz - z) * dz) / L2, 0, 1); return Math.hypot(ox - x - dx * u, oz - z - dz * u); }, hid = STAR.hid || (STAR.hid = new Set()), hide = (o, on) => { if (o && on && o.visible) { o.visible = false; hid.add(o); } };
  for (const n of npcs) hide(n.model && n.model.group, off(n.x, n.z) < 3.2); for (const k of pickups) hide(k.group, off(k.x, k.z) < 3.6);
  for (const o of obstacles) if (o.active) hide(o.mesh, Math.abs(cx - o.x) < o.hx + 1.6 && Math.abs(cz - o.z) < o.hz + 1.6);
}
function hideDog(p, on) { if (p && p.model) p.model.group.visible = !on; }
function starStop() { if (!STAR.pod) return; { const keep = podium, conf = confetti; podium = STAR.pod; confetti = []; try { STAR.pod.dogs.forEach(d => { applyCosmetics(d, { hat: 'none', glasses: 'none', band: 'none', back: 'none' }); d.mats[0].dispose(); }); removePodium(); } finally { podium = keep; confetti = conf; } } hideDog(STAR.p, false); STAR.pod = STAR.p = null; if (STAR.hid) { STAR.hid.forEach(o => { o.visible = true; }); STAR.hid.clear(); } starTag.classList.add('hidden'); document.body.classList.remove('star'); }
function starOv() {
  if (!STAR.pod) return null; const [x, z] = STAR.at, calm = document.body.classList.contains('calm'), u = Math.min(1, STAR.t / 130), a = STAR.a + (calm ? 0 : (u - 0.5) * 0.36), d = STAR.d * (calm ? 1 : 1.06 - 0.12 * u), tall = innerWidth < innerHeight ? 1.5 : 1; return [[x + Math.sin(a) * d * tall, 2.45, z + Math.cos(a) * d * tall], [x, 1.9, z]];
}
onFrame(function (dt, t) {
  if (state !== 'roundEnd') { STAR.seen = 0; starStop(); return; } if (killcam) return; const run = paused && netRole !== 'client' ? 0 : dt; STAR.seen += run;
  if (!STAR.pod) { if (STAR.seen < 14 || STAR.seen > 60 || STAR.off) return; const p = starWho(); if (!p) { STAR.seen = 99; return; } STAR.t = 0; try { starStart(p, t); } catch (e) { STAR.seen = 99; starStop(); console.warn('close-up', e); } return; }
  if (!STAR.p.model) return starStop(); STAR.t += run; hideDog(STAR.p, true); clearShot(); const keep = podium, conf = confetti; podium = STAR.pod; confetti = []; try { if (run) updatePodium(dt, t); } finally { podium = keep; confetti = conf; } STAR.pod.group.updateMatrixWorld(true);
});
{ const st = document.createElement('style'); st.textContent = `#starTag { position: fixed; left: 50%; bottom: 9%; transform: translateX(-50%); z-index: 12; max-width: 90vw; text-align: center; padding: 10px 26px 11px; border-radius: 16px; background: rgba(14,12,34,.8); border-bottom: 4px solid var(--c); animation: starIn .35s ease-out; } #starTag b { display: block; font-size: 1.6rem; font-weight: 900; font-style: italic; } #starTag span { display: block; margin-top: 2px; font-size: .95rem; font-weight: 600; color: #ffe08a; } #starTag span:empty { display: none; } #starTag.hidden { display: none; } @keyframes starIn { from { opacity: 0; transform: translate(-50%, 16px); } } @media (prefers-reduced-motion: reduce) { #starTag { animation: none; } } body.star #announce, body.star #killfeed, body.star #me, body.star #tbtns, body.star #crosshair, body.star #wheel { visibility: hidden; } @media (max-height: 460px) { #starTag { bottom: 4%; padding: 6px 18px; } #starTag b { font-size: 1.15rem; } #starTag span { font-size: .8rem; } }`; document.head.appendChild(st); }

// Cat Waves has no knocked-out dogs to celebrate, so knockout showpieces go off when a boss or a captain goes down: everybody's at once
for (const [k, r] of [['bossDown', 4.2], ['capDown', 2.4]]) callAfter(k, (x, z) => { const L = players.filter(koStyle); L.forEach((p, i) => { const a = i / Math.max(1, L.length) * 6.283 + 0.6, q = L.length > 1 ? r : k === 'bossDown' ? 1.5 : 0; KOS.go(koStyle(p), (+x || 0) + Math.sin(a) * q, (+z || 0) + Math.cos(a) * q, 0.19); }); });
testHook({ STAR });
