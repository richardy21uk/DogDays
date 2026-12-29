// =====================================================================
// WEAPON PUNCH: makes every weapon read from where the match camera really is. A glow, a dark edge and a tail behind each shot,
//     a comic burst when one lands on a dog, jaws for a bite, a warning round a live bomb, and a stink cloud that looks like one.
//     Cat Waves has its own version of this (waves/shotglow.js), so none of it runs there.
// =====================================================================
const PUNCH = {      // sc: how much bigger the shot is drawn. halo: the glow. tail: length and width. pop: the burst on a dog
  blaster: { sc: 1, halo: 0, tail: [1.5, 0.75], pop: 1.7, c: 0x3fb2ff }, kibble: { sc: 1.75, halo: 1.0, tail: [1.5, 0.5], pop: 1.0, c: 0xffa23a }, tennis: { sc: 1.5, halo: 1.35, tail: [2.7, 0.72], pop: 1.9, c: 0xc8ff2e },
  squeaky: { sc: 1.35, halo: 1.8, tail: [1.9, 0.9], pop: 2.8, c: 0xffcf2e }, bone: { sc: 1.45, halo: 2.0, tail: [1.7, 1.0], pop: 2.4, c: 0xffe9b0 }, frisbee: { sc: 1.55, halo: 1.9, tail: [2.5, 1.15], pop: 2.4, c: 0xff5a42 },
  flea: { sc: 2.3, halo: 0.95, tail: [1.8, 0.42], pop: 0.85, c: 0xb4ff6a }, sniper: { sc: 1.9, halo: 1.4, tail: [5.5, 0.72], pop: 3.2, c: 0xffa040 }, hose: { sc: 1, halo: 0, tail: [0, 0], pop: 0, c: 0x5cc8ff }, hairball: { sc: 1.3, halo: 1.3, tail: [1.5, 0.7], pop: 1.6, c: 0xc79a80 },
};
const EDGE = 0x0c0826, HEAT = [0xc8ff2e, 0xf2ff3a, 0xffc42e, 0xff7a2a], heatOf = b => HEAT[Math.min(3, b.heat | 0)];
const inWaves = () => mode === 'waves' && state !== 'menu';
// effects grow with the distance to the camera, so they're as clear in the arena view as they are over the shoulder
const punchK = (x, z) => (inWaves() ? 1 : clamp(Math.hypot(camera.position.x - x, camera.position.y - 1, camera.position.z - z) / 19, 1, 1.7));
function popFX(x, y, z, c, s, life = 8) {
  if (s <= 0 || calm()) return; s *= 0.84; const r = rand(0, 6.283), P = VX.POP;
  vput(P, x, y, z, { s: s * 0.72, e: s * 1.32, r, life: life + 1, c: EDGE, a: 0.8, fade: 0.9 }); vput(P, x, y, z, { s: s * 0.55, e: s * 1.08, r, life: life + 2, c, a: 1, fade: 0.3, glow: 0.12 }); vput(P, x, y, z, { s: s * 0.32, e: s * 0.6, r: r + 0.3, life: life * 0.8, c: 0xffffff, a: 1, fade: 0.4 });
}
{ const b = muzzleFX; muzzleFX = function (p, w) { VX.sized(p ? punchK(p.x, p.z) : 1, () => b(p, w)); }; }
{ const b = bounceFX; bounceFX = function (type, x, z) {
  // a tennis ball gets hotter with every bounce, on everybody's screen
  if (type === 'tennis') { let q = null, d = 3; for (const L of [bullets, clientBullets.values()]) for (const o of L) if (o.type === 'tennis' && o.mesh) { const e = Math.hypot(o.mesh.position.x - x, o.mesh.position.z - z); if (e < d) { d = e; q = o; } } if (q) { q.heat = (q.heat | 0) + 1; if (!inWaves()) popFX(x, 1.4, z, heatOf(q), 1.1, 6); } }
  VX.sized(punchK(x, z), () => b(type, x, z));
}; }
{ const b = impactFx; impactFx = function (type, x, y, z, soft) {
  VX.sized(punchK(x, z), () => b(type, x, y, z, soft)); if (inWaves() || !soft) return; const K = PUNCH[type]; if (K) popFX(x + rand(-0.2, 0.2), y + 0.9, z + rand(-0.2, 0.2), type === 'blaster' ? barkInk.hoop[1] : K.c, K.pop * (type === 'kibble' || type === 'flea' ? rand(0.8, 1.2) : 1) * Math.min(1.3, punchK(x, z)), K.pop > 2.3 ? 10 : 7);
}; }

