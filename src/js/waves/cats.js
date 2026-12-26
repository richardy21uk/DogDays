// =====================================================================
// CAT WAVES 5. THE CATS: how they run and shoot, the bosses' moves, and how a wave unfolds. All of this runs on the host only
// =====================================================================
const k3 = v => Math.round(v * 1000) / 1000;
function catFire(pat, x, z, a, n, spd, kind, ex = 0) { tell('shot', pat, r1(x), r1(z), r2(a), n, k3(spd * cwDiff().spd * (1 + cw.wave * 0.022)), Math.max(0, ESH_KEYS.indexOf(kind)), k3(ex)); }
const cwRate = () => cwDiff().rate * CWB.rate * (cw.rough ? 0.82 : 1) / (WAVES[cw.m].fire || 1);
function catZone(k, x, z, a, w, warn, on, va = 0, owner = 0) { tell('zone', k, r1(x), r1(z), r2(a), r1(w), Math.round(warn / Math.min(1.1, cwDiff().spd)), on, Math.round(va * 1e4) / 1e4, owner); }
const lureOf = () => { const d = players.map(dogOf).find(c => c.decoy && cwUp(c)); return d ? d.decoy : null; }, target = () => { const l = lureOf(); if (l) return l; const c = cwLive(); return c.length ? pick(c).p : { x: 0, z: 6 }; }, aimAt = (x, z, t = target()) => Math.atan2(t.x - x, t.z - z);
const cwRough = () => (cw.rough ? 1.5 + 0.12 * Math.max(0, 6 - cw.wave) : 1);      // the harder way: gold helps most early on, when everybody's own weapons are still small
const foeHp = k => FOES[k].hp * 1.5 * (1 + cw.wave * CW_TOUGH[0]) * packHp(players.length) * cwDiff().hp * cwRough();
function spawnFoe(k, x, z, o = {}) { if (foes.length > 44) return null; const F = FOES[k], h = foeHp(k), f = { id: cw.id++, k, v: ri(3), x, z, vx: 0, vz: F.spd, hp: h, max: h, r: F.r, t: 0, x0: x, m: 'down', cd: rr(20, 90), fl: 0, st: 0, ph: rr(0, 6.28), ry: 0, open: true, ...o }; foes.push(f); return f; }

