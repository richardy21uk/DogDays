// =====================================================================
// CAT WAVES 5g. PACING, CAPTAINS, CLOSE CALLS AND TIRED BOSSES
//     Pacing: there's always somebody to bark at. If the track is about to empty, the next lot set off early.
//     Captains: one crowned cat in each stretch. Everyone near a captain is quicker, and falls about in a daze once the captain's beaten.
//     Close calls: a shot that only just misses you charges your power bar.
//     Tired bosses: after its biggest moves a boss has to get its breath back, and everything hurts it more.
// =====================================================================
const LIGHT = new Set(['kit', 'bird', 'squirrel', 'bub']), heft = f => (f.dead || f.k === 'mouse' || f.m === 'dance' ? 0 : LIGHT.has(f.k) && !f.s && !f.cap ? 0.6 : F_HEAVY.has(f.k) || f.s || f.cap ? 1.7 : 1);
let paceT = 0;
// host: how many cats there ought to be right now. Beginners get fewer, bigger packs and later waves get more
const cwWant = u => (cw.lk === 2 ? 1.2 : CWB.want[0] + u * CWB.want[1] + cw.wave * CWB.want[2]) * (cwLevel() === 'hard' ? 1.2 : 1) * (cw.rough ? 1.3 : 1) * (WAVES[cw.m].busy || 1) * packMore(players.length) / Math.sqrt(Math.max(0.6, cwDiff().rate));
function keepBusy(dt) {
  if (cw.phase !== 'fly1' && cw.phase !== 'fly2') return; const T = flyLen(cw.phase === 'fly1' ? 0 : 1), u = cw.t / T; if (paceT > 0) paceT -= dt; if (cw.t < 8 || cw.t > T - 90) return;
  if (cw.capN === 0 && cw.wave > 0 && !cw.lk && !cw.mo && u > cw.capAt) { cw.capN = 1; sendCaptain(); if (cwLevel() === 'hard' && cw.wave > 2) sendCaptain(); }
  if (paceT > 0 || foes.reduce((a, f) => a + heft(f) * (f.en || f.z < CWF.top ? 0.55 : 1), 0) >= cwWant(u)) return;      // the ones still on their way only half count, so there's no gap while you wait for them
  paceT = 48; if (!cw.mo) { cw.beat = 0; return; }
  const k = pick(WAVES[cw.m].foes.filter(q => q === 'kit' || q === 'glide' || q === 'dart')) || 'kit', n = Math.max(2, Math.round(3.4 * packMore(players.length))); if (k === 'glide') GROUPS[pick(['arc', 'pincer'])]('glide', n); else if (k === 'dart') GROUPS.darts('dart', Math.max(1, n - 1)); else GROUPS[pick(['vee', 'snake', 'rows'])]('kit', n + 1);
}
{ const b = setPhase; setPhase = function (p) { b(p); if (p === 'fly1' || p === 'fly2') { cw.capN = 0; cw.capAt = rr(0.42, 0.62); } }; }
{ const b = stepWave; stepWave = function (dt) { b(dt); keepBusy(dt); stepCaptains(dt); }; }