// ---------- what a shot looks like on the way ----------
const _shotDir = new THREE.Vector3();
function shotGlow(b) {
  const m = b.mesh, K = PUNCH[b.type]; if (!m || !K) return; const p = m.position, h = b.vx !== undefined ? Math.atan2(b.vx, b.vz) : b.h || 0, gold = b.owner && b.owner.golden;
  if (!b.big && K.sc !== 1 && b.type !== 'hose') { b.big = 1; m.scale.multiplyScalar(K.sc); }
  if (b.type === 'blaster') m.scale.setScalar((1 + (b.age || 0) * 0.008) * (1 + (punchK(p.x, p.z) - 1) * 0.6));
  const X = Math.sin(h), Z = Math.cos(h), c = b.type === 'tennis' ? (gold && !b.heat ? 0xffd23f : heatOf(b)) : b.type === 'kibble' ? (b.age < 9 ? 0xffc04a : b.age < 18 ? 0xff9a3a : 0xc47a3c) : gold ? 0xffd23f : b.type === 'blaster' ? barkInk.hoop[1] : K.c, k = 1 + (punchK(p.x, p.z) - 1) * 0.35, hot = 1 + (b.type === 'tennis' ? Math.min(3, b.heat | 0) * 0.18 : 0);
  // the glow sits just behind the shot as you see it, so the shot itself is always drawn over the top
  const bx = p.x + _shotDir.x * 0.55, by = p.y + _shotDir.y * 0.55, bz = p.z + _shotDir.z * 0.55, H = K.halo * k * hot;
  // water: one long jet, dark at the edge and white down the middle
  if (b.type === 'hose') { const w = (0.62 + Math.min(1, b.age / 20) * 0.5) * k, q = { dx: X, dy: 0, dz: Z, m: 2, st: 1.9 }; VX.now(VX.BLOB, bx, by, bz, w * 1.15, 0x06307a, 0.4, q); VX.now(VX.BLOB, p.x, p.y, p.z, w * 0.85, gold ? 0xffd23f : 0x2a9cff, 0.75, q); VX.now(VX.BLOB, p.x - _shotDir.x * 0.2, p.y - _shotDir.y * 0.2, p.z - _shotDir.z * 0.2, w * 0.4, 0xffffff, 0.7, q); return; }
  VX.now(VX.BLOB, p.x, 0.09, p.z, Math.max(0.55, K.halo * 0.6), 0x000000, 0.34, { m: 1 });
  const L = K.tail[0] * k * hot * Math.min(1, (b.age || 0) / 5), W = K.tail[1] * k * hot;
  if (L > 0.3) { const q = { dx: X, dy: 0, dz: Z, m: 2 }, o = (L + W) / 2 - W * 0.35; VX.now(VX.TAIL, bx - X * o, by - 0.05, bz - Z * o, W * 1.2, EDGE, 0.2, { ...q, st: L }); VX.now(VX.TAIL, bx - X * o, by, bz - Z * o, W * 0.72, c, 0.55, { ...q, st: L, glow: 0.2 }); }
  if (H) { VX.now(VX.BLOB, bx, by, bz, H * 1.15, EDGE, 0.3); VX.now(VX.BLOB, bx, by, bz, H * 0.86, c, 0.52, { glow: 0.15 }); if (gold) VX.now(VX.SPARK, bx, by, bz, H * 1.15, 0xfff3b0, 0.55, { r: b.age * 0.12, glow: 0.8 }); }
}
// a squeaky duck shows who it's after, so they get the chance to dodge
function duckLock(b, t) {
  const p = b.mesh.position, h = b.vx !== undefined ? Math.atan2(b.vx, b.vz) : b.h || 0; let who = null, bd = 13;
  for (const q of players) { if (!q.alive || q === b.owner || (b.owner && !canHurt(b.owner, q))) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(wrapAngle(Math.atan2(dx, dz) - h)) < 1.1) { bd = d; who = q; } }
  if (!who) return; const u = 1 - bd / 13; VX.now(VX.AIM, who.x, 0.13, who.z, 5.2 - u * 1.9, EDGE, 0.5, { m: 1, r: t * 0.002 }); VX.now(VX.AIM, who.x, 0.14, who.z, 5 - u * 1.9, u > 0.6 && t % 200 < 100 ? 0xffffff : 0xffcf2e, 0.55 + u * 0.4, { m: 1, r: t * 0.002 });
}
// the sniper's sight: a proper beam, stopping where the acorn would. Yours is bright, and other dogs' are faint, so you can tell when you're being lined up
drawLaser = function () {};
function laserLine(p, me, t) {
  const X = Math.sin(p.angle), Z = Math.cos(p.angle), sx = p.x + X * 1.9 * p.sizeMul, sz = p.z + Z * 1.9 * p.sizeMul; let d = 0.4;
  while (d < 40) { const x = sx + X * d, z = sz + Z * d; if (Math.abs(x) > HALF || Math.abs(z) > HALF || obstacles.some(o => o.active && Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz)) break; let hit = false; for (const q of players) if (q !== p && q.alive && Math.hypot(q.x - x, q.z - z) < q.r) { hit = true; break; } if (hit) break; d += 0.4; }
  const ready = !(p.reloadT > 0) && !(p.cooldown > 0), a = (me ? 0.85 : 0.4) * (ready ? 1 : 0.4), w = me ? 0.2 : 0.13, mx = sx + X * d / 2, mz = sz + Z * d / 2, q = { dx: X, dy: 0, dz: Z, m: 2, st: d };
  VX.now(VX.STREAK, mx, 1.5, mz, w * 2, 0x3a0008, a * 0.5, q); VX.now(VX.STREAK, mx, 1.5, mz, w, 0xff2a3c, a, { ...q, glow: 0.4 }); VX.now(VX.BLOB, sx + X * d, 1.5, sz + Z * d, (me ? 0.55 : 0.35) * (1 + Math.sin(t * 0.02) * 0.15), 0xff3a48, a, { glow: 0.5 });
}
// a live bomb: the ring is as big as the blast, and it blinks faster as the fuse runs out
function bombWarn(m, kind, left, t) {
  const p = m.position, R = kind === 'stink' ? THROWABLES.stink.radius : kind === 'bomblet' ? 3.4 : kind === 'cluster' ? 3.2 : THROWABLES.bomb.radius, c = kind === 'stink' ? 0xa6e04a : 0xff4a3a, u = clamp(1 - left / 90, 0, 1), on = Math.sin(t * (0.008 + u * 0.03)) > 0;
  VX.now(VX.BLOB, p.x + _shotDir.x * 0.6, p.y + _shotDir.y * 0.6, p.z + _shotDir.z * 0.6, 1.5, EDGE, 0.35); VX.now(VX.BLOB, p.x + _shotDir.x * 0.6, p.y + _shotDir.y * 0.6, p.z + _shotDir.z * 0.6, on ? 1.25 : 1.05, on ? 0xffffff : c, 0.5, { glow: 0.1 });
  if (kind === 'bomblet') return; VX.now(VX.LINE, p.x, 0.1, p.z, R * 2.17, on ? 0xffffff : c, 0.45 + u * 0.5, { m: 1, r: t * 0.0008 }); if (u > 0.15) VX.now(VX.BLOB, p.x, 0.095, p.z, R * 2.2 * u, c, on ? 0.17 : 0.1, { m: 1 });
}

