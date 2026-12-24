const LITE = () => settings.quality === 'low' || !!window.__autoLow;
const _gm = new THREE.Matrix4(), _gp = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gs = new THREE.Vector3(), _gu = new THREE.Vector3(0, 1, 0), _gd = new THREE.Vector3(), _gc = new THREE.Color(), _ge = new THREE.Euler();
const instPool = (geo, mat, cap, order = 0) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 1; m.frustumCulled = false; m.renderOrder = order;   /* one invisible copy, so the graphics card has it ready */ m.setColorAt(0, _gc.set(0xffffff)); scene.add(m); return m; };
// ---------- stains: a handful of painted shapes, stamped by the hundred ----------
function stainTex(kind) {
  return canvasTex('stain_' + kind, 256, 256, (c, w) => {
    const R = mkRng(kind.length * 97 + kind.charCodeAt(kind.length - 1) * 31), r01 = (a, b) => a + R() * (b - a), dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, C = 128;
    c.clearRect(0, 0, w, w); c.fillStyle = '#fff';
    const blobby = (r, wob, n = 48) => { const ph = [R() * 6, R() * 6, R() * 6]; c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = r * (1 + wob * (Math.sin(a * 3 + ph[0]) * 0.5 + Math.sin(a * 5 + ph[1]) * 0.35 + Math.sin(a * 9 + ph[2]) * 0.25)); c.lineTo(C + Math.cos(a) * q, C + Math.sin(a) * q); } c.fill(); };
    if (kind === 'pool') blobby(104, 0.1);
    else if (kind === 'smear') { for (let i = 0; i < 26; i++) { const y = C + r01(-34, 34), x0 = r01(8, 60), x1 = r01(150, 248), t = r01(3, 11) * (1 - Math.abs(y - C) / 50); c.globalAlpha = r01(0.5, 1); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - t, x1, y + r01(-3, 3)); c.quadraticCurveTo((x0 + x1) / 2, y + t, x0, y); c.fill(); } c.globalAlpha = 1; }
    else if (kind === 'drip') { blobby(44, 0.35); for (let i = 0; i < 9; i++) { const x = C + r01(-46, 46), l = r01(20, 112), t = r01(2, 6); c.fillRect(x - t / 2, C, t, l); dot(x, C + l, t * 0.9); } for (let i = 0; i < 20; i++) dot(C + r01(-100, 100), C + r01(-105, 30), r01(1.5, 7)); }
    else if (kind === 'paw') { c.beginPath(); c.ellipse(C, C + 34, 52, 42, 0, 0, 7); c.fill(); for (const [x, y] of [[-58, -20], [-22, -58], [22, -58], [58, -20]]) { c.beginPath(); c.ellipse(C + x, C + y, 19, 26, 0, 0, 7); c.fill(); } }
    else { const big = kind === 'a' ? 58 : kind === 'b' ? 46 : 34; blobby(big, 0.22); for (let i = 0; i < 16; i++) { const a = R() * 6.28, l = r01(big, 116), t = r01(3, 9); c.save(); c.translate(C, C); c.rotate(a); c.beginPath(); c.moveTo(big * 0.6, -t); c.quadraticCurveTo(l * 0.8, -t * 0.25, l, 0); c.quadraticCurveTo(l * 0.8, t * 0.25, big * 0.6, t); c.fill(); dot(l, 0, t * r01(0.5, 1)); c.restore(); } for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = r01(big + 10, 122); dot(C + Math.cos(a) * d, C + Math.sin(a) * d, r01(1, 5.5) * (1.3 - d / 128)); } }
  });
}
const stainMat = k => new THREE.MeshStandardMaterial({ map: stainTex(k), bumpMap: stainTex(k), bumpScale: 1.5, transparent: true, opacity: 0.95, roughness: 0.6, envMapIntensity: 0.25, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const BL = { on: false };
function goreInit() {
  if (BL.on) return; BL.on = true; const q = LITE() ? 0.45 : 1, plane = new THREE.PlaneGeometry(2, 2); BL.q = q;
  BL.st = {}; for (const [k, cap] of [['a', 170], ['b', 170], ['c', 200], ['smear', 130], ['pool', 40], ['paw', 90], ['drip', 60]]) { const n = Math.round(cap * q), m = instPool(plane, stainMat(k), n, 8); m.receiveShadow = true; BL.st[k] = { m, n, i: 0, grow: [] }; }
  // drops in flight
  BL.N = Math.round(1700 * q); BL.d = instPool(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0 }), BL.N); BL.drops = [];
  // chunks
  const wet = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, vertexColors: false }), meat = (() => { const g0 = new THREE.IcosahedronGeometry(0.15, 3); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.32 * Math.sin(x * 31 + 1) * Math.sin(y * 27 + 2) + 0.2 * Math.sin(z * 43); p.setXYZ(i, x * k * 1.25, y * k * 0.8, z * k); } g.computeVertexNormals(); return g; })();
  const ball = (r, x, y, z) => new THREE.SphereGeometry(r, 10, 8).translate(x, y, z), bone = mergeGeometries([new THREE.CylinderGeometry(0.045, 0.045, 0.4, 8), ball(0.075, 0.05, 0.21, 0), ball(0.075, -0.05, 0.21, 0), ball(0.075, 0.05, -0.21, 0), ball(0.075, -0.05, -0.21, 0)]);
  const rib = mergeGeometries([0, 1, 2].map(i => new THREE.TorusGeometry(0.2 - i * 0.02, 0.028, 6, 14, 3.6).translate(0, 0, (i - 1) * 0.1)).concat([new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8).rotateX(Math.PI / 2).translate(0, -0.19, 0)]));
  const gut = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.42, 0, 0], [-0.26, 0.07, 0.1], [-0.08, -0.05, -0.05], [0.08, 0.06, 0.12], [0.2, -0.04, -0.08], [0.4, 0.03, 0.03]].map(v => new THREE.Vector3(...v))), 34, 0.055, 8), gp = gut.attributes.position; { const c = new THREE.Vector3(); for (let i = 0; i <= 34; i++) { gut.parameters.path.getPointAt(i / 34, c); const k = 0.72 + 0.42 * Math.abs(Math.sin(i / 34 * Math.PI * 6)); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; gp.setXYZ(n, c.x + (gp.getX(n) - c.x) * k, c.y + (gp.getY(n) - c.y) * k, c.z + (gp.getZ(n) - c.z) * k); } } gut.computeVertexNormals(); }
  const eye = new THREE.SphereGeometry(0.11, 18, 14), ec = []; for (let i = 0; i < eye.attributes.position.count; i++) { const z = eye.attributes.position.getZ(i) / 0.11; _gc.set(z > 0.93 ? 0x0c0908 : z > 0.74 ? 0x7a4420 : z < -0.86 ? 0xa01818 : 0xfbf6ee); ec.push(_gc.r, _gc.g, _gc.b); } eye.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3));
  const eyeM = new THREE.MeshStandardMaterial({ roughness: 0.08, vertexColors: true }), bm = new THREE.MeshStandardMaterial({ color: 0xf3e9d2, roughness: 0.45 });
  BL.ch = {}; for (const [k, g, mt, cap, r] of [['meat', meat, wet(0xffffff), 110, 0.13], ['bone', bone, bm, 40, 0.08], ['rib', rib, bm, 26, 0.12], ['gut', gut, wet(0xffffff), 22, 0.07], ['eye', eye, eyeM, 14, 0.11]]) { const n = Math.max(6, Math.round(cap * q)), m = instPool(g, mt, n); m.castShadow = !LITE(); BL.ch[k] = { m, n, r, a: [], _n: 0 }; } BL.warm = 4;
}
const MEATS = [0x9c1a1a, 0x7a1010, 0xb8483f, 0x8a1f1a], REDS = [0x6a0303, 0x520202, 0x7d0606, 0x5c0202];
function stain(k, x, z, r, rot = dice() * 6.28, stretch = 1, grow = 7, y = 0.052) {
  if (gore !== 'full' || Math.abs(x) > HALF - 0.25 || Math.abs(z) > HALF - 0.25) return; goreInit();
  const S = BL.st[k], i = S.i++ % S.n; S.m.count = Math.max(S.m.count, Math.min(S.n, i + 1)); const o = { i, x, y: y + (S.i % 60) * 0.0002, z, r, rot, stretch, t: 0, grow, wall: null }; S.grow = S.grow.filter(g => g.i !== i); S.grow.push(o); setStain(S, o, 0.25); S.m.setColorAt(i, _gc.set(pick(REDS)).multiplyScalar(k === 'pool' ? 0.8 : rand(0.75, 1.15))); S.m.instanceColor.needsUpdate = true;
}
function setStain(S, o, k) {
  if (o.wall) { _gq.setFromEuler(_ge.set(0, o.wall, 0)); _gs.set(o.r, o.r * (0.7 + 0.5 * k), 1); }
  else { _gq.setFromEuler(_ge.set(-Math.PI / 2, 0, o.rot, 'XYZ')); _gs.set(o.r * o.stretch * k, o.r * k, 1); }
  S.m.setMatrixAt(o.i, _gm.compose(_gp.set(o.x, o.y, o.z), _gq, _gs)); S.m.instanceMatrix.needsUpdate = true;
}
function wallStain(x, y, z, r, ang) { goreInit(); const S = BL.st.drip, i = S.i++ % S.n; S.m.count = Math.max(S.m.count, Math.min(S.n, i + 1)); const o = { i, x, y, z, r, t: 0, grow: 50, wall: ang || 1e-6 }; S.grow = S.grow.filter(g => g.i !== i); S.grow.push(o); setStain(S, o, 0.2); S.m.setColorAt(i, _gc.set(pick(REDS))); S.m.instanceColor.needsUpdate = true; }
function drop(x, y, z, vx, vy, vz, s = 0.06) { if (gore !== 'full') return; goreInit(); if (BL.drops.length >= BL.N) return; BL.drops.push({ x, y, z, vx, vy, vz, s, t: 0, c: pick(REDS) }); }
function sprayG(x, y, z, dx, dy, dz, n, speed, spread, size = 0.06) {
  if (gore !== 'full') return; goreInit(); n = Math.round(n * BL.q);
  for (let i = 0; i < n; i++) { const k = speed * (0.35 + dice() * 0.9), a = dice() * 6.28, b = dice() * spread; drop(x + rand(-0.12, 0.12), y + rand(-0.12, 0.12), z + rand(-0.12, 0.12), dx * k + Math.cos(a) * b, dy * k + rand(-0.2, 1) * b, dz * k + Math.sin(a) * b, size * (0.26 + dice() ** 3 * 1.05)); }
}
const mist = (x, y, z, n, sz = 1) => { for (let i = 0; i < n * (LITE() ? 0.5 : 1); i++) addSprite({ x: x + rand(-0.4, 0.4), y: y + rand(-0.4, 0.5), z: z + rand(-0.4, 0.4), vx: rand(-0.05, 0.05), vy: rand(0, 0.04), vz: rand(-0.05, 0.05), color: pick([0x8e0000, 0x6b0000, 0xa31212]), size: sz * rand(0.6, 1.3), grow: 0.045, life: rand(20, 38), opacity: 0.42 }); };
function chunk(k, x, y, z, vx, vy, vz, s = 1) { goreInit(); const C = BL.ch[k]; if (C.a.length >= C.n) C.a.shift(); C.a.push({ x, y, z, vx, vy, vz, s, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6))), wx: rand(-0.35, 0.35), wy: rand(-0.35, 0.35), wz: rand(-0.35, 0.35), t: 0, rest: false, hits: 0, c: k === 'meat' ? pick(MEATS) : k === 'gut' ? pick([0xd98a8a, 0xc97076]) : 0xffffff }); }
function gibBurst(x, y, z, power, set) { for (const k in set) for (let i = 0; i < Math.ceil(set[k] * (LITE() ? 0.5 : 1)); i++) { const a = dice() * 6.28, s = power * rand(0.35, 1); chunk(k, x + Math.cos(a) * 0.25, y + rand(-0.4, 0.4), z + Math.sin(a) * 0.25, Math.cos(a) * s, power * rand(0.7, 1.7), Math.sin(a) * s, rand(0.7, 1.35)); } }
// solid things to bounce off: walls and props
function propTop(o) { if (o._top === undefined) { const b = new THREE.Box3().setFromObject(o.mesh); o._top = Number.isFinite(b.max.y) ? Math.max(0.3, b.max.y - (o.mesh.position.y || 0)) : 2; } return o._top; }
function pushOut(p, r) {      // returns 1 for a side, 2 for landing on top
  let hit = 0; const L = HALF - r; if (p.x > L) { p.x = L; hit = 1; } else if (p.x < -L) { p.x = -L; hit = 1; } if (p.z > L) { p.z = L; hit = 1; } else if (p.z < -L) { p.z = -L; hit = 1; }
  for (const o of obstacles) { if (o.active === false) continue; const ox = o.hx + r - Math.abs(p.x - o.x), oz = o.hz + r - Math.abs(p.z - o.z); if (ox <= 0 || oz <= 0) continue; const top = propTop(o) + r, oy = top - p.y; if (oy <= 0) continue; if (oy < 0.45 && oy < ox && oy < oz) { p.y = top; hit = 2; } else if (ox < oz) { p.x += (p.x < o.x ? -1 : 1) * ox; hit = 1; } else { p.z += (p.z < o.z ? -1 : 1) * oz; hit = 1; } }
  return hit;
}
const wetPools = [];
function stepBlood(dt) {
  if (!BL.on) return;
  for (const k in BL.st) { const S = BL.st[k]; for (let i = S.grow.length - 1; i >= 0; i--) { const o = S.grow[i]; o.t += dt; const u = Math.min(1, o.t / o.grow); setStain(S, o, 1 - (1 - u) * (1 - u)); if (u >= 1) S.grow.splice(i, 1); } }
  const D = BL.drops, W = HALF - 0.06; let ns = 0;
  for (let i = D.length - 1; i >= 0; i--) {
    const p = D[i]; p.vy -= 0.016 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.t += dt; let dead = p.t > 260;
    if (p.y < 0.05) { dead = true; if (ns < 26 && dice() < 0.16 + p.s * 8) { ns++; const sp = Math.hypot(p.vx, p.vz); stain(p.s > 0.045 ? pick(['a', 'b']) : 'c', p.x, p.z, clamp(p.s * rand(6, 13), 0.12, 0.9), sp > 0.09 ? -Math.atan2(p.vz, p.vx) : undefined, 1 + Math.min(1.5, sp * 5)); } }
    else if (Math.abs(p.x) > W || Math.abs(p.z) > W) { dead = true; if (p.y < 2.1 && dice() < 0.5) { const sx = Math.abs(p.x) > W; wallStain(sx ? Math.sign(p.x) * (HALF - 0.03) : p.x, Math.max(0.55, p.y), sx ? p.z : Math.sign(p.z) * (HALF - 0.03), clamp(p.s * 12, 0.25, 0.8), sx ? (p.x > 0 ? -Math.PI / 2 : Math.PI / 2) : (p.z > 0 ? Math.PI : 0)); } }
    if (dead) { D[i] = D[D.length - 1]; D.pop(); }
  }
  const m = BL.d; m.count = Math.max(D.length, BL.warm-- > 0 ? 1 : 0); for (let i = 0; i < D.length; i++) { const p = D[i]; _gd.set(p.vx, p.vy, p.vz); const l = _gd.length(); if (l > 1e-4) _gq.setFromUnitVectors(_gu, _gd.multiplyScalar(1 / l)); else _gq.identity(); const st = 1 + Math.min(0.9, l * 2.2); m.setMatrixAt(i, _gm.compose(_gp.set(p.x, p.y, p.z), _gq, _gs.set(p.s / Math.sqrt(st), p.s * st, p.s / Math.sqrt(st)))); m.setColorAt(i, _gc.set(p.c)); }
  if (D.length || m._had) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } m._had = D.length;
  // chunks bounce, roll, leave marks and can be kicked
  for (const k in BL.ch) { const C = BL.ch[k]; let moved = false;
    for (let i = C.a.length - 1; i >= 0; i--) { const c = C.a[i]; c.t += dt; const r = C.r * c.s;
      if (c.rest) for (const p of players) if (p.alive && Math.abs(p.x - c.x) < 0.7 && Math.abs(p.z - c.z) < 0.7 && Math.hypot(p.vx, p.vz) > 0.05) { c.rest = false; c.vx = p.vx * 1.3 + rand(-0.04, 0.04); c.vz = p.vz * 1.3 + rand(-0.04, 0.04); c.vy = 0.1; c.wx = rand(-0.3, 0.3); c.wz = rand(-0.3, 0.3); }
      if (!c.rest) { moved = true; c.vy -= 0.018 * dt; const ox = c.x, oz = c.z; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const h = pushOut(c, r); if (h === 1) { if (Math.abs(c.x - ox - c.vx * dt) > 1e-4) c.vx *= -0.4; if (Math.abs(c.z - oz - c.vz * dt) > 1e-4) c.vz *= -0.4; }
        if (c.y < r || h === 2) { if (c.y < r) c.y = r; const hard = -c.vy; c.vy = hard > 0.05 ? hard * (k === 'eye' ? 0.62 : k === 'bone' ? 0.42 : 0.22) : 0; const f = Math.pow(k === 'eye' ? 0.97 : 0.8, dt); c.vx *= f; c.vz *= f; c.wx = c.vz / r * 0.6; c.wz = -c.vx / r * 0.6; c.wy *= 0.7;
          if (hard > 0.06 && c.hits++ < 4 && gore === 'full' && k !== 'eye') { stain(pick(['b', 'c']), c.x, c.z, rand(0.18, 0.42) * c.s); if (hard > 0.16) sfx.squelch(c.x, c.z); }
          if (Math.hypot(c.vx, c.vz) < 0.006 && c.vy < 0.01) c.rest = true; }
        else if (c.t < 70 && k !== 'eye' && gore === 'full' && dice() < 0.22 * dt) drop(c.x, c.y, c.z, c.vx * 0.4, 0, c.vz * 0.4, rand(0.025, 0.05));
        _gq.setFromEuler(_ge.set(c.wx * dt, c.wy * dt, c.wz * dt)); c.q.premultiply(_gq); }
      if (c.t > 1600) { moved = true; if (c.t > 1660) { C.a.splice(i, 1); continue; } } }
    if (moved || C._n !== C.a.length) { C.m.count = C.a.length; C.a.forEach((c, i) => { const s = c.s * (c.t > 1600 ? Math.max(0.01, 1 - (c.t - 1600) / 60) : 1); C.m.setMatrixAt(i, _gm.compose(_gp.set(c.x, c.y, c.z), c.q, _gs.set(s, s, s))); C.m.setColorAt(i, _gc.set(c.c)); }); C.m.instanceMatrix.needsUpdate = true; C.m.instanceColor.needsUpdate = true; C._n = C.a.length; } }
  // red paw prints from anyone who has trodden in a puddle
  for (const p of players) { if (!p.alive || !p.model) continue; if (wetPools.some(w => Math.hypot(w.x - p.x, w.z - p.z) < w.r)) p._wet = 9; if (p._wet > 0) { const l = p._wp || (p._wp = { x: p.x, z: p.z, s: 1 }); if (Math.hypot(p.x - l.x, p.z - l.z) > 0.62) { l.x = p.x; l.z = p.z; l.s = -l.s; const a = p.angle || 0; stain('paw', p.x + Math.cos(a) * 0.24 * l.s, p.z - Math.sin(a) * 0.24 * l.s, 0.1 + 0.014 * p._wet, a, 1, 2); p._wet--; } } }
}

