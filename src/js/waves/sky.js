// =====================================================================
// CAT WAVES 4. THE GAME: running, shooting, cats, pickups, rescues.
//     Whoever hosts runs the cats. Everybody runs their own dog and decides for themselves whether they've been hit,
//     so dodging feels the same online as it does on your own.
// =====================================================================
const cw = { on: false, wave: 0, m: 0, rough: 0, lk: 0, route: null, phase: '', t: 0, S: 0, v: 0.16, dock: 0, score: 0, combo: 0, comboT: 0, best: 0, lives: 3, calm: false, won: false, from: 0, howl: 0, leash: 0, id: 1, time: 0, beat: 0, drop: 0, wipe: 0, stats: null, offers: null, seed: 1, over: 0 };
const cwDogs = players.length ? ALL_PLAYERS.map(p => ({ p })) : [], dogOf = p => cwDogs[p.id], cwLevel = () => cw.df || difficulty, cwDiff = () => CW_DIFF[cwLevel()] || CW_DIFF.normal;      // df: what the host chose, on friends' screens
let foes = [], eshots = [], pshots = [], loot = [], danger = [], cwBoss = null;
const inAir = () => state === AIR, airHost = () => netRole !== 'client', cwMine = p => (netRole === 'client' ? p.id === mySlot : !p.remotePeer), cwUp = c => !c.out && !(c.down > 0), cwLive = () => players.map(dogOf).filter(cwUp);
const r01 = () => Math.random(), rr = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n);

function newDog(p) {
  const c = cwDogs[p.id]; Object.assign(c, { p, hp: 100, max: 100, w: ['blaster', null], lv: [1, 0], xp: [0, 0], cur: 0, cool: 0, bombs: 2, bag: 3, pup: 0, sp: 240, pow: 30, leap: 0, leapCd: 0, chg: 0, heat: 0, nb: 0, inv: 0, roll: 0, rollCd: 0, dx: 0, dz: 0, down: 0, rev: 0, out: false, shield: 0, guard: 0, decoy: null, loafT: 0, ramT: 0, digT: 0, twirlT: 0, dbl: 0, tri: 0, giant: 0, pop: 0, hot: 0, gs: 1, cat: 0, pt: 0, side: 0, burnT: 0, perks: {}, wind: 0, hd: 0, seenHd: 0, fire: false, kills: 0, score: 0, hits: 0, saves: 0, used: 0, dmg: 0, bank: 0, a: 0, ta: 0, gx: 0, gz: 0, n: { b: 0, q: 0, k: 0, p: 0, g: 0 }, gr: 0, gc: 0, grN: 0, grT: -999, was: {}, seen: null, aim: 0, vx: 0, vz: 0, spin: 0, ang: 0, tx: undefined, tz: undefined, hitFlash: 0, vampN: 0, ai: {}, pick: -1 }); return c;
}
const perk = (c, k) => (c.perks ? c.perks[k] | 0 : 0);
const cwSpot = (i, n) => [(i - (n - 1) / 2) * Math.min(5, 27 / n), 5.5 + (i % 2) * 2.2];

// ---------- things everybody sees and hears. The host says it once, friends repeat it ----------
const CWE = {};
function tell(k, ...a) { if (netRole === 'host') netEvents.push(['w', k, ...a]); CWE[k](...a); }
const cwSnd = (k, x, v = 1, rate = 1) => { try { soundAt(x, 0, () => wplay(k, v, rate, 0.4)); } catch (e) {} };
const glowOf = c => (BRIGHT.has(themeKey) ? 0.4 : 1.4);
function boomFX(x, z, s = 1, col = 0xffa23c) {
  const Y = CWF.y, lo = FX_SCALE() < 1; VX.put(VX.STAR, x, Y, z, { s: 1.6 * s, e: 4.2 * Math.min(s, 1.7), life: 9, c: 0xfff2c0, c2: col, glow: s > 1.7 ? 1.3 : 2, a: s > 1.7 ? 0.8 : 1, floor: false }); VX.put(VX.RING, x, Y, z, { s: 0.6 * s, e: 4.6 * s, life: 18, c: 0xffffff, c2: col, a: 0.8, glow: 1, floor: false });
  const n = Math.round((lo ? 5 : 11) * Math.min(1.6, s)); for (let i = 0; i < n; i++) { const a = r01() * 6.283, v = rr(0.05, 0.26) * Math.sqrt(s); VX.put(i % 3 ? VX.PUFF : VX.SPARK, x, Y, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rr(-0.02, 0.08), drag: 0.05, s: rr(0.5, 1.1) * s, e: i % 3 ? rr(1.4, 2.4) * s : 0.1, life: rr(18, 34), c: i % 3 ? 0xfff0dc : 0xffe08a, c2: i % 3 ? 0x8a7f86 : col, a: i % 3 ? 0.55 : 1, glow: i % 3 ? 0 : 1.6, floor: false }); }
}
function furFX(x, z, col, s = 1) { const n = FX_SCALE() < 1 ? 4 : 9; for (let i = 0; i < n; i++) { const a = r01() * 6.283, v = rr(0.04, 0.2); VX.put(VX.FUZZ, x, CWF.y, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rr(0, 0.1), g: 0.004, drag: 0.03, s: rr(0.4, 0.9) * s, e: 0.2, life: rr(26, 48), c: col, vr: rr(-0.2, 0.2), floor: false }); } }
const sparkFX = (x, z, col, n = 3, s = 1) => { if (FX_SCALE() < 1 && r01() < 0.5) return; for (let i = 0; i < n; i++) { const a = r01() * 6.283, v = rr(0.08, 0.24); VX.put(VX.STREAK, x, CWF.y + 0.3, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.02, s: 0.16 * s, e: 0.05, st: 2.4, m: VX.mode.streak, life: rr(8, 15), c: col, glow: 1.4, floor: false }); } };
const ringFX = (x, z, col, size, life = 24) => VX.put(VX.RING, x, 0.2, z, { m: VX.mode.flat, s: 0.8, e: size * 2.3, life, c: size > 9 ? col : 0xffffff, c2: col, a: clamp(1.1 - size * 0.038, 0.3, 0.95), glow: size > 9 ? 0.7 : 1.4, floor: false });      // the bigger it is the fainter, or it whites out the fight
Object.assign(CWE, {
  die(x, z, t, v) { const w = WAVES[cw.m], f = FOES[FOE_KEYS[t]]; if (!f) return; const s = f.r / 1.1; boomFX(x, z, s, 0xff8a3c); furFX(x, z, new THREE.Color(w.furs[v % 3]).getHex(), s); cwSnd(f.hp > 80 ? 'boom' : 'thud', x, f.hp > 80 ? 0.34 : 0.5, f.hp > 80 ? 1.35 : 1.2); catSnd(BYE[FOE_KEYS[t]] || 'by_cat', x, 0.75, 1, 3); if (f.hp > 80) addShake(0.16); },
  boom(x, z, s) { boomFX(x, z, s); cwSnd('boom', x, Math.min(1, 0.45 + s * 0.2), 1.15); addShake(Math.min(0.6, 0.12 * s)); },
  shot(...a) { spawnShots(...a); if (a[8]) CWR.fired(a[8]); },
  zone(...a) { spawnDanger(...a); },
  wipeShots(x, z, r) { clearShots(x, z, r); },
  move(id, k, x, z, dx, dz) { const p = players[id]; if (p) doMove(dogOf(p), k, x, z, dx, dz); },
  got(id, k, extra) { const p = players[id]; if (!p) return; const c = dogOf(p), P = CWP[CWP_KEYS[k]]; for (let i = 0; i < 6; i++) VX.put(VX.SPARK, p.x + rr(-1, 1), CWF.y + 1, p.z + rr(-1, 1), { vz: -0.05, vy: 0.04, s: 0.7, e: 0.1, life: 24, c: P.col, glow: 1.4, floor: false }); if (p === localDog()) { fxLocal(CWP_KEYS[k] === 'heal' ? 'heal' : CWP_KEYS[k] === 'crate' ? 'power' : 'pickup'); const nm = CWP_KEYS[k] === 'crate' ? `${CWW[CWW_KEYS[extra]].icon} ${CWW[CWW_KEYS[extra]].name}` : `${P.icon} ${P.name}`; const say = CWP_KEYS[k] === 'crate' ? CWW[CWW_KEYS[extra]].say : P.say, id = CWP_KEYS[k] === 'crate' ? 'g' + extra : k; cw.told = cw.told || {}; const full = say && (P.big || (cw.told[id] | 0) < 2); cw.told[id] = (cw.told[id] | 0) + 1; cwToast(full ? `${nm}. ${say}` : nm); if (full) cwToastT = 190; } if (P.big) { ringFX(p.x, p.z, P.col, 8, 34); SHO.pop(p.x, p.z, P.col, 4.6, c); if (p === localDog()) addShake(0.25); } if (CWP_KEYS[k] === 'nap') { cwSnd('warp', 0, 0.7, 0.6); ringFX(0, -5, P.col, 30, 60); } else if (P.big) cwSnd('lk_shot', p.x, 0.7, 1.2); },
  burst(id, x, z) { ringFX(x, z, 0x40c4ff, 7, 26); SHO.pop(x, z, 0x9fe4ff, 4.4); clearShots(x, z, 7); if (players[id] === localDog()) addShake(0.3); },
  pop(x, z) { SHO.pop(x, z, 0xffe27a, 4.1); for (let i = 0; i < 7; i++) { const a = r01() * 6.283, v = rr(0.06, 0.2); VX.put(VX.PUFF, x, 1, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rr(0.08, 0.2), g: 0.009, s: rr(0.4, 0.75), e: 0.5, life: rr(24, 38), c: r01() < 0.6 ? 0xfffbe6 : 0xffdf7a, floor: false }); } cwSnd('squeaky', x, 0.5, rr(1.3, 1.8)); },
  up(id, lv) { const p = players[id]; if (!p) return; ringFX(p.x, p.z, 0xffd54f, 3); if (p === localDog()) { fxLocal('power'); cwToast(`${CWW[dogOf(p).w[dogOf(p).cur]].name} level ${lv}`); } },
  down(id) { const p = players[id]; if (!p) return; furFX(p.x, p.z, 0xfff0dc, 1.2); sfx.yelp(p.id); if (p === localDog()) { addShake(0.6); cwToast('You’re down! Hold on for a rescue'); } else killFeed(`🛟 <b>${esc(dogLabel(p))}</b> needs rescuing`); },
  saved(id, by) { const p = players[id], q = players[by]; if (!p) return; ringFX(p.x, p.z, 0x7dff8a, 5); fxLocal('heal'); if (q) killFeed(`🚑 <b>${esc(dogLabel(q))}</b> rescued <b>${esc(dogLabel(p))}</b>`); },
  life(n) { killFeed(`🦴 Spare life used. ${n} left`); }, out(id) { const p = players[id]; if (p) killFeed(`💤 <b>${esc(dogLabel(p))}</b> is out until the boss is beaten`); },
  wind(id) { const p = players[id]; if (p) { ringFX(p.x, p.z, 0x7dff8a, 6); if (p === localDog()) cwToast('🍀 Second wind!'); } },
  boss(k, end) { cwBossIn(k, end); }, phase(x, z) { ringFX(x, z, 0xff3fa4, 16, 40); boomFX(x, z, 2.4); addShake(0.7); cwSnd('boom', x, 1, 0.8); sfx.hiss(); fxLocal('howl', 1); }, bossDown(x, z, end) { cwBossOut(x, z, end); },
  tip(t) { cwToast(t); }, snd(k, ...a) { fxLocal(k, ...a); },
});
function fxLocal(k, ...a) { try { sfx[k](...a); } catch (e) {} }

