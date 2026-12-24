// 55. FACES: blinking, looking, squinting, grinning, panting. Each dog's face is a set of dials (see the head builder);
//     this works out how it feels and turns them, a little at a time so nothing snaps.
// =====================================================================
const FD = { LL: 1, LR: 2, LOW: 3, JAW: 4, LX: 5, LY: 6, BUP: 7, BTILT: 8, GRIN: 9, TONG: 10, BL: 11, BR: 12, BLOW: 13, EAR: 14 };
const NEUTRAL = { lid: 0.05, wink: 0, low: 0, jaw: 0, lx: 0, ly: 0, up: 0, tilt: 0, grin: 0.25, tong: 0, ear: 0 };
function faceOf(m) { return m._face || (m._face = { v: { ...NEUTRAL }, blink: rand(40, 200), bl: 0, wx: 0, wy: 0, wt: 0, seed: dice() * 100 }); }
// turn the dials towards a feeling. k: how quickly
function setFace(m, want, dt, k = 0.24) {
  if (!m || !m.faceU) return; const F = faceOf(m), v = F.v, q = damp(k, dt), U = m.faceU;
  for (const n in NEUTRAL) { const to = want[n] === undefined ? NEUTRAL[n] : want[n]; v[n] += (to - v[n]) * (n === 'lx' || n === 'ly' ? damp(0.42, dt) : n === 'jaw' ? damp(0.5, dt) : q); }
  // blinks: every few seconds, sometimes twice
  F.blink -= dt; if (F.blink <= 0) { F.bl = 1; F.blink = dice() < 0.18 ? 14 : rand(110, 330); } let b = 0; if (F.bl > 0) { F.bl += dt; const u = (F.bl - 1) / 9; b = u >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, u)) * 1.25; if (u >= 1) F.bl = 0; }
  const L = clamp(Math.max(v.lid, b), 0, 1), R = clamp(Math.max(v.lid, b, v.wink), 0, 1), lo = clamp(v.low, 0, 1);
  U[FD.LL] = L; U[FD.LR] = R; U[FD.LOW] = lo; U[FD.BL] = 4 * L * (1 - L); U[FD.BR] = 4 * R * (1 - R); U[FD.BLOW] = 4 * lo * (1 - lo);
  U[FD.JAW] = clamp(v.jaw, 0, 1.1); U[FD.LX] = clamp(v.lx, -1, 1); U[FD.LY] = clamp(v.ly, -1, 1); U[FD.BUP] = clamp(v.up, -0.7, 1); U[FD.BTILT] = clamp(v.tilt, -1, 1); U[FD.GRIN] = clamp(v.grin, -1, 1); U[FD.TONG] = clamp(Math.max(v.tong, Math.min(0.34, v.jaw * 0.75), (m.blep || 0) * clamp(1 - v.jaw * 3, 0, 1) * clamp(1.4 - v.tilt * 2, 0, 1)), 0, 1); U[FD.EAR] = clamp(v.ear, -0.35, 1);
}
// idle eyes drift from thing to thing
function wander(F, dt) { F.wt -= dt; if (F.wt <= 0) { F.wt = rand(30, 130); const c = dice() < 0.4; F.wx = c ? 0 : rand(-0.9, 0.9); F.wy = c ? 0 : rand(-0.4, 0.5); } return [F.wx, F.wy]; }
function moodOf(p, m, dt, t) {
  const F = faceOf(m), [wx, wy] = wander(F, dt), s = t * 0.001 + F.seed, w = { ...NEUTRAL };
  if (state === 'menu') { w.lx = wx; w.ly = wy; const u = (s * 0.16) % 1; w.grin = 0.6; if (u < 0.34) { w.jaw = 0.34 + 0.12 * Math.sin(s * 9); w.tong = 0.85; w.low = 0.35; w.grin = 1; } else if (u > 0.9) { w.up = 0.9; w.tilt = -0.2; w.ear = -0.3; } return w; }
  // eyes on the nearest rival
  let bx = 0, bd = 18; if (state === 'playing') for (const e of enemiesOf(p)) if (e.alive) { const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < bd) { bd = d; const c = Math.cos(p.angle), q = Math.sin(p.angle), lx = dx * c - dz * q, lz = dx * q + dz * c; bx = clamp(Math.atan2(lx, lz) / 0.9, -1, 1); } }
  if (bd < 18) { w.lx = bx; w.tilt = 0.4; w.grin = 0; } else { w.lx = wx * 0.7; w.ly = wy * 0.5; }
  const sp = Math.min(1.4, Math.hypot(p.vx || 0, p.vz || 0) / 0.145);
  if (sp > 0.55) { w.jaw = 0.2 + 0.08 * Math.sin(s * 14); w.tong = 0.5; w.ear = 0.35 * sp; w.grin = 0.5; }
  if (p.reloadT > 0) { w.ly = -0.9; w.lx *= 0.3; w.up = 0.35; w.tilt = 0; w.jaw = 0; w.tong = 0; }
  if (p.hp < 32) { w.tilt = -0.8; w.up = 0.45; w.jaw = 0.42 + 0.16 * Math.sin(s * 11); w.tong = 0.8; w.lid = 0.24; w.grin = -0.6; w.ear = 0.5; }
  if (p.coneT > 0 || p.slowT > 0) { w.tilt = -0.7; w.lid = Math.max(w.lid, 0.36); w.grin = -0.9; w.ear = 0.6; }
  if (p.munch > 0) { w.jaw = 0.12 + 0.42 * Math.abs(Math.sin(s * 13)); w.low = 0.6; w.grin = 0.9; w.tilt = 0; w.lx *= 0.2; }
  if (p._joy > 0) { w.low = 0.85; w.grin = 1; w.jaw = 0.55; w.tong = 0.6; w.up = 0.5; w.tilt = -0.1; w.lx = 0; }
  if (p.charging) { w.wink = 0.95; w.tong = 0.75; w.jaw = 0.14; w.tilt = 0.5; w.up = 0; }
  if (p.dashT > 0 || p.chargeT > 0) { w.lid = 0; w.jaw = 0.62; w.ear = 1; w.up = 0.5; w.grin = 1; w.tong = 0.8; }
  const r = p.recoil || 0; if (r > 0.12) { w.jaw = Math.max(w.jaw, 0.35 + 0.65 * r); w.tilt = 1; w.up = -0.25; w.low = 0.42; w.ear = 0.3; w.tong = 0.1; }
  if (p.biteAnim > 0) { w.jaw = p.biteAnim > 6 ? 1.05 : 0; w.tilt = 1; w.low = 0.5; w.grin = -0.3; w.ear = 0.8; }
  if (p.hurtT > 5) { w.lid = 0.92; w.low = 0.7; w.jaw = 0.75; w.tilt = -1; w.up = 0.2; w.grin = -1; w.ear = 1; w.wink = 0; }
  if (p.stunT > 0) { w.lid = 0.3; w.low = 0; w.lx = Math.cos(s * 9); w.ly = Math.sin(s * 9); w.jaw = 0.5; w.tong = 1; w.tilt = -0.5; w.up = 0.5; w.grin = -0.5; w.wink = 0; }
  return w;
}
function faceTick(dt, t) {
  for (const p of players) { const m = p.model; if (!m || !m.faceU || (!p.alive && state !== 'menu')) continue; p._joy = Math.max(0, (p._joy || 0) - dt); if (p.munch > 0) p.munch -= dt; setFace(m, moodOf(p, m, dt, t), dt); }
}
// a knockout puts a grin on the winner's face (runs on every screen)
{ const b = killMsg; killMsg = function (t, a, c) { if (a && a !== t) a._joy = 80; return b(t, a, c); }; }
onFrame(function (dt, t) { if (paused && netRole !== 'client') return; try { faceTick(dt, t); } catch (e) { if (!faceTick.w) { faceTick.w = 1; console.warn('faces', e); } } });
Object.assign(window.__dbgX = window.__dbgX || {}, { setFace, faceOf, moodOf, NEUTRAL, mkDog: (i, c = 0) => buildDog({ ...DOGS[i], coat: c }, 0x2980b9), dogs: () => DOGS.map(d => d.name) });

// =====================================================================
