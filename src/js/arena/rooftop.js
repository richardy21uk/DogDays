// 42. ROOFTOP LEDGE: concrete parapet walk with nests and pigeons that live there
// =====================================================================
const concreteTex = () => { const t = canvasTex('ledgeconc', 512, 512, (c, w, h) => {
  c.fillStyle = '#b9b4ab'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const x = rand(0, w), y = rand(0, h), r = rand(20, 90), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? 'rgba(90,84,78,0.13)' : 'rgba(235,230,220,0.13)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(${i % 2 ? '60,56,52' : '240,236,228'},${rand(0.05, 0.28)})`; c.fillRect(rand(0, w), rand(0, h), rand(1, 2.6), rand(1, 2.6)); }
  c.strokeStyle = 'rgba(60,54,50,0.35)'; c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { let x = rand(0, w), y = rand(0, h); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rand(-26, 26); y += rand(-26, 26); c.lineTo(x, y); } c.stroke(); }
  c.fillStyle = 'rgba(52,47,44,0.75)'; c.fillRect(0, 0, 5, h); c.fillStyle = 'rgba(255,250,240,0.35)'; c.fillRect(5, 0, 3, h);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function slabGeo(w, h, d, unit = 3.2) {                 // a box whose texture keeps its real size on every face
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; let u = uv.getX(k) * dims[f][0] / unit, v = uv.getY(k) * dims[f][1] / unit; if ((f === 2 || f === 3) && d > w) [u, v] = [v, u]; uv.setXY(k, u, v); }
  return g;
}
// one pigeon: solid body with folded wings, a head that bobs, wings that open to fly, and two pink legs
const pigeonGeo = (() => { let G = null; return () => G || (G = (() => {
  const paint = (g, col, ...ops) => { g = g.index ? g.toNonIndexed() : g; for (const [k, ...a] of ops) g[k](...a); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const S = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b), join = l => mergeGeometries(l, false);
  const grey = 0x9aa3b0, light = 0xb4bcc6, dark = 0x3c424e, neckG = 0x3f8f72, neckP = 0x7d5296, pink = 0xe0726e;
  // the colours run into each other instead of stopping at a seam: at(x, y, z) gives the colour there
  const blend = (g, at) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const P = g.attributes.position, a = new Float32Array(P.count * 3), c = new THREE.Color(), d = new THREE.Color(); for (let i = 0; i < P.count; i++) { const [p, q, t] = at(P.getX(i), P.getY(i), P.getZ(i)); c.set(p).lerp(d.set(q), clamp(t, 0, 1)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const tb = (p, r, n) => CWM.tube(p, r, n), violet = 0x86699c;
  const body = join([blend(tb([[0, 0.05, -0.46], [0, 0.03, -0.26], [0, 0.0, 0], [0, 0.03, 0.2], [0, 0.13, 0.33]], [0.07, 0.19, 0.25, 0.225, 0.13], 20), (x, y, z) => z > 0.02 ? [grey, violet, (z - 0.02) * 4.5] : [grey, light, -z * 4 - 0.5]),
    ...[-2, -1, 0, 1, 2].flatMap(q => [paint(new THREE.BoxGeometry(0.085, 0.02, 0.42), q % 2 ? 0x8b94a2 : grey, ['translate', 0, 0, -0.21], ['rotateY', q * 0.1], ['translate', q * 0.022, 0.035 - Math.abs(q) * 0.008, -0.38]), paint(new THREE.BoxGeometry(0.087, 0.022, 0.09), dark, ['translate', 0, 0, -0.375], ['rotateY', q * 0.1], ['translate', q * 0.022, 0.035 - Math.abs(q) * 0.008, -0.38])])]);
  const fold = join([-1, 1].flatMap(s => [paint(S(0.24, 16, 12), light, ['scale', 0.28, 0.62, 1.45], ['rotateX', -0.12], ['translate', s * 0.215, 0.05, -0.08]),
    ...[-0.12, -0.26].map(z => paint(S(0.12, 10, 8), dark, ['scale', 0.22, 1.05, 0.26], ['translate', s * 0.272, 0.045, z])), paint(S(0.1, 10, 8), dark, ['scale', 0.3, 0.42, 2], ['translate', s * 0.16, 0.0, -0.44])]));
  const head = join([blend(tb([[0, -0.21, -0.06], [0, -0.1, 0], [0, 0.03, 0.01], [0, 0.13, 0.025], [0, 0.2, 0.05], [0, 0.25, 0.07]], [0.17, 0.155, 0.118, 0.108, 0.122, 0.075], 20), (x, y) => y < -0.02 ? [violet, neckG, (y + 0.17) * 6.5] : [neckG, 0x77828f, (y - 0.07) * 12]), paint(S(0.108), 0x77828f, ['scale', 0.95, 0.9, 1.05], ['translate', 0, 0.205, 0.095]),
    paint(new THREE.ConeGeometry(0.03, 0.13, 10), 0x35323a, ['rotateX', Math.PI / 2 + 0.16], ['scale', 1, 0.8, 1], ['translate', 0, 0.185, 0.25]), ...[-1, 1].flatMap(s => [paint(S(0.024, 8, 6), 0xf3efe8, ['scale', 0.8, 0.75, 1.1], ['translate', s * 0.014, 0.21, 0.205]), paint(S(0.033, 12, 9), 0xf08a24, ['scale', 0.55, 1, 1], ['translate', s * 0.094, 0.228, 0.115]), paint(S(0.018, 9, 7), 0x15100e, ['scale', 0.6, 1, 1], ['translate', s * 0.11, 0.229, 0.119])])]);
  const wing = s => { const sh = new THREE.Shape(); sh.moveTo(0, 0.2); sh.quadraticCurveTo(0.45, 0.34, 1.02, 0.02); sh.lineTo(0.96, -0.1); sh.lineTo(0.8, -0.1); sh.lineTo(0.74, -0.2); sh.lineTo(0.5, -0.24); sh.lineTo(0.46, -0.3); sh.lineTo(0, -0.26); sh.closePath();
    const f = (o, c, k, y) => paint(new THREE.ExtrudeGeometry(o, { depth: 0.022, bevelEnabled: false }), c, ['rotateX', Math.PI / 2], ['scale', s * k, 1, -k], ['translate', 0, y, 0]); const tip = new THREE.Shape(); tip.moveTo(0.72, 0.17); tip.lineTo(1.03, 0.02); tip.lineTo(0.96, -0.11); tip.lineTo(0.8, -0.11); tip.lineTo(0.7, -0.05); tip.closePath(); const bar = new THREE.Shape(); bar.moveTo(0.05, -0.1); bar.lineTo(0.62, -0.08); bar.lineTo(0.6, -0.15); bar.lineTo(0.05, -0.17); bar.closePath();
    const g = join([f(sh, light, 1, 0), f(tip, dark, 1.004, 0.004), f(bar, dark, 1, 0.006)]); return g; };
  const leg = join([paint(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 7), pink, ['translate', 0, -0.1, 0]), ...[-0.5, 0, 0.5].map(a => paint(new THREE.CylinderGeometry(0.013, 0.02, 0.14, 6), pink, ['rotateX', Math.PI / 2], ['translate', 0, 0, 0.07], ['rotateY', a], ['translate', 0, -0.2, 0])), paint(new THREE.CylinderGeometry(0.013, 0.02, 0.07, 6), pink, ['rotateX', Math.PI / 2], ['translate', 0, -0.2, -0.035])]);
  return { body, fold, head, wl: wing(1), wr: wing(-1), leg };
})()); })();
const pigeonMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
function makePigeon(s = 1.25) {
  const G = pigeonGeo(), g = new THREE.Group(), tilt = grp(g, 0, 0.42, 0), add = (geo, p, x, y, z) => { const m = new THREE.Mesh(geo, pigeonMat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const o = { g, tilt, body: add(G.body, tilt, 0, 0, 0), fold: add(G.fold, tilt, 0, 0, 0), head: add(G.head, tilt, 0, 0.24, 0.33), wl: add(G.wl, tilt, 0.14, 0.1, 0.05), wr: add(G.wr, tilt, -0.14, 0.1, 0.05), legs: [-1, 1].map(k => add(G.leg, g, k * 0.1, 0.205, 0)) };
  o.wl.visible = o.wr.visible = false; g.scale.setScalar(s); return o;
}
const LEDGE = { in: 1.9, out: 3.2 };                  // walkable strip, measured out from the arena edge
const ledgeAt = (side, u, v) => { const d = HALF + v; return side === 0 ? [u, d] : side === 1 ? [d, u] : side === 2 ? [-d, u] : [u, -d]; };   // 0 near side, 1 right, 2 left, 3 far
let flock = [];
function buildLedge() {
  const bd = arenaGroup.children.find(c => c.isGroup && c.children.some(o => o.userData.roofDrop)), g = new THREE.Group(); g.name = 'ledge'; arenaGroup.add(g);
  const conc = new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.93, color: 0xe9e4dc }), trim = new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.93, color: 0xb9b2aa }), lite = LITE();
  const box = (m, w, h, d, x, y, z) => { const o = new THREE.Mesh(slabGeo(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = h < 0.5; g.add(o); return o; };
  const I = HALF + 0.9, O = HALF + 3.6;                 // the slab tucks under the wall and overhangs the windows
  for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const c = (I + O) / 2, w = O - I, L = sz ? O * 2 : I * 2, at = r => [sx * r, sz * r], bar = (m, r, th, h, y, len) => { const [x, z] = at(r); box(m, sz ? len : th, h, sz ? th : len, x, y, z); };
    bar(conc, c, w, 0.55, -0.285, L); bar(conc, O - 0.16, 0.32, 0.26, 0.12, sz ? O * 2 : (O - 0.32) * 2);          // walkway and its raised kerb
    bar(trim, HALF + 3.22, 0.5, 0.3, -0.71, (HALF + (sz ? 3.47 : 2.97)) * 2); bar(trim, HALF + 3.08, 0.26, 0.42, -1.07, (HALF + (sz ? 3.21 : 2.95)) * 2);   // stepped cornice under it
    if (!lite) { const n = Math.floor(ARENA / 2.2), geo = new THREE.BoxGeometry(0.42, 0.34, 0.34), im = new THREE.InstancedMesh(geo, trim, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const u = -HALF + (i + 0.5) * ARENA / n, [x, z] = at(HALF + 3.26); m4.makeTranslation(sx ? x : u, -1.03, sz ? z : u); im.setMatrixAt(i, m4); } im.receiveShadow = true; g.add(im); }
  }
  // the odd splat, a drain in each side and somebody's dropped pizza slice
  const splM = new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.8, transparent: true, opacity: 0.8, depthWrite: false });
  for (let i = 0; i < (lite ? 14 : 34); i++) { const [x, z] = ledgeAt([0, 0, 1, 2, 3][i % 5], rand(-HALF, HALF), rand(1.4, 3.1)), m = mk(blobShape(rand(0.05, 0.15), rand(0, 20)), splM, x, 0.002 + i * 0.0002, z, g, false); m.rotation.x = -Math.PI / 2; }
  for (let s = 0; s < 4; s++) { const [x, z] = ledgeAt(s, HALF * (s % 2 ? 0.7 : -0.72), 2.95), d = grp(g, x, 0, z); mk(cylG(0.17, 0.17, 0.04, 18), M.metal('drain', '#5b6268'), 0, 0, 0, d, false); for (let k = 0; k < 3; k++) mk(boxG(0.24, 0.012, 0.03), DARK(), 0, 0.022, (k - 1) * 0.08, d, false); }
  const food = [0, HALF * 0.12 + rand(-2, 2), 2.2], [fx, fz] = ledgeAt(...food), pz = grp(g, fx, 0.03, fz, rand(0, 6));
  { const sh = new THREE.Shape(); sh.moveTo(-0.3, 0.32); sh.lineTo(0.3, 0.32); sh.lineTo(0, -0.42); sh.closePath(); const c = mk(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), stdM(0xf2c14e, { roughness: 0.6 }), 0, 0.04, 0, pz); c.rotation.x = Math.PI / 2; const cr = mk(capG(0.06, 0.52, 6, 10), stdM(0xb8793a, { roughness: 0.8 }), 0, 0.04, 0.33, pz); cr.rotation.z = Math.PI / 2; for (const [a, b] of [[-0.09, 0.15], [0.1, 0.05], [-0.01, -0.16]]) mk(cylG(0.065, 0.065, 0.02, 14), stdM(0xb93a2b), a, 0.05, b, pz, false); for (let i = 0; i < 9; i++) mk(boxG(0.05, 0.03, 0.05), stdM(0xd9a45a), rand(-0.8, 0.8), 0, rand(-0.6, 0.6), pz, false); }
  // two nests: one with eggs and mum sitting by, one with hungry chicks
  const twig = [M.plank('twigA', '#8a6a45'), M.plank('twigB', '#a98a5e'), M.plank('twigC', '#6d5236')], nests = [];
  const nest = (side, u) => { const [x, z] = ledgeAt(side, u, 2.0), n = grp(g, x, 0, z, rand(0, 6)), N = lite ? 26 : 60, b = mk(cachedGeo('nestbowl', () => new THREE.SphereGeometry(0.5, 22, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(1, -0.36, 1).translate(0, 0.03, 0)), stdM(0x5f4830, { roughness: 1, side: THREE.DoubleSide }), 0, 0, 0, n); b.scale.set(1.1, 1, 1.1);
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 * 3.3, r = rand(0.43, 0.6), y = 0.05 + rand(0, 0.2), t = mk(cylG(0.014, 0.02, pick([0.45, 0.6, 0.72]), 5), twig[i % 3], Math.cos(a) * r, y, Math.sin(a) * r, n); t.rotation.set(Math.PI / 2 + rand(-0.22, 0.22), 0, a + rand(-0.4, 0.4), 'XYZ'); }
    nests.push([side, u]); return n; };
  const n1 = nest(0, -HALF * rand(0.36, 0.5)), n2 = nest(pick([1, 2]), HALF * rand(0.05, 0.35)), chicks = [];
  for (const [x, z, r] of [[-0.12, 0.05, 0.4], [0.13, -0.04, -0.5]]) { const e = mk(sphG(0.115, 18), stdM(0xf6f1e4, { roughness: 0.45 }), x, 0.16, z, n1); e.scale.set(0.8, 0.8, 1.08); e.rotation.y = r; }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, c = grp(n2, Math.cos(a) * 0.19, 0.18, Math.sin(a) * 0.19, rand(0, 6)), f = stdM(0xe8cf86, { roughness: 1 }); mk(sphG(0.145, 14), f, 0, 0.05, 0, c); mk(sphG(0.1, 14), f, 0, 0.23, 0.04, c); const up = mk(coneG(0.045, 0.12, 8), stdM(0xe98b4a), 0, 0.27, 0.15, c, false); up.rotation.x = 1.0; const lo = mk(coneG(0.04, 0.1, 8), stdM(0xd97a3c), 0, 0.2, 0.15, c, false); lo.rotation.x = 1.9; for (const s of [-1, 1]) mk(sphG(0.018, 8), DARK(), s * 0.07, 0.26, 0.09, c, false); chicks.push([c, i * 1.7]); }
  // the flock
  flock = []; const n = lite ? 5 : 11;
  for (let i = 0; i < n; i++) { const p = makePigeon(rand(1.12, 1.32)); g.add(p.g); Object.assign(p, { ph: rand(0, 6), side: 0, u: 0, v: 2, st: 'idle', t: rand(20, 160), yaw: rand(0, 6), walk: 0 }); if (i < 2) { p.home = nests[i]; [p.side, p.u] = [nests[i][0], nests[i][1] + 1.15]; } else { p.side = pick([0, 0, 0, 1, 2, 3]); p.u = i < 5 ? food[1] + rand(-1.6, 1.6) : rand(-HALF + 1.5, HALF - 1.5); if (i < 5) p.side = 0; } p.v = rand(2.15, 2.95); flock.push(p); }
  Object.assign(flock, { nests, food, chicks, last: 0, group: g });
}
const okPerch = (side, u, v) => Math.abs(u) < HALF - 0.8 && v > LEDGE.in + 0.2 && v < LEDGE.out - 0.2 && !flock.nests.some(([s, nu]) => s === side && Math.abs(nu - u) < 0.95 && Math.abs(v - 2) < 1.2);
function pigeonGo(p, scared) {                          // take off: out over the street in an arc, then down onto another stretch of ledge
  const from = p.g.position.clone(); let side = p.side, u = p.u, v = 2;
  for (let k = 0; k < 30; k++) { side = p.home && dice() < 0.6 ? p.home[0] : pick([0, 0, 0, 1, 1, 2, 2, 3]); if (side + p.side === 3) continue; u = p.home && side === p.home[0] ? p.home[1] + rand(-3.5, 3.5) : dice() < 0.3 && side === 0 ? flock.food[1] + rand(-1.4, 1.4) : rand(-HALF + 1.5, HALF - 1.5); v = rand(2.15, 2.95); if (okPerch(side, u, v) && !(side === p.side && Math.abs(u - p.u) < 5) && !flock.some(q => q !== p && q.side === side && Math.hypot(q.u - u, q.v - v) < 1)) break; }
  const [x, z] = ledgeAt(side, u, v), to = new THREE.Vector3(x, 0, z), out = (a, d) => { const L = Math.max(Math.abs(a.x), Math.abs(a.z)) || 1; return new THREE.Vector3(a.x * (L + d) / L, 0, a.z * (L + d) / L); }, D = rand(5, 9), h = rand(3.5, 7);
  const A = out(from, D), B = out(to, D); A.y = h; B.y = h * 0.8;
  const pts = [from, A]; if (side !== p.side) { const cx = Math.abs(from.x) > Math.abs(from.z) ? Math.sign(from.x) : Math.sign(to.x), cz = Math.abs(from.x) > Math.abs(from.z) ? Math.sign(to.z) : Math.sign(from.z); pts.push(new THREE.Vector3(cx * (HALF + D + 1), h * 1.15, cz * (HALF + D + 1))); } pts.push(B, to);   // round the corner, never across the arena
  p.path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); p.len = p.path.getLength(); p.k = 0; p.st = 'fly'; p.to = [side, u, v]; p.spd = scared ? 0.24 : 0.19; p.side = side; p.u = u; p.v = v;
}
const _pa = new THREE.Vector3(), _pb = new THREE.Vector3();
function tickFlock(t) {
  if (!flock.length || !flock.group || flock.group.parent !== arenaGroup) return;
  const dt = clamp((t - flock.last) / 16.67, 0, 3); flock.last = t; if (!dt) return; const s = t * 0.001;
  flock.chicks.forEach(([c, ph]) => { const a = Math.max(0, Math.sin(s * 1.3 + ph)); c.position.y = 0.18 + a * Math.abs(Math.sin(s * 9 + ph)) * 0.05; c.rotation.x = -a * 0.25; });
  for (const p of flock) {
    p.t -= dt; const fly = p.st === 'fly'; p.wl.visible = p.wr.visible = fly; p.fold.visible = !fly;
    if (fly) {
      p.k += p.spd * dt * clamp(0.45 + p.k * 7, 0.45, 1) * clamp((1 - p.k) * 5 + 0.3, 0.3, 1) / p.len;
      if (p.k >= 1) { p.st = 'idle'; p.t = rand(30, 90); [p.side, p.u, p.v] = p.to; const [x, z] = ledgeAt(p.side, p.u, p.v); p.g.position.set(x, 0, z); p.g.rotation.set(0, p.yaw, 0); p.tilt.rotation.set(0, 0, 0); p.legs.forEach(l => { l.rotation.x = 0; l.visible = true; }); continue; }
      p.path.getPointAt(p.k, _pa); p.path.getTangentAt(p.k, _pb); const yaw = Math.atan2(_pb.x, _pb.z), dy = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)); p.yaw += dy * Math.min(1, 0.2 * dt);
      const land = clamp((p.k - 0.84) / 0.14, 0, 1), glide = p.k > 0.5 && p.k < 0.8 ? 0.25 : 1, f = Math.sin(s * (glide < 1 ? 13 : 27) + p.ph) * 0.95 * glide + 0.18;
      p.g.position.copy(_pa); p.g.rotation.set(0, p.yaw, 0); p.tilt.rotation.set(-Math.asin(clamp(_pb.y, -1, 1)) * 0.5 * (1 - land) - land * 0.75, 0, clamp(-dy * 1.4, -0.6, 0.6)); p.wl.rotation.z = f; p.wr.rotation.z = -f; p.head.position.z = 0.33; p.head.rotation.x = land * 0.6; p.legs.forEach(l => { l.rotation.x = land ? -0.5 : 1.2; });
      continue;
    }
    for (const q of flock) if (q !== p && q.st !== 'fly' && q.side === p.side && Math.hypot(q.u - p.u, q.v - p.v) < 0.62) { const d = (p.u - q.u || (flock.indexOf(p) > flock.indexOf(q) ? 0.01 : -0.01)) > 0 ? 1 : -1, nu = p.u + d * 0.03 * dt; if (okPerch(p.side, nu, p.v)) p.u = nu; }   // shuffle up, no standing on each other
    // a dog charging along the wall sends them up
    if (state === 'playing' && !p.scare) for (const q of players) if (q.alive && Math.hypot(q.x - p.g.position.x, q.z - p.g.position.z) < 4.1 && Math.hypot(q.vx || 0, q.vz || 0) > 0.02) { p.scare = rand(1, 22); break; }
    if (p.scare) { p.scare -= dt; if (p.scare <= 0) { p.scare = 0; pigeonGo(p, true); continue; } }
    let hz2 = 0.33, hx = 0, tl = 0, legA = 0;
    if (p.st === 'walk') {
      const [cx, cz] = ledgeAt(p.side, p.u, p.v), [tx, tz] = ledgeAt(p.side, p.gu, p.gv), d = Math.hypot(tx - cx, tz - cz), yaw = Math.atan2(tx - cx, tz - cz), dy = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)); p.yaw += clamp(dy, -0.13 * dt, 0.13 * dt);
      if (d < 0.06 || p.t <= 0) { p.st = dice() < 0.65 ? 'peck' : 'idle'; p.t = rand(40, 150); }
      else if (Math.abs(dy) < 0.6) { const m = Math.min(d, 0.017 * dt), nu = p.u + (p.gu - p.u) / d * m, nv = p.v + (p.gv - p.v) / d * m; if (okPerch(p.side, nu, nv) && !flock.some(q => q !== p && q.st !== 'fly' && q.side === p.side && Math.hypot(q.u - nu, q.v - nv) < 0.6 && Math.hypot(q.u - nu, q.v - nv) < Math.hypot(q.u - p.u, q.v - p.v))) { p.u = nu; p.v = nv; p.walk += m; } else p.t = 0; }
      const c = (p.walk * 3.2) % 1; hz2 = 0.33 + (c < 0.65 ? 0.07 - c * 0.2 : -0.06 + (c - 0.65) * 0.371); legA = Math.sin(p.walk * 3.2 * Math.PI) * 0.55;   // the head thrusts forward, then holds still while the body catches up
    } else if (p.st === 'peck') { const c = (s * 1.7 + p.ph) % 1, k = c < 0.5 ? Math.sin(c * 2 * Math.PI) : 0; tl = k * 0.62; hx = k * 0.75; if (p.t <= 0) p.st = 'idle', p.t = rand(20, 70); }
    else if (p.st === 'preen') { p.head.rotation.y = 2.3 * Math.min(1, (60 - Math.abs(p.t - 60)) / 14); hx = 0.35 + Math.sin(s * 14) * 0.12; if (p.t <= 0) { p.st = 'idle'; p.t = 40; } }
    else if (p.t <= 0) {
      const r = dice();
      if (r < 0.1) { pigeonGo(p, false); continue; }
      if (r < 0.22) { p.st = 'preen'; p.t = 120; } else if (r < 0.36) { p.st = 'peck'; p.t = rand(60, 160); } else { p.st = 'walk'; p.t = 420; const near = p.side === flock.food[0] && Math.abs(p.u - flock.food[1]) < 4; for (let k = 0; k < 12; k++) { p.gu = near ? flock.food[1] + rand(-1.2, 1.2) : p.home && p.side === p.home[0] ? p.home[1] + rand(-2, 2) : p.u + rand(-3, 3); p.gv = rand(2.15, 2.95); if (okPerch(p.side, p.gu, p.gv)) break; } }
    }
    if (p.st !== 'preen') p.head.rotation.y = p.st === 'idle' ? Math.round(Math.sin(s * 0.9 + p.ph * 3) * 1.6) * 0.45 : 0;   // quick, jerky looks around
    p.head.position.z += (hz2 - p.head.position.z) * Math.min(1, 0.6 * dt); p.head.rotation.x += (hx - p.head.rotation.x) * Math.min(1, 0.4 * dt); p.tilt.rotation.set(tl, 0, 0); p.legs[0].rotation.x = legA; p.legs[1].rotation.x = -legA;
    const [x, z] = ledgeAt(p.side, p.u, p.v); p.g.position.set(x, 0, z); p.g.rotation.set(0, p.yaw, 0);
  }
}
{ const b = buildArena; buildArena = function (key, layout) { const r = b(key, layout); flock = []; if (key === 'rooftop') { try { buildLedge(); } catch (e) { console.warn('ledge', e); } } return r; }; }
onFrame(function (dt, t) { if (flock.length && !paused) tickFlock(t); });