// ---------- the cats' shots: launched by pattern, so a hundred of them is one short message ----------
//   fan: n shots across `ex` radians round angle a    ring: all the way round, ex = curl    line: one behind another    wall: right across with a gap at x    mine: goes off after ex frames
// goo: what a coughed-up furball leaves behind. Everybody's browser makes its own, in the same places, and it slows down dogs who tread in it
let goo = [];
const inGoo = p => goo.some(g => g.t > 8 && (p.x - g.x) ** 2 + (p.z - g.z) ** 2 < 5.8);
function spawnShots(pat, x, z, a, n, spd, k, ex = 0, from = 0) {
  const O = from ? CWR.muz(from) : null;      // it starts at the paw, mouth or barrel it came from, and drops to the height shots travel at
  const K = ESH[ESH_KEYS[k]] || ESH.orb, add = (px, pz, ang, v, o) => { if (eshots.length < 900) eshots.push({ ...(O && { ox: O.x - px, oy: O.y - CWF.y, oz: O.z - pz }), x: px, z: pz, vx: Math.sin(ang) * v, vz: Math.cos(ang) * v, k, r: K.r, t: 0, w: 0, dead: false, ...o }); };
  if (pat === 'fan') for (let i = 0; i < n; i++) add(x, z, a + (n > 1 ? (i / (n - 1) - 0.5) * ex : 0), spd);
  else if (pat === 'ring') for (let i = 0; i < n; i++) add(x, z, a + i / n * 6.2832, spd, { w: ex });
  else if (pat === 'line') for (let i = 0; i < n; i++) add(x, z, a, spd * (1 - i * (ex || 0.12)));
  else if (pat === 'wall') for (let i = -CWF.x; i <= CWF.x; i += ex || 2.2) { if (Math.abs(i - x) < 3.4) continue; add(i, z, 0, spd); }
  else if (pat === 'mine') { const d = Math.max(20, ex); eshots.push({ x, z, vx: Math.sin(a) * spd, vz: Math.cos(a) * spd, k, r: K.r, t: 0, w: 0, fuse: d, n, slow: 0.965, ...(O && { ox: O.x - x, oy: O.y - CWF.y, oz: O.z - z }) }); }
}
function stepShots(dt) {
  for (let i = goo.length - 1; i >= 0; i--) { const g = goo[i]; g.t += dt; g.z += cw.v * dt; if (g.t > 420 || g.z > CWF.bot + 6) goo.splice(i, 1); }
  const mine = players.filter(cwMine).map(dogOf), guards = players.map(dogOf).filter(c => cwUp(c) && (c.loafT > 0 || c.twirlT > 0));  const discs = pshots.filter(q => q.k === 'frisbee' || q.eat);
  for (let i = eshots.length - 1; i >= 0; i--) {
    const b = eshots[i], bt = b.t; b.t += dt; if (b.fuse) mineTick(b, bt); if (b.w) { const c = Math.cos(b.w * dt), s = Math.sin(b.w * dt), x = b.vx * c + b.vz * s; b.vz = -b.vx * s + b.vz * c; b.vx = x; } if (b.slow) { const q = Math.pow(b.slow, dt); b.vx *= q; b.vz *= q; }
    b.x += b.vx * dt; b.z += b.vz * dt; let gone = b.x < -CWF.x - 5 || b.x > CWF.x + 5 || b.z > CWF.bot + 6 || b.z < CWF.top - 18 || b.t > 900;
    if (b.fuse && b.t >= b.fuse) { gone = true; const hair = ESH_KEYS[b.k] === 'hair'; if (hair) { gooSplat(b.x, b.z); goo.push({ x: b.x, z: b.z, t: 0, a: r01() * 6 }); if (goo.length > 9) goo.shift(); } else { boomFX(b.x, b.z, 0.8, 0xff4060); catSnd('es_burst', b.x, 0.7, 1, 4); } spawnShots('ring', b.x, b.z, 0.2, b.n, (hair ? 0.12 : 0.15) * cwDiff().spd, ESH_KEYS.indexOf(hair ? 'hair' : 'star')); }
    if (!gone) for (const c of guards) { const dx = b.x - c.p.x, dz = b.z - c.p.z, d = dx * dx + dz * dz; if (c.loafT > 0 && dz < 1.5 && d < 17) gone = true; else if (c.twirlT > 0 && d < 12) { gone = true; pshots.push({ k: 'back', x: b.x, z: b.z, vx: dx * 0.08, vz: -0.6, t: 0, life: 60, dmg: 14, r: 0.5, c, home: 0.05 }); } if (gone) { sparkFX(b.x, b.z, 0xffffff, 2); break; } }
    if (!gone && !b.fuse && coverAt(b)) { gone = true; shotSplat(ESH_KEYS[b.k], b.x, b.z, false); }
    if (!gone && !b.fuse) for (const q of discs) if ((q.x - b.x) ** 2 + (q.z - b.z) ** 2 < (q.eatR ? q.eatR : q.eat ? q.r * q.r : 1.7)) { gone = true; sparkFX(b.x, b.z, 0xffc4ae, 2); break; }
    if (!gone) for (const c of mine) { if (!cwUp(c) || c.inv > 0) continue; const dx = b.x - c.p.x, dz = b.z - c.p.z, R = b.r + 0.42 * tw.big, q = dx * dx + dz * dz; if (q >= R * R && q < (R + NEAR_MISS) ** 2 && !c.p.isBot && !((b.gz | 0) & 1 << c.p.id)) { b.gz = (b.gz | 0) | 1 << c.p.id; closeCall(c, b); } if (q < R * R) { gone = !b.fuse; shotSplat(ESH_KEYS[b.k], b.x, b.z, true); hurtDog(c, 18, b.vx, b.vz); break; } }
    if (gone) { eshots[i] = eshots[eshots.length - 1]; eshots.pop(); }
  }
}
function clearShots(x, z, r) { for (let i = eshots.length - 1; i >= 0; i--) { const b = eshots[i]; if (r < 90 && Math.hypot(b.x - x, b.z - z) > r) continue; if (i % 3 === 0) VX.put(VX.SPARK, b.x, CWF.y, b.z, { s: 0.8, e: 0.1, life: 18, c: 0x9fe8ff, glow: 1.4, vy: 0.03, floor: false }); eshots.splice(i, 1); } danger = danger.filter(d => r < 90); }