// ---------- everyday cats ----------
function stepFoes(dt) {
  const rate = cwRate() * (1 - cw.wave * 0.035);
  for (const f of foes.slice()) {
    if (f.dead) continue; f.fl = Math.max(0, f.fl - 0.16 * dt); if (f.dot > 0) f.dot -= dt; if (f.burn > 0) { f.burn -= dt; f.bt = (f.bt || 0) + dt; if (f.bt > 12) { f.bt = 0; hitFoe(f, (2.4 + cw.wave * 0.7) * (f.itchy || 1), f.burnBy); if (f.dead) continue; } }
    if (f.en) { stepWay(f, dt); continue; }
    if (f.st > 0) { f.st -= dt; f.z += 0.02 * dt; continue; } const s = (f.dot > 0 ? 0.6 : 1) * dt; f.t += s; f.cd -= s; const F = FOES[f.k]; if (f.z < CWF.top - 3 && (f.m === 'down' || f.m === 'ground' || f.m === 'own') && f.k !== 'bird' && f.k !== 'bike') f.z += 0.7 * s; else if (f.z > CWF.bot + 2) f.z += 0.25 * s;      // they hurry while nobody's looking
    if (stepBark(f, s)) { if (f.z > CW_GONE || f.z < -130) { f.dead = true; foes = foes.filter(q => q !== f); } continue; }
    if (f.m === 'dance') { const a = f.ph + f.t * 0.02; if (!f.still) { f.x = Math.cos(a) * 9; f.z = -8 + Math.sin(a) * 5; } continue; }
    if (f.m === 'zig') { f.x = clamp(Math.sin(f.t * 0.045) * 13 + Math.sin(f.t * 0.11) * 3, -15, 15); f.z = -9 + Math.sin(f.t * 0.021) * 9 - Math.max(0, f.t - 470) * 0.4; if (f.z < CW_FAR) { f.dead = true; foes = foes.filter(q => q !== f); } continue; }
    if (f.m === 'down') { f.z += F.spd * (f.sp || 1) * s; f.x = f.x0 + Math.sin(f.t * 0.035 + f.ph) * (f.amp || 0); }
    else if (f.m === 'swoop') {      // in from one side, down and round in a big curve, and out of the other
      const u = f.t / 190, zz = f.zz ?? -14, S = CW_SIDE, g = Math.sign(f.x0) || 1, dep = f.dep || 16, a = u * Math.PI; let h; if (u < 0) { f.x = g * (22 + (S - 22) * Math.min(1, -f.t / 70) ** 1.6); f.z = zz; h = -g * 1.571; } else if (u < 1) { f.x = g * 22 * Math.cos(a); f.z = zz + Math.sin(a) * dep; h = Math.atan2(-g * 22 * Math.sin(a), Math.cos(a) * dep); } else { f.x = -g * (22 + (f.t - 190) * 0.36 + (f.t - 190) ** 2 * 0.006); f.z = zz; h = -g * 1.571; if (Math.abs(f.x) > S) f.z = 99; } f.ry += wrapAngle(h - f.ry) * Math.min(1, 0.2 * s); }
    else if (f.m === 'hover') { if (f.t < f.stay) { f.z += (f.hz - f.z) * 0.03 * s; f.x = clamp(f.x0 + Math.sin(f.t * 0.012 + f.ph) * (f.amp ?? 4), -CWF.x, CWF.x); } else f.z += F.spd * 2.6 * s; }
    else if (f.m === 'ground') f.z += Math.max(0.05, cw.v) * s;
    else if (f.m === 'cross') { f.x += f.vx * (Math.abs(f.x) > CWF.x + 1 ? 6 * cwRush(f.x) : 1) * s; f.z += 0.035 * s; if (Math.abs(f.x) > CWF.x - 1 && Math.sign(f.x) === Math.sign(f.vx)) f.vx *= -1; if (f.t > 900) f.z += 0.1 * s; }
    else if (f.m === 'dart') { if (f.t < 46) f.z += (CWF.top + 3 - f.z) * 0.06 * s; else if (f.t < 92) { if (!f.lock) { f.lock = 1; f.ta = aimAt(f.x, f.z); catZone('beam', f.x, f.z, f.ta, 0.7, 46, 1, 0, f.id); } f.ry += wrapAngle(f.ta - f.ry) * 0.2 * s; } else { f.x += Math.sin(f.ta) * F.spd * cwDiff().spd * s; f.z += Math.cos(f.ta) * F.spd * cwDiff().spd * s; } }
    if (f.z > CW_GONE || Math.abs(f.x) > CW_SIDE + 6 || f.z < -130) { f.dead = true; foes = foes.filter(q => q !== f); continue; }
    if (f.k === 'umb') f.open = f.t % 200 < 120; if (f.z < CWF.top + 1 || f.z > 4 || Math.abs(f.x) > CWF.x + 1 || f.cd > 0) continue; const L = cw.wave;
    if (f.k === 'kit' && !f.cap && f.m !== 'dance' && L > 1 && f.v === 0 && !f.s) { f.cd = rr(130, 210) * rate; catFire('fan', f.x, f.z, aimAt(f.x, f.z), L > 5 ? 2 : 1, 0.16, 'yarn', 0.25); }      // some kittens bring a slingshot
    else if (F.shot === 'aim') { f.cd = rr(120, 190) * rate; catFire('fan', f.x, f.z, aimAt(f.x, f.z), L > 3 ? 3 : 1, 0.17, 'fish', 0.36); }
    else if (F.shot === 'fan') { f.cd = 110 * rate; catFire('fan', f.x, f.z + 1, aimAt(f.x, f.z), 3 + (L > 4 ? 2 : 0), 0.15, 'milk', 0.7); }
    else if (F.shot === 'mine') { f.cd = 130 * rate; catFire('mine', f.x, f.z, rr(-0.5, 0.5), 8 + (L >> 1), 0.2, 'mine', 95); }
    else if (F.shot === 'ring') { if (!f.open) { f.cd = 105 * rate; catFire('ring', f.x, f.z, r01(), 8 + L, 0.13, 'orb'); } else f.cd = 8; }
    else if (F.shot === 'beam') { f.cd = 190 * rate; catZone('beam', f.x, f.z, aimAt(f.x, f.z), 0.9, 58, 26, 0, f.id); }
    else if (F.shot === 'notes') { f.n = (f.n | 0) + 1; f.cd = f.n % 9 ? 8 : 105 * rate; catFire('fan', f.x, f.z + 1.5, Math.sin(f.n * 0.75) * 1.0 + aimAt(f.x, f.z) * 0.4, 1 + (L > 7), 0.16, f.n % 2 ? 'star' : 'orb', 0.4); }
    else if (F.shot === 'spray') { f.n = (f.n | 0) + 1; f.cd = f.n % 7 ? 9 : 120 * rate; catFire('fan', f.x, f.z + 1, Math.sin(f.n * 0.9) * 0.75, 2, 0.14, 'yarn', 0.5); }
  }
  if (cwBoss) stepBoss(dt);
}
// friends' screens glide between what the host sends
function easeFoes(dt) { const q = Math.min(1, 0.28 * dt); for (const f of foes) { f.t += dt; if (f.en) { const was = f.en.t; f.en.t += dt; wayFX(f, was); } f.fl = Math.max(0, f.fl - 0.16 * dt); const ox = f.x, oz = f.z; f.x += (f.tx - f.x) * q; f.z += (f.tz - f.z) * q; if (f.k === 'glide' || f.k === 'dart' || (BARK_KINDS.has(f.k) && f.k !== 'bike')) { const vx = f.x - ox, vz = f.z - oz; if (Math.hypot(vx, vz) > 0.03 * dt) f.ry += wrapAngle(Math.atan2(vx, vz) - f.ry) * 0.15 * dt; } } if (cwBoss) { const b = cwBoss; b.t += dt; b.fl = Math.max(0, b.fl - 0.1 * dt); if (b.tx !== undefined) { b.x += (b.tx - b.x) * q; b.z += (b.tz - b.z) * q; } } }