// ================= NOTHING GROWS THROUGH A HOUSE, A FENCE OR A POND =================
function untangle(key) {
  if (!arenaGroup || !['park', 'yard', 'snow', 'beach'].includes(key)) return 0; arenaGroup.updateMatrixWorld(true);
  const solid = [], ponds = [], soft = [], v = new THREE.Vector3(), sc = new THREE.Vector3(), LEAFY = new Set(['SphereGeometry', 'ConeGeometry']);
  for (const G of arenaGroup.children) { if (!G.isGroup || G.name === 'wallDress' || G === fillGroup || obstacles.some(q => q.mesh === G) || ((G.position.x || G.position.z) && Math.max(Math.abs(G.position.x), Math.abs(G.position.z)) < HALF)) continue;
    for (const o of [...G.children]) {
      o.getWorldPosition(v); const items = []; let boxes = 0, leafy = 0, vol = 0; o.traverse(m => { if (!m.isMesh || !m.geometry) return; const t = m.geometry.type, p = m.geometry.parameters || {}; items.push(m); if (t === 'BoxGeometry' && p.height > 0.07) { boxes++; vol = Math.max(vol, p.width * p.height * p.depth); } if (LEAFY.has(t) && (p.radius || 0) > 0.3) leafy++; if (t === 'TorusGeometry' && p.radius > 3) { m.getWorldPosition(v); ponds.push([v.x, v.z, p.radius + 0.5]); } });
      if (o.isGroup && leafy >= 3 && !boxes) soft.push([o, items.filter(m => LEAFY.has(m.geometry.type) && m.geometry.parameters.radius > 0.3)]);
      else items.forEach(m => { const cyl = m.geometry.type === 'CylinderGeometry'; if ((m.geometry.type !== 'BoxGeometry' && !cyl) || m.geometry.parameters.height <= 0.07) return; m.getWorldPosition(v); if (Math.max(Math.abs(v.x), Math.abs(v.z)) < HALF + 1.6) return; const p = m.geometry.parameters, R = Math.max(p.radiusTop || 0, p.radiusBottom || 0); solid.push({ inv: m.matrixWorld.clone().invert(), h: cyl ? [R, p.height / 2, R] : [p.width / 2, p.height / 2, p.depth / 2] }); });
    } }
  const hits = leaves => leaves.some(m => { m.getWorldPosition(v); m.getWorldScale(sc); const r = (m.geometry.parameters.radius || 0.5) * Math.max(sc.x, sc.z) + 0.08, x = v.x, y = v.y, z = v.z; if (Math.max(Math.abs(x), Math.abs(z)) - r < HALF + 1.35) return true; if (ponds.some(([a, b, R]) => Math.hypot(a - x, b - z) < R + r * 0.55)) return true;
    return solid.some(s => { v.set(x, y, z).applyMatrix4(s.inv); return Math.hypot(Math.max(0, Math.abs(v.x) - s.h[0]), Math.max(0, Math.abs(v.y) - s.h[1]), Math.max(0, Math.abs(v.z) - s.h[2])) < r; }); });
  let fixed = 0;
  for (const [o, leaves] of soft) { if (!hits(leaves)) continue; fixed++; const x0 = o.position.x, z0 = o.position.z; let ok = false;
    for (let k = 1; k <= 40 && !ok; k++) { const a = rand(0, 6.283), d = 0.5 + k * 0.35; o.position.x = x0 + Math.cos(a) * d; o.position.z = z0 + Math.sin(a) * d; if (key !== 'snow' && [Math.abs(o.position.x), Math.abs(o.position.z)].some(q => Math.abs(q - HALF - 6) < 3.9) && key !== 'beach') continue; if (key === 'beach' && o.position.z < -HALF - 8) continue; o.updateMatrixWorld(true); ok = !hits(leaves); }
    if (!ok) o.parent.remove(o); }
  untangle.left = soft.filter(([o, l]) => o.parent && (o.updateMatrixWorld(true), hits(l))).length; return fixed;
}


// =====================================================================