// ---------- danger areas: always drawn first, and only then do they hurt ----------
//   beam: a line from (x, z) at angle a, w wide    lane: straight down at x    spot: a circle
function spawnDanger(k, x, z, a, w, warn, on, va = 0, owner = 0) { danger.push({ k, x, z, a, w, warn, on, va, t: 0, owner }); if (warn > 20) warnSnd(danger[danger.length - 1]); }
// where something that's rolling down a lane has got to
const rollZ = d => lerp(d.z - 2, CWF.bot + 9, clamp((d.t - d.warn) / d.on, 0, 1));
function inZone(d, x, z) { const dx = x - d.x, dz = z - d.z; let hit = false; if (d.k === 'spot' || d.k === 'nova') hit = dx * dx + dz * dz < (d.w + 0.2) ** 2; else if (d.k === 'lane') hit = Math.abs(dx) < d.w / 2 + 0.2 && z > d.z - 3 && (!d.va || Math.abs(z - rollZ(d)) < 3.2); else { const s = Math.sin(d.a), q = Math.cos(d.a), f = dx * s + dz * q; hit = f > 0 && Math.abs(dx * q - dz * s) < d.w / 2 + 0.25; } return hit; }
function stepDanger(dt) {
  const mine = players.filter(cwMine).map(dogOf);
  for (let i = danger.length - 1; i >= 0; i--) {
    const d = danger[i], was = d.t; d.t += dt; if (d.va && d.k === 'beam' && d.t > d.warn * 0.7) d.a += d.va * dt; if (d.owner) { const o = d.owner === -1 ? cwBoss : foes.find(f => f.id === d.owner); if (o && !(d.k === 'nova' && (o.gone || (d.owner > 0 && o.st > 0) || o.inv > 0))) { d.x = o.x + (d.ox || 0); d.z = o.z + (d.k === 'nova' ? 0 : 1); } else if (d.t < d.warn || d.owner > 0 || d.k === 'nova') { danger.splice(i, 1); continue; } }
    const live = d.t >= d.warn && d.t < d.warn + d.on; if (was < d.warn && live) { if (d.k === 'nova') addShake(0.45); if (d.k === 'spot') { if (d.w < 2) shotSplat('milk', d.x, d.z, true); else { ringFX(d.x, d.z, 0xffb070, d.w * 1.3, 20); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; VX.put(VX.PUFF, d.x + Math.cos(a) * d.w * 0.6, 0.4, d.z + Math.sin(a) * d.w * 0.6, { vx: Math.cos(a) * 0.12, vz: Math.sin(a) * 0.12, vy: 0.02, drag: 0.05, s: 0.9, e: 2.6, life: 30, c: 0xe8dcc8, a: 0.65 }); } addShake(0.16); } } hitSnd(d); }
    if (live) for (const c of mine) { if (!cwUp(c) || c.inv > 0) continue; const dx = c.p.x - d.x, dz = c.p.z - d.z; if (!inZone(d, c.p.x, c.p.z)) continue; if (d.k === 'spot' || d.k === 'nova') hurtDog(c, d.k === 'nova' ? 25 : 27, dx, dz, d.k === 'nova' || d.w > 4); else if (d.k === 'lane') hurtDog(c, 27, dx * 0.3, 1, !!d.va); else hurtDog(c, 27, Math.sin(d.a), Math.cos(d.a)); }
    if (d.t > d.warn + d.on + 10) danger.splice(i, 1);
  }
}

// ---------- a dog gets hit. Each browser decides this for its own dog and tells the host ----------
function hurtDog(c, n, hx = 0, hz = 1, heavy = false) {
  if (c.inv > 0 || !cwUp(c) || cw.phase === 'clear' || cw.phase === 'over') return; n = Math.round(n * 1.12 * (cw.rough ? 1.25 : 1) * cwBite() * (1 + cw.wave * CW_HURT)); c.inv = 72; c.p.hurtT = 18; c.p.flash = 1; sfx.hit(); sfx.yelp(c.p.id); sparkFX(c.p.x, c.p.z, 0xff5c7a, 8, 1.4); if (c.p === localDog()) { addShake(0.45); hurtV = Math.max(hurtV, 0.55); }
  knock(c, hx, hz, heavy); if (netRole === 'client') { c.hd += n; } else takeHit(c, n);
}
function takeHit(c, n) {
  if (!cwUp(c)) return; c.hits++; cw.combo = Math.floor(cw.combo * 0.6); if (c.shield > 0) { c.shield--; c.guard = 0; tell('snd', 'shieldHit'); popQ.push({ x: c.p.x, z: c.p.z, t: 0, c, sh: 1 }); return; } c.hp -= n; if (c.hp > 0) return;
  if (perk(c, 'wind') > c.wind) { c.wind++; c.hp = Math.round(c.max * 0.5); c.inv = 150; tell('wind', c.p.id); return; }
  c.hp = 0; c.down = 720; c.rev = 0; c.fire = false; loseKit(c); c.p.st.deaths++; tell('down', c.p.id, c.lv[c.cur], r2(c.hitX || 0), r2(c.hitZ ?? 1), c.p.isBot ? 0 : 1);
}
function getUp(c, hp, inv = 150) { c.down = 0; c.rev = 0; c.out = false; c.hp = Math.round(Math.min(c.max, hp)); c.inv = inv; c.up = (c.up | 0) + 1; }

// ---------- special moves and bombs. Runs on every machine; only the host does damage, only the owner moves the dog ----------
const spKey = c => SPECIALS[spIdx(c.p)].id, spTime = c => Math.round(CWS[spKey(c)][1] * (1 - 0.2 * Math.min(3, perk(c, 'show')) * 0.85));
function doMove(c, k, x, z, dx, dz) {
  const p = c.p, me = cwMine(p), H = airHost(), hitAll = (r, d, stun = 0) => { if (!H) return; for (const f of foes.slice()) if (Math.hypot(f.x - x, f.z - z) < r + f.r) { if (stun) f.st = stun; hitFoe(f, d, c); } if (cwBoss && bossDist(x, z) < r) hitBoss(d, c); };
  if (k === 'alt') { powerShot(c, Math.atan2(dx, -dz)); return; }
  if (k === 'bomb') { c.used++; addShake(0.8); ringFX(x, z, 0x6fe0ff, 26, 34); ringFX(x, z, 0xffffff, 18, 26); boomFX(x, z, 2.2, 0x6fe0ff); fxLocal('howl', p.id); cwSnd('boom', x, 1, 0.75); clearShots(x, z, 99); c.inv = Math.max(c.inv, 80); if (H) { const duo = cw.lastBomb && cw.time - cw.lastBomb.t < 100 && cw.lastBomb.c !== c; if (duo) { tell('tip', '🐺 PACK HOWL! Double bomb'); players.map(dogOf).forEach(q => { if (cwUp(q)) q.hp = Math.min(q.max, q.hp + 25); }); } hitAll(99, (duo ? 260 : 130) * (1 + cw.wave * 0.16)); cw.lastBomb = { t: cw.time, c }; } return; }
  if (me) c.sp = spTime(c); p.st.specials++; ringFX(x, z, 0xffd54f, 4); const pw = 1 + cw.wave * 0.16;
  if (k === 'slide') { c.loafT = 210; c.inv = Math.max(c.inv, 30); fxLocal('power'); }
  else if (k === 'blink') { c.decoy = { x, z, t: 260 }; c.dbl = 110; boomFX(x, z, 0.8, 0xb388ff); if (me) { const l = Math.hypot(dx, dz); p.x = clamp(p.x + (l ? dx / l : 0) * 8, -CWF.x, CWF.x); p.z = clamp(p.z + (l ? dz / l : -0.6) * 8, CWF.top + 4, CWF.bot); c.inv = Math.max(c.inv, 40); } wplay('warp', 0.6); }
  else if (k === 'snort') { let n = 0; for (let i = eshots.length - 1; i >= 0; i--) { const b = eshots[i]; if (Math.hypot(b.x - x, b.z - z) > 9) continue; eshots.splice(i, 1); if (n++ < 26) pshots.push({ k: 'back', x: b.x, z: b.z, vx: (b.x - x) * 0.05, vz: -0.55, t: 0, life: 90, dmg: 16 * pw, r: 0.5, c, home: 0.09 }); } for (let i = 0; i < 10; i++) pshots.push({ k: 'back', x, z: z - 1, vx: Math.sin((i - 4.5) * 0.16) * 0.7, vz: -Math.cos((i - 4.5) * 0.16) * 0.7, t: 0, life: 70, dmg: 14 * pw, r: 0.5, c, home: 0.05 }); c.inv = Math.max(c.inv, 30); wplay('grumble'); }
  else if (k === 'charge') { c.ramT = 46; c.ram = new Set(); c.inv = Math.max(c.inv, 60); fxLocal('bark', p.id, 'kibble'); if (H) for (const q of loot) q.to = c; }
  else if (k === 'tunnel') { c.digT = 85; c.inv = Math.max(c.inv, 100); boomFX(x, z, 0.9, 0xa67a46); fxLocal('whoosh'); }
  else if (k === 'frenzy') { cw.howl = Math.max(cw.howl, 330); fxLocal('howl', p.id); ringFX(x, z, 0x90caf9, 20, 40); }
  else if (k === 'bounce') { boomFX(x, z, 2, 0xffe08a); ringFX(x, z, 0xffe08a, 10); clearShots(x, z, 8); addShake(0.6); cwSnd('boom', x, 0.9, 0.9); c.inv = Math.max(c.inv, 50); hitAll(10, 75 * pw, 110); if (cwBoss && H) cwBoss.st = Math.max(cwBoss.st || 0, 25); }
  else if (k === 'twirl') { c.twirlT = 100; c.inv = Math.max(c.inv, 25); fxLocal('squeak'); if (H) players.map(dogOf).forEach(q => { if (cwUp(q) && Math.hypot(q.p.x - x, q.p.z - z) < 10) q.hp = Math.min(q.max, q.hp + 25); }); }
}
function digUp(c) { const p = c.p; boomFX(p.x, p.z, 2, 0xa67a46); clearShots(p.x, p.z, 7); cwSnd('boom', p.x, 0.9); addShake(0.4); if (airHost()) { for (const f of foes.slice()) if (Math.hypot(f.x - p.x, f.z - p.z) < 7 + f.r) hitFoe(f, 110 * (1 + cw.wave * 0.16), c); if (cwBoss && bossDist(p.x, p.z) < 7) hitBoss(110 * (1 + cw.wave * 0.16), c); } }