// ---------- groups that arrive together ----------
const GROUPS = {
  vee: (k, n) => { const x = rr(-8, 8); for (let i = 0; i < n; i++) spawnFoe(k, x + (i - (n - 1) / 2) * 2.4, CWF.top - 4 - Math.abs(i - (n - 1) / 2) * 1.8); },
  snake: (k, n) => { const x = rr(-8, 8), ph = rr(0, 6); for (let i = 0; i < n; i++) spawnFoe(k, x, CWF.top - 4 - i * 2.3, { amp: 5, ph: ph - i * 0.25 }); },
  rows: (k, n) => { const c = Math.ceil(n / 2); for (let i = 0; i < n; i++) spawnFoe(k, (i % c - (c - 1) / 2) * 4.6 + (i >= c ? 2.3 : 0), CWF.top - 4 - (i >= c ? 3 : 0)); },
  arc: (k, n) => { const s = r01() < 0.5 ? -1 : 1, d = rr(16, 27); for (let i = 0; i < n; i++) spawnFoe(k, s * 15, CWF.top - 6, { m: 'swoop', x0: s * 15, dep: d, t: -i * 17 }); },
  pincer: (k, n) => { for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1; spawnFoe(k, s * 13, CWF.top - 6, { m: 'swoop', x0: s * 13, dep: 20 + (i >> 1), t: -(i >> 1) * 20 }); } },
  darts: (k, n) => { for (let i = 0; i < n; i++) spawnFoe('dart', (i - (n - 1) / 2) * Math.min(6, 26 / n) + rr(-1, 1), CWF.top - 5, { m: 'dart', t: -i * 14 }); },
  sit: (k, n) => { for (let i = 0; i < n; i++) spawnFoe(k, (i - (n - 1) / 2) * Math.min(9, 26 / n) + rr(-2, 2), CWF.top - 5, { m: 'hover', hz: rr(-17, -10), stay: rr(480, 640), cd: 70 + i * 26 }); },
  boxes: (k, n) => { for (let i = 0; i < n; i++) spawnFoe('box', rr(-13, 13), CWF.top - 4 - i * 6, { m: 'ground' }); },
  cross: (k, n) => { for (let i = 0; i < n; i++) spawnFoe(k, (i % 2 ? 1 : -1) * (CWF.x + 3), CWF.top + 4 + i * 3, { m: 'cross', vx: (i % 2 ? -1 : 1) * 0.09 }); },
  slow: (k, n) => { for (let i = 0; i < n; i++) spawnFoe(k, rr(-11, 11), CWF.top - 4 - i * 5, { amp: 2 }); },
};
function sendGroup(u) {      // u: how far through the section, 0 to 1
  const W = WAVES[cw.m], more = packMore(players.length), F = r01() < 0.45 ? pick(BARKS[W.map]) : pick(W.foes), n = q => Math.max(1, Math.round(q * more * (1.2 + u * 0.4 + cw.wave * 0.04)));
  if (BARK_KINDS.has(F)) { sendBarks(F, n(2)); if (r01() < 0.5) GROUPS.vee('kit', n(3)); return; }
  if (F === 'kit') GROUPS[pick(['vee', 'snake', 'rows', 'vee'])]('kit', n(6)); else if (F === 'glide') GROUPS[pick(['arc', 'pincer'])]('glide', n(4)); else if (F === 'dart') GROUPS.darts('dart', n(3)); else if (F === 'box') GROUPS.boxes('box', n(2)); else if (F === 'vac') GROUPS.cross('vac', n(2)); else if (F === 'yarn') GROUPS.slow('yarn', 1); else if (F === 'bub') for (let i = 0; i < n(3); i++) spawnFoe('bub', rr(-11, 11), CWF.top - 4 - i * 2, { amp: 4 }); else if (F === 'stack') GROUPS.rows('stack', n(2)); else if (F === 'trojan' || F === 'piano') GROUPS.slow(F, 1); else if (F === 'fat') { GROUPS.sit('fat', n(1)); GROUPS.vee('kit', n(3)); } else GROUPS.sit(F, n(2));
  if (r01() < 0.3 + u * 0.35 + cw.wave * 0.04) nextWay(), GROUPS[pick(['vee', 'snake', 'rows'])]('kit', n(4));
}