// swap the old droplets, stains and bursts for the new ones
const fluffGeo = mergeGeometries([[0, 0, 0, 0.13], [0.11, 0.03, 0.02, 0.09], [-0.09, 0.05, 0.05, 0.1], [0.01, 0.1, -0.05, 0.09], [-0.02, -0.07, 0.07, 0.09]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)));
{ const b = spawnParticle; spawnParticle = function (o) { if (fluffMats.includes(o.mat) && (!o.geo || o.geo === partGeo)) { o.geo = fluffGeo; o.grav = 0.006; o.spin = 0.05; o.life = 150; } if (gore === 'full' && bloodMats.includes(o.mat)) return drop(o.x, o.y, o.z, o.vx || 0, o.vy || 0, o.vz || 0, 0.05 * (o.size || 1)); return b(o); }; }
{ const b = addDecal; addDecal = function (x, z, r, mat) { if (mat && mat !== decalMat) return b(x, z, r, mat); stain(pick(['a', 'b', 'c']), x, z, r * 1.5); }; }
addPool = function (x, z, r) { if (gore !== 'full' || Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1) return; stain('pool', x, z, r * 0.62, undefined, rand(0.9, 1.25), 260, 0.049); wetPools.push({ x, z, r: r * 0.5 }); if (wetPools.length > 30) wetPools.shift(); };
{ const b = bleed; bleed = function (x, z, dx, dz, big, y = 1.5) {
  if (gore !== 'full') return b(x, z, dx, dz, big, y); if (netRole === 'host') netEvents.push(['b', r1(x), r1(z), r2(dx), r2(dz), big ? 1 : 0]);
  if (big) { sprayG(x, y, z, dx, 0.75, dz, 130, 0.27, 0.15, 0.075); mist(x, y, z, 7, 1.5); } else { sprayG(x, y, z, dx, 0.35, dz, 24, 0.24, 0.05, 0.06); sprayG(x, y, z, -dx, 0.3, -dz, 5, 0.12, 0.04, 0.04); mist(x, y, z, 2, 0.7); }
}; }
goreBurst = function (x, z, boom) {
  if (netRole === 'host') netEvents.push(['gb', r1(x), r1(z), boom ? 1 : 0]); if (gore !== 'full') return;
  if (boom) { sprayG(x, 1.1, z, 0, 1, 0, 420, 0.33, 0.3, 0.085); mist(x, 1.4, z, 16, 2.6); gibBurst(x, 1.2, z, 0.3, { meat: 24, bone: 6, rib: 4, gut: 4, eye: 2 }); for (let i = 0; i < 3; i++) addPool(x + rand(-1.2, 1.2), z + rand(-1.2, 1.2), 2.6); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rand(-0.2, 0.2), d = rand(1.2, 2.6); stain('smear', x + Math.cos(a) * d, z + Math.sin(a) * d, rand(0.7, 1.2), -a, 1.5); } }
  else gibBurst(x, 1.3, z, 0.17, { meat: 7, bone: 1, gut: dice() < 0.4 ? 1 : 0 });
};