// ---------- reading the controls ----------
function airInput(p, dt, pads) {
  const o = { mx: 0, mz: 0, alt: false, roll: false, bomb: false, special: false, swap: false, a: null }, ci = netRole === 'client' ? 0 : ctlIdx(p), K = KEYMAP[ci]; if (ci < 0 || !K || chatOpen() || !$('settings').classList.contains('hidden') || !$('pause').classList.contains('hidden')) return o; const k = x => !!(x && keys[x]);
  if (k(K.up)) o.mz--; if (k(K.down)) o.mz++; if (k(K.left)) o.mx--; if (k(K.right)) o.mx++; o.alt = k(K.bite); o.roll = k(K.dash); o.bomb = k(K.bomb); o.special = k(K.special); o.swap = k(K.reload); o.fire = k(K.shoot);
  if (ci === 0) { const solo = netRole === 'client' || players.filter(q => !q.isBot && !q.remotePeer).length <= 1; if (solo) { if (keys.ArrowUp) o.mz--; if (keys.ArrowDown) o.mz++; if (keys.ArrowLeft) o.mx--; if (keys.ArrowRight) o.mx++; } o.fire = mouseDown || !!keys.Space; o.alt = o.alt || mouseRight || !!touch.bite; o.roll = o.roll || !!keys.ShiftRight; if (touch.active) { if (Math.hypot(touch.mx, touch.mz) > 0.15) { o.mx = touch.mx; o.mz = touch.mz; } o.fire = touch.fire; o.roll = o.roll || touch.dash; o.bomb = o.bomb || touch.bomb; o.special = o.special || touch.special; o.swap = o.swap || touch.reload; } }
  const g = pads[ci]; if (g && g.connected) { const a = i => g.axes[i] || 0, b = i => !!(g.buttons[i] && g.buttons[i].pressed); if (Math.hypot(a(0), a(1)) > 0.2) { o.mx = a(0); o.mz = a(1); } if (b(12)) o.mz = -1; if (b(13)) o.mz = 1; if (b(14)) o.mx = -1; if (b(15)) o.mx = 1; o.fire = o.fire || b(7) || b(0); o.alt = o.alt || b(5); o.roll = o.roll || b(1) || b(4); o.swap = o.swap || b(2); o.special = o.special || b(3); o.bomb = o.bomb || b(6); }
  // where to point the gun: the mouse, the right stick, or by itself if you have neither
  const gx = g && g.connected ? g.axes[2] || 0 : 0, gz = g && g.connected ? g.axes[3] || 0 : 0; if (Math.hypot(gx, gz) > 0.35) o.a = cwAng(gx, gz); else if (ci === 0 && touch.active) { if (touch.aiming) o.a = cwAng(touch.ax, touch.az); } else if (ci === 0 && mouseSeen && !(g && g.connected)) { o.a = cwAng(mouseWorld.x - p.x, mouseWorld.z - p.z); o.ad = Math.hypot(mouseWorld.x - p.x, mouseWorld.z - p.z); }
  if (settings.cwAuto === true) o.fire = true; return o;
}
// aim: 0 is straight up the run, and it goes all the way round, so you can shoot to the side and behind you
const cwAng = (dx, dz) => Math.atan2(dx, -dz);
function autoAim(c) { const p = c.p; let a = 0, bs = 1e9; for (const f of foes) { if (!cwIn(f)) continue; const q = cwAng(f.x - p.x, f.z - p.z), d = Math.hypot(f.x - p.x, f.z - p.z) + Math.abs(q) * 9; if (d < bs) { bs = d; a = q; } } if (cwBoss && !cwBoss.gone && bs > 9) a = cwAng(cwBoss.x - p.x, cwBoss.z - p.z); return a; }      // for bots and thumbs that aren't aiming: whoever's nearest, and somebody in front before somebody behind
const edge = (c, k, on) => { const was = c.was[k]; c.was[k] = on; return on && !was; };
// running: quick to answer, with a little glide. Everybody does this for the dogs they own
function runDog(c, o, dt) {
  const p = c.p; let l = Math.hypot(o.mx, o.mz), mx = o.mx, mz = o.mz; if (l > 1) { mx /= l; mz /= l; l = 1; } const sp = 0.3 * (c.giant > 0 ? 1.12 : 1) * (1 + 0.1 * perk(c, 'zoom')) * (c.fire ? 0.86 : 1) * (tw.big > 1.3 ? 0.92 : tw.big < 0.8 ? 1.22 : 1) * (p.x < tw.edge && !(c.leap > 0) ? 0.8 : 1) * (goo.length && !(c.leap > 0) && inGoo(p) ? 0.55 : 1), g = 1 - Math.pow(lerp(0.62, 0.968, c.leap > 0 ? 0 : tw.slip), dt);      // not shooting makes you a bit quicker
  if (edge(c, 'roll', o.roll) && c.rollCd <= 0 && c.ramT <= 0) { const q = l > 0.1 ? l : 1; c.dx = l > 0.1 ? mx / q : 0; c.dz = l > 0.1 ? mz / q : -1; if (Math.abs(c.dx) < 0.2 && l <= 0.1) c.dz = -1; c.roll = 16; c.rollCd = 78 * (1 - 0.2 * Math.min(3, perk(c, 'zoom'))); c.inv = Math.max(c.inv, 20); fxLocal('whoosh'); if (tw.low && !(c.leap > 0)) { leapDog(c, 0); } }
  if (c.ramT > 0) { const up = c.ramT > 20 ? -0.62 : 0.5; c.vx += (mx * sp - c.vx) * g; c.vz = up; } else if (c.roll > 0) { const v = 0.72 * (c.roll > 5 ? 1 : 0.6); c.vx = c.dx * v; c.vz = c.dz * v; } else { c.vx += (mx * sp - c.vx) * g; c.vz += (mz * sp - c.vz) * g; }
  p.x = clamp(p.x + c.vx * dt, -CWF.x, CWF.x); p.z = clamp(p.z + c.vz * dt, CWF.top + 3, CWF.bot); c.fire = !!o.fire && cw.phase !== 'clear' && c.digT <= 0 && c.ramT <= 0;
}
function useBomb(c) { if (c.bombs <= 0 || !cwUp(c)) return; c.bombs--; tell('move', c.p.id, 'bomb', r1(c.p.x), r1(c.p.z), 0, 0); }
function useSp(c, dx = 0, dz = 0) { if (c.sp > 0 || !cwUp(c)) return; c.sp = spTime(c); tell('move', c.p.id, spKey(c), r1(c.p.x), r1(c.p.z), r2(dx), r2(dz)); joinChain(c, 10 + spIdx(c.p)); }
function swapGun(c) { if (!c.w[1]) return; c.cur = 1 - c.cur; c.cool = 8; if (c.p === localDog()) fxLocal('reloadDone', c.p.id, 'blaster'); }