// ---------- captains ----------
const CAPTAINS = ['Captain Mittens', 'Major Tom', 'Sergeant Socks', 'Colonel Claws', 'General Nuisance', 'Corporal Catnap', 'Admiral Fluff', 'Lieutenant Litterbox', 'Brigadier Biscuit', 'Commander Scratch', 'Marshal Meowington', 'Chief Hairball'], capName = f => CAPTAINS[f.id % CAPTAINS.length], CAP_R = 9.5;
function sendCaptain() { const f = spawnFoe('kit', rr(-7, 7), CWF.top - 4, { m: 'hover', hz: rr(-8, -5), stay: 1000, amp: 5, cap: 1 }); if (!f) { cw.capN = 0; return; } f.hp = f.max = foeHp('fat') * 1.55; f.r = 1.8; f.cd = 1e9; f.cc = 70; f.cn = 0; tell('capIn', f.id); for (let i = 0; i < 3; i++) spawnFoe('kit', clamp(f.x0 + (i - 1) * 4, -13, 13), CWF.top - 5, { m: 'hover', hz: f.hz + 3, stay: 700, amp: 5 }); }
function stepCaptains(dt) {
  for (const f of foes) {
    if (!f.cap || f.en || f.dead) continue; for (const q of foes) if (q !== f && !q.en && !(q.st > 0) && Math.hypot(q.x - f.x, q.z - f.z) < CAP_R) { q.cd -= 0.4 * dt; if (q.m === 'down') q.z += FOES[q.k].spd * 0.3 * dt; }
    if (f.st > 0 || f.z < CWF.top + 1 || f.z > 4 || (f.cc -= dt) > 0) continue; f.cn = (f.cn | 0) + 1; f.cc = 105 * cwDiff().rate; if (f.cn % 4 === 0) { for (const s of [-1, 1]) spawnFoe('kit', clamp(f.x + s * 5, -13, 13), CWF.top - 4); tell('capCall', r1(f.x), r1(f.z)); } else if (f.cn % 2) catFire('fan', f.x, f.z + 1.4, aimAt(f.x, f.z), 5 + (cw.wave > 4 ? 2 : 0), 0.16, 'claw', 0.95); else catFire('ring', f.x, f.z, r01(), 10 + cw.wave, 0.13, 'star');
  }
}
{ const b = killFoe; killFoe = function (f, c) {
  if (f.dead) return; b(f, c); if (cw.wst) cw.wst.best = Math.max(cw.wst.best | 0, Math.floor(cw.combo)); if (!f.cap) return; const pts = 250 * cwMult(); cw.score += pts; if (c) c.score += pts; for (const q of foes) if (!q.en && Math.hypot(q.x - f.x, q.z - f.z) < 14) q.st = Math.max(q.st, 170); tell('wipeShots', r1(f.x), r1(f.z), 10); dropLoot(f.x - 2, f.z, 'power'); dropLoot(f.x + 2, f.z, cwTreat()); tell('capDown', r1(f.x), r1(f.z), f.id, pts); }; }
Object.assign(CWE, {
  capIn(id) { cwTwist('👑 ' + CAPTAINS[(id | 0) % CAPTAINS.length], 'Beat the captain and the others fall apart'); catSnd('vb_toff', 0, 0.8, 1.25, 1); },
  capCall(x, z) { ringFX(x, z, 0xffd54f, 8, 30); catSnd('mv_call', x, 0.7, 1.2, 1); cwPop(x, z, 'Reinforcements!', 'warn'); },
  capDown(x, z, id, pts) { cw.slowT = Math.max(cw.slowT || 0, 22); boomFX(x, z, 2.2, 0xffd54f); ringFX(x, z, 0xffd54f, 14, 40); addShake(0.5); cwSnd('boom', x, 0.8, 0.95); catSnd('vb_hurt', x, 0.9, 1.2, 1); fxLocal('fanfare'); vBits(VX.CHIP, 14, x, 1.6, z, { v0: 0.06, v1: 0.2, u0: 0.1, u1: 0.26, g: 0.01, c: [0xffd54f, 0xfff0b0, 0xe0a020], s: 0.34, life: 60, vr: 0.4 }); cwPop(x, z, `Captain down! +${Math.round(pts)}`, 'big'); },
});