// ---------- a bite: jaws snap shut in front of the dog ----------
function biteFX(p) {
  const s = p.sizeMul || 1, x = p.x + Math.sin(p.angle) * 1.9 * s, z = p.z + Math.cos(p.angle) * 1.9 * s, k = 1.9 * s * Math.min(1.25, punchK(x, z)), g = k * 0.6;
  for (const u of [1, -1]) vput(VX.FANG, x, 2.1, z - g * u, { vz: g * u / 5.5, drag: 0.02, s: k, e: k * 1.05, r: u > 0 ? 0 : Math.PI, life: 11, c: 0xffffff, a: 1, fade: 0.35, floor: false });
  vput(VX.SLASH, x, 1.3, z, { m: VM.flat, r: p.angle - Math.PI / 2, s: k * 1.1, e: k * 1.7, life: 10, c: 0xffffff, a: 0.65, glow: 0.3 });
  const near = [...players.filter(q => q !== p && q.alive && q.invuln <= 0 && canHurt(p, q)), ...npcs.filter(n => n.alive)].find(q => { const dx = q.x - p.x, dz = q.z - p.z; return Math.hypot(dx, dz) < 2.9 * s + 0.3 && Math.abs(wrapAngle(Math.atan2(dx, dz) - p.angle)) < 1; });
  if (near) { vput(VX.POP, near.x, 1.9, near.z, { wait: 4, s: 1.6, e: 3.3, life: 9, c: EDGE, a: 0.8, fade: 1 }); vput(VX.POP, near.x, 1.95, near.z, { wait: 4, s: 1.3, e: 2.7, life: 8, c: 0xff4a4a, a: 1, fade: 0.4 }); vput(VX.POP, near.x, 2, near.z, { wait: 4, s: 0.7, e: 1.4, life: 7, c: 0xffffff, a: 1, fade: 0.4 }); vBits(VX.CHIP, 5, near.x, 1.6, near.z, { v0: 0.05, v1: 0.13, u0: 0.06, u1: 0.16, g: 0.011, s: 0.2, life: 30, vr: 0.4, c: 0xfffaf0 }); }
}