// ---------- weapons ----------
const power = c => (c.bond || 1) * (c.lv[c.cur] >= CW_GOLD ? 1.35 : 1) * (tw.big > 1.3 ? 1.15 : 1) * (1 + 0.15 * perk(c, 'big')) * (perk(c, 'pack') ? 1 + 0.06 * perk(c, 'pack') * Math.min(4, players.map(dogOf).filter(q => q !== c && cwUp(q) && Math.hypot(q.p.x - c.p.x, q.p.z - c.p.z) < 9).length) : 1);
// one shot. d: how far off the aim it goes, s: how far to the side it starts, v: speed
function bang(c, k, { d = 0, s = 0, v = 0.9, ...o }) { if (pshots.length > 700) return; const a = c.a + d, X = Math.sin(c.a), Z = -Math.cos(c.a); const G = c.giant > 0 && !o.small ? 1.45 : 1, b = { k, x: c.p.x + X * 1.7 * G - Z * s, z: c.p.z + Z * 1.7 * G + X * s, vx: Math.sin(a) * v, vz: -Math.cos(a) * v, t: 0, life: 60, dmg: 5, r: 0.45, c, id: (cw.sid = (cw.sid | 0) + 1), ...o }; if (c.side) { b.dmg *= 0.5; b.side = c.side; } if (G > 1) { b.r *= 1.35; b.sc = (b.sc || 1) * G; b.dmg *= 1.25; } pshots.push(b); }
const each = (n, f) => { for (let i = 0; i < n; i++) f(i - (n - 1) / 2, i); };
const GUN = {
  blaster: { rate: 9, go(c, L) { const n = [1, 2, 3, 3, 4][L - 1], d = CWD.blaster[L - 1]; if ((c.side ? c.nb : ++c.nb) % 6 === 0) { bang(c, 'blaster', { v: 0.85, dmg: d * n * 1.6, r: 1.25, sc: 2.3, pierce: 1, hit: new Map(), eat: 1, eatR: 3.2 }); return; } each(n, i => bang(c, 'blaster', { s: i * 0.95, d: i * 0.02, v: 0.95, dmg: d * 0.92, r: 0.55 })); if (L >= 4) for (const s of [-1, 1]) bang(c, 'blaster', { d: s * 0.22, v: 0.95, dmg: d * 0.65, r: 0.55 }); }, vol: 0.34 },
  kibble: { rate: 27, go(c, L) { const n = 7 + L; each(n, i => bang(c, 'kibble', { d: i / (n - 1) * (0.8 + L * 0.05), v: rr(0.76, 0.9), dmg: CWD.kibble[L - 1], life: 28, r: 0.6, shove: 0.5, daze: 11 })); }, vol: 0.5 },
  tennis: { rate: 15, go(c, L) { const n = L >= 5 ? 3 : L >= 3 ? 2 : 1; each(n, i => bang(c, 'tennis', { s: i * 0.9, d: i * 0.1, v: 0.9, dmg: CWD.tennis[L - 1], hop: Math.min(4, 1 + L), wall: 3, r: 0.62, life: 90 })); }, vol: 0.45 },
  squeaky: { rate: 28, go(c, L) { const n = 1 + Math.ceil(L / 2); each(n, i => bang(c, 'squeaky', { d: i * 0.5, v: 0.45, dmg: CWD.squeaky[L - 1], life: 150, r: 0.6, home: 0.11, splash: 1.6 + L * 0.2 })); }, vol: 0.45 },
  bone: { rate: 62, go(c, L) { const n = L >= 5 ? 3 : L >= 3 ? 2 : 1; each(n, i => bang(c, 'bone', { vol: n, d: i * 0.32, v: 1.0, dmg: CWD.bone[L - 1] * (1 + 0.14 * c.cat), sc: 1 + 0.16 * c.cat, life: 130, r: 1.05 + L * 0.07 + 0.12 * c.cat, back: 1, pierce: 1, hit: new Map() })); }, vol: 0.5 },
  frisbee: { rate: 26, go(c, L) { const n = L >= 4 ? 2 : 1; each(n, i => bang(c, 'frisbee', { d: i * 0.24, s: i, v: 0.72, dmg: CWD.frisbee[L - 1], r: 0.95, eat: 1, eatR: 3.4, pierce: 3 + L, wall: 2, hit: new Map(), life: 95 })); }, vol: 0.5 },
  flea: { rate: 8, go(c, L) { const n = L >= 3 ? 2 : 1, q = Math.min(1, c.heat / 90); each(n, i => bang(c, 'flea', { s: i * 0.5, d: rr(-1, 1) * (0.03 + q * 0.07), v: 1.1, dmg: CWD.flea[L - 1], r: 0.5, life: 38, itch: 1 })); }, vol: 0.3 },
  hose: { rate: 3, go(c, L) { const s = 0.05 + L * 0.012; bang(c, 'hose', { d: rr(-s, s), v: rr(0.68, 0.76), dmg: CWD.hose[L - 1], life: 19 + L * 1.8, r: 0.7, pierce: 1, hit: new Map(), wet: 0.09 }); }, vol: 0 },
  sniper: { rate: 8, go(c, L, q) { const f = 0.25 + 1.12 * q * q, big = q > 0.95; bang(c, 'sniper', { v: 1.4 + q * 0.8, dmg: CWD.sniper[L - 1] * f, r: 0.5 + q * (0.2 + L * 0.05), pierce: big ? 99 : 1, sc: big ? 1.6 : 1, full: big ? 1 : 0, hit: new Map(), life: 30 }); if (big) SHO.beam(c, L); if (L >= 4 && big) for (const s of [-1, 1]) bang(c, 'sniper', { s: s * 1.3, v: 1.95, dmg: CWD.sniper[L - 1] * 0.27, r: 0.4, pierce: 99, hit: new Map(), life: 26 }); }, vol: 0.55 },
};
// a puppy carries a small one of whatever you're holding
const PUPS = { kibble: [3, { d: 0.17, v: 0.85, life: 22, m: 0.5, shove: 0.2 }], tennis: [1, { v: 0.9, hop: 2, wall: 2, m: 0.8 }], squeaky: [1, { v: 0.5, home: 0.11, splash: 1.2, life: 130, m: 0.9 }], bone: [1, { v: 0.9, pierce: 1, life: 44, m: 0.8 }], frisbee: [1, { v: 0.75, pierce: 3, wall: 1, life: 80, m: 0.75 }], flea: [2, { d: 0.08, v: 1.1, life: 38, itch: 1, m: 0.45 }], hose: [2, { d: 0.05, v: 0.72, life: 24, wet: 0.09, pierce: 1, m: 0.45 }], sniper: [1, { v: 1.5, pierce: 3, m: 1 }], blaster: [1, { v: 0.95, m: 1 }] };
function pupFire(c, w, L, dt) { if ((c.pt = (c.pt || 0) + dt) < 15) return; c.pt = 0; const [n, { m, d = 0, ...o }] = PUPS[w]; for (let i = 0; i < c.pup; i++) each(n, j => bang(c, w, { s: i ? 2.2 : -2.2, d: Math.atan2(i ? -2.2 : 2.2, clamp(c.ad || 16, 6, 40)) + j * d, dmg: (4 + L * 0.9 + cw.wave * 0.45) * m, r: 0.45, small: 1, ...o, ...(o.pierce ? { hit: new Map() } : {}) })); }
const CHARGE = 52;      // how long the acorn takes to charge
function shoot(c, dt) {
  c.cool -= dt; const w = c.w[c.cur], on = c.fire && cwUp(c); c.heat = on && w === 'flea' ? Math.min(100, c.heat + dt) : Math.max(0, c.heat - dt * 2); const L = clamp(c.lv[c.cur] || 1, 1, CW_LV), me = c.p === localDog(), hurry = 1 / (1 + 0.12 * perk(c, 'quick')) * (cw.howl > 0 ? 0.68 : 1) * (c.dbl > 0 ? 0.55 : 1) * (c.hot > 0 ? 0.76 : 1), G = GUN[w]; if (on && c.pup > 0) pupFire(c, w, L, dt); let q = 1;
  if (w === 'sniper') { if (!cwUp(c)) { c.chg = 0; return; } if (on) c.chg += dt / hurry; if (c.cool > 0 || !(c.chg > 0) || (on && c.chg < CHARGE)) return; q = Math.min(1, c.chg / CHARGE); c.chg = 0; } else { c.chg = 0; if (!on) return; }
  if (w === 'hose') fxHose(c.p.id); if (c.cool > 0) return; const rate = w === 'flea' ? lerp(7.5, 3.4, Math.min(1, c.heat / 90)) : G.rate; c.cool = Math.max(c.cool + rate * hurry, 0.5); G.go(c, L, q); if (c.tri > 0) { const a = c.a; for (const s of [-1, 1]) { c.side = s; c.a = a + s * 0.34; G.go(c, L, q); } c.a = a; c.side = 0; } c.p.recoil = Math.min(1, 0.3 + (w === 'sniper' ? 46 * q : rate) * 0.016); c.flash = w;
  if (G.vol) { if (me) wplay(w, G.vol * (0.5 + 0.5 * q), 1, 0.25); else if (r01() < 0.35) cwSnd(w, c.p.x, G.vol * 0.35); if (r01() < (me ? 0.12 : 0.05)) playBark(c.p.id, w, me ? 0.35 : 0.2); }
}
// ---------- power shots: every weapon has one. Hitting cats fills the bar ----------
//   re: hits the same cat again after that long    eat: swallows cat shots    orb: circles the dog    park: stops and stays
const ALT = {
  blaster(c, k) { bang(c, 'blaster', { v: 0.62, dmg: 200 * k, bs: 2, r: 4.4, sc: 7.6, life: 75, pierce: 1, hit: new Map(), eat: 1, shove: 2 }); addShake(0.5); },
  kibble(c, k) { for (let r = 0; r < 2; r++) each(26, i => bang(c, 'kibble', { d: i * 0.2417, v: 0.62 + r * 0.22, dmg: 25 * k, r: 0.6, sc: 1.8, life: 42, shove: 0.8 })); addShake(0.4); },
  tennis(c, k) { each(16, i => bang(c, 'tennis', { d: i * 0.13, v: 0.95, dmg: 5.4 * k, hop: 7, wall: 6, r: 0.65, sc: 1.3, life: 240 })); },
  squeaky(c, k) { bang(c, 'squeaky', { v: 0.33, dmg: 170 * k, bs: 2, sway: 1, r: 3.2, sc: 5.6, life: 170, pierce: 1, hit: new Map(), re: 18, eat: 1 }); },
  bone(c, k) { each(10, i => bang(c, 'bone', { orb: i * 0.6283, v: 0.01, dmg: 35 * k, bs: 1.3, r: 1.2, sc: 1.3, life: 230, pierce: 1, hit: new Map(), re: 28, eat: 1 })); },
  frisbee(c, k) { bang(c, 'frisbee', { v: 0.85, dmg: 25 * k, bs: 0.45, r: 2.6, sc: 4.2, life: 230, pierce: 9999, hit: new Map(), re: 13, eat: 1, park: 18 }); },
  flea(c, k) { const p = c.p; ringFX(p.x, p.z, 0xc9a08c, 24, 36); for (const f of foes) vBits(VX.BUG, 3, f.x, 1.4, f.z, { v1: 0.05, u0: 0.05, u1: 0.12, g: 0.008, s: 0.22, life: 50, c: 0x6b4334, vr: 0.4 }); if (airHost()) { for (const f of foes.slice()) { f.burn = 420; f.burnBy = c; f.itchy = 1.5 * k; f.st = Math.max(f.st, 40); hitFoe(f, 27 * k, c); } if (cwBoss) hitBoss(290 * k, c); } },
  hose(c, k) { for (let i = -8; i <= 8; i++) pshots.push({ k: 'hose', x: i * 2, z: Math.min(CWF.bot, c.p.z + 2) + Math.abs(i) * 0.15, vx: 0, vz: -0.5, t: 0, life: 75, dmg: 34 * k, bs: 0.6, r: 1.5, pierce: 1, hit: new Map(), wet: 1, shove: 5, eat: 1, wall: 0, c, id: i, big: 1 }); fxHose(c.p.id); },
  sniper(c, k) { if (!airHost()) return; const T = foes.filter(cwIn).sort((a, b) => b.hp - a.hp).slice(0, 8).map(f => [f.x, f.z + 1.5]); while (T.length < (cwBoss ? 8 : 5)) T.push(cwBoss ? [cwBoss.x + rr(-3, 3), cwBoss.z + rr(-2, 3)] : [rr(-12, 12), rr(-15, 0)]); T.forEach(([x, z], i) => { nutfall.push({ x, z, t: 40, d: 62 * k, c }); tell('nut', r1(x), r1(z)); }); },
};
function powerShot(c, a) { const w = c.w[c.cur], was = c.a; c.pow = Math.max(0, c.pow - altCost(c)); c.a = a; ALT[w](c, 1 + cw.wave * 0.23); c.a = was; c.p.recoil = 1; c.flash = w; c.p.st.specials++; ringFX(c.p.x, c.p.z, CWW[w].col, 5); cwSnd(w === 'hose' ? 'boom' : w, c.p.x, 1, 0.7); playBark(c.p.id, w, 0.9); if (c.p === localDog()) cwToast(`${CWW[w].icon} ${CWW[w].alt[0]}!`); }
function useAlt(c, a) { if (c.pow < altCost(c) || !cwUp(c)) return; tell('move', c.p.id, 'alt', r1(c.p.x), r1(c.p.z), r2(Math.sin(a)), r2(-Math.cos(a))); joinChain(c, CWW_KEYS.indexOf(c.w[c.cur])); }
const fxHose = id => { try { hoseOn(id); } catch (e) {} };
// the nearest cat in front, for shots that steer
function seek(b) { let best = null, bd = 900; for (const f of foes) { if (!cwIn(f)) continue; const d = (f.x - b.x) ** 2 + (f.z - b.z) ** 2; if (d < bd) { bd = d; best = f; } } if (cwBoss && !cwBoss.gone) { const d = (cwBoss.x - b.x) ** 2 + (cwBoss.z - b.z) ** 2; if (d < bd) best = cwBoss; } return best; }
function stepBang(dt) {
  const H = airHost();
  for (let i = pshots.length - 1; i >= 0; i--) {
    const b = pshots[i]; b.t += dt; if (b.home) { const f = seek(b); if (f) { const v = Math.hypot(b.vx, b.vz), dx = f.x - b.x, dz = f.z - b.z, l = Math.hypot(dx, dz) || 1, q = Math.min(1, b.home * dt), v2 = Math.min(0.85, v + 0.01 * dt); b.vx += (dx / l * v2 - b.vx) * q; b.vz += (dz / l * v2 - b.vz) * q; } }
    if (b.back) { if (b.back === 1) { if (b.ux === undefined) { const l = Math.hypot(b.vx, b.vz) || 1; b.ux = b.vx / l; b.uz = b.vz / l; } b.vx -= b.ux * 0.031 * dt; b.vz -= b.uz * 0.031 * dt; if (b.vx * b.ux + b.vz * b.uz < -0.1) { b.back = 2; b.hit.clear(); } } else { const p = b.c.p, dx = p.x - b.x, dz = p.z - b.z, l = Math.hypot(dx, dz) || 1; b.vx += (dx / l * 0.9 - b.vx) * 0.12 * dt; b.vz += (dz / l * 0.9 - b.vz) * 0.12 * dt; if (l < 1.7 * (b.c.giant > 0 ? 1.5 : 1)) { b.life = 0; b.got = 1; if (!b.side) { b.c.cool = Math.max(Math.min(b.c.cool, 2), b.c.cool - 60 / (b.vol || 1)); b.c.cat = Math.min(3, b.c.cat + 1 / (b.vol || 1)); SHO.pop(p.x, p.z, 0x35ecc8, 2.6 + b.c.cat, b.c); } if (b.c.p === localDog()) cwSnd('hit_bone', p.x, 0.25, 1.5); } } }
    if (b.re && b.t > (b.rt || 0) + b.re) { b.rt = b.t; b.hit.clear(); } if (b.park && b.t > b.park) { b.vx = b.vz = 0; } if (b.sway) b.x = clamp(b.x + Math.sin(b.t * 0.06) * 0.34 * dt, -CWF.x, CWF.x); if (b.orb !== undefined) { const q = b.orb + b.t * 0.085, R = 2.4 + b.t * 0.03, p = b.c.p; b.vx = b.vz = 0; b.x = p.x + Math.cos(q) * R; b.z = p.z + Math.sin(q) * R; }
    if (b.back && !b.got && !b.side && !b.mega && b.t > b.life) b.c.cat = 0; b.x += b.vx * dt; b.z += b.vz * dt; if (b.wall > 0 && Math.abs(b.x) > CWF.x + 0.6 && b.vx * b.x > 0) { b.wall--; b.vx *= -1; if (b.k === 'tennis') { b.dmg *= 1.3; b.heat = (b.heat | 0) + 1; } if (b.hit) b.hit.clear(); if (r01() < 0.4) cwSnd('bounce_' + (b.k === 'frisbee' ? 'frisbee' : 'tennis'), b.x, 0.3); }
    let gone = b.t > b.life || b.z < CWF.top - 7 || Math.abs(b.x) > CWF.x + 6 || b.z > CWF.bot + 5;
    if (!gone && things.length && b.k !== 'pup' && shotThing(b, H)) gone = true;
    if (!gone) for (const f of foes) { if (f.dead || !cwIn(f) || (b.hit && b.hit.has(f.id))) continue; const dx = f.x - b.x, dz = f.z - b.z, R = f.r + b.r + Math.abs(b.vz) * dt * 0.4; if (dx * dx + dz * dz > R * R) continue; if (barkGuard(b, f)) break; if (H) { if (b.itch) { f.burn = 70; f.burnBy = b.c; } if (b.wet) { f.dot = 16; f.wet = 150; } if (b.daze && b.t < b.daze && !f.s && !f.cap && !F_HEAVY.has(f.k)) f.st = Math.max(f.st || 0, 24); const sh = b.shove || b.wet; if (sh && !f.s && !f.cap && f.m !== 'swoop') { const q = sh * (F_HEAVY.has(f.k) ? 0.3 : 1); f.z = b.vz > 0 ? Math.max(f.z, Math.min(CWF.bot + 1, f.z + q)) : Math.min(f.z, Math.max(CWF.top + 1, f.z - q)); } hitFoe(f, b.dmg, b.c); } gone = hitWith(b, f, f.x, f.z + f.r * 0.6, H); if (gone) break; }
    if (!gone && cwBoss && !cwBoss.gone && !(b.hit && b.hit.has(-1))) { const R = bossTouch(b.x, b.z, b.r); if (R) { if (H) hitBoss(b.dmg * (ON_BOSS[b.k] || 1) * (b.bs || 1), b.c); gone = hitWith(b, cwBoss, b.x, b.z, H); if (b.hop !== undefined) gone = true; } }
    if (gone) { pshots[i] = pshots[pshots.length - 1]; pshots.pop(); }
  }
}
const F_HEAVY = new Set(['fat', 'piano', 'trojan', 'snip', 'yarn']);
function hitWith(b, f, x, z, H) {      // what a shot does once it has hit. True: it's used up
  const fast = b.k === 'flea' || b.k === 'hose'; let fresh = true; if (b.k !== 'back' && b.k !== 'hose' && (!fast || r01() < 0.4)) fresh = SHO.pop(x, z, SHO.ink(b), (b.sc > 3 ? 5 : fast ? 1.7 : 2.5) * (b.small ? 0.6 : 1), b.c); if (b.k === 'back') sparkFX(x, z, 0x9dffa8, 2); else if (HIT[b.k] && b.k !== 'frisbee' && !b.small && VX.n < (b.c.p === localDog() ? 620 : 380) && (fresh || r01() < 0.2) && (!fast || r01() < (b.k === 'hose' ? 0.8 : 0.3))) { const l = Math.hypot(b.vx, b.vz) || 1; if (b.k === 'blaster') barkInk = barkSet(b.c.p); HIT[b.k](x, b.k === 'hose' ? 2 : CWF.y, b.k === 'hose' ? z + 0.7 : z, -b.vx / l, -b.vz / l); barkInk = BARK_INK; } if (r01() < (fast ? 0.1 : 0.3)) cwSnd('hit_' + (b.k === 'back' ? 'blaster' : b.k), x, 0.3);
  if (b.splash) { boomFX(x, z, 0.55, 0xffd23f); if (H) for (const g of foes.slice()) if (g !== f && Math.hypot(g.x - x, g.z - z) < b.splash + g.r) hitFoe(g, b.dmg * 0.5, b.c); }
  if (b.hop) { let n = null, bd = 150; for (const g of foes) if (g !== f && !g.dead && cwIn(g)) { const d = (g.x - x) ** 2 + (g.z - z) ** 2; if (d < bd) { bd = d; n = g; } } if (!n && cwBoss && f !== cwBoss) n = cwBoss; if (n) { b.hop--; const l = Math.hypot(n.x - b.x, n.z - b.z) || 1; b.vx = (n.x - b.x) / l; b.vz = (n.z - b.z) / l; b.t = Math.min(b.t, 30); b.dmg *= 1.15; b.heat = (b.heat | 0) + 1; return false; } return true; }
  if (b.pierce) { b.hit.set(f === cwBoss ? -1 : f.id, 1); if (b.full) b.dmg *= 1.2; return --b.pierce <= 0 && (b.k === 'frisbee' || b.k === 'pup'); } return true;
}

