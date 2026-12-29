// =====================================================================
// CAT WAVES 5c. HOW THE BOSSES FIGHT: every attack is something you can see them do. They wind up, let go, and it comes out of the paw, mouth or barrel that did it.
//     An act has a length (t), a wind-up before the first strike (wind) and a gap between strikes. The host works out what happens on each strike;
//     everybody's browser works out the pose from the same clock, so nothing extra is sent.
// =====================================================================
// px: how far out its paws are    dz: how far in front of it things start    rig: how much of the lean the whole boss does (the rest is just the cat on board)
// from: the one place everything comes out of, if it has no paws to throw with    kinds: what each act throws, when it isn't the usual    drop: what falls out of the sky    lane: what comes rolling down
const BX = {
  quacks: { px: 2.4, dz: 4.6, rig: 1, kinds: { lob: 'egg' }, drop: 'egg' }, catnip: { px: 1.8, dz: 5.2, rig: 0.35, drop: 'bag' }, mower: { px: 2, dz: 4.6, rig: 0.5, lane: 'hay' }, grill: { px: 1.2, dz: 4, rig: 0.55, from: 'top', kinds: { flare: 'fire' }, drop: 'pan', lane: 'saus' },
  jetski: { px: 2, dz: 4.6, rig: 0.6, kinds: { pitch: 'fish' }, lane: 'wave' }, galleon: { px: 2.6, dz: 5, rig: 0.25, kinds: { lob: 'fish' } }, snowmeow: { px: 3.4, dz: 4.4, rig: 1, lane: 'snow' }, yeti: { px: 4.2, dz: 4.2, rig: 1, kinds: { slam: 'snow', hop: 'snow', swipe: 'claw' }, drop: 'icicle' },
  fork: { px: 2, dz: 4.8, rig: 0.3, drop: 'crate', lane: 'tyre' }, mech: { px: 4.4, dz: 4, rig: 1, kinds: { spew: 'star', swipe: 'star' }, drop: 'tyre' }, gurney: { px: 2, dz: 4.2, rig: 0.3, lane: 'bed' }, drpurr: { px: 3.4, dz: 3.8, rig: 1, drop: 'jab', lane: 'bed' },
  mixer: { px: 1.6, dz: 4.6, rig: 0.4, kinds: { lob: 'egg' }, drop: 'egg' }, chef: { px: 4, dz: 4.6, fx: -4.2, rig: 1, kinds: { flare: 'fire', swipe: 'claw' }, drop: 'pan' }, heli: { px: 1.4, dz: 4, rig: 0.6, drop: 'crate' }, blimp: { px: 1.2, dz: 6, rig: 0.4, drop: 'bag' },
  judges: { px: 3, dz: 2.6, rig: 0.15, drop: 'cup' }, nutking: { px: 1.6, dz: 3.2, rig: 1, drop: 'nut' }, postmaster: { px: 2.2, dz: 3, rig: 1, drop: 'crate', lane: 'crate' }, gander: { px: 1.5, dz: 4, rig: 1 }, dustup: { px: 1.4, dz: 3.4, rig: 1, lane: 'dust' }, whiskers: { px: 3.6, dz: 4, rig: 1, kinds: { swipe: 'claw' }, drop: 'cup', lane: 'cup' },
};
const MZ = ['', 'mouth', 'pawL', 'pawR', 'tip', 'eyeL', 'eyeR', 'g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 't0', 't1', 't2', 't3', 'j0', 'j1', 'j2', 'top'], mz = n => Math.max(0, MZ.indexOf(n));
const bossX = b => BX[b.k] || BX.yeti, kindOf = (b, act) => (bossX(b).kinds || {})[act] || BOSSES[b.k].shot, sideOf = i => (i % 2 ? 1 : -1);
const bease = u => u * u * (3 - 2 * u);
// where an act has got to. i: strikes so far (-1 before the first). pre: frames until the next one. post: frames since the last
function bossBeat(b) { const A = MOVES[b.mv]; if (!A || !A.gap) return { i: -1, pre: 999, post: 999, gap: 1 }; const gap = A.gap * bossRate(b), q = (b.mt - A.wind) / gap, last = Math.floor((A.t - 12 - A.wind) / gap), i = Math.min(last, Math.floor(q)); return { i, gap, pre: i >= last ? 999 : A.wind + (i + 1) * gap - b.mt, post: i < 0 ? 999 : b.mt - A.wind - i * gap }; }
const bossShot = (b, pat, n, spd, kind, a, x, z, ex, m) => catFire(pat, x, z, a, n, spd, kind, ex, mz(m && bossX(b).from || m));
const dropOn = (b, n, w = 3.1, warn = 56, spread = 2.5) => { for (let i = 0; i < n; i++) { const t = target(); catZone('spot', clamp(t.x + rr(-spread, spread), -CWF.x, CWF.x), clamp(t.z + rr(-spread, spread), CWF.top + 6, CWF.bot), 0, w, warn, 8, fallCode(bossX(b).drop)); } };
const FALLS = ['', 'icicle', 'bag', 'crate', 'pan', 'nut', 'jab', 'cup', 'egg', 'tyre', 'stamp', 'snow'], ROLLS = ['', 'tyre', 'snow', 'saus', 'crate', 'wave', 'bed', 'hay', 'cup', 'dust'], fallCode = k => Math.max(0, FALLS.indexOf(k)), rollCode = k => Math.max(0, ROLLS.indexOf(k));

// go(b, i, q, K): the host, once per strike. q: which side, -1 or 1. K: what this boss throws    each(b, dt): the host, every step
const ACTS = {
  // ---------- things thrown by hand ----------
  lob: { t: 170, wind: 28, gap: 34, pose: 'throw', go(b, i, q, K) { const x = b.x + q * bossX(b).px; bossShot(b, 'fan', 4 + (L_() >> 1) + b.ph, 0.17, K, aimAt(x, b.z), x, b.z + bossX(b).dz * 0.8, 0.8, q > 0 ? 'pawR' : 'pawL'); } },
  pitch: { t: 170, wind: 22, gap: 25, pose: 'throw', go(b, i, q, K) { const x = b.x + q * bossX(b).px; bossShot(b, 'line', 3 + (b.ph > 0), 0.21, K, aimAt(x, b.z), x, b.z + bossX(b).dz * 0.8, 0.13, q > 0 ? 'pawR' : 'pawL'); if (L_() > 3) bossShot(b, 'line', 2, 0.17, K, aimAt(x, b.z) - q * 0.45, x, b.z + bossX(b).dz * 0.8, 0.15, q > 0 ? 'pawR' : 'pawL'); } },
  bombs: { t: 140, wind: 28, gap: 36, pose: 'throw', go(b, i, q) { const x = b.x + q * bossX(b).px; for (let j = 0; j < 1 + (b.ph > 0); j++) bossShot(b, 'mine', 9 + (L_() >> 1), rr(0.35, 0.6), 'mine', rr(-1, 1), x, b.z + 1, rr(75, 105), q > 0 ? 'pawR' : 'pawL'); } },
  toss: { t: 180, wind: 34, gap: 38, pose: 'toss', go(b) { dropOn(b, 1 + Math.round(packMore(players.length)) + (b.ph > 0)); } },
  roll: { t: 180, wind: 34, gap: 72, pose: 'shove', go(b) { const n = 2 + (L_() > 2) + (b.ph > 0), o = rr(-3, 3); for (let i = 0; i < n; i++) { const x = clamp((i - (n - 1) / 2) * 8.6 + o + rr(-1.5, 1.5), -CWF.x, CWF.x); catZone('lane', x, Math.abs(x - b.x) < 4.6 ? b.z + bossX(b).dz + 1 : CWF.top - 6, 0, 3.4, 58, 34, rollCode(bossX(b).lane)); } } },
  // ---------- claws and fists ----------
  swipe: { t: 160, wind: 26, gap: 46, pose: 'swipe', go(b, i, q, K) { const X = bossX(b).px; b.arm = q; for (let j = 0; j < 3; j++) bossShot(b, 'fan', 4 + (L_() > 4), 0.19 - j * 0.025, K, -q * 0.45 + aimAt(b.x, b.z) * 0.5, b.x + q * (X + j * 0.7), b.z + 3 - j, 1.0, q > 0 ? 'pawR' : 'pawL'); } },
  slam: { t: 170, wind: 44, gap: 64, pose: 'slam', go(b, i, q, K) { bossShot(b, 'ring', 14 + L_() + b.ph * 2, 0.135, K, b.n++ * 0.13, b.x, b.z + 1.5, 0); tell('boom', r1(b.x), r1(b.z + 3), 1.5); if (bossX(b).drop && b.ph) dropOn(b, 1 + (b.ph > 1)); } },
  stamp: { t: 180, wind: 38, gap: 56, pose: 'stamp', go(b) { const t = target(); catZone('spot', clamp(t.x, -CWF.x, CWF.x), clamp(t.z, CWF.top + 6, CWF.bot), 0, 4.2, 54, 10, fallCode('stamp')); if (b.ph) dropOn(b, 1); } },
  // ---------- out of its mouth, or whatever it has instead ----------
  spew: { t: 170, wind: 34, gap: 6, pose: 'breathe', go(b, i, q, K) { bossShot(b, 'fan', 1 + (L_() > 4), rr(0.13, 0.21), K, aimAt(b.x, b.z) * 0.4 + Math.sin(i * 0.21) * 0.85, b.x, b.z + bossX(b).dz, 0.3, 'mouth'); } },
  flare: { t: 175, wind: 40, gap: 6, pose: 'breathe', go(b, i, q, K) { if (i % 9 === 0) b.aim = aimAt(b.x, b.z); bossShot(b, 'fan', 2, rr(0.15, 0.2), K, (b.aim || 0) + Math.sin(i * 0.3) * 0.5, b.x + (bossX(b).fx || 0), b.z + bossX(b).dz, 0.24, bossX(b).kinds ? 'top' : 'mouth'); } },
  cough: { t: 220, wind: 56, gap: 66, pose: 'cough', go(b, i) { const n = 1 + (b.ph > 0) + (L_() > 4 || b.ph > 1), a = aimAt(b.x, b.z); for (let j = 0; j < n; j++) bossShot(b, 'mine', 10 + (L_() >> 1), rr(0.44, 0.6), 'hair', a + (j - (n - 1) / 2) * 0.55, b.x, b.z + 3, 62 + j * 8, 'mouth'); bossShot(b, 'fan', 5 + b.ph, 0.16, 'hair', a, b.x, b.z + 3, 1.1, 'mouth'); } },
  honk: { t: 160, wind: 32, gap: 42, pose: 'honk', go(b, i, q, K) { bossShot(b, 'fan', 8 + L_() + b.ph, 0.17, K, aimAt(b.x, b.z), b.x, b.z + bossX(b).dz, 1.9, 'mouth'); } },
  // ---------- throwing its weight about ----------
  spin: { t: 190, wind: 30, gap: 6.5, pose: 'spin', go(b, i, q, K) { b.n += 0.23; bossShot(b, 'ring', 2 + (L_() > 3) + (b.ph > 1), 0.15, K, b.n, b.x, b.z, 0); } },
  whirl: { t: 200, wind: 34, gap: 32, pose: 'spin', go(b, i, q, K) { bossShot(b, 'ring', 12 + L_(), 0.17, K, r01(), b.x, b.z, q * 0.011); } },
  ram: { t: 190, wind: 0, gap: 0, pose: 'ram', each(b, dt) {
    if (b.mt - dt < 1) { b.hold = 1; b.hx = clamp(target().x, -12, 12); b.dx = b.hx; } if (b.mt < 26) b.hx = b.dx; else if (b.mt - dt < 26) { b.hx = b.x; catZone('lane', b.x, CWF.top - 6, 0, 6.5, 50, 4); }
    if (b.mt > 78 && b.mt < 112) b.z += (6 - b.z) * 0.14 * dt; else if (b.mt >= 112) { if (b.mt - dt < 112) { bossShot(b, 'ring', 12 + L_(), 0.14, kindOf(b, 'ram'), r01(), b.x, b.z, 0); tell('boom', r1(b.x), r1(b.z), 1.6); } b.z += (bossBz(b.k) - b.z) * 0.05 * dt; } b.free = b.mt > 78; } },
  hop: { t: 210, wind: 0, gap: 0, pose: 'hop', each(b, dt) {      // up, over and down on top of somebody
    const at = n => b.mt >= n && b.mt - dt < n; if (b.mt - dt < 1) b.hold = 1; for (const [up, i] of [[24, 0], [112, 1]]) { if (at(up)) { const t = target(); b.jx = clamp(t.x, -11, 11); b.jz = i ? bossBz(b.k) : clamp(t.z - 1, CW_BZ + 3, 4); if (!i) b.jx = clamp(t.x, -11, 11); catZone('spot', b.jx, b.jz, 0, 4.6, 50, 6, 99); } if (b.mt > up + 4 && b.mt < up + 50) { b.x += (b.jx - b.x) * 0.1 * dt; b.z += (b.jz - b.z) * 0.1 * dt; b.hx = b.x; } if (at(up + 50)) { tell('boom', r1(b.x), r1(b.z), 1.8); bossShot(b, 'ring', 12 + L_() + b.ph * 2, 0.14, kindOf(b, 'hop'), r01(), b.x, b.z, 0); } } b.free = b.mt > 24 && b.mt < 168; } },
  // ---------- from above ----------
  drop: { t: 210, wind: 26, gap: 24, pose: 'drop', each(b) { b.hx = Math.sin(b.mt * 0.032 + (b.n || (b.n = pick([0.01, 3.14])))) * 11; }, go(b, i) { catZone('spot', clamp(b.x + rr(-1.5, 1.5), -CWF.x, CWF.x), rr(-4, 9), 0, 2.9, 52, 8, fallCode(bossX(b).drop)); if (i % 2 || b.ph) dropOn(b, 1); } },
  strafe: { t: 200, wind: 20, gap: 12, pose: 'strafe', each(b) { b.hx = Math.sin(b.mt * 0.034 + (b.n || (b.n = pick([0.01, 3.14])))) * 11; }, go(b, i, q, K) { bossShot(b, 'fan', 2 + (b.ph > 0), 0.16, K, 0, b.x + q * bossX(b).px * 0.6, b.z + bossX(b).dz, 0.5, q > 0 ? 'pawR' : 'pawL'); } },
  // ---------- lights ----------
  beams: { t: 190, wind: 60, gap: 40, pose: 'stare', each(b, dt) { if (b.mt - dt < 1) { b.hold = 1; for (const q of [-1, 1]) catZone('beam', b.x, b.z, q * 1.15, 1.6, 60, 105, -q * 0.0066, -1); } }, go(b, i, q, K) { bossShot(b, 'fan', 3, 0.15, K, 0, b.x, b.z + bossX(b).dz, 0.5, 'mouth'); } },
  turn: { t: 260, wind: 0, gap: 0, pose: 'turn', each(b, dt) { if (b.mt - dt < 1) { b.hold = 1; const v = (r01() < 0.5 ? -1 : 1) * 0.0085 * cwDiff().spd, o = r01() * 2; for (let i = 0; i < 3; i++) catZone('beam', b.x, b.z, o + i * 2.094, 1.4, 70, 165, v, -1); } b.hx = 0; } },
  // ---------- ones only one of them can do ----------
  // the galleon swings round until its cannons are pointing at you, fires them one after another, then swings right round and does the other side
  broadside: { t: 330, wind: 0, gap: 0, pose: 'broadside', each(b, dt) {
    if (b.mt - dt < 1) { b.hold = 1; b.arm = b.x > 2 ? 1 : b.x < -2 ? -1 : pick([-1, 1]); b.hx = 0; } const R = 0.75 + 0.25 * cwDiff().rate, w = 9 * R; if (Math.abs(b.mt - 200) < 40) b.hx = 0;
    for (const [t0, k] of [[64, 1], [64 + 42 * R, 1], [218, -1], [218 + 42 * R, -1]]) for (let i = 0; i < 4; i++) { const f = t0 + i * w; if (!(b.mt >= f && b.mt - dt < f)) continue; const s = b.arm * k, lz = -2.7 + i * 1.7, x = b.x - s * lz, z = b.z + 4.6; bossShot(b, 'fan', 3 + (b.ph > 0) + (L_() > 5), 0.185, 'yarn', clamp(aimAt(x, z) * 0.55, -0.7, 0.7), x, z, 0.55, 'g' + ((s > 0 ? 4 : 0) + i)); } } },
  jabs: { t: 180, wind: 26, gap: 17, pose: 'jabs', go(b, i, q, K) { const n = i % 4, s = n % 2 ? 1 : -1, x = b.x + s * 4.9; bossShot(b, 'line', 2 + (b.ph > 0), 0.22, K, aimAt(x, b.z), x, b.z + (n < 2 ? 2.5 : 4.5), 0.16, 't' + n); } },
  whisk: { t: 190, wind: 34, gap: 6.5, pose: 'whisk', go(b, i, q, K) { b.n += 0.27; bossShot(b, 'fan', 2 + (L_() > 3) + (b.ph > 1), 0.15, K, Math.sin(b.n) * 1.25, b.x, b.z + 4, 0.7, 'tip'); } },
  score: { t: 180, wind: 30, gap: 24, pose: 'score', go(b, i, q, K) { const n = i % 3, x = b.x + (n - 1) * 3; bossShot(b, 'fan', 3 + (L_() >> 2) + b.ph, 0.18, K, aimAt(x, b.z), x, b.z + 3, 0.6, 'j' + n); } },
  call: { t: 110, wind: 34, gap: 999, pose: 'call', go(b) { GROUPS.vee('kit', Math.round(5 * packMore(players.length))); if (L_() > 2) GROUPS.darts('dart', 2); } },
  // not picked like the others: it does this when somebody's got too close (see knocks.js)
  shoo: { t: 122, wind: 58, gap: 999, pose: 'shoo', each(b) { b.hx = b.x; } },
  last: { t: 1e9, wind: 90, gap: 95, pose: 'swipe', each(b) { b.hx = Math.sin(b.t * 0.01) * 4; }, go(b, i, q) { bossShot(b, 'ring', 12, 0.11, 'claw', b.n++ * 0.2, b.x, b.z, 0); } },
};
for (const k in ACTS) MOVES[k] = ACTS[k];
// which way it's facing, for the ones that turn. Host and friends both work it out from the clock, because it decides where the ship can be hit
function bossYaw(b) {
  if (b.mv === 'broadside' && !b.gone) { const t = b.mt, h = Math.PI / 2, s = -(b.arm || 1); return t < 52 ? s * h * bease(t / 52) : t < 156 ? s * h : t < 208 ? s * h * (1 + 2 * bease((t - 156) / 52)) : t < 288 ? s * h * 3 : s * h * (3 + bease(Math.min(1, (t - 288) / 42))); }
  return 0;
}
{ const b0 = bossSpots; bossSpots = b => { const y = bossYaw(b), L = b0(b); if (!y) return L; const c = Math.cos(y), s = Math.sin(y); return L.map(([x, z, r]) => [x * c + z * s, -x * s + z * c, r]); }; }

const SHOO = { quacks: 'whirl', mower: 'whirl', jetski: 'whirl', galleon: 'whirl', fork: 'whirl', gurney: 'whirl', mixer: 'whirl', heli: 'whirl', dustup: 'whirl', whiskers: 'whirl', catnip: 'blow', blimp: 'blow', gander: 'blow', nutking: 'blow', chef: 'blow' };
// ---------- the poses ----------
//   T: where every part should be. x y z yaw pitch roll sq: the body. a: [left arm, right arm], each [up and down, across]. hd: the head. jaw: how open its mouth is. k: how quickly it gets there
const armTo = (T, s, x, y = 0) => { T.a[s > 0 ? 1 : 0] = [x, -s * y]; };
const BPOSE = {
  throw(T, S, b) { const w = Math.min(24, S.gap * 0.72), n = sideOf(S.i + 1), q = sideOf(S.i); if (S.pre < w) { const e = bease(1 - S.pre / w); armTo(T, n, -2.35 * e, -0.35 * e); T.yaw = n * 0.32 * e; T.pitch = -0.16 * e; T.hd = -0.12 * e; } if (S.post < 11) { armTo(T, q, 0.5, 0.5); T.yaw = -q * 0.34; T.pitch = 0.22; T.jaw = 0.7; T.k = 0.6; } },
  toss(T, S) { if (S.pre < 26) { const e = bease(1 - S.pre / 26); for (const s of [-1, 1]) armTo(T, s, 0.75 * e, 0.25 * e); T.pitch = 0.26 * e; T.sq = 1 - 0.08 * e; } if (S.post < 14) { for (const s of [-1, 1]) armTo(T, s, -2.5, 0); T.pitch = -0.3; T.y = 0.5; T.hd = -0.4; T.jaw = 0.8; T.k = 0.6; T.up = 1; } },
  shove(T, S) { if (S.pre < 34) { const e = bease(1 - S.pre / 34); for (const s of [-1, 1]) armTo(T, s, -0.5 * e, -0.7 * e); T.z = -1.5 * e; T.pitch = -0.2 * e; } if (S.post < 18) { for (const s of [-1, 1]) armTo(T, s, 0.15, 0.45); T.z = 1.8; T.pitch = 0.3; T.jaw = 0.9; T.k = 0.5; } },
  swipe(T, S) { const n = sideOf(S.i + 1), q = sideOf(S.i); if (S.pre < 26) { const e = bease(1 - S.pre / 26); armTo(T, n, -0.75 * e, -1.25 * e); T.yaw = n * 0.5 * e; T.roll = -n * 0.1 * e; } if (S.post < 16) { armTo(T, q, 0.12, 1.35); T.yaw = -q * 0.62; T.pitch = 0.18; T.z = 1.2; T.jaw = 1; T.k = 0.55; } },
  slam(T, S) { if (S.pre < 40) { const e = bease(1 - S.pre / 40); for (const s of [-1, 1]) armTo(T, s, -2.75 * e, 0.1 * e); T.y = 0.9 * e; T.pitch = -0.28 * e; T.hd = -0.3 * e; T.jaw = 0.6 * e; } if (S.post < 18) { for (const s of [-1, 1]) armTo(T, s, 0.62, 0.35); T.pitch = 0.36; T.y = -0.3; T.sq = 0.88; T.jaw = 1; T.k = 0.7; } },
  stamp(T, S) { if (S.pre < 34) { const e = bease(1 - S.pre / 34); armTo(T, 1, -2.9 * e, 0); T.yaw = 0.25 * e; T.pitch = -0.2 * e; T.y = 0.5 * e; } if (S.post < 18) { armTo(T, 1, 0.5, 0.3); T.pitch = 0.4; T.y = -0.2; T.jaw = 0.7; T.k = 0.7; } },
  breathe(T, S, b, A) { if (S.i < 0) { const e = bease(clamp(b.mt / A.wind, 0, 1)); T.pitch = -0.3 * e; T.sq = 1 + 0.1 * e; T.hd = -0.35 * e; T.jaw = 0.35 * e; for (const s of [-1, 1]) armTo(T, s, -0.3 * e, -0.9 * e); } else if (S.pre < 900) { T.pitch = 0.2; T.yaw = Math.sin(S.i * 0.21) * 0.4; T.z = 0.6; T.jaw = 1; T.hd = 0.12; T.shake = 0.07; for (const s of [-1, 1]) armTo(T, s, 0.25, -0.7); T.k = 0.4; } },
  // hurk. hurk. hurk. HACK
  cough(T, S) { const w = Math.min(56, S.gap * 0.86); if (S.pre < w) { const u = 1 - S.pre / w; if (u < 0.78) { const h = Math.abs(Math.sin(u / 0.78 * Math.PI * 3)); T.pitch = 0.16 + 0.26 * h; T.hd = 0.2 + 0.36 * h; T.sq = 1 - 0.1 * h; T.y = -0.25 * h; T.jaw = 0.25 + 0.4 * h; T.z = -0.5; T.k = 0.5; } else { T.pitch = -0.4; T.hd = -0.4; T.sq = 1.1; T.jaw = 0.2; T.z = -1.2; T.k = 0.35; } for (const s of [-1, 1]) armTo(T, s, 0.35, 0.55); } if (S.post < 20) { T.pitch = 0.5; T.hd = -0.1; T.z = 2; T.jaw = 1.25; T.sq = 0.94; T.k = 0.7; for (const s of [-1, 1]) armTo(T, s, 0.5, -0.3); } },
  honk(T, S) { if (S.pre < 28) { const e = bease(1 - S.pre / 28); T.pitch = -0.36 * e; T.z = -1 * e; T.sq = 1 + 0.08 * e; } if (S.post < 16) { T.pitch = 0.42; T.z = 1.8; T.sq = 0.93; T.jaw = 1; T.shake = 0.12; T.k = 0.65; } },
  spin(T, S, b, A) { const t = b.mt; if (t < A.wind) { T.yaw = -0.5 * bease(t / A.wind); T.sq = 1 - 0.08 * (t / A.wind); } else { const u = (t - A.wind) / (A.t - A.wind); T.turn = Math.round(3 + (b.ph || 0)) * 6.2832 * u; T.k = 0.4; T.jaw = 0.6; for (const s of [-1, 1]) armTo(T, s, -0.1, -1.2); } },
  ram(T, S, b) { const t = b.mt; if (t < 78) { const e = bease(clamp((t - 10) / 40, 0, 1)); T.pitch = -0.2 * e; T.z = -1.6 * e; T.shake = 0.13 * e; T.jaw = 0.5 * e; for (const s of [-1, 1]) armTo(T, s, -0.5 * e, -0.4 * e); } else if (t < 116) { T.pitch = 0.2; T.jaw = 1; T.k = 0.5; for (const s of [-1, 1]) armTo(T, s, 0.1, 0.2); } else if (t < 136) { T.pitch = 0.34; T.sq = 0.92; T.shake = 0.1; } },
  hop(T, S, b) { for (const up of [24, 112]) { const t = b.mt - up; if (t > -20 && t < 4) { const e = bease(clamp((t + 20) / 20, 0, 1)); T.sq = 1 - 0.2 * e; T.pitch = 0.12 * e; for (const s of [-1, 1]) armTo(T, s, 0.5 * e, -0.3 * e); } else if (t >= 4 && t < 50) { const u = (t - 4) / 46; T.lift = Math.sin(u * Math.PI) * 9; T.sq = 1.1 - 0.12 * u; T.pitch = -0.25 + 0.45 * u; for (const s of [-1, 1]) armTo(T, s, -2.2, -0.5); T.jaw = 1; T.k = 0.5; } else if (t >= 50 && t < 66) { T.sq = 0.78; T.pitch = 0.2; T.k = 0.7; } } },
  drop(T, S) { const q = sideOf(S.i), n = sideOf(S.i + 1); if (S.pre < 16) { const e = bease(1 - S.pre / 16); armTo(T, n, -2.2 * e, -0.3 * e); T.roll = n * 0.12 * e; } if (S.post < 9) { armTo(T, q, 0.8, -0.2); T.roll = -q * 0.14; T.y = 0.4; T.k = 0.6; T.jaw = 0.5; } },
  strafe(T, S) { const q = sideOf(S.i); armTo(T, q, 0.1, 0.35); armTo(T, -q, -1.3, -0.1); T.pitch = 0.12; T.k = 0.5; T.jaw = 0.4; },
  stare(T, S, b) { const e = bease(clamp(b.mt / 58, 0, 1)); T.pitch = b.mt < 60 ? -0.16 * e : 0.14; T.hd = b.mt < 60 ? -0.2 * e : 0.16; T.shake = b.mt < 60 ? 0.1 * e : 0.05; for (const s of [-1, 1]) armTo(T, s, 0.3 * e, -0.6 * e); T.jaw = b.mt > 60 ? 0.6 : 0; if (S.post < 8) T.pitch = 0.24; },
  turn(T, S, b) { const e = bease(clamp(b.mt / 60, 0, 1)), z = danger.find(d => d.k === 'beam' && d.owner === -1); T.shake = b.mt < 70 ? 0.1 * e : 0.04; if (z) T.turn = z.a; for (const s of [-1, 1]) armTo(T, s, -0.4 * e, -1.1 * e); T.jaw = b.mt > 70 ? 0.8 : 0; T.k = 0.25; },
  broadside(T, S, b) { T.turn = bossYaw(b); T.lean = Math.cos(b.mt * 0.05) * 0.02; const t = b.mt, go = (t > 52 && t < 156) || (t > 208 && t < 288), q = Math.floor(t / 9) % 2 ? 1 : -1; if (go) { armTo(T, q, -2.3, 0); armTo(T, -q, 0.3, 0); T.jaw = 0.9; T.k = 0.5; } else { for (const s of [-1, 1]) armTo(T, s, -0.2, s * 0.5); } },
  jabs(T, S) { T.pitch = 0.1; T.jaw = 0.5; for (const s of [-1, 1]) armTo(T, s, -1.0 + Math.sin(S.post * 0.3) * 0.2, -0.4); T.tool = [S.i % 4, S.post]; },
  whisk(T, S, b, A) { const e = bease(clamp(b.mt / A.wind, 0, 1)); T.pitch = S.i < 0 ? -0.14 * e : 0.16; T.yaw = S.i < 0 ? 0 : Math.sin(b.mt * 0.13) * 0.28; T.shake = 0.06 * e; T.fast = 1; T.jaw = 0.6 * e; for (const s of [-1, 1]) armTo(T, s, -0.9 * e, 0.3 * e); },
  score(T, S) { T.bench = [S.i, S.post, S.pre]; },
  // winding up to clear a space: some whirl round, some come down with a thump, some take a huge breath and blow
  shoo(T, S, b) {
    const d = novaOf(-1), u = d ? d.t / d.warn : 2, e = bease(clamp(u / 0.8, 0, 1)), r = d && u >= 1 ? d.t - d.warn : b.mt > 70 ? b.mt - 60 : -1, how = SHOO[b.k] || 'thump'; if (r > 34) return;
    if (how === 'whirl') { if (r < 0) { T.yaw = -0.95 * e; T.sq = 1 - 0.16 * e; T.shake = 0.1 * e; for (const s of [-1, 1]) armTo(T, s, -0.2, 1.1 * e); } else { T.turn = 6.2832 * 2 * bease(clamp(r / 26, 0, 1)); T.k = 0.6; T.jaw = 1; T.y = 0.3; for (const s of [-1, 1]) armTo(T, s, -0.1, -1.4); } }
    else if (how === 'blow') { if (r < 0) { T.sq = 1 + 0.24 * e; T.pitch = -0.34 * e; T.hd = -0.4 * e; T.shake = 0.14 * e; T.jaw = 0.4 * e; for (const s of [-1, 1]) armTo(T, s, -0.4 * e, -1.1 * e); } else { T.pitch = 0.42; T.sq = 0.84; T.jaw = 1.3; T.k = 0.7; T.shake = 0.16; T.z = 1.2; for (const s of [-1, 1]) armTo(T, s, 0.3, -1); } }
    else if (r < 0) { const j = clamp((u - 0.5) / 0.5, 0, 1); T.sq = u < 0.5 ? 1 - 0.18 * bease(u / 0.5) : 1.08; T.lift = Math.sin(Math.min(1, j * 1.02) * Math.PI) * 5; T.jaw = 0.8 * e; T.k = 0.5; for (const s of [-1, 1]) armTo(T, s, -2.7 * e, -0.2); } else { T.sq = 0.76; T.pitch = 0.24; T.jaw = 1.1; T.k = 0.75; for (const s of [-1, 1]) armTo(T, s, 0.6, 0.6); }
  },
  call(T, S) { const e = bease(clamp(1 - S.pre / 34, 0, 1)), on = S.post < 60; if (S.i < 0) { T.hd = 0.3 * e; T.sq = 1 - 0.06 * e; } else if (on) { T.hd = -0.6; T.pitch = -0.2; T.jaw = 1.1; for (const s of [-1, 1]) armTo(T, s, -2.4 + Math.sin(S.post * 0.4 + s) * 0.25, -0.4); T.k = 0.5; } },
};
// roaring when it changes, slumped when it's worn out, and never quite still
function bossPose(m, b, dt) {
  const T = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 1, hd: 0, jaw: 0, k: 0.25, turn: 0, lift: 0, shake: 0, a: [null, null] }, A = MOVES[b.mv]; let S = { i: -1, pre: 999, post: 999, gap: 1 };
  if (!b.gone) { if (b.inv > 0) { T.pitch = -0.3; T.hd = -0.45; T.jaw = 1.2; T.shake = 0.16; T.y = 0.4; for (const s of [-1, 1]) armTo(T, s, -1.9, -0.8); T.k = 0.3; } else if (b.tired > 0) { const q = Math.sin(b.vis * 0.13); T.pitch = 0.24 + q * 0.03; T.hd = 0.42; T.jaw = 0.55 + q * 0.3; T.sq = 0.94 + q * 0.03; for (const s of [-1, 1]) armTo(T, s, 0.55, -0.1); T.k = 0.12; } else if (A && BPOSE[A.pose]) { S = bossBeat(b); BPOSE[A.pose](T, S, b, A); } }
  const P = m.P || (m.P = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 1, hd: 0, jaw: 0, a: [[0, 0], [0, 0]] }), q = 1 - Math.pow(1 - T.k, dt); for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'sq', 'hd', 'jaw']) P[k] += (T[k] - P[k]) * q; P.turn = T.turn; P.lift = T.lift; P.shake = T.shake; P.S = S; P.T = T;
  for (const i of [0, 1]) { const s = i ? 1 : -1, w = T.a[i] || [Math.sin(b.vis * 0.07 + i) * 0.12, s * Math.sin(b.vis * 0.05 + i * 2) * 0.18]; P.a[i][0] += (w[0] - P.a[i][0]) * q; P.a[i][1] += (w[1] - P.a[i][1]) * q; } return P;
}
// put a boss together with its pose. rig: how much of it the vehicle does; the cat riding it does the rest
function poseBoss(m, b, g, P, dt) {
  const r = bossX(b).rig, sh = P.shake * Math.min(1, dt); g.position.x += P.x + rr(-sh, sh); g.position.y += P.y * r + P.lift; g.position.z += P.z * (0.4 + 0.6 * r) + rr(-sh, sh); g.rotation.x += P.pitch * r; g.rotation.y += P.yaw * r + P.turn; g.rotation.z += P.roll * r + (P.T.lean || 0); g.scale.y *= 1 + (P.sq - 1) * r; g.scale.x *= 1 - (P.sq - 1) * 0.5 * r; g.scale.z *= 1 - (P.sq - 1) * 0.5 * r;
  const ride = 1 - r; if (m.root && ride > 0.05) { const h = m.root0 || (m.root0 = m.root.position.clone()); m.root.position.set(h.x, h.y + P.y * ride, h.z + P.z * ride * 0.3); m.root.rotation.set(P.pitch * ride, P.yaw * ride, P.roll * ride, 'YXZ'); }
  if (m.jaw) { const j = clamp(P.jaw, 0, 1.3); m.jaw.visible = j > 0.08; m.jaw.scale.set(0.8 + j * 0.35, Math.max(0.05, j * 1.15), 1); }
  if (m.tools && P.T.tool) m.tools.forEach((a, i) => { const on = P.T.tool[0] === i && P.T.tool[1] < 10; a.position.z = a.home.z + (on ? 1.6 * (1 - P.T.tool[1] / 10) : 0); }); else if (m.tools) m.tools.forEach(a => { a.position.z += (a.home.z - a.position.z) * 0.2; });
  if (m.guns) for (const [q, , s] of m.guns) { q.kick = Math.max(0, (q.kick || 0) - 0.07 * dt); q.position.x = q.home.x - s * q.kick * 0.9; q.position.y = q.home.y + Math.sin(Math.min(1, q.kick) * 3.14) * 0.12; }
  if (m.cargo) { const c = m.cargo, S = P.S; let y = 0, on = true; if (b.mv === 'toss' && !(b.inv > 0)) { if (S.pre < 26) y = bease(1 - S.pre / 26) * 3.6; if (S.post < 14) on = false; } c.visible = on; c.position.set(c.home.x, c.home.y + y, c.home.z); c.rotation.x = on ? -y * 0.05 : 0; }
  if (m.bench && P.T.bench) m.bench.forEach((c, j) => { const [i, post, pre] = P.T.bench; if (!c.arms) return; const mine = i >= 0 && i % 3 === j && post < 12, next = (i + 1) % 3 === j && pre < 20, a = c.arms[1]; a.rotation.x = mine ? 0.4 : next ? -2.3 * bease(1 - pre / 20) : a.rotation.x * 0.8; if (c.jaw) { c.jaw.visible = mine; c.jaw.scale.set(1, 1, 1); } });
}
// places things come out of, for the ones whose shape doesn't already have them
{ const AT = {
    quacks: { mouth: [0, 3.3, 5.6] }, catnip: { mouth: [0, 2.2, 4.2] }, mower: { mouth: [0, 0.7, 4.6] }, grill: { top: [0, 3.9, 1.2] }, jetski: { mouth: [0, 0.4, 5.2] }, chef: { top: [-4.6, 2.6, 5.6] }, blimp: { mouth: [0, 1.7, 6] },
    nutking: { mouth: [0, 4.6, 2.6], pawL: [-1.1, 3.0, 2.2], pawR: [1.1, 3.0, 2.2] }, gander: { mouth: [0, 7.9, 4.6], pawL: [-2.6, 4.4, 1.6], pawR: [2.6, 4.4, 1.6] }, dustup: { mouth: [0, 1.0, 3.6], pawL: [-1.4, 3, 2], pawR: [1.4, 3, 2] }, postmaster: { mouth: [0, 6.6, 1.8] },
  }, b = CWM.boss; CWM.boss = id => {
    const m = b(id); m.muz = m.muz || {}; for (const [n, p] of Object.entries(AT[id] || {})) { const e = new THREE.Object3D(); e.position.set(...p); m.g.add(e); m.muz[n] = e; }
    if (id === 'postmaster') m.arms.forEach((a, i) => { const e = new THREE.Object3D(); e.position.set((i ? 1 : -1) * 0.45, -0.75, 0.75); a.add(e); m.muz[i ? 'pawR' : 'pawL'] = e; }); return m; }; }