// ---------- stink: rolling puffs and rising bubbles, with an edge you can see ----------
let gasNow = []; renderGas = function (list) { gasNow = list || []; };
function gasFX(dt, t) {
  for (const g of gasNow) { const k = clamp(g.t / 50, 0, 1); VX.now(VX.BLOB, g.x, 0.1, g.z, g.r * 2.6, 0x3f5210, 0.6 * k, { m: 1 }); VX.now(VX.LINE, g.x, 0.11, g.z, g.r * 2.17, 0xf0ff8a, 0.85 * k, { m: 1, r: t * 0.0004 }); if (g.t < 25) continue;
    for (let i = vN(1.05 * dt); i-- > 0;) { const a = rand(0, 6.283), d = Math.sqrt(dice()) * g.r * 0.8; vput(VX.PUFF, g.x + Math.cos(a) * d, rand(0.3, 1.1), g.z + Math.sin(a) * d, { vx: -Math.sin(a) * 0.012, vz: Math.cos(a) * 0.012, vy: rand(0.004, 0.014), s: 1.7, e: rand(2.6, 3.6), life: rand(50, 80), in: 14, c: pick([0xe6f04a, 0xc3cf2e, 0xf4f78a]), c2: 0xb4c22a, a: 0.78, vr: rand(-0.02, 0.02) }); }
    if (dice() < 0.12 * dt) { const a = rand(0, 6.283), d = Math.sqrt(dice()) * g.r * 0.85; vput(VX.BUBBLE, g.x + Math.cos(a) * d, 0.3, g.z + Math.sin(a) * d, { vy: rand(0.02, 0.045), s: 0.15, e: rand(0.35, 0.7), life: rand(30, 55), c: 0xf6ffb0, a: 1, fade: 0.4 }); } }
}