// ---------- bosses ----------
const bossSpots = b => BOSSES[b.k].r;
const bossDist = (x, z) => { const b = cwBoss; if (!b || b.gone) return 999; let m = 999; for (const [dx, dz, r] of bossSpots(b)) m = Math.min(m, Math.hypot(b.x + dx - x, b.z + dz - z) - r); return Math.max(0, m); };
const bossTouch = (x, z, r) => { const b = cwBoss; if (!b || b.gone) return false; for (const [dx, dz, R] of bossSpots(b)) if ((b.x + dx - x) ** 2 + (b.z + dz - z) ** 2 < (R + r) ** 2) return true; return false; };
const FIREPOWER = { mid: 540, end: 560 };      // what four dogs manage in a second on wave 1, found by playing it out with bots
function bossEnter(k, end) { const B = BOSSES[k], n = players.length, hp = B.hp * FIREPOWER[end ? 'end' : 'mid'] * (1 + cw.wave * CW_TOUGH[1]) * packHp(n) * cwDiff().hp * (cw.rough ? cwRough() * 0.88 : 1); cwBoss = { k, end, x: 0, z: end ? CW_BZ : CW_FAR, hp, max: hp, ph: 0, t: 0, fl: 0, mv: 'enter', mt: 0, last: '', rest: 0, inv: 0, hx: 0, st: 0, n: 0 }; tell('boss', BOSS_KEYS.indexOf(k), end ? 1 : 0); }
function hitBoss(d, c) { const b = cwBoss; if (!b || b.gone || b.inv > 0 || b.mv === 'enter' || !airHost()) return; d *= c ? power(c) : 1; if (c && r01() < 0.12 * perk(c, 'crit')) d *= 2; b.hp -= d; if (b.fl < 0.15) b.fl = 1; credit(c, d); cw.comboT = Math.max(cw.comboT, 90); const P = BOSSES[b.k].phases.length; if (b.hp <= 0) return bossFall(); if (b.hp < b.max * (1 - (b.ph + 1) / P)) { b.ph++; b.inv = 100; b.mv = 'rest'; b.mt = 0; b.rest = 80; tell('wipeShots', 0, 0, 99); tell('phase', r1(b.x), r1(b.z)); dropLoot(b.x - 3, b.z + 3, b.end ? 'power' : cwTreat()); if (b.end) dropLoot(b.x + 3, b.z + 3, r01() < 0.4 ? 'crate' : cwTreat()); if (b.ph === P - 1) tell('tip', `😾 ${BOSSES[b.k].name} is furious!`); } }
function bossFall() { const b = cwBoss; b.gone = true; b.hp = 0; b.mt = 0; cw.score += (b.end ? 2000 : 800) * (cw.wave + 1); tell('wipeShots', 0, 0, 99); for (const f of foes.slice()) killFoe(f, null); tell('bossDown', r1(b.x), r1(b.z), b.ret ? 2 : b.end ? 1 : 0); players.map(dogOf).forEach(c => { if (c.out || c.down > 0) getUp(c, c.max * 0.7); else c.hp = Math.min(c.max, c.hp + 20); c.score += 250; }); if (!b.end) for (const [dx, k] of [[-6, 'power'], [0, 'crate'], [6, 'heal']]) dropLoot(b.x + dx, b.z + 2, k); }
const every = (b, n, dt) => Math.floor(b.mt / n) !== Math.floor((b.mt - dt) / n);
const L_ = () => cw.wave, bossRate = b => cwDiff().rate * (0.76 - Math.max(0, players.length - 4) * 0.03) * (1 - L_() * 0.02) * (b.ph ? 0.9 : 1);
// each move: how long it takes, and what happens every step. b.mt counts up, b.n is free for the move to use
const MOVES = {
  fan: [130, (b, s, dt) => { if (every(b, 30 * bossRate(b), dt)) catFire('fan', b.x, b.z + 2, aimAt(b.x, b.z), 5 + (L_() >> 1) + b.ph, 0.17, s, 0.95); }],
  ring: [130, (b, s, dt) => { if (every(b, 36 * bossRate(b), dt)) catFire('ring', b.x, b.z, b.n++ * 0.13, 15 + L_() + b.ph * 2, 0.135, s); }],
  spiral: [190, (b, s, dt) => { if (every(b, 6 * bossRate(b), dt)) { b.n += 0.23; catFire('ring', b.x, b.z, b.n, 2 + (L_() > 3) + (b.ph > 1), 0.15, s); } }],
  spray: [130, (b, s, dt) => { if (every(b, 6 * bossRate(b), dt)) catFire('fan', b.x + rr(-1.5, 1.5), b.z + 2, rr(-0.95, 0.95), 1 + (L_() > 4), rr(0.12, 0.22), s, 0.3); }],
  rain: [170, (b, s, dt) => { if (every(b, 9 * bossRate(b), dt)) catFire('line', rr(-CWF.x, CWF.x), CWF.top - 15, rr(-0.08, 0.08), 2, rr(0.15, 0.2), s, 0.2); }],
  mines: [120, (b, s, dt) => { if (every(b, 34 * bossRate(b), dt)) for (let i = 0; i < 1 + (b.ph > 0); i++) catFire('mine', b.x, b.z + 1, rr(-1.0, 1.0), 9 + (L_() >> 1), rr(0.35, 0.6), 'mine', rr(75, 105)); }],
  wall: [170, (b, s, dt) => { if (every(b, 66 * bossRate(b), dt)) catFire('wall', rr(-11, 11), CWF.top - 15, 0, 1, 0.14, s, 2.0); }],
  flower: [210, (b, s, dt) => { if (every(b, 11 * bossRate(b), dt)) { b.n++; catFire('ring', b.x, b.z, b.n * 0.19, 4 + (L_() > 5), 0.14, s, 0.006); catFire('ring', b.x, b.z, -b.n * 0.19, 4 + (L_() > 5), 0.14, 'orb', -0.006); } }],
  curl: [160, (b, s, dt) => { if (every(b, 30 * bossRate(b), dt)) catFire('ring', b.x, b.z, r01(), 13 + L_(), 0.17, s, (b.n++ % 2 ? 1 : -1) * 0.011); }],
  lanes: [160, (b, s, dt) => { if (every(b, 74 * bossRate(b), dt)) { const n = 2 + (L_() > 2) + (b.ph > 0), o = rr(-3, 3); for (let i = 0; i < n; i++) catZone('lane', clamp((i - (n - 1) / 2) * 8.6 + o + rr(-1.5, 1.5), -CWF.x, CWF.x), CWF.top - 6, 0, 3.4, 58, 30); } }],
  beams: [190, (b, s, dt) => { if (b.mt - dt < 1) { b.hold = 1; for (const q of [-1, 1]) catZone('beam', b.x, b.z, q * 1.15, 1.6, 60, 105, -q * 0.0066, -1); } if (every(b, 40 * bossRate(b), dt) && b.mt > 60) catFire('fan', b.x, b.z + 2, 0, 3, 0.15, s, 0.5); }],
  turn: [260, (b, s, dt) => { if (b.mt - dt < 1) { b.hold = 1; const v = (r01() < 0.5 ? -1 : 1) * 0.0085 * cwDiff().spd, o = r01() * 2; for (let i = 0; i < 3; i++) catZone('beam', b.x, b.z, o + i * 2.094, 1.4, 70, 165, v, -1); } b.hx = 0; }],
  spots: [170, (b, s, dt) => { if (every(b, 34 * bossRate(b), dt)) for (let i = 0; i < 1 + Math.round(packMore(players.length)) + (b.ph > 0); i++) { const t = target(); catZone('spot', clamp(t.x + rr(-2.5, 2.5), -CWF.x, CWF.x), clamp(t.z + rr(-2.5, 2.5), CWF.top + 6, CWF.bot), 0, 3.1, 56, 8); } }],
  swipe: [150, (b, s, dt) => { if (every(b, 46 * bossRate(b), dt)) { const q = b.n++ % 2 ? 1 : -1; b.arm = q; for (let i = 0; i < 3; i++) catFire('fan', b.x + q * (4 + i), b.z + 2 - i, -q * 0.45 + aimAt(b.x, b.z) * 0.5, 4 + (L_() > 4), 0.19 - i * 0.025, 'claw', 1.0); } }],
  volley: [170, (b, s, dt) => { if (every(b, 24 * bossRate(b), dt)) { const q = b.n++ % 2 ? 1 : -1, x = b.x + q * 4; catFire('line', x, b.z + 1, aimAt(x, b.z), 3 + (b.ph > 0), 0.21, s, 0.13); if (L_() > 3) catFire('line', b.x - q * 4, b.z + 1, q * 0.5, 2, 0.17, s, 0.15); } }],
  sweep: [200, (b, s, dt) => { b.hx = Math.sin(b.mt * 0.034 + (b.n || (b.n = pick([0.01, 3.14])))) * 11; if (every(b, 12 * bossRate(b), dt)) catFire('fan', b.x, b.z + 2, 0, 2 + (b.ph > 0), 0.16, s, 0.5); }],
  dive: [190, (b, s, dt) => { if (b.mt - dt < 1) { b.hold = 1; b.hx = clamp(target().x, -12, 12); b.dx = b.hx; } if (b.mt < 26) b.hx = b.dx; else if (b.mt - dt < 26) { b.hx = b.x; catZone('lane', b.x, CWF.top - 6, 0, 6.5, 50, 4); } if (b.mt > 78 && b.mt < 112) b.z += (6 - b.z) * 0.14 * dt; else if (b.mt >= 112) { if (b.mt - dt < 112) { catFire('ring', b.x, b.z, r01(), 12 + L_(), 0.14, s); tell('boom', r1(b.x), r1(b.z), 1.6); } b.z += (CW_BZ - b.z) * 0.05 * dt; } b.free = b.mt > 78; }],
  help: [100, (b, s, dt) => { if (b.mt - dt < 1) { GROUPS.vee('kit', Math.round(5 * packMore(players.length))); if (L_() > 2) GROUPS.darts('dart', 2); } }],
};
function stepBoss(dt) {
  const b = cwBoss; b.t += dt; b.fl = Math.max(0, b.fl - 0.1 * dt); if (b.inv > 0) b.inv -= dt; if (b.gone) { b.mt += dt; b.z += 0.02 * dt; if (b.mt > 150) cwBoss = null; return; } if (b.st > 0) { b.st -= dt; return; } b.mt += dt; const hz = CW_BZ + Math.sin(b.t * 0.02) * 0.8;
  if (b.mv === 'enter') { b.z += (hz - b.z) * 0.035 * dt; if (b.mt > 170) { b.mv = 'rest'; b.mt = 0; b.rest = 20; } return; }
  b.x += clamp((b.hx - b.x) * 0.045, -0.24, 0.24) * dt; if (!b.free) b.z += (hz - b.z) * 0.05 * dt;
  if (b.mv === 'rest') { if (b.mt > b.rest * cwDiff().rate) { const P = BOSSES[b.k].phases, l = P[Math.min(b.ph, P.length - 1)]; let m; do m = pick(l); while (m === b.last && l.length > 1); b.last = b.mv = m; tell('bmove', MOVE_KEYS.indexOf(m)); b.mt = 0; b.n = 0; b.hold = b.free = 0; b.arm = 0; } return; }
  const M = MOVES[b.mv]; M[1](b, BOSSES[b.k].shot, dt); if (b.mt > M[0]) { b.mv = 'rest'; b.mt = 0; b.free = 0; b.arm = 0; b.rest = rr(26, 48); b.hx = rr(-9, 9); if (r01() < 0.18) dropLoot(rr(-10, 10), 0, cwTreat(), true); }
}