// ---------- hurting cats (host only) ----------
function credit(c, d) { if (!c) return; if (cw.lk === 2) c.pow = 0; else c.pow = Math.min(100, c.pow + Math.max(0, d) / (17 * tScale()) * (fz.length ? 0.3 : 1) * (1 + 0.25 * perk(c, 'juice'))); c.dmg += d; c.p.st.dmg += d; }
const cwIn = f => (!f.en || wayHit(f)) && f.z > CWF.top + 0.6 && Math.abs(f.x) < CWF.x + 2.5;      // nobody gets shot before they've come on screen
function hitFoe(f, d, c) { if (f.dead || !airHost() || !cwIn(f)) return; d *= c ? power(c) : 1; if (c && r01() < 0.12 * perk(c, 'crit')) d *= 2; if (f.k === 'umb' && f.open && !(c && c.w[c.cur] === 'sniper')) d *= 0.3; if (f.k === 'hoover' && !f.open) d *= 0.4; if (f.k === 'hog' && !f.open) d *= 0.15; if (f.wet > 0 && c && c.w[c.cur] !== 'hose') d *= 1.2; f.hp -= d; f.fl = 1; credit(c, Math.min(d, f.hp + d)); if (f.hp <= 0) killFoe(f, c); }
function killFoe(f, c) {
  f.dead = true; foes = foes.filter(q => q !== f); if (f.k === 'bub') { const n = spawnFoe('kit', f.x, f.z); if (n) n.st = 60; } else if (f.k === 'trojan') for (let i = 0; i < 6; i++) { const n = spawnFoe('kit', f.x + (i - 2.5) * 1.3, f.z + (i % 2) * 1.2, { sp: 1.35 }); if (n) n.st = 25; } else if (f.k === 'mouse') for (let i = 0; i < 4; i++) dropLoot(f.x + (i - 1.5) * 3, f.z, ['power', 'heal', 'power', 'bomb'][i]); const F = FOES[f.k]; tell('die', r1(f.x), r1(f.z), FOE_KEYS.indexOf(f.k), f.v); cw.combo++; cw.comboT = 170; cw.best = Math.max(cw.best, cw.combo); if (BARK_KINDS.has(f.k)) { cw.seen = cw.seen || {}; cw.seen[f.k] = (cw.seen[f.k] | 0) + 1; } const pts = F.pts * cwMult() * (f.m === 'dance' ? 3 : 1) * (f.s ? 5 : 1); cw.score += pts; if (cw.stats) cw.stats.kills++;
  if (f.burn > 0 && f.burnBy) { const N = foes.filter(g => !g.dead && !(g.burn > 0) && cwIn(g)).map(g => [Math.hypot(g.x - f.x, g.z - f.z), g]).filter(q => q[0] < 6).sort((a, b) => a[0] - b[0]).slice(0, 2); for (const [, g] of N) { g.burn = 100; g.burnBy = f.burnBy; } }      // fleas move on to the next cat
  if (c && c.pop > 0 && popQ.length < 14) popQ.push({ x: f.x, z: f.z, t: 7, c });
  if (c) { c.kills++; c.score += pts; c.p.score = c.kills; c.p.st.catKills++; if (perk(c, 'vamp') && ++c.vampN >= 7) { c.vampN = 0; c.hp = Math.min(c.max, c.hp + 4 * perk(c, 'vamp')); } }
  if (f.k === 'yarn') { catFire('ring', f.x, f.z, r01(), 10 + cw.wave, 0.15, 'yarn'); dropLoot(f.x, f.z, pick(['power', 'crate', 'heal'])); } else if (f.gift) dropLoot(f.x, f.z, f.gift); else if (r01() < CWG.kill[F.hp > 60 ? 1 : 0]) dropLoot(f.x, f.z, cwTreat());
}
const cwMult = () => Math.min(9, 1 + Math.floor(cw.combo / 20));