// ---------- ragdolls ----------
// Each dog becomes a set of weights joined by rods. The body and head are solid frames, the limbs hang off joints, and any joint can give way.
const rags = [], KC = {}, POWER = { blaster: 0.13, tennis: 0.15, squeaky: 0.18, bone: 0.2, frisbee: 0.17, flea: 0.1, hose: 0.13, kibble: 0.25, sniper: 0.27, bite: 0.14, charge: 0.28, slide: 0.24, mower: 0.32, wave: 0.2, zone: 0.08, cat: 0.14 };
const BOOMS = ['bomb', 'cluster', 'strike', 'potato', 'crane'];
// chance that [head, a limb] comes off
const TEAR = { sniper: [0.75, 0.15], kibble: [0.3, 0.75], bite: [0.3, 0.5], bone: [0.25, 0.4], frisbee: [0.55, 0.3], mower: [1, 1], squeaky: [0.15, 0.35], tennis: [0.12, 0.25], blaster: [0.1, 0.25], charge: [0.1, 0.3] };
{ const b = kill; kill = function (t, a, cause, dx, dz) { if (t) KC[t.id] = cause; return b(t, a, cause, dx, dz); }; }
const stumpM = [new THREE.MeshStandardMaterial({ color: 0x8e1414, roughness: 0.18 }), new THREE.MeshStandardMaterial({ color: 0xf3e9d2, roughness: 0.4 })];
const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fc = new THREE.Vector3(), _fm = new THREE.Matrix4();
function frameOf(o, up, fwd, out) { _fa.copy(up).normalize(); _fb.copy(fwd).addScaledVector(_fa, -fwd.dot(_fa)); if (_fb.lengthSq() < 1e-8) _fb.set(_fa.y, -_fa.x, 0.01); _fb.normalize(); _fc.crossVectors(_fa, _fb); return out.makeBasis(_fc, _fa, _fb).setPosition(o.x, o.y, o.z); }
const vsub = (a, b, o = new THREE.Vector3()) => o.set(a.x - b.x, a.y - b.y, a.z - b.z);
function makeRag(p, dx, dz) {
  const m = p.model, g = m.group, P = m.parts; p.flash = 0; m.mats.forEach(q => q.emissive.setRGB(0, 0, 0)); g.visible = true; const cause = KC[p.id], boom = BOOMS.includes(cause) || Math.hypot(dx, dz) > 1.3, full = gore === 'full'; delete KC[p.id];
  m.ring.visible = m.ptr.visible = P.bombHand.visible = false; P.torso.scale.set(1, 1, 1); g.updateMatrixWorld(true);
  const s = g.scale.x, R = { p: [], c: [], parts: [], cuts: {}, em: [], t: 0, calm: 0, asleep: false, s, hp: 1, thud: 0, who: p }, up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion);
  const at = (o, x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z)), pt = (v, r, w = 1) => { const q = { x: v.x, y: v.y, z: v.z, ox: v.x, oy: v.y, oz: v.z, r: r * s, w }; R.p.push(q); return q; };
  const rod = (a, b, grpName = '', min = 0) => { const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); R.c.push({ a, b, d: min ? d * min : d, min: !!min, g: grpName }); }, pin = (a, b, n) => R.c.push({ a, b, d: 0, min: false, g: n });
  const hy = m.hipY, sh = P.arms.map(a => a.position), hi = P.legs.map(l => l.position), shY = sh[0].y;
  const T = { c: pt(at(g, 0, hy + 0.36, 0), 0.4, 0.35), s0: pt(at(g, sh[0].x, shY, sh[0].z), 0.16, 0.5), s1: pt(at(g, sh[1].x, shY, sh[1].z), 0.16, 0.5), h0: pt(at(g, hi[0].x, hi[0].y, hi[0].z), 0.18, 0.5), h1: pt(at(g, hi[1].x, hi[1].y, hi[1].z), 0.18, 0.5), f: pt(at(g, 0, hy + 0.35, 0.36), 0.08, 0.6), b: pt(at(g, 0, hy + 0.35, -0.36), 0.08, 0.6), n: pt(at(g, 0, P.head.position.y, 0), 0.12, 0.5) }, TL = Object.values(T);
  for (let i = 0; i < TL.length; i++) for (let j = i + 1; j < TL.length; j++) rod(TL[i], TL[j]);
  R.T = T; const tUp = () => _gd.set((T.s0.x + T.s1.x - T.h0.x - T.h1.x) / 2, (T.s0.y + T.s1.y - T.h0.y - T.h1.y) / 2, (T.s0.z + T.s1.z - T.h0.z - T.h1.z) / 2);
  const solid = (obj, fr) => { const M = new THREE.Matrix4(); fr(M); const rel = M.clone().invert().multiply(obj.matrixWorld); scene.attach(obj); R.parts.push({ obj, up: () => { fr(M); _fm.multiplyMatrices(M, rel).decompose(obj.position, obj.quaternion, obj.scale); } }); };
  const limb = (obj, a, b) => { scene.attach(obj); const last = vsub(b, a).normalize(), off = vsub(obj.position, a), cur = new THREE.Vector3(), q = new THREE.Quaternion(); R.parts.push({ obj, up: () => { vsub(b, a, cur).normalize(); if (cur.lengthSq() > 0.5) { q.setFromUnitVectors(last, cur); obj.quaternion.premultiply(q); off.applyQuaternion(q); last.copy(cur); } obj.position.set(a.x + off.x, a.y + off.y, a.z + off.z); } }); };
  // head
  const hd = P.head, H = { n: pt(at(hd, 0, 0, 0), 0.1, 0.8), c: pt(at(hd, 0, 0.6, 0), 0.6, 0.45), f: pt(at(hd, 0, 0.5, 0.75), 0.14, 0.9), r: pt(at(hd, 0.6, 0.62, 0), 0.08, 0.9) }, HL2 = Object.values(H); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) rod(HL2[i], HL2[j]);
  pin(H.n, T.n, 'head'); rod(H.c, T.s0, 'head', 0.82); rod(H.c, T.s1, 'head', 0.82); rod(H.c, T.f, 'head', 0.8); rod(H.c, T.b, 'head', 0.8); rod(H.f, T.f, 'head', 0.6);
  // arms, legs and tail
  const AR = P.arms.map((a, i) => { const el = a.userData.elbow, ik = a.userData.ik.a, J = { n: pt(at(a, 0, 0, 0), 0.13, 1.2), e: pt(at(el, 0, 0, 0), 0.13, 1.3), h: pt(at(el, 0, -ik, 0), 0.13, 1.3) }, nm = 'arm' + i; rod(J.n, J.e); rod(J.e, J.h); rod(J.n, J.h, '', 0.45); pin(J.n, i ? T.s1 : T.s0, nm); R.c.push({ a: J.e, b: T.c, d: 0.5 * s, min: true, g: nm }, { a: J.h, b: T.c, d: 0.52 * s, min: true, g: nm }); return J; });
  const LG = P.legs.map((l, i) => { const J = { n: pt(at(l, 0, 0, 0), 0.14, 1), h: pt(at(l, 0, -l.position.y + 0.1, 0.05), 0.12, 1) }, nm = 'leg' + i; rod(J.n, J.h); pin(J.n, i ? T.h1 : T.h0, nm); const o = i ? T.s1 : T.s0; rod(J.h, o, nm, 0.62); R.c.push({ a: J.h, b: T.c, d: 0.62 * s, min: true, g: nm }); return J; }); R.c.push({ a: LG[0].h, b: LG[1].h, d: 0.24 * s, min: true, g: 'leg0' });
  const tailOn = P.tail.parent === g || P.tail.parent === P.torso, TA = tailOn ? { n: pt(at(P.tail, 0, 0, 0), 0.07, 1.6), h: pt(at(P.tail, 0, 0.35, -0.5), 0.09, 1.6) } : null; if (TA) { rod(TA.n, TA.h); rod(TA.n, T.b, 'tail'); rod(TA.n, T.h0, 'tail'); rod(TA.n, T.h1, 'tail'); rod(TA.n, T.c, 'tail'); rod(TA.h, T.c, 'tail', 0.8); }
  // hang the real body parts on it
  const fT = M => { tUp(); frameOf(T.c, _gd.clone(), vsub(T.f, T.b), M); }, fH = M => frameOf(H.c, vsub(H.c, H.n), vsub(H.f, H.c), M);
  P.arms.forEach((a, i) => limb(a.userData.elbow, AR[i].e, AR[i].h)); P.arms.forEach((a, i) => limb(a, AR[i].n, AR[i].e)); P.legs.forEach((l, i) => limb(l, LG[i].n, LG[i].h)); if (TA) limb(P.tail, TA.n, TA.h); solid(P.head, fH); solid(P.torso, fT);
  // the gun goes flying
  P.holder.updateMatrixWorld(true); scene.attach(P.holder); gibs.push({ obj: P.holder, s: P.holder.scale.x, vx: rand(-0.12, 0.12) + dx * 0.1, vy: rand(0.24, 0.38), vz: rand(-0.12, 0.12) + dz * 0.1, ax: rand(-0.25, 0.25), ay: rand(-0.25, 0.25), az: rand(-0.25, 0.25), life: 480, bleed: false, rest: false });
  scene.remove(g); p.model = null;
  // the hit: shove the top harder than the feet so it goes head over heels
  const L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L, pw = boom ? 0.3 : (POWER[cause] ?? 0.18) * rand(0.9, 1.25), lift = boom ? rand(0.34, 0.5) : pw * rand(0.55, 0.95), sp = rand(-1, 1) * (boom ? 0.12 : 0.05), cy = T.c.y;
  R.groups = { head: HL2, arm0: Object.values(AR[0]), arm1: Object.values(AR[1]), leg0: Object.values(LG[0]), leg1: Object.values(LG[1]), tail: TA ? [TA.n, TA.h] : [] };
  for (const q of R.p) { const k = clamp(0.75 + (q.y - cy) / s * 0.55, 0.1, 1.6); let vx = (p.vx || 0) * 0.8 + nx * pw * k - (q.z - T.c.z) * sp, vz = (p.vz || 0) * 0.8 + nz * pw * k + (q.x - T.c.x) * sp, vy = lift * (0.6 + 0.4 * k); if (boom) { const ox = q.x - T.c.x, oz = q.z - T.c.z; vx += ox * 0.16; vz += oz * 0.16; } q.ox = q.x - vx; q.oy = q.y - vy; q.oz = q.z - vz; }
  if (full || boom) {
    const tear = boom ? null : TEAR[cause] || [0.08, 0.2], limbs = ['arm0', 'arm1', 'leg0', 'leg1', 'tail'];
    if (boom) { for (const n of ['head', ...limbs]) if (full ? dice() < 0.9 : dice() < 0.6) sever(R, n, P, 0.2); }
    else { if (dice() < tear[0]) sever(R, 'head', P, 0.14); if (dice() < tear[1]) sever(R, pick(limbs), P, 0.12); if (['kibble', 'mower'].includes(cause) && dice() < 0.5) sever(R, pick(limbs), P, 0.14); }
  }
  R.em.push({ obj: P.torso, l: new THREE.Vector3(0, 0.45, 0.32), d: new THREE.Vector3(0, 0.3, 1), t: 60, k: 0.5 });      // the wound itself
  rags.push(R); while (rags.length > (LITE() ? 5 : 9)) dropRag(rags.shift()); R.parts.forEach(q => q.up());
}
function sever(R, name, P, kick) {
  if (R.cuts[name] || !R.groups[name].length) return; R.cuts[name] = true; const T = R.T, full = gore === 'full', G = R.groups[name], j = G[0], away = new THREE.Vector3(j.x - T.c.x, j.y - T.c.y, j.z - T.c.z).normalize();
  R.c = R.c.filter(c => c.g !== name); const vx = away.x * kick + rand(-0.05, 0.05), vy = (name === 'head' ? 1.25 : 0.7) * kick + rand(0.02, 0.1), vz = away.z * kick + rand(-0.05, 0.05); for (const q of G) { q.ox -= vx * rand(0.8, 1.2); q.oy -= vy; q.oz -= vz * rand(0.8, 1.2); }
  sfx.crack(j.x, j.z); if (!full) { puff(j.x, j.z, 5, fluffMats[0], j.y); return; }
  const r = { head: 0.21, tail: 0.075 }[name] || 0.125, limbObj = { head: P.head, arm0: P.arms[0], arm1: P.arms[1], leg0: P.legs[0], leg1: P.legs[1], tail: P.tail }[name];
  // raw ends with a bit of bone showing, on both sides of the break
  for (const [host, sgn] of [[P.torso, 1], [limbObj, -1]]) { const st = new THREE.Group(); st.position.set(j.x, j.y, j.z); st.quaternion.setFromUnitVectors(_gu, away.clone().multiplyScalar(sgn)); scene.add(st); const mt = mk(cachedGeo('stump', () => { const q = new THREE.IcosahedronGeometry(1, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.13 * Math.sin(p.getX(i) * 9) * Math.cos(p.getZ(i) * 8); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.42, p.getZ(i) * k); } q.computeVertexNormals(); return q; }), stumpM[0], 0, 0, 0, st, false); mt.scale.setScalar(r * R.s); const bn = mk(cachedGeo('stumpbone', () => mergeGeometries([new THREE.CylinderGeometry(0.28, 0.3, 1.1, 8), new THREE.SphereGeometry(0.34, 8, 6).translate(0.13, 0.55, 0), new THREE.SphereGeometry(0.34, 8, 6).translate(-0.13, 0.55, 0)])), stumpM[1], 0, r * 0.4 * R.s, 0, st, false); bn.scale.setScalar(r * 0.75 * R.s); st.updateMatrixWorld(true); host.updateMatrixWorld(true); host.attach(st); R.em.push({ obj: st, l: new THREE.Vector3(), d: new THREE.Vector3(0, 1, 0), t: sgn > 0 ? 170 : 90, k: (name === 'head' ? 1.5 : 1) * (sgn > 0 ? 1 : 0.55) }); }
  sprayG(j.x, j.y, j.z, away.x, 0.9, away.z, 70, 0.24, 0.11, 0.07); mist(j.x, j.y, j.z, 3); if (name === 'head' && dice() < 0.3) chunk('eye', j.x, j.y + 0.5, j.z, rand(-0.12, 0.12), 0.3, rand(-0.12, 0.12));
}
function dropRag(R) { for (const q of R.parts) { q.obj.traverse(o => { if (o.userData.mergedGeo) o.geometry.dispose(); }); scene.remove(q.obj); if (q.obj.parent) q.obj.parent.remove(q.obj); } }
const wake = R => { R.asleep = false; R.calm = 0; };
function stepRag(R, h) {
  const g = 0.0165 * h * h, damp = Math.pow(0.992, h), k = h / (R.h || h) * damp; R.h = h; let mv = 0;
  for (const q of R.p) { const vx = (q.x - q.ox) * k, vy = (q.y - q.oy) * k, vz = (q.z - q.oz) * k; q.ox = q.x; q.oy = q.y; q.oz = q.z; q.x += vx; q.y += vy - g; q.z += vz; mv = Math.max(mv, Math.abs(vx) + Math.abs(vy) + Math.abs(vz)); }
  for (const p of players) { if (!p.alive || !p.model) continue; for (const q of R.p) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), w = 0.62 + q.r * 0.5; if (d < w && q.y < 1.6 && d > 1e-4) { q.x += dx / d * (w - d) * 0.5; q.z += dz / d * (w - d) * 0.5; } } }
  for (let it = 0; it < 7; it++) for (const c of R.c) { const a = c.a, b = c.b; let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (c.min && d >= c.d) continue; const f = c.d === 0 ? 1 : d > 1e-6 ? (d - c.d) / d : 0, w = f / (a.w + b.w); dx *= w; dy *= w; dz *= w; a.x += dx * a.w; a.y += dy * a.w; a.z += dz * a.w; b.x -= dx * b.w; b.y -= dy * b.w; b.z -= dz * b.w; }
  for (const q of R.p) { const hit = pushOut(q, Math.min(q.r, 0.35)); if (hit === 1) { q.ox = q.x - (q.x - q.ox) * 0.3; q.oz = q.z - (q.z - q.oz) * 0.3; }
    if (q.y < q.r || hit === 2) { const vy = q.y - q.oy; if (q.y < q.r) q.y = q.r; q.oy = q.y + (vy < -0.03 ? vy * 0.22 : 0); const fr = Math.pow(0.72, h), vx = q.x - q.ox, vz = q.z - q.oz, sp = Math.hypot(vx, vz) / h; q.ox = q.x - vx * fr; q.oz = q.z - vz * fr;
      if (vy / h < -0.11 && R.thud <= 0) { R.thud = 9; sfx.thud(q.x, q.z, clamp(-vy / h * 3, 0.3, 1)); if (gore === 'full') { stain(pick(['a', 'b']), q.x, q.z, rand(0.5, 0.95)); sprayG(q.x, 0.2, q.z, 0, 0.5, 0, 9, 0.16, 0.12, 0.05); } else puff(q.x, q.z, 3); }
      if (gore === 'full' && sp > 0.05 && R.t < 260 && q.r > 0.15 * R.s && dice() < 0.13 * h) stain('smear', q.x, q.z, rand(0.35, 0.6), -Math.atan2(vz, vx), 1.4 + sp * 5); } }
  return mv / h;
}
function stepRags(dt) {
  for (let i = rags.length - 1; i >= 0; i--) {
    const R = rags[i]; R.t += dt; R.thud -= dt;
    if (R.asleep) { for (const p of players) if (p.alive && Math.hypot(p.vx, p.vz) > 0.03 && R.p.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.75)) { wake(R); break; } }
    if (!R.asleep) { const n = Math.max(1, Math.ceil(dt - 0.01)), h = dt / n; let mv = 0; for (let k = 0; k < n; k++) mv = stepRag(R, h); R.parts.forEach(q => q.up()); R.calm = mv < 0.02 ? R.calm + dt : 0; if (R.calm > 26 && !R.pooled) { R.pooled = true; if (gore === 'full') { addPool(R.T.c.x, R.T.c.z, rand(2, 2.8)); if (R.cuts.head) addPool(R.groups.head[0].x, R.groups.head[0].z, 1.2); } } if (R.calm > 50) R.asleep = true; }
    if (gore === 'full') for (const e of R.em) { if (e.t <= 0) continue; e.t -= dt; const beat = Math.max(0, Math.sin(e.t * 0.3)) * Math.min(1, e.t / 70); if (beat < 0.1) continue; e.obj.updateWorldMatrix(true, false); _gp.copy(e.l).applyMatrix4(e.obj.matrixWorld); _gd.copy(e.d).transformDirection(e.obj.matrixWorld); const n = beat * 4 * e.k * dt * BLq(); for (let k = 0; k < n; k++) if (dice() < n - k) { const v = (0.1 + 0.13 * beat) * rand(0.75, 1.15) * Math.min(1.25, 0.6 + e.k * 0.5); drop(_gp.x, _gp.y, _gp.z, _gd.x * v + rand(-0.014, 0.014), _gd.y * v + rand(0, 0.03), _gd.z * v + rand(-0.014, 0.014), rand(0.018, 0.045)); } }
    if (R.t > 1500) { for (const q of R.parts) q.obj.position.y -= (R.t - 1500) * 0.0006 * dt; R.asleep = true; if (R.t > 1580) { dropRag(R); rags.splice(i, 1); } }
  }
}
const BLq = () => (LITE() ? 0.45 : 1);
{ const b = dismember; dismember = function (p, dx, dz) { const m = p.model; if (!m || !m.meshDog || !m.parts.arms[0].userData.ik) return b(p, dx, dz); try { makeRag(p, dx, dz); } catch (e) { console.warn('ragdoll', e); if (p.model) b(p, dx * 9, dz * 9); } if (p === localDog()) screenBlood(); }; }
// blasts throw bodies and bits about
{ const b = explosionFx; explosionFx = function (x, z, sc = 1) { b(x, z, sc); const Rr = 6.5 * (sc || 1); for (const R of rags) for (const q of R.p) { const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz); if (d < Rr) { if (R.asleep) wake(R); const k = (1 - d / Rr) * 0.34; q.ox -= dx / (d + 0.3) * k; q.oz -= dz / (d + 0.3) * k; q.oy -= k * 0.9; } } if (BL.on) for (const n in BL.ch) for (const c of BL.ch[n].a) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d < Rr) { const k = (1 - d / Rr) * 0.4; c.rest = false; c.vx += dx / (d + 0.3) * k; c.vz += dz / (d + 0.3) * k; c.vy += k * 0.9; } } }; }
{ const b = updateEffects; updateEffects = function (dt) { b(dt); if (dt > 0) { stepRags(Math.min(dt, 6)); stepBlood(Math.min(dt, 6)); } }; }
{ const b = startMatch; startMatch = function (...a) { const r = b.apply(this, a); if (gore === 'full') try { goreInit(); } catch (e) { console.warn(e); } return r; }; }
function clearGore() { rags.forEach(dropRag); rags.length = 0; wetPools.length = 0; for (const p of players) p._wet = 0; if (!BL.on) return; BL.drops.length = 0; BL.d.count = 0; for (const k in BL.st) { const S = BL.st[k]; S.i = 0; S.m.count = 0; S.grow = []; } for (const k in BL.ch) { BL.ch[k].a.length = 0; BL.ch[k].m.count = 0; } }
{ const b = clearTransient; clearTransient = function () { b(); clearGore(); }; }
{ const b = clearDecals; clearDecals = function () { b(); if (gore !== 'full' && BL.on) { for (const k in BL.st) { BL.st[k].i = 0; BL.st[k].m.count = 0; BL.st[k].grow = []; } BL.drops.length = 0; wetPools.length = 0; } }; }
// your own knockout spatters the screen
const scrBlood = document.createElement('canvas'); scrBlood.id = 'scrBlood'; scrBlood.width = 960; scrBlood.height = 540; scrBlood.setAttribute('aria-hidden', 'true'); document.body.appendChild(scrBlood);
function screenBlood() {
  if (gore !== 'full' || settings.reduceFlash === 'on' || state !== 'playing') return; const c = scrBlood.getContext('2d'), W = 960, H = 540; c.clearRect(0, 0, W, H);
  const blot = (x, y, r) => { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * 1.15); g.addColorStop(0, 'rgba(178,14,14,0.92)'); g.addColorStop(0.7, 'rgba(120,4,4,0.92)'); g.addColorStop(1, 'rgba(70,0,0,0.85)'); c.fillStyle = g; const ph = rand(0, 6); c.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.2832, q = r * (1 + 0.16 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 7 + ph * 2)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill();
    for (let k = 0; k < r * 0.35; k++) { const a = rand(0, 6.28), d = r * rand(1.15, 2.5), q = Math.max(1, r * rand(0.03, 0.13)); c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, q * 1.7, q, a, 0, 7); c.fill(); }
    if (r > 24) for (let k = 0; k < 3; k++) { const dx = rand(-0.55, 0.55) * r, w = r * rand(0.09, 0.17), l = r * rand(1.1, 2.8); c.beginPath(); c.moveTo(x + dx - w * 2.4, y + r * 0.5); c.quadraticCurveTo(x + dx - w * 0.7, y + r * 1.0, x + dx - w * 0.6, y + l); c.arc(x + dx, y + l, w * 0.95, Math.PI * 1.15, -Math.PI * 0.15, true); c.quadraticCurveTo(x + dx + w * 0.7, y + r * 1.0, x + dx + w * 2.4, y + r * 0.5); c.fill(); } };
  for (let i = 0; i < 9; i++) { const side = i % 4; blot(side === 0 ? rand(0, 130) : side === 1 ? rand(W - 130, W) : rand(120, W - 120), side < 2 ? rand(30, H - 60) : side === 2 ? rand(-10, 50) : rand(H - 40, H + 10), rand(20, 58)); } for (let i = 0; i < 16; i++) { const l = i % 2; blot(l ? rand(0, 240) : rand(W - 240, W), rand(0, H), rand(3, 11)); }
  scrBlood.classList.remove('go'); void scrBlood.offsetWidth; scrBlood.classList.add('go');
}

// ================= STREET LAMPS STAND WHERE LAMPS BELONG =================