// ---------- how a wave unfolds ----------
//   intro -> fly1 -> mid (halfway boss) -> fly2 -> near (everybody runs into the real arena) -> end (end boss) -> clear -> pick (an upgrade) -> the next wave
const FLY = [52 * 60, 50 * 60];
function setPhase(p) { cw.phase = p; cw.t = 0; cw.beat = 0; }
function stepWave(dt) {
  cw.t += dt; if (cw.comboT > 0) cw.comboT -= dt; else if (cw.combo > 0) cw.combo = Math.max(0, cw.combo - 0.4 * dt); const P = cw.phase, want = (P === 'intro' ? 0.19 : P === 'near' ? 0.2 : P === 'mid' ? 0.13 : 0.11) * CW_PACE.run;
  if (cw.dock || P === 'clear' || P === 'pick' || P === 'over') cw.v = 0; else cw.v += (want - cw.v) * 0.03 * dt; cw.S += cw.v * dt;
  if (P === 'intro') { if (netRole === 'host' && cw.t < 5 && !gateOpen(dt)) { cw.t = 0; return; } if (cw.t > 170) { setPhase('fly1'); cw.moN = 0; cwBanner(...TWISTS[waveMap(cw.m)]); } }
  else if (P === 'fly1' || P === 'fly2') {
    const T = FLY[P === 'fly1' ? 0 : 1], u = cw.t / T; cw.beat -= dt; if (cw.t < T - 200 && stepMoment(dt, u)) cw.beat = Math.max(cw.beat, 80); else if (cw.t >= T - 200) endMoment(); if (cw.t < T && cw.beat <= 0) { sendGroup(u + (P === 'fly2' ? 0.25 : 0)); cw.beat = (CWB.beat - cw.wave * 1.7 - u * 11) * Math.sqrt(cwDiff().rate); if (foes.length > 20) cw.beat += 50; } cw.drop -= dt; if (cw.drop <= 0 && cw.t < T) { cw.drop = CWG.drop; cw.nd = (cw.nd | 0) + 1; dropLoot(rr(-10, 10), 0, ['crate', 'power', 'leash', 'heal', 'crate', 'power', 'pup', 'bomb', 'heal'][cw.nd % 9], true); }
    if (cw.t > T && (!foes.length || cw.t > T + 420)) { endMoment(); if (P === 'fly1') { setPhase('mid'); bossEnter(cw.midK || WAVES[cw.m].mid, false); } else { setPhase('near'); tell('tip', '📍 Coming up on ' + THEMES[waveMap(cw.m)].name.replace(/^\S+\s/, '')); } }
  }
  else if (P === 'mid') { if (!cwBoss) { setPhase('fly2'); cw.moN = 0; cw.beat = 100; } }
  else if (P === 'near') { if (cw.t > 48 && !cw.dock) { cw.dock = 1; things = []; cw.thS = 0; cw.q = []; foes = []; eshots = []; pshots = []; loot = []; danger = []; } if (cw.t > 125) { setPhase('end'); bossEnter(WAVES[cw.m].end, true); if (inFinale()) finStart(); } }
  else if (P === 'end') { stepFin(dt); if (!cwBoss && !(cw.fin && cw.fin.st < 5)) cwClear(); }
  else if (P === 'clear') { if (cw.t > 260) { if (cwOnRoad() || cw.wave >= WAVES.length - 1) { cw.won = true; endMatch(); } else cwOffer(); } }
  else if (P === 'pick') { const wait = players.filter(p => !p.isBot && (dogOf(p).pick < 0 || forkOpen(dogOf(p)))); if ((!wait.length && cw.t > 50) || cw.t > 1500) cwTake(); }
  else if (P === 'over') { if (cw.t > 170) endMatch(); }
}
const cwOnRoad = () => onRoad() && ROAD[road.at].mode === 'waves';
// spare lives, up to as many as this difficulty lets you carry
const cwLife = n => { cw.lives = Math.max(cw.lives, Math.min(cwDiff().lives[1], cw.lives + n)); };
function cwClear() { endMoment(); cw.q = []; setPhase('clear'); tell('wipeShots', 0, 0, 99); cwLife(cwDiff().lives[2]); const bonus = 1000 * (cw.wave + 1); cw.score += bonus; const n = players.length, S = cw.wst || {}, D = players.map(dogOf), hits = (D.reduce((a, c) => a + c.hits, 0) - (S.hits || 0)) / n, downs = players.reduce((a, p) => a + p.st.deaths, 0) - (S.downs || 0), mark = 100 - hits * 4 - downs * 9 + Math.min(4, (cw.fuses | 0) - (S.fuses || 0)) * 4, rank = mark >= 92 ? 0 : mark >= 76 ? 1 : mark >= 55 ? 2 : 3; players.map(dogOf).forEach(c => { if (c.down > 0 || c.out) getUp(c, c.max); c.hp = c.max; c.inv = 400; }); cw.score += [2000, 1200, 600, 0][rank]; tell('cleared', cw.wave, rank, (cw.fuses | 0) - (S.fuses || 0), Object.entries(cw.seen || {}).filter(([k]) => BARK_ICON[k]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ':' + v).join(','), cw.wst && cw.wst.best | 0); }
function cwLose() { if (cw.phase === 'over') return; setPhase('over'); tell('wipeShots', 0, 0, 99); showCenter('🙀', 'The cats got everyone!', 170); }
function rollOffer(c) { const l = shuffle(PERK_KEYS.filter(k => perk(c, k) < PERK_MAX && !(k === 'dare' && c.p.isBot))).slice(0, 3); return l.map(k => PERK_KEYS.indexOf(k)); }
// the third card is the same for everybody. If at least half the pack takes it, the whole pack gets it
function cwOffer() { setPhase('pick'); const open = PERK_KEYS.filter(k => k !== 'dare' && players.every(p => perk(dogOf(p), k) < PERK_MAX)), all = open.length ? PERK_KEYS.indexOf(pick(open)) : -1; cw.offers = players.map(p => { const l = rollOffer(dogOf(p)); if (all >= 0) return [...l.filter(k => k !== all).slice(0, 2), all]; return l; }); cw.shared = all; const solo = players.every(p => p.isBot); players.forEach(p => { const c = dogOf(p); c.pick = p.isBot ? (solo ? ri(3) : -1) : -1; c.botPick = r01() < 0.5 ? 2 : ri(2); }); tell('offer', cw.offers); makeFork(); }
function cwTake() { const ppl = players.filter(p => !p.isBot), lead = ppl.filter(p => dogOf(p).pick === 2).length * 2 >= ppl.length && ppl.length; players.forEach(p => { const c = dogOf(p); if (p.isBot && c.pick < 0) c.pick = lead ? 2 : c.botPick; }); const got = cw.shared >= 0 && players.filter(p => dogOf(p).pick === 2).length * 2 >= players.length, give = (c, k) => { if (perk(c, k) >= PERK_MAX) return; c.perks[k] = perk(c, k) + 1; if (k === 'fur') { c.max += 25; c.hp = c.max; } if (k === 'bag') { c.bag++; c.bombs++; } }; if (got) { players.forEach(p => { if (dogOf(p).pick !== 2) give(dogOf(p), PERK_KEYS[cw.shared]); }); tell('packed', cw.shared); } players.forEach((p, i) => { const c = dogOf(p), k = PERK_KEYS[cw.offers[i][c.pick >= 0 ? c.pick : 0]]; if (k) give(c, k); }); cw.offers = null; takeFork(); cwWave(cw.wave + 1); }