// ---------- pickups (host moves them, everyone sees the same ones) ----------
const lootGun = l => CWW_KEYS[1 + Math.floor((l.t / 78 + l.s) % (CWW_KEYS.length - 1))];
function dropLoot(x, z, k, roll) { if (loot.length < 12) loot.push({ id: cw.id++, k, x: clamp(x, -CWF.x + 2, CWF.x - 2), z: roll ? CW_FAR : Math.max(z, CWF.top), vx: rr(-0.05, 0.05), vz: 0.045, t: 0, s: ri(9), got: 0 }); }
function stepLoot(dt) {
  for (let i = loot.length - 1; i >= 0; i--) {
    const l = loot[i]; if (l.z < CWF.top + 1) { l.z += 0.5 * dt; continue; } l.t += dt; l.x += l.vx * dt; l.z += l.vz * dt; if (Math.abs(l.x) > CWF.x - 1) l.vx = -Math.sign(l.x) * Math.abs(l.vx); if (l.z > CWF.bot - 1 && l.t < 700) l.vz = -0.05; else if (l.z < 0 && l.vz < 0) l.vz = 0.045;
    if (!airHost()) continue; let need = 0; for (const p of players) { const c = dogOf(p); if (!cwUp(c)) continue; const bit = 1 << p.id; if (l.got & bit) continue; need++; const d = Math.hypot(p.x - l.x, p.z - l.z), pull = 6.5 * perk(c, 'magnet'); if (l.to === c || (pull && d < pull)) { l.x += (p.x - l.x) * 0.09 * dt; l.z += (p.z - l.z) * 0.09 * dt; } if (d < 2.3) { l.got |= bit; takeLoot(c, l); need--; } }
    if (l.t > 900 || !need) loot.splice(i, 1);
  }
}
function takeLoot(c, l) {
  let ex = 0; const k = l.k; c.p.st.pickups++; const juice = n => { if (cw.lk !== 2) c.pow = Math.min(100, c.pow + n); }; if (k === 'heal') { if (c.hp >= c.max) juice(35); c.hp = Math.min(c.max, c.hp + CWG.heal + 14 * perk(c, 'magnet')); } else if (k === 'bomb') { if (c.bombs >= c.bag) juice(35); c.bombs = Math.min(c.bag, c.bombs + 1); } else if (k === 'shield') c.shield = Math.min(3, c.shield + CWG.shield); else if (k === 'pup') c.pup = Math.min(2, c.pup + 1); else if (k === 'leash') cw.leash = Math.max(cw.leash, CWT.leash); else if (k === 'nap') cw.nap = CWT.nap; else if (CWT[k]) c[k] = CWT[k];
  else if (k === 'power') { c.hot = CWT.hot; gainXp(c); } else if (k === 'crate') { const g = lootGun(l); ex = CWW_KEYS.indexOf(g); const at = c.w.indexOf(g); if (at >= 0) { c.cur = at; gainXp(c, 2); } else { const s = c.w[1] ? c.cur : 1; const O = c.loan && c.loan.i === c.cur && c.loan.w === c.w[c.cur] ? c.loan : null, keep = clamp(O ? O.lv : c.lv[c.cur], 1, CW_LV);      // a new weapon is as good as the one in your paws. Borrowed gold moves across, and doesn't count
    c.w[s] = g; c.lv[s] = keep; c.xp[s] = 0; if (O && O.i === s) { O.w = g; c.lv[s] = CW_GOLD; } c.cur = s; } }
  tell('got', c.p.id, CWP_KEYS.indexOf(k), ex);
}
// how far this weapon is towards its next level, 0 to 1
function gunPart(c, i) { const l = c.lv[i]; return l > 0 && l < CW_LV ? (netRole === 'client' ? (i === c.cur ? c.part || 0 : 0) : clamp((c.xp[i] || 0) / CWG.need[l], 0, 1)) : 0; }
function gainXp(c, n = 1) { const i = c.cur, G = c.loan; if (G && G.i === i && G.w === c.w[i] && G.lv < CW_LV) { c.xp[i] += n; if (c.xp[i] >= CWG.need[G.lv]) { c.xp[i] = 0; G.lv++; tell('up', c.p.id, G.lv); } return; } if (c.lv[i] >= CW_LV) { handDown(c, n); return; } c.xp[i] += n; if (c.xp[i] >= CWG.need[c.lv[i]]) { c.xp[i] = 0; c.lv[i]++; tell('up', c.p.id, c.lv[i]); } }

// ---------- the timed ones ----------
let popQ = [];
const napOf = () => (cw.nap > 0 ? lerp(1, 0.36, Math.min(1, cw.nap / 40)) : 1);
function stepPopQ(dt) { for (let i = popQ.length - 1; i >= 0; i--) { const q = popQ[i]; if ((q.t -= dt) > 0) continue; popQ.splice(i, 1); if (q.sh) { tell('burst', q.c.p.id, r1(q.x), r1(q.z)); cwBlast(q.x, q.z, 6.5, 30 * tScale(), q.c, 0.5); continue; } tell('pop', r1(q.x), r1(q.z)); cwBlast(q.x, q.z, 3.1, 17 * tScale(), q.c, 0.5); } }
// with nobody close enough to share it, the leash finds the nearest cats by itself
function leashZaps() { const tied = new Set(leashLinks().flat()), out = []; for (const c of cwLive()) { if (tied.has(c)) continue; const N = foes.filter(f => !f.dead && cwIn(f)).map(f => [Math.hypot(f.x - c.p.x, f.z - c.p.z), f]).filter(q => q[0] < 13).sort((a, b) => a[0] - b[0]).slice(0, 2); for (const [, f] of N) out.push([c, f]); if (!N.length && cwBoss && !cwBoss.gone && bossDist(c.p.x, c.p.z) < 11) out.push([c, cwBoss]); } return out; }