// ---------- reloading: something drops out, and the gun glints when it's ready ----------
const EMPTY = { blaster: [VX.PUFF, 0xe6f4ff, 2], kibble: [VX.CRUMB, 0xb07a40, 5], tennis: [VX.FUZZ, 0xd4ff3a, 3], squeaky: [VX.FEATHER, 0xffe26a, 3], bone: [VX.CHIP, 0xfff4da, 2], frisbee: [VX.CHIP, 0xff7a5c, 3], flea: [VX.BUG, 0xa5745c, 4], hose: [VX.DROP, 0xc4ecff, 6], sniper: [VX.CHIP, 0xb98452, 3] };
{ const b = sfx.reloadStart; sfx.reloadStart = (id, w) => { b(id, w); const p = players[id], E = EMPTY[w]; if (!p || !p.model || !E || inWaves()) return; vBits(E[0], E[2], p.x + Math.sin(p.angle) * 0.9, 1.5, p.z + Math.cos(p.angle) * 0.9, { v0: 0.02, v1: 0.06, u0: 0.05, u1: 0.11, g: E[0] === VX.PUFF ? 0 : 0.01, s: 0.26, life: 34, vr: 0.3, c: E[1] }); }; }
{ const b = sfx.reloadDone; sfx.reloadDone = (id, w) => { b(id, w); const p = players[id]; if (!p || !p.model || inWaves() || !WEAPONS[w]) return; const m = muzzleAt(p), me = p === localDog(); vput(VX.SPARK, m.x, m.y + 0.25, m.z, { s: 0.3, e: me ? 1.7 : 1, life: 12, r: 0, vr: 0.06, c: 0xffffff, glow: 0.9 }); if (me) vput(VX.RING, p.x, 0.14, p.z, { m: VM.flat, s: 1.4, e: 3.6, life: 13, c: PUNCH[w].c, a: 0.7, glow: 0.4 }); }; }
// the bone's back in your paw
sfx.boneCatch = id => { const p = players[id]; if (!p) return; const x = p.x + Math.sin(p.angle) * 1.1, z = p.z + Math.cos(p.angle) * 1.1; vput(VX.RING, x, 1.6, z, { s: 2.6, e: 0.4, life: 9, c: 0xfff1c4, a: 0.9, glow: 0.4 }); vput(VX.SPARK, x, 1.8, z, { s: 0.5, e: 1.9, life: 10, c: 0xfffbe6, glow: 1 }); soundAt(p.x, p.z, () => wplay('rc_bone', 0.8, 1.25)); }; SFX_OK.add('boneCatch');

onFrame(function (dt, t) {
  if (inWaves() || state === 'menu') { VX.flush(); return; } const d = paused && netRole !== 'client' ? 0 : dt * timeScale * (killcam && netRole !== 'client' ? 0.3 : 1); camera.getWorldDirection(_shotDir);
  try {
    gasFX(d, t); for (const L of [bullets, clientBullets.values()]) for (const b of L) { if (b.mesh && ['bomb', 'stink', 'cluster', 'bomblet'].includes(b.type)) bombWarn(b.mesh, b.type, 90 - (b.age || 0), t); else { shotGlow(b); if (b.type === 'squeaky' && b.mesh) duckLock(b, t); } }
    for (const b of bombs) bombWarn(b.mesh, b.kind, b.fuse, t); const me = localDog();
    if (state === 'playing' || state === 'roundEnd') for (const p of players) { if (!p.alive || !p.model) { p._bit = 0; continue; } if (p.biteAnim > (p._bit || 0) + 3) biteFX(p); p._bit = p.biteAnim; if (p.weapon === 'sniper' && state === 'playing' && !p.carrying) laserLine(p, p === me, t); }
  } catch (e) { if (!VX.warned2) { VX.warned2 = 1; console.warn('weapon punch', e); } }
  VX.flush();
});