// ---------- close calls. Each browser spots its own, the same way it decides whether you've been hit ----------
const NEAR_MISS = 0.8;
function closeCall(c, b) {
  c.gr = (c.gr | 0) + 1; if (airHost()) gotClose(c, 1); else c.n.g = (c.n.g | 0) + 1; if (c.p !== localDog()) return; const t = cw.time; c.grN = t - (c.grT ?? -999) < 80 && t >= c.grT ? (c.grN | 0) + 1 : 1; c.grT = t;
  VX.put(VX.STREAK, (b.x + c.p.x) / 2, CWF.y, (b.z + c.p.z) / 2, { m: VX.mode.streak, vx: b.vx * 0.6, vz: b.vz * 0.6, s: 0.3, e: 0.05, st: 2.2, life: 12, c: 0xbff6ff, glow: 1.8, floor: false }); if (c.grN < 9) cwSnd('cc_ping', c.p.x, 0.4, 0.92 + Math.min(10, c.grN) * 0.07); if (c.grN === 3 || c.grN === 8 || c.grN === 16) cwPop(c.p.x, c.p.z - 2, c.grN === 3 ? 'Close!' : c.grN === 8 ? 'Very close!' : 'Untouchable!', 'close');
}
function gotClose(c, n) { c.gc = (c.gc | 0) + n; const d = perk(c, 'dare'); if (cw.lk !== 2) c.pow = Math.min(100, c.pow + n * 2 * (1 + d)); if (d) c.hp = Math.min(c.max, c.hp + 0.5 * d * n); const pts = 2 * n * cwMult(); cw.score += pts; c.score += pts; }
WREC.cc_ping = [0.16, 0.24, 2, l => { l.sw(0, 0.1, 1500, 2300, 0.7, { k: 34 }); l.kn(0, [[2650, 0.05, 0.4], [5300, 0.02, 0.2]], 0.5); }];

// ---------- worn out: your chance ----------
const TIRING = new Set(['ram', 'turn', 'hop', 'beams', 'spin', 'whirl', 'swipe', 'broadside', 'cough', 'whisk']), TIRED = 100;
{ const b = stepBoss; stepBoss = function (dt) { const q = cwBoss, m = q && q.mv, ph = q && q.ph; if (q && q.tired > 0) q.tired -= dt; b(dt); if (!q || q !== cwBoss || q.gone || q.ph !== ph || !TIRING.has(m) || q.mv !== 'rest') return; if ((q.big = (q.big | 0) + 1) % 2 === 0) return; q.rest = Math.max(q.rest, (TIRED + 6) / cwDiff().rate); q.hx = q.x; tell('tired', r1(q.x), r1(q.z)); }; }
{ const b = hitBoss; hitBoss = function (d, c) { b(cwBoss && cwBoss.tired > 0 ? d * 1.5 : d, c); }; }
CWE.tired = (x, z) => { const b = cwBoss; if (!b) return; b.tired = TIRED; catSnd('bs_puff', x, 0.9, 1, 1); cwPop(x, z + 7, 'Worn out! Get in there', 'big'); };
WREC.bs_puff = [1.3, 0.42, 2, l => { for (let i = 0; i < 3; i++) { l.nz(i * 0.42, 0.2, 500, 1500, 0.8, { q: 1, a: 0.08, k: 8 }); l.nz(i * 0.42 + 0.2, 0.2, 1400, 420, 0.7, { q: 1, a: 0.03, k: 10 }); } l.sw(0, 0.3, 520, 260, 0.4, { a: 0.02, k: 7, vib: [9, 0.08] }); }];
onFrame(function (dt) {
  if (!inAir()) return; const b = cwBoss; if (!b || !(b.tired > 0) || b.gone) return; if (netRole === 'client') b.tired -= dt; if (paused || VX.n > 640) return; b.dz = (b.dz || 0) + dt; if (b.dz < 5) return; b.dz = 0; const a = cw.time * 0.09; for (const q of [0, 2.1, 4.2]) VX.put(VX.STAR, b.x + Math.cos(a + q) * 2.4, 7.2, b.z + Math.sin(a + q) * 1.4, { s: 1.7, e: 1.2, life: 10, c: 0xfff3b0, c2: 0xffc83d, glow: 1.2, floor: false });
});