// ---------- one small step of everything ----------
function airStep(dt, pads) {
  const H = airHost(); twEase(dt); cw.time += dt; if (cw.howl > 0) cw.howl -= dt; if (cw.leash > 0) cw.leash -= dt; if (cw.nap > 0) cw.nap -= dt; const slow = napOf(dt) * dt; if (H) stepPopQ(dt);
  for (const p of players) {
    const c = dogOf(p); for (const k of ['inv', 'roll', 'rollCd', 'sp', 'loafT', 'ramT', 'twirlT', 'dbl', 'hitFlash', ...CW_TIMED]) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); if (c.digT > 0 && (c.digT -= dt) <= 0) { c.digT = 0; digUp(c); } c.spin += 0.085 * dt; if (c.decoy && (c.decoy.t -= dt) <= 0) { boomFX(c.decoy.x, c.decoy.z, 0.6, 0xb388ff); c.decoy = null; }
    if (c.out) continue; const ox = p.x, oz = p.z;
    if (cwMine(p)) {
      if (c.down > 0) { const o = p.isBot ? { mx: 0, mz: 0 } : airInput(p, dt, pads); p.x = clamp(p.x + clamp(o.mx, -1, 1) * 0.05 * dt, -CWF.x, CWF.x); p.z = clamp(p.z + clamp(o.mz, -1, 1) * 0.05 * dt, CWF.top + 6, CWF.bot); pushDog(c, dt); c.fire = false; }
      else { const o = p.isBot ? cwBot(c, dt) : airInput(p, dt, pads); if (cw.phase === 'intro' && !p.isBot && !o.mx && !o.mz) { const [hx, hz] = cwSpot(p.id, players.length); o.mx = clamp((hx - p.x) * 0.3, -1, 1); o.mz = clamp((hz - p.z) * 0.3, -1, 1); } c.ta = cw.phase === 'clear' || cw.phase === 'intro' ? 0 : p.isBot ? autoAim(c) + Math.sin(cw.time * 0.05 + p.id * 2) * BOT_SKILL[cwBots()].wob : o.a ?? autoAim(c); c.ad = o.ad; runDog(c, o, dt); if (!cwBusy()) { if (edge(c, 'bomb', o.bomb)) { if (H) useBomb(c); else if (c.bombs > 0) c.n.b++; } if (edge(c, 'special', o.special) && c.sp <= 0) { if (H) useSp(c, o.mx, o.mz); else { c.sp = spTime(c); c.n.q++; c.sdx = o.mx; c.sdz = o.mz; doMove(c, spKey(c), p.x, p.z, o.mx, o.mz); } } if (edge(c, 'alt', o.alt) && c.pow >= altCost(c)) { if (H) useAlt(c, c.a); else c.n.p++; } if (edge(c, 'swap', o.swap)) { if (H) swapGun(c); else if (c.w[1]) c.n.k++; } } }
    } else if (c.tx !== undefined) { const q = Math.min(1, 0.32 * dt); p.x += (c.tx - p.x) * q; p.z += (c.tz - p.z) * q; if (Math.hypot(c.tx - p.x, c.tz - p.z) > 9) { p.x = c.tx; p.z = c.tz; } }
    c.bank += (clamp((p.x - ox) / dt * 3.2, -1, 1) - c.bank) * Math.min(1, 0.18 * dt); c.a = wrapAngle(c.a + wrapAngle(c.ta - c.a) * Math.min(1, (p.isBot ? 0.2 : 0.45) * dt));      // the short way round
    trackDog(c, dt); if (cwMine(p) && !cwBusy() && c.down <= 0) { barkPull(c, dt); p.x = clamp(p.x, -CWF.x, CWF.x); p.z = clamp(p.z, CWF.top + 3, CWF.bot); } c.gx = (p.x - ox) / dt; c.gz = (p.z - oz) / dt - cw.v; shoot(c, dt);
    if (H && cwUp(c)) {
      if (perk(c, 'guard') && c.shield < 1 && (c.guard += dt) > CWG.guard * 120 / (1 + perk(c, 'guard'))) { c.guard = 0; c.shield = 1; }
      if (c.giant > 0 && (c.tg = (c.tg || 0) + dt) > 8) { c.tg = 0; for (const f of foes.slice()) if (Math.hypot(f.x - p.x, f.z - p.z) < f.r + 2.5) hitFoe(f, 34 * tScale(), c); if (cwBoss && bossTouch(p.x, p.z, 2)) hitBoss(20 * tScale(), c); }
      if (tw.big > 1.4 && (c.tr = (c.tr || 0) + dt) > 8) { c.tr = 0; for (const f of foes.slice()) if (f.r < 1.7 && !f.en && Math.hypot(f.x - p.x, f.z - p.z) < f.r + 1.3) hitFoe(f, 40 * tScale(), c); }
      if (c.ramT > 0) { for (const f of foes.slice()) if (!c.ram.has(f.id) && Math.hypot(f.x - p.x, f.z - p.z) < f.r + 2) { c.ram.add(f.id); hitFoe(f, 80 * (1 + cw.wave * 0.16), c); } if (cwBoss && !c.ram.has(-1) && bossTouch(p.x, p.z, 1.6)) { c.ram.add(-1); hitBoss(120 * (1 + cw.wave * 0.16), c); } }
    }
    if (c.giant > 0) { c.inv = Math.max(c.inv, 5); if (c.giant - dt <= 0) c.inv = 70; } if (cwMine(p) && cwUp(c) && c.inv <= 0) { for (const f of foes) if (!f.en && !HARMLESS.has(f.k) && f.m !== 'dance' && !(f.st > 0) && !(tw.big > 1.4 && f.r < 1.3) && Math.hypot(f.x - p.x, f.z - p.z) < f.r * 0.72 + 0.5 * tw.big) { hurtDog(c, 20, p.x - f.x, p.z - f.z); break; } if (cwBoss && !cwBoss.gone && bossTouch(p.x, p.z, 0.1)) hurtDog(c, 27, p.x - cwBoss.x, p.z - cwBoss.z, true); }
  }
  if (H) { stepRescue(dt); stepChain(dt); packBond(); } stepLink(dt); stepFuse(dt); stepBang(dt); H ? stepFoes(slow) : easeFoes(dt); stepShots(slow); stepDanger(slow); stepLoot(dt); if (cw.leash > 0) stepLeash(dt);
}
// down but not out: a friend who stays close gets them up
function stepRescue(dt) {
  let up = 0, down = 0; for (const p of players) { const c = dogOf(p); if (c.out) continue; if (!(c.down > 0)) { up++; continue; } down++; let who = null; for (const q of players) { const d = dogOf(q); if (cwUp(d) && Math.hypot(q.x - p.x, q.z - p.z) < 3.4) { if (!who || perk(d, 'medic') > perk(who, 'medic')) who = d; } } if (who) { c.rev += dt * (perk(who, 'medic') ? 2 : 1); if (c.rev >= 70) { getUp(c, c.max * 0.6); who.saves++; if (perk(who, 'medic')) who.hp = Math.min(who.max, who.hp + 25); tell('saved', p.id, who.p.id); continue; } } else c.rev = Math.max(0, c.rev - dt * 0.5); if (!who) c.down -= dt; if (c.down <= 0) { if (cw.lives > 0) { cw.lives--; cw.lost = (cw.lost | 0) + 1; getUp(c, c.max); tell('life', cw.lives); } else { c.out = true; c.down = 0; tell('out', p.id); } } }
  if (!up && cw.phase !== 'clear' && cw.phase !== 'over') { cw.wipe += dt; if (cw.wipe > 125) { cw.wipe = 0; if (cw.lives > 0) { cw.lives--; cw.lost = (cw.lost | 0) + 1; tell('wipeShots', 0, 0, 99); showCenter('🐾', cw.lives === 0 ? 'Back on your paws. That was your last spare life' : `Back on your paws. Spare lives left: ${cw.lives}`, 90); players.map(dogOf).forEach(c => getUp(c, c.max * 0.8, 200)); } else cwLose(); } } else cw.wipe = 0;
}
// a live wire between neighbours: hurts cats and stops their shots
function leashLinks() { const l = cwLive().sort((a, b) => a.p.x - b.p.x), out = []; for (let i = 1; i < l.length; i++) { const a = l[i - 1].p, b = l[i].p; if (Math.hypot(a.x - b.x, a.z - b.z) < 17) out.push([l[i - 1], l[i]]); } return out; }
const segD = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
function stepLeash(dt) { cw.lt = (cw.lt || 0) + dt; const L = leashLinks(); for (let i = eshots.length - 1; i >= 0; i--) { const b = eshots[i]; if (L.some(([a, c]) => segD(b.x, b.z, a.p, c.p) < 0.7)) { sparkFX(b.x, b.z, 0x9f8bff, 2); eshots.splice(i, 1); } } if (cw.lt > 8) { cw.lt = 0; if (airHost()) for (const [a, c] of L) { for (const f of foes.slice()) if (segD(f.x, f.z, a.p, c.p) < f.r + 0.6) hitFoe(f, 9 * (1 + cw.wave * 0.16), a); if (cwBoss && segD(cwBoss.x, cwBoss.z, a.p, c.p) < 4) hitBoss(9 * (1 + cw.wave * 0.16), a); } if (airHost()) for (const [c, f] of leashZaps()) f === cwBoss ? hitBoss(5 * (1 + cw.wave * 0.16), c) : hitFoe(f, 7 * (1 + cw.wave * 0.16), c); } }

