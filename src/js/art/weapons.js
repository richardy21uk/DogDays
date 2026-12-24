// 44. WEAPON WORKSHOP: every weapon rebuilt with real parts and worn materials
// =====================================================================
const WS = (() => {
  // ---------- surfaces: painted per colour, with wear, scratches and relief ----------
  const lum = (T, k) => [Math.min(255, T[0] * k), Math.min(255, T[1] * k), Math.min(255, T[2] * k)];
  const scuffs = (n, col, len, seed) => (ctx, s) => { const r = mkRng(seed); ctx.strokeStyle = col; ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = (r() - 0.5) * 0.9 + (r() < 0.25 ? 1.4 : 0), l = r() * len * s; ctx.globalAlpha = 0.15 + r() * 0.4; ctx.lineWidth = s / 384 * (0.6 + r() * 1.3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); } ctx.globalAlpha = 1; };
  const KIND = {
    poly: { m: { roughness: 0.42, metalness: 0.02 }, ns: 0.35, post: h => scuffs(26, '#ffffff', 0.1, 77), px: (T, s, r) => { const n = fbm(s, r), f = noiseField(s, 1.6, r); return (x, y) => { const i = y * s + x, d = Math.max(0, n[i] - 0.55) * 1.3; const c = mixC(lum(T, 1.02 + f[i] * 0.05), lum(T, 0.62), d); return [...c, 0.5 + f[i] * 0.22]; }; } },
    enamel: { m: { roughness: 0.34, metalness: 0.25 }, ns: 0.7, post: h => scuffs(30, '#e8e4dc', 0.12, 31), px: (T, s, r) => { const n = fbm(s, r), f = noiseField(s, 3, r); return (x, y) => { const i = y * s + x, v = n[i] * 0.75 + f[i] * 0.25; if (v > 0.725) return [152, 150, 146, 0.1]; if (v > 0.705) return [...lum(T, 0.45), 0.35]; return [...mixC(T, lum(T, 0.72), Math.max(0, n[i] - 0.4) * 1.4), 0.7]; }; } },
    steel: { m: { roughness: 0.3, metalness: 0.85 }, ns: 0.3, post: h => scuffs(40, '#ffffff', 0.2, 13), px: (T, s, r) => { const st = noiseField(s, 1.4, r), n = fbm(s, r); return (x, y) => { const v = st[y * s + ((x >> 4) % s)] * 0.12 + n[y * s + x] * 0.4; return [...mixC(lum(T, 1.08), lum(T, 0.6), v), 0.5 + v * 0.4]; }; } },
    rubber: { m: { roughness: 0.88, metalness: 0 }, ns: 1.2, px: (T, s, r) => { const f = noiseField(s, 1.5, r), p = s / 16; return (x, y) => { const u = (x + y) % p / p, v = (x - y + s * 4) % p / p, e = Math.min(u, 1 - u, v, 1 - v), k = e > 0.16 ? 1 : 0.76; return [...lum(T, k * (0.92 + f[y * s + x] * 0.14)), e > 0.16 ? 0.9 : 0.1]; }; } },
    wood: { m: { roughness: 0.46, metalness: 0 }, ns: 0.6, post: h => scuffs(10, '#3b2414', 0.16, 5), px: (T, s, r) => { const n = noiseField(s, 40, r), f = noiseField(s, 1.5, r); return (x, y) => { const g = 0.5 + 0.5 * Math.sin(y / s * 95 + n[y * s + (x >> 2)] * 7), st = f[y * s + (x >> 4)]; const c = mixC(lum(T, 1.14), lum(T, 0.66), g * 0.45 + st * 0.35); return [...c, 0.7 - g * 0.2 - st * 0.15]; }; } },
    bone: { m: { roughness: 0.55, metalness: 0 }, ns: 1.0, post: h => scuffs(22, '#8a6a42', 0.07, 19), px: (T, s, r) => { const n = fbm(s, r), f = noiseField(s, 2.2, r); return (x, y) => { const i = y * s + x, pit = f[i] > 0.86 ? 1 : 0; return [...mixC(mixC(T, [196, 164, 112], Math.max(0, n[i] - 0.42) * 1.9), [120, 90, 55], pit * 0.5), 0.8 - pit * 0.7 - n[i] * 0.2]; }; } },
    leather: { m: { roughness: 0.7, metalness: 0 }, ns: 1.0, px: (T, s, r) => { const n = noiseField(s, 5, r), f = noiseField(s, 2, r); return (x, y) => { const i = y * s + x, v = Math.abs(n[i] - 0.5) * 2; return [...mixC(lum(T, 0.6), lum(T, 1.12), Math.min(1, v * 1.6) * 0.8 + f[i] * 0.2), Math.min(1, v * 1.7)]; }; } },
    kib: { m: { roughness: 0.9, metalness: 0 }, ns: 1.6, px: (T, s, r) => { const n = noiseField(s, 7, r), f = noiseField(s, 2.4, r); return (x, y) => { const i = y * s + x, v = n[i] * 0.6 + f[i] * 0.4; return [...mixC(lum(T, 0.6), lum(T, 1.3), v), v]; }; } },
  };
  const m = (kind, hex, extra) => { const K = KIND[kind], key = 'ws_' + kind + hex; return texMat(key, texSet(key, 128, s => K.px(hexRGB(hex), s, mkRng(kind.length * 71 + parseInt(hex.slice(1), 16) % 997)), null, 1.4, K.post && K.post()), { m: { ...K.m, ...extra }, ns: K.ns }); };
  const S = { steel: () => m('steel', '#c4cad0'), gun: () => m('steel', '#5c646e'), brass: () => m('steel', '#d9a23a', { roughness: 0.26 }), black: () => m('rubber', '#33363b'), ink: () => stdM(0x121315, { roughness: 0.5 }) };
  // ---------- shapes ----------
  const uvK = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; };
  const ext = (shape, depth, r) => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.002, depth - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 2, curveSegments: 6 }); return uvK(g.translate(0, 0, -depth / 2 + r), 2.4); };
  const rb = (w, h, d, r = 0.02) => cachedGeo(`wrb${w},${h},${d},${r}`, () => { const s = new THREE.Shape(), a = w / 2, b = h / 2, q = Math.min(a, b) * 0.35; s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b); return ext(s, d, Math.min(r, d * 0.4)); });
  const side = (key, pts, w, r = 0.018, holes) => cachedGeo('wsd' + key, () => {      // a side view [z, y] given thickness across x, corners softened
    const s = new THREE.Shape(), n = pts.length, P = (i, t, j) => [pts[i][0] + (pts[j][0] - pts[i][0]) * t, pts[i][1] + (pts[j][1] - pts[i][1]) * t];
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, la = Math.hypot(pts[a][0] - pts[i][0], pts[a][1] - pts[i][1]), lb = Math.hypot(pts[b][0] - pts[i][0], pts[b][1] - pts[i][1]), c = Math.min(0.05, la * 0.4, lb * 0.4), p0 = P(i, c / la, a), p1 = P(i, c / lb, b); i ? s.lineTo(...p0) : s.moveTo(...p0); s.quadraticCurveTo(...pts[i], ...p1); }
    s.closePath(); (holes || []).forEach(([z, y, q]) => { const h = new THREE.Path(); h.absarc(z, y, q, 0, 7, true); s.holes.push(h); });
    return ext(s, w, r).rotateY(-Math.PI / 2); });
  const lat = (key, pts, seg = 28) => cachedGeo('wlt' + key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg));
  const lz = (key, pts, seg) => cachedGeo('wlz' + key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg || 28).rotateX(Math.PI / 2));
  const tube = (key, pts, r, n = 24, k = 8) => cachedGeo('wtb' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, k));
  const on = (p, g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sh = true) => { const o = mk(g, mat, x, y, z, p, sh); if (rx || ry || rz) o.rotation.set(rx, ry, rz); return o; };
  // ---------- shared fittings ----------
  const boltG = () => cachedGeo('wbolt', () => new THREE.CylinderGeometry(0.017, 0.02, 0.016, 6).rotateZ(Math.PI / 2));
  const bolts = (p, x, list) => { for (const [y, z] of list) for (const s of [-1, 1]) on(p, boltG(), S.steel(), s * x, y, z, 0, 0, 0, false); };
  const decal = (p, key, w, h, x, y, z, draw, px = 256) => { const mat = decal[key] || (decal[key] = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex('wdec_' + key, px, Math.round(px * h / w), (c, W, H) => { c.clearRect(0, 0, W, H); draw(c, W, H); }) })); const pl = cachedGeo(`wpl${w},${h}`, () => new THREE.PlaneGeometry(w, h)); for (const s of [-1, 1]) { const o = on(p, pl, mat, s * x, y, z, 0, s * Math.PI / 2, 0, false); o.receiveShadow = false; } };
  const word = (t, col, font = '900 {}px Impact, "Arial Black", sans-serif') => (c, W, H) => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font.replace('{}', H * 0.82 | 0); c.fillText(t, W / 2, H * 0.54, W * 0.96); };
  const paw = (c, x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y + s * 0.3, s * 0.52, s * 0.42, 0, 0, 7); c.fill(); for (const [dx, dy, a] of [[-0.56, -0.2, -0.4], [-0.2, -0.52, -0.1], [0.2, -0.52, 0.1], [0.56, -0.2, 0.4]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, s * 0.17, s * 0.24, a, 0, 7); c.fill(); } };
  const pawDec = (p, x, y, z, w = 0.12, col = '#ffffff') => decal(p, 'paw' + col, w, w, x, y, z, (c, W) => paw(c, W / 2, W / 2, W * 0.42, col), 128);
  const grip = (p, y, z, mat = S.black(), col = '#e5453a', tilt = 0) => {      // pistol grip, guard and trigger; the paw closes at (0, y - 0.13, z)
    const g = new THREE.Group(); g.position.set(0, y, z); g.rotation.x = tilt; p.add(g);
    on(g, side('grip', [[-0.075, 0.03], [0.07, 0.03], [0.05, -0.08], [0.055, -0.15], [0.03, -0.28], [-0.09, -0.28], [-0.1, -0.23], [-0.075, -0.1]], 0.1, 0.03), mat);
    on(g, rb(0.106, 0.03, 0.14, 0.012), S.gun(), 0, -0.285, -0.03);
    on(g, tube('guard', [[0, 0.01, 0.07], [0, -0.07, 0.085], [0, -0.105, 0.13], [0, -0.09, 0.185], [0, 0.01, 0.2]], 0.014, 18, 6), S.gun());
    on(g, side('trig', [[0.1, 0.02], [0.13, 0.02], [0.125, -0.03], [0.145, -0.07], [0.12, -0.065], [0.1, -0.03]], 0.024, 0.006), m('poly', col)); return g; };
  const foregrip = (p, y, z, mat = S.black()) => { on(p, side('fore', [[-0.055, 0.03], [0.055, 0.03], [0.045, -0.06], [0.055, -0.16], [0.035, -0.21], [-0.035, -0.21], [-0.055, -0.16], [-0.045, -0.06]], 0.09, 0.03), mat, 0, y, z); on(p, rb(0.12, 0.03, 0.15, 0.01), S.gun(), 0, y + 0.03, z); };
  const rail = (p, y, z0, z1) => { on(p, rb(0.06, 0.02, z1 - z0, 0.006), S.gun(), 0, y, (z0 + z1) / 2); for (let z = z0 + 0.03; z < z1 - 0.01; z += 0.045) on(p, rb(0.078, 0.016, 0.022, 0.004), S.gun(), 0, y + 0.014, z, 0, 0, 0, false); };
  const irons = (p, y, z0, z1, col = 0x7dff6a) => { for (const s of [-1, 1]) on(p, rb(0.016, 0.055, 0.03, 0.005), S.ink(), s * 0.026, y + 0.02, z0); on(p, rb(0.016, 0.06, 0.03, 0.005), S.ink(), 0, y + 0.02, z1); on(p, sphG(0.011, 8), stdM(col, { emissive: col, emissiveIntensity: 0.8 }), 0, y + 0.045, z1 - 0.012, 0, 0, 0, false); };

  const kibG = () => [cachedGeo('kbA', () => { const g = new THREE.IcosahedronGeometry(0.06, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) * 0.62, p.getZ(i)); g.computeVertexNormals(); return g; }), cachedGeo('kbB', () => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 0.045 + 0.018 * Math.cos(a * 4); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return ext(s, 0.045, 0.014); }), cachedGeo('kbC', () => new THREE.TorusGeometry(0.04, 0.021, 8, 14))];
  const KC = ['#9a5f2c', '#7c4720', '#b5763a'];
  const discG = () => lat('disc', [[0, 0.03], [0.05, 0.031], [0.055, 0.026], [0.13, 0.027], [0.135, 0.032], [0.145, 0.032], [0.15, 0.026], [0.2, 0.021], [0.238, 0.004], [0.248, -0.018], [0.244, -0.034], [0.236, -0.034], [0.232, -0.016], [0.2, 0.01], [0, 0.018]], 40);
  const disc = (p, hex, x, y, z, k = 1) => { const o = on(p, discG(), m('poly', hex), x, y, z); o.scale.setScalar(k); return o; };
  const boneArm = p => { on(p, lz('bonearm', [[0.02, -0.02], [0.074, 0.02], [0.07, 0.14], [0.062, 0.3], [0.068, 0.44], [0.085, 0.53], [0.06, 0.6], [0.01, 0.62]], 22), m('bone', '#f3e9d2')); for (const k of [-1, 1]) { const b = on(p, sphG(0.105, 22), m('bone', '#f3e9d2'), k * 0.075, 0, 0.6, 0, k * 0.5, 0); b.scale.set(0.95, 0.9, 1.12); } };
  const acorn = (p, x, y, z, k = 1, rx = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = rx; g.scale.setScalar(k); p.add(g);
    on(g, lat('acn', [[0, -0.105], [0.012, -0.09], [0.035, -0.075], [0.056, -0.035], [0.06, 0.005], [0.055, 0.03]], 20), m('wood', '#c07a35', { roughness: 0.3 })); on(g, lat('acc', [[0.05, 0.005], [0.071, 0.012], [0.07, 0.035], [0.05, 0.062], [0.02, 0.075], [0, 0.077]], 20), m('kib', '#6b4626')); on(g, cylG(0.008, 0.012, 0.04, 7), m('kib', '#6b4626'), 0.004, 0.09, 0, 0, 0, -0.2); return g; };

  const B = {
    kibble(w) {
      const red = m('enamel', '#d6322c'), gun = S.gun(), st = S.steel();
      on(w, lz('kbar', [[0.13, 0], [0.158, 0.015], [0.158, 0.5], [0.17, 0.53], [0.2, 0.64], [0.238, 0.73], [0.246, 0.755], [0.24, 0.775], [0.222, 0.78]], 36), red);
      on(w, lz('kbore', [[0.222, 0.78], [0.205, 0.765], [0.165, 0.62], [0.12, 0.5], [0.12, 0.38], [0, 0.37]], 32), stdM(0x1a1412, { roughness: 0.7, side: THREE.DoubleSide }));
      on(w, lz('krim', [[0.215, 0.755], [0.25, 0.745], [0.262, 0.765], [0.252, 0.79], [0.224, 0.79], [0.215, 0.755]], 36), st);
      on(w, lz('kdrum', [[0.0, -0.4], [0.06, -0.4], [0.075, -0.375], [0.135, -0.36], [0.17, -0.31], [0.178, -0.28], [0.178, -0.04], [0.165, 0.005], [0.13, 0.015]], 32), gun);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; on(w, rb(0.03, 0.022, 0.2, 0.008), S.ink(), Math.sin(a) * 0.18, Math.cos(a) * 0.18, -0.16, 0, 0, -a, false); }
      for (const z of [0.05, 0.5]) { on(w, lz('kband', [[0.156, -0.028], [0.172, -0.024], [0.172, 0.024], [0.156, 0.028]], 36), st, 0, 0, z); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; on(w, sphG(0.011, 6), st, Math.sin(a) * 0.172, Math.cos(a) * 0.172, z, 0, 0, 0, false); } }
      // feed neck and a proper non-slip dog bowl, heaped
      on(w, lat('kneck', [[0.13, -0.03], [0.1, 0.02], [0.085, 0.07], [0.12, 0.11]], 24), gun, 0, 0.165, 0.2);
      on(w, lat('kbowl', [[0.1, 0], [0.2, 0.004], [0.215, 0.02], [0.185, 0.15], [0.19, 0.17], [0.176, 0.178], [0.16, 0.165], [0.12, 0.06], [0, 0.05]], 36), m('steel', '#cfd6dc'), 0, 0.255, 0.2);
      on(w, lat('kfoot', [[0.17, -0.012], [0.222, -0.01], [0.224, 0.012], [0.2, 0.02]], 36), S.black(), 0, 0.258, 0.2);
      const r = mkRng(91), K = kibG(); on(w, sphG(0.15, 18), m('kib', KC[1]), 0, 0.4, 0.2).scale.y = 0.42; for (let i = 0; i < 30; i++) { const a = i * 2.4, q = 0.15 * Math.sqrt((i + 0.5) / 30); on(w, K[i % 3], m('kib', KC[(i * 7) % 3]), Math.cos(a) * q, 0.465 - q * q * 2.1 + r() * 0.015, 0.2 + Math.sin(a) * q, r() * 3, r() * 3, r() * 3, i % 2 === 0).scale.setScalar(0.72); }
      decal(w, 'kib', 0.26, 0.075, 0.159, 0.03, 0.29, word('KIBBLE', '#fff4dc')); decal(w, 'kib2', 0.2, 0.034, 0.156, -0.035, 0.29, word('12 GAUGE · CRUNCHY', '#ffd27a'));
      // pump slides on twin rods and snaps back with every shot
      for (const s of [-1, 1]) on(w, cachedGeo('krod', () => new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8).rotateX(Math.PI / 2)), st, s * 0.055, -0.185, 0.35);
      const pump = new THREE.Group(); w.add(pump); on(pump, side('kpump', [[-0.12, 0.045], [0.12, 0.045], [0.13, 0], [0.1, -0.05], [-0.1, -0.05], [-0.13, 0]], 0.17, 0.03), m('wood', '#8a4f24'), 0, -0.2, 0.36); for (let i = 0; i < 5; i++) on(pump, rb(0.178, 0.05, 0.014, 0.004), S.ink(), 0, -0.21, 0.29 + i * 0.035, 0, 0, 0, false);
      grip(w, -0.15, -0.06); bolts(w, 0.176, [[-0.06, -0.24], [-0.06, -0.08]]);
      return { grips: { r: [0.02, -0.27, -0.06], l: [-0.06, -0.23, 0.36] }, muzzle: 0.79, pose: r => { pump.position.z = -0.11 * Math.sin(Math.min(1, r) * Math.PI); } };
    },
    tennis(w) {
      const blue = m('poly', '#1f7fd6'), or = m('poly', '#ff7a26'), gun = S.gun(), ball = texMat('wsball', tennisTex(), { m: { roughness: 0.96 }, ns: 1.2 });
      on(w, side('trec', [[-0.34, -0.04], [-0.32, 0.07], [-0.1, 0.1], [0.36, 0.1], [0.44, 0.05], [0.44, -0.07], [0.1, -0.1], [-0.12, -0.1]], 0.15, 0.028), blue); on(w, side('trec2', [[-0.05, -0.055], [-0.05, 0.05], [0.33, 0.05], [0.37, 0.0], [0.33, -0.055]], 0.166, 0.01), m('poly', '#f4f1e6'));
      decal(w, 'fetch', 0.25, 0.075, 0.0845, 0.0, 0.14, word('FETCH!', '#1f4f9c')); bolts(w, 0.076, [[0.04, -0.2], [-0.05, -0.2], [-0.01, 0.4]]);
      on(w, side('tstock', [[-0.42, -0.13], [-0.42, 0.08], [-0.3, 0.06], [-0.3, -0.05]], 0.12, 0.03), S.black());
      // two spinning wheels squeeze the ball out of the front
      for (const y of [-0.105, 0.12]) { on(w, rb(0.5, 0.03, 0.09, 0.01), gun, 0, y, 0.4); for (const s of [-1, 1]) { on(w, rb(0.085, 0.03, 0.34, 0.012), gun, s * 0.225, y, 0.56); on(w, rb(0.03, 0.03, 0.26, 0.01), S.steel(), s * 0.135, y * 0.9, 0.78, 0, -s * 0.12, 0); } }
      const wheels = []; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.225, 0.008, 0.62); w.add(f); wheels.push([f, s]); on(f, lat('twheel', [[0.03, -0.062], [0.075, -0.066], [0.1, -0.058], [0.108, -0.03], [0.098, 0], [0.108, 0.03], [0.1, 0.058], [0.075, 0.066], [0.03, 0.062]], 26), m('rubber', '#ff7a26')); on(f, cylG(0.05, 0.05, 0.15, 6), S.steel()); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; on(f, sphG(0.012, 6), S.ink(), Math.cos(a) * 0.066, 0.068, Math.sin(a) * 0.066, 0, 0, 0, false); } on(w, cylG(0.075, 0.075, 0.03, 18), gun, s * 0.225, 0.14, 0.62); on(w, cylG(0.022, 0.022, 0.04, 6), S.steel(), s * 0.225, 0.165, 0.62); }
      on(w, sphG(0.125, 22), ball, 0, 0.01, 0.66, 0.4, 0.3, 0); on(w, lz('tring', [[0.145, -0.03], [0.175, -0.028], [0.185, 0], [0.175, 0.028], [0.145, 0.03], [0.14, 0], [0.145, -0.03]], 32), or, 0, 0.01, 0.89);
      // see-through feed tube with the next three balls
      on(w, lz('ttube', [[0.128, -0.36], [0.128, 0.36]], 26), stdM(0xcfefff, { transparent: true, opacity: 0.26, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), 0, 0.245, 0.02, 0, 0, 0, false);
      for (const z of [-0.36, 0.36]) on(w, lz('tcap', [[0.1, -0.03], [0.136, -0.028], [0.142, 0], [0.136, 0.028], [0.1, 0.03]], 28), or, 0, 0.245, 0.02 + z); on(w, sphG(0.128, 18), or, 0, 0.245, -0.35).scale.z = 0.4;
      for (let i = 0; i < 3; i++) on(w, sphG(0.112, 20), ball, 0, 0.245, -0.2 + i * 0.226, i * 1.3, i, 0); on(w, tube('tfeed', [[0, 0.245, 0.36], [0, 0.23, 0.45], [0, 0.17, 0.5]], 0.115, 12, 18), or);
      grip(w, -0.09, -0.08, S.black(), '#ffd23f'); foregrip(w, -0.12, 0.33);
      return { grips: { r: [0, -0.23, -0.08], l: [-0.02, -0.24, 0.33] }, muzzle: 0.92, pose: r => wheels.forEach(([f, s]) => { f.rotation.y = s * r * 5; }) };
    },
    squeaky(w) {
      const y = m('poly', '#ffcc2e'), or = m('poly', '#ff8420'), gun = S.gun();
      on(w, lz('sqt', [[0.12, -0.36], [0.158, -0.34], [0.165, -0.3], [0.165, 0.46], [0.178, 0.49], [0.19, 0.55], [0.186, 0.575], [0.165, 0.58]], 34), y, 0, 0.06, 0); on(w, lz('sqi', [[0.165, 0.58], [0.15, 0.55], [0.145, 0.3], [0, 0.29]], 28), stdM(0x17130f, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0.06, 0);
      on(w, lz('sqex', [[0.1, -0.35], [0.11, -0.39], [0.17, -0.5], [0.178, -0.51], [0.168, -0.515], [0.1, -0.42], [0, -0.41]], 30), gun, 0, 0.06, 0);
      for (const z of [-0.26, 0.4]) { on(w, lz('sqb', [[0.16, -0.035], [0.182, -0.03], [0.188, 0], [0.182, 0.03], [0.16, 0.035]], 34), or, 0, 0.06, z); on(w, rb(0.05, 0.045, 0.05, 0.01), S.steel(), 0.155, 0.17, z, 0, 0, -0.75); }
      on(w, lz('sqh', [[0.1655, -0.03], [0.167, -0.029], [0.167, 0.029], [0.1655, 0.03]], 34), new THREE.MeshStandardMaterial({ map: hazardTex(), roughness: 0.55 }), 0, 0.06, -0.16);
      decal(w, 'squeak', 0.3, 0.085, 0.1675, 0.075, 0.11, word('SQUEAK', '#8a2b0c')); decal(w, 'squeak2', 0.22, 0.03, 0.166, 0.018, 0.11, word('THIS WAY TO CAT  ►', '#6b3a12'));
      // reflex sight on a rail, wired to the warhead
      rail(w, 0.235, -0.12, 0.26); on(w, rb(0.08, 0.05, 0.12, 0.014), S.ink(), 0, 0.28, 0.06); for (const s of [-1, 1]) on(w, rb(0.012, 0.09, 0.05, 0.004), S.ink(), s * 0.042, 0.335, 0.08); on(w, rb(0.096, 0.012, 0.05, 0.004), S.ink(), 0, 0.382, 0.08); on(w, rb(0.074, 0.08, 0.006, 0.002), stdM(0xff9d5c, { transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.4 }), 0, 0.336, 0.085, 0, 0, 0, false); on(w, sphG(0.009, 8), basicM(0xff3b2f), 0, 0.34, 0.078, 0, 0, 0, false);
      on(w, tube('sqw', [[0.05, 0.27, 0.05], [0.12, 0.26, 0.16], [0.17, 0.17, 0.27], [0.176, 0.1, 0.38], [0.16, 0.1, 0.5]], 0.012, 24, 6), stdM(0xd03a2b, { roughness: 0.5 }));
      const d = buildDuck(0.78); d.position.set(0, 0.17, 0.7); w.add(d);
      grip(w, -0.09, 0.0, S.black(), '#2f6fd0'); foregrip(w, -0.13, 0.36); on(w, side('sqpad', [[-0.3, -0.11], [-0.12, -0.11], [-0.14, -0.17], [-0.24, -0.2], [-0.3, -0.17]], 0.14, 0.03), S.black());
      return { grips: { r: [0.02, -0.21, 0.0], l: [-0.02, -0.22, 0.36] }, muzzle: 0.95 };
    },
    bone(w) {
      const le = m('leather', '#7a4424'), rd = m('leather', '#d8352f');
      for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.02, 0, 0.22); a.rotation.y = s * 0.75; w.add(a); boneArm(a);
        for (let i = 0; i < 3; i++) on(a, lz('bchew', [[0.058, -0.012], [0.071, 0], [0.058, 0.012]], 18), m('bone', '#c9a877'), 0, 0, 0.4 + i * 0.03, 0.12, 0.1, 0, false); }
      // leather grip bound round the elbow of the boomerang
      for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1, a = t * 0.75, k = Math.abs(t); on(w, cachedGeo('bwrap', () => new THREE.TorusGeometry(0.074, 0.02, 8, 22)), le, Math.sin(a) * 0.17 * k, 0, 0.21 + 0.13 * k, 0, a, 0); }
      on(w, sphG(0.082, 20), le, 0, 0, 0.215); on(w, cachedGeo('bknot', () => new THREE.TorusKnotGeometry(0.035, 0.018, 48, 8)), rd, 0, 0.075, 0.2);
      for (const s of [-1, 1]) on(w, side('bband', [[0, -0.03], [0, 0.03], [-0.2, 0.05], [-0.15, 0], [-0.22, -0.055]], 0.012, 0.004), rd, s * 0.02, 0.07, 0.17, 0.35, s * 0.35, Math.PI / 2 * s);
      on(w, torG(0.03, 0.008, 14), S.brass(), 0, -0.09, 0.23, 0, Math.PI / 2, 0); on(w, cylG(0.036, 0.036, 0.01, 18), S.brass(), 0, -0.135, 0.23, 0, 0, Math.PI / 2);
      return { grips: { r: [0.06, -0.05, 0.2], l: [-0.15, -0.02, 0.38] }, muzzle: 0.7 };
    },
    frisbee(w) {
      const gr = m('poly', '#3a4650'), or = m('poly', '#ff5a3c'), gun = S.gun(), st = S.steel();
      on(w, side('frec', [[-0.3, -0.05], [-0.3, 0.03], [-0.16, 0.06], [0.5, 0.06], [0.58, 0.02], [0.56, -0.05], [0.08, -0.09], [-0.1, -0.09]], 0.14, 0.026), gr); on(w, side('fstock', [[-0.42, -0.13], [-0.41, 0.06], [-0.28, 0.035], [-0.28, -0.06]], 0.11, 0.028), S.black());
      for (const s of [-1, 1]) { on(w, rb(0.03, 0.05, 0.62, 0.01), st, s * 0.225, 0.075, 0.6); on(w, rb(0.17, 0.03, 0.05, 0.01), gun, s * 0.145, 0.055, 0.34); on(w, rb(0.17, 0.03, 0.05, 0.01), gun, s * 0.145, 0.055, 0.54); on(w, rb(0.05, 0.07, 0.05, 0.016), or, s * 0.225, 0.08, 0.91); }
      decal(w, 'disc', 0.2, 0.065, 0.0715, -0.01, 0.2, word('DISC-O', '#ffd23f')); bolts(w, 0.071, [[-0.02, -0.2], [0.02, 0.47], [-0.03, 0.47]]);
      // loaded disc on the rails, three more in the rack behind it
      const ld = disc(w, '#ff5252', 0, 0.115, 0.66, 0.9); ld.rotation.x = 0.02; const pm = decal.fpaw || (decal.fpaw = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex('wdec_fpaw', 256, 256, (c, W) => { c.clearRect(0, 0, W, W); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(W / 2, W / 2, W * 0.44, 0, 7); c.stroke(); paw(c, W / 2, W / 2, W * 0.24, '#fff'); }) }));
      on(w, cachedGeo('fdec', () => new THREE.CircleGeometry(0.12, 28).rotateX(-Math.PI / 2)), pm, 0, 0.144, 0.66, 0, 0, 0, false);
      ['#40c4ff', '#ffd83d', '#7ddc5a'].forEach((h, i) => disc(w, h, 0, 0.125 + i * 0.058, 0.1, 0.82)); on(w, cachedGeo('fdec', () => 0), pm, 0, 0.268, 0.1, 0, 0, 0, false).scale.setScalar(0.9);
      for (const [x, z] of [[-0.15, -0.06], [0.15, -0.06], [-0.15, 0.26], [0.15, 0.26]]) { on(w, cylG(0.013, 0.013, 0.27, 8), st, x * 1.05, 0.17, z); on(w, sphG(0.021, 8), or, x * 1.05, 0.31, z); }
      // the striker and its spring
      const arm = new THREE.Group(); w.add(arm); on(arm, rb(0.34, 0.035, 0.045, 0.012), or, 0, 0.1, 0.42); on(w, cachedGeo('fspring', () => { const p = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 16; p.push(new THREE.Vector3(Math.cos(a) * 0.028, Math.sin(a) * 0.028, i / 80 * 0.3)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 110, 0.007, 5); }), st, 0.0, 0.085, 0.3);
      grip(w, -0.08, -0.04, S.black(), '#ffd23f'); foregrip(w, -0.1, 0.4);
      return { grips: { r: [0, -0.22, -0.04], l: [-0.02, -0.22, 0.4] }, muzzle: 0.95, pose: r => { arm.position.z = 0.24 * Math.sin(Math.min(1, r) * Math.PI); } };
    },
    flea(w) {
      const br = m('poly', '#7b4a2c'), cr = m('poly', '#f0e2c0'), gun = S.gun(), st = S.steel(), bs = S.brass();
      on(w, side('flb', [[-0.16, -0.06], [-0.17, 0.045], [-0.08, 0.085], [0.42, 0.085], [0.5, 0.04], [0.5, -0.05], [0.12, -0.085], [-0.08, -0.085]], 0.155, 0.032), br); on(w, side('flp', [[0.0, -0.04], [0.0, 0.04], [0.4, 0.04], [0.42, 0], [0.4, -0.04]], 0.168, 0.01), cr);
      decal(w, 'flea', 0.32, 0.07, 0.0855, 0, 0.2, (c, W, H) => { word('FLEA FLICKER', '#5a2c14')(c, W, H); }); bolts(w, 0.078, [[0.03, -0.1], [-0.04, 0.46]]);
      // the comb: a steel spine and forty fine teeth
      on(w, rb(0.05, 0.035, 0.46, 0.01), st, 0, -0.095, 0.3); for (let i = 0; i < 22; i++) on(w, cachedGeo('fltooth', () => new THREE.ConeGeometry(0.009, 0.1, 5).rotateX(Math.PI)), st, 0, -0.155, 0.085 + i * 0.0205, 0, 0, 0, i % 3 === 0);
      // perforated barrel shroud
      on(w, lz('flsh', [[0.05, 0.46], [0.058, 0.48], [0.058, 0.74], [0.066, 0.75], [0.066, 0.79], [0.05, 0.795], [0.034, 0.79]], 22), gun, 0, 0.005, 0); on(w, lz('flbr', [[0.034, 0.79], [0.03, 0.7], [0, 0.69]], 14), stdM(0x0d0d0e, { side: THREE.DoubleSide }), 0, 0.005, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const a = (i + r * 0.5) / 6 * Math.PI * 2; on(w, sphG(0.0135, 7), S.ink(), Math.sin(a) * 0.052, 0.005 + Math.cos(a) * 0.052, 0.52 + r * 0.06, 0, 0, 0, false); }
      // a jar of very annoyed fleas
      on(w, lat('fljar', [[0, 0], [0.115, 0.002], [0.128, 0.02], [0.128, 0.17], [0.112, 0.2], [0.1, 0.205], [0.1, 0.23]], 28), stdM(0xd8ffd8, { transparent: true, opacity: 0.3, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), 0, 0.1, 0.12, 0, 0, 0, false);
      on(w, lat('fllid', [[0.1, 0.205], [0.119, 0.206], [0.12, 0.25], [0.108, 0.262], [0, 0.264]], 28), bs, 0, 0.1, 0.12); on(w, lat('flcol', [[0.09, -0.01], [0.135, -0.008], [0.138, 0.018], [0.129, 0.024]], 28), gun, 0, 0.1, 0.12); for (let i = 0; i < 4; i++) on(w, cylG(0.008, 0.008, 0.01, 8), S.ink(), Math.cos(i * 1.57) * 0.05, 0.366, 0.12 + Math.sin(i * 1.57) * 0.05, 0, 0, 0, false);
      const r = mkRng(17); for (let i = 0; i < 16; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.095, f = on(w, sphG(0.017, 9), m('poly', '#3a2013'), Math.cos(a) * q, 0.125 + r() * (i < 9 ? 0.03 : 0.13), 0.12 + Math.sin(a) * q, r() * 3, r() * 3, 0, false); f.scale.set(0.7, 0.95, 1.5); }
      on(w, tube('flst', [[0, 0.03, -0.15], [0, 0.04, -0.3], [0, 0.02, -0.38], [0, -0.1, -0.39], [0, -0.13, -0.34], [0, -0.05, -0.15]], 0.017, 32, 8), st); on(w, rb(0.07, 0.16, 0.035, 0.014), S.black(), 0, -0.04, -0.39); irons(w, 0.085, -0.08, 0.44, 0xffc24a);
      grip(w, -0.075, -0.05, m('wood', '#5a3319'), '#2b2b2b');
      return { grips: { r: [0, -0.21, -0.05], l: [-0.05, -0.1, 0.38] }, muzzle: 0.8 };
    },
    hose(w) {
      const red = m('enamel', '#d8302a'), bs = S.brass(), st = S.steel(), hs = canvasTex('whosestr', 64, 64, (c, W) => { c.fillStyle = '#f7c52b'; c.fillRect(0, 0, W, W); c.strokeStyle = '#2b2b2b'; c.lineWidth = 9; for (const o of [-64, 0, 64]) { c.beginPath(); c.moveTo(o, 0); c.lineTo(o + 64, 64); c.stroke(); } }); hs.wrapS = hs.wrapT = THREE.RepeatWrapping; hs.repeat.set(9, 1);
      on(w, lat('hyd', [[0.2, -0.25], [0.205, -0.225], [0.16, -0.215], [0.152, -0.19], [0.15, 0.1], [0.158, 0.115], [0.192, 0.12], [0.194, 0.145], [0.19, 0.17], [0.158, 0.175], [0.148, 0.21], [0.11, 0.255], [0.06, 0.28], [0.045, 0.285]], 34), red, 0, 0, -0.06); on(w, cylG(0.045, 0.05, 0.05, 5), bs, 0, 0.3, -0.06);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; on(w, cylG(0.016, 0.016, 0.075, 6), st, Math.sin(a) * 0.177, 0.145, -0.06 + Math.cos(a) * 0.177); }
      for (const s of [-1, 1]) { on(w, lat('hcap', [[0.06, 0.1], [0.085, 0.11], [0.09, 0.14], [0.088, 0.2], [0.06, 0.21], [0, 0.212]], 20), red, 0, 0.02, -0.06, 0, 0, -s * Math.PI / 2); on(w, cylG(0.026, 0.03, 0.035, 5), bs, s * 0.225, 0.02, -0.06, 0, 0, -s * Math.PI / 2); for (let i = 0; i < 4; i++) on(w, torG(0.018, 0.005, 10), st, s * (0.2 - i * 0.012), -0.05 - i * 0.026, -0.03, 0, i % 2 ? Math.PI / 2 : 0.2, 0, false); }
      for (const [y, h] of [[-0.1, 0.03]]) on(w, cachedGeo('hwht', () => new THREE.CylinderGeometry(0.1545, 0.1545, h * 2.6, 36, 1, true)), new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex('hband', 1024, 80, (c, W, H) => { c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, W, H); c.fillStyle = '#b3201b'; c.font = '900 62px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { c.fillText('K9 F.D.', W * (i + 0.5) / 4 + 0, H * 0.54); } }) }), 0, y, -0.06);
      // pressure gauge facing the dog, so it can see when to panic
      const gd = new THREE.MeshStandardMaterial({ roughness: 0.3, map: canvasTex('wgauge', 128, 128, (c, W) => { c.fillStyle = '#fbfaf3'; c.fillRect(0, 0, W, W); c.lineWidth = 9; for (const [a, b, k] of [[2.4, 4.4, '#3fa34d'], [4.4, 5.6, '#f0b429'], [5.6, 7.0, '#d8302a']]) { c.strokeStyle = k; c.beginPath(); c.arc(64, 64, 46, a, b); c.stroke(); } c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 64); c.lineTo(94, 38); c.stroke(); c.fillStyle = '#111'; c.beginPath(); c.arc(64, 64, 8, 0, 7); c.fill(); }) });
      on(w, lz('hgb', [[0, -0.03], [0.06, -0.028], [0.066, -0.01], [0.066, 0.03]], 22), bs, 0, 0.22, -0.2, -0.5, Math.PI, 0); on(w, cachedGeo('hgf', () => new THREE.CircleGeometry(0.056, 22)), gd, 0, 0.235, -0.226, 0, 0, 0, false).rotation.set(0.5, Math.PI, 0, 'YXZ');
      on(w, lz('hout', [[0.09, 0.06], [0.095, 0.09], [0.075, 0.1], [0.07, 0.15], [0.05, 0.16]], 22), bs, 0, 0.02, 0.0); on(w, tube('hhose', [[0, 0.02, 0.14], [0.02, 0.04, 0.22], [0.09, 0.0, 0.29], [0.06, -0.09, 0.33], [-0.02, -0.06, 0.37], [0, 0.02, 0.45]], 0.042, 44, 12), new THREE.MeshStandardMaterial({ map: hs, roughness: 0.6 }));
      // brass fireman's nozzle
      on(w, lz('hnoz', [[0.05, 0.42], [0.066, 0.43], [0.07, 0.47], [0.056, 0.485], [0.056, 0.53], [0.072, 0.545], [0.072, 0.6], [0.055, 0.615], [0.043, 0.74], [0.046, 0.79], [0.066, 0.8], [0.07, 0.835], [0.056, 0.85], [0.036, 0.845], [0.03, 0.74], [0, 0.73]], 26), bs, 0, 0.02, 0); on(w, lz('hnrub', [[0.056, 0.485], [0.068, 0.492], [0.068, 0.535], [0.056, 0.542]], 24), S.black(), 0, 0.02, 0); on(w, lz('hnrim', [[0.066, 0.8], [0.078, 0.806], [0.078, 0.83], [0.068, 0.836]], 24), m('rubber', '#d8302a'), 0, 0.02, 0);
      on(w, tube('hlev', [[-0.055, 0.03, 0.57], [-0.062, 0.12, 0.52], [0, 0.14, 0.5], [0.062, 0.12, 0.52], [0.055, 0.03, 0.57]], 0.013, 22, 7), st); on(w, tube('hbh', [[0, -0.13, -0.2], [0, -0.13, -0.3], [0, 0.0, -0.33], [0, 0.1, -0.3], [0, 0.1, -0.2]], 0.02, 24, 8), S.ink());
      return { grips: { r: [0.1, -0.12, -0.03], l: [-0.05, -0.03, 0.47] }, muzzle: 0.86 };
    },
    sniper(w) {
      const wd = m('wood', '#9b5a2b'), gun = S.gun(), st = S.steel(), bs = S.brass();
      on(w, side('snst', [[-0.42, -0.17], [-0.43, 0.02], [-0.24, 0.045], [-0.12, -0.005], [-0.02, 0.03], [0.62, 0.025], [0.66, -0.01], [0.6, -0.045], [0.26, -0.065], [0.02, -0.075], [-0.05, -0.12], [-0.08, -0.22], [-0.16, -0.22], [-0.15, -0.1], [-0.24, -0.1]], 0.09, 0.026), wd); on(w, side('snbt', [[-0.455, -0.175], [-0.46, 0.025], [-0.42, 0.024], [-0.415, -0.172]], 0.092, 0.012), S.black()); on(w, side('snchk', [[-0.36, 0.03], [-0.35, 0.075], [-0.2, 0.075], [-0.17, 0.035]], 0.075, 0.02), m('leather', '#5b3620'));
      on(w, lz('snbr', [[0.03, 0.0], [0.045, 0.01], [0.045, 0.26], [0.034, 0.3], [0.028, 0.92], [0.046, 0.925], [0.048, 0.94], [0.048, 1.04], [0.042, 1.055], [0.02, 1.055], [0.018, 0.98], [0, 0.97]], 20), gun, 0, 0.055, 0); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) on(w, rb(0.02, 0.05, 0.014, 0.004), S.ink(), s * 0.042, 0.055, 0.955 + i * 0.03, 0, 0, 0, false);
      on(w, rb(0.075, 0.06, 0.3, 0.018), gun, 0, 0.05, 0.1); for (const z of [0.36, 0.56]) on(w, lz('snbnd', [[0.052, -0.016], [0.058, -0.012], [0.058, 0.012], [0.052, 0.016]], 20), bs, 0, 0.015, z);
      // scope with blued lens, turrets and two ring mounts
      on(w, lz('snsc', [[0.03, -0.18], [0.046, -0.178], [0.05, -0.165], [0.05, -0.09], [0.032, -0.05], [0.032, 0.17], [0.056, 0.23], [0.06, 0.245], [0.06, 0.33], [0.055, 0.337], [0.05, 0.325]], 24), S.ink(), 0, 0.185, 0.1); on(w, cachedGeo('snl', () => new THREE.CircleGeometry(0.052, 22)), stdM(0x3fa9ff, { roughness: 0.04, metalness: 0.7, emissive: 0x0b3d78, emissiveIntensity: 0.7 }), 0, 0.185, 0.424, 0, 0, 0, false); on(w, cachedGeo('snl2', () => new THREE.CircleGeometry(0.042, 20)), stdM(0x16324a, { roughness: 0.05, metalness: 0.6 }), 0, 0.185, -0.077, 0, Math.PI, 0, false);
      on(w, cylG(0.024, 0.024, 0.035, 14), st, 0, 0.23, 0.13); on(w, cylG(0.024, 0.024, 0.035, 14), st, 0.045, 0.185, 0.13, 0, 0, Math.PI / 2); for (const z of [0.03, 0.22]) { on(w, lz('snring', [[0.032, -0.016], [0.042, -0.014], [0.042, 0.014], [0.032, 0.016]], 20), st, 0, 0.185, z); on(w, rb(0.03, 0.07, 0.03, 0.006), st, 0, 0.115, z); }
      const bolt = new THREE.Group(); w.add(bolt); on(bolt, tube('snbo', [[0.02, 0.06, 0.04], [0.07, 0.055, 0.03], [0.1, 0.02, 0.02]], 0.011, 10, 7), st); on(bolt, sphG(0.024, 12), st, 0.105, 0.012, 0.018);
      // acorn clip under the action, spare acorns on the stock
      on(w, rb(0.07, 0.09, 0.13, 0.014), gun, 0, -0.1, 0.16); acorn(w, 0, -0.16, 0.16, 0.95, 0); for (let i = 0; i < 3; i++) { acorn(w, 0.058, -0.04, -0.34 + i * 0.075, 0.52, 0); on(w, rb(0.016, 0.03, 0.055, 0.005), m('leather', '#5b3620'), 0.056, -0.05, -0.34 + i * 0.075, 0, 0, 0, false); }
      for (const s of [-1, 1]) { on(w, cachedGeo('snbp', () => new THREE.CylinderGeometry(0.011, 0.011, 0.3, 8).rotateX(Math.PI / 2)), st, s * 0.045, -0.035, 0.47, 0, 0, 0); on(w, sphG(0.018, 8), S.black(), s * 0.045, -0.035, 0.32); }
      // squirrel tail charm
      const tl = on(w, cachedGeo('sntail', () => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0.02, -0.08, 0.02], [0.03, -0.17, -0.02], [0.01, -0.24, -0.07], [0.0, -0.24, -0.13]].map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, 30, 1, 12), p = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i <= 30; i++) { const o = c.getPointAt(i / 30), R = 0.012 + 0.04 * Math.pow(Math.sin(Math.min(1, i / 30 * 1.03) * Math.PI), 0.8); for (let j = 0; j <= 12; j++) { const k = i * 13 + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(R * (1 + 0.16 * ((i + j) % 2))).add(o); p.setXYZ(k, q.x, q.y, q.z); } } g.computeVertexNormals(); return g; }), m('kib', '#b5622a'), -0.055, -0.01, 0.62); tl.scale.setScalar(0.8); on(w, torG(0.03, 0.007, 12), bs, -0.045, -0.005, 0.62);
      on(w, tube('sngd', [[0, -0.06, 0.06], [0, -0.12, 0.05], [0, -0.13, -0.01], [0, -0.09, -0.05]], 0.011, 14, 6), gun); on(w, rb(0.02, 0.05, 0.014, 0.004), bs, 0, -0.09, 0.01);
      return { grips: { r: [0, -0.15, -0.1], l: [-0.05, -0.05, 0.44] }, muzzle: 1.06, pose: r => { bolt.position.z = -0.09 * Math.sin(Math.min(1, r) * Math.PI); bolt.rotation.z = 0.7 * Math.sin(Math.min(1, r) * Math.PI); } };
    },
  };
  return { m, S, B, on, rb, side, lat, lz, tube, decal, word, paw, pawDec, bolts, grip, rail, irons, kibG, KC, disc, acorn, ext, uvK };
})();
const GUN_FWD = { kibble: 0.22, tennis: 0.18, squeaky: 0.17, frisbee: 0.16, flea: 0.16, sniper: 0.18, hose: 0.15 };      // held clear of the chest, so the trigger paw is never inside the belly
{ const old = buildWeaponModel2; buildWeaponModel2 = function (type, w) {
  const f = WS.B[type]; if (!f) return old(type, w);
  while (w.children.length) w.remove(w.children[0]);
  const q = new THREE.Group(), r = f(q), oz = GUN_FWD[type] || 0, k = oz ? 0.9 : 1; q.position.z = oz; q.scale.setScalar(k); w.add(q); for (const h of ['r', 'l']) { r.grips[h] = r.grips[h].map(v => v * k); r.grips[h][2] += oz; } r.muzzle = r.muzzle * k + oz; if (r.pose) { w.userData.anim = { pose: r.pose }; r.pose(0); } return r;
}; }

// ---------- throwables and shots to match ----------
buildBomb = function (s = 1) {
  const { m, S, on, lat, tube } = WS, g = new THREE.Group();
  const core = on(g, cachedGeo('bomb_c', () => new THREE.SphereGeometry(0.255, 30, 22)), m('rubber', '#e02f38', { roughness: 0.5 }));
  const pos = cachedGeo('ico10', () => new THREE.IcosahedronGeometry(1, 0)).attributes.position, seen = new Set(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pos.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pos, i), k = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); if (v.y > 0.95) continue; const c = on(g, lat('bnub', [[0.085, -0.02], [0.07, 0.015], [0.045, 0.05], [0.036, 0.085], [0.02, 0.1], [0, 0.103]], 14), m('poly', '#ffce33'), v.x * 0.245, v.y * 0.245, v.z * 0.245); c.quaternion.setFromUnitVectors(up, v.normalize()); }
  on(g, lat('bcol', [[0.09, 0.215], [0.1, 0.225], [0.098, 0.27], [0.08, 0.285], [0.045, 0.29], [0.04, 0.27]], 20), S.steel()); on(g, tube('bfuse', [[0, 0.26, 0], [0.01, 0.33, 0.01], [0.04, 0.38, 0.0], [0.03, 0.43, 0.0]], 0.02, 16, 7), m('leather', '#cdb48a'));
  const inner = [...g.children]; const sc = new THREE.Group(); sc.scale.setScalar(s); g.add(sc); inner.forEach(o => sc.add(o)); mergeRigid(sc, null, { cache: weaponGeo.bomb || (weaponGeo.bomb = []) });
  const spark = new THREE.Mesh(sphG(0.07 * s, 8), basicM(0xffd27a, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); spark.position.set(0.03 * s, 0.45 * s, 0); g.add(spark); g.userData.spark = spark; return g;
};
{ const old = buildProjectile2; buildProjectile2 = function (type) {
  const { m, S, on, lat, disc, acorn } = WS, g = new THREE.Group(), done = k => { mergeRigid(g, null, { cache: weaponGeo['p_' + k] || (weaponGeo['p_' + k] = []) }); return g; };
  if (type === 'kibble') { const o = mk(pick(WS.kibG()), m('kib', pick(WS.KC))); o.scale.setScalar(2.1); o.rotation.set(rand(0, 3), rand(0, 3), 0); g.add(o); return g; }
  if (type === 'frisbee') { const d = disc(g, '#ff5252', 0, 0, 0, 1.45); on(g, lat('pdr', [[0.335, -0.02], [0.362, -0.018], [0.365, 0.004], [0.34, 0.01]], 36), stdM(0xffffff, { roughness: 0.4 })); return done('frisbee'); }
  if (type === 'sniper') { acorn(g, 0, 0, 0, 2.1, -Math.PI / 2); return done('sniper'); }
  if (type === 'flea') { const o = on(g, sphG(0.09, 9), m('poly', '#3a2013'), 0, 0, 0, 0, 0, 0, false); o.scale.set(0.7, 0.9, 1.4); return g; }
  if (type === 'stink') {   // a flask of something that used to be a sandwich
    on(g, lat('stf', [[0, -0.24], [0.17, -0.235], [0.245, -0.13], [0.25, -0.02], [0.2, 0.09], [0.1, 0.16], [0.075, 0.2], [0.075, 0.27], [0.092, 0.285], [0.09, 0.305]], 28), stdM(0xc9f0c0, { transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false })); on(g, lat('stg', [[0, -0.225], [0.16, -0.22], [0.23, -0.13], [0.236, -0.03], [0.2, 0.045], [0, 0.05]], 26), stdM(0x86c232, { roughness: 0.35, emissive: 0x3f6b00, emissiveIntensity: 0.6 })); on(g, cylG(0.07, 0.06, 0.12, 14), m('kib', '#b98d5a'), 0, 0.33, 0);
    for (const [x, y, z, r] of [[0.1, 0.05, 0.08, 0.035], [-0.09, 0.055, 0.05, 0.045], [0.02, 0.06, -0.1, 0.03]]) on(g, sphG(r, 10), stdM(0xb6e35a, { roughness: 0.3 }), x, y, z, 0, 0, 0, false);
    const lb = new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex('stinklab', 256, 128, (c, W, H) => { c.fillStyle = '#f5efd8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2b2b2b'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = '#2b2b2b'; c.textAlign = 'center'; c.font = '900 58px Impact, sans-serif'; c.fillText('PHEW!', W / 2, 84); }) }); on(g, cachedGeo('stlb', () => new THREE.CylinderGeometry(0.252, 0.252, 0.13, 20, 1, true, -0.7, 1.4)), lb, 0, -0.07, 0, 0, 0, 0, false); g.scale.setScalar(1.1); return done('stink'); }
  if (type === 'cluster') { const tm = texMat('wsball', tennisTex(), { m: { roughness: 0.96 }, ns: 1.2 }); for (let i = 0; i < 4; i++) on(g, sphG(0.16, 18), tm, Math.cos(i * 1.571) * 0.165, i % 2 ? 0.03 : -0.03, Math.sin(i * 1.571) * 0.165, i, i * 2, 0); on(g, sphG(0.16, 18), tm, 0, 0.2, 0, 1, 1, 0); for (const y of [-0.02, 0.03]) on(g, cachedGeo('clrope', () => new THREE.TorusGeometry(0.325, 0.022, 7, 36).rotateX(Math.PI / 2)), m('leather', '#cdb48a'), 0, y, 0); on(g, cylG(0.05, 0.05, 0.06, 12), S.steel(), 0, 0.37, 0); on(g, sphG(0.035, 10), stdM(0xff3b2f, { emissive: 0xff2200, emissiveIntensity: 1 }), 0, 0.41, 0, 0, 0, 0, false); return done('cluster'); }
  return old(type);
}; }
{ const old = buildDuck; buildDuck = function (s = 1) { const g = old(s), { on, m } = WS; g.traverse(o => { if (o.isMesh && o.material === stdM(0xffd23f, { roughness: 0.35 })) o.material = m('poly', '#ffcf33', { roughness: 0.3 }); });
  for (const sx of [-1, 1]) { on(g, sphG(0.05 * s, 12), stdM(0xffffff, { roughness: 0.2 }), sx * 0.085 * s, 0.31 * s, 0.315 * s, 0, 0, 0, false); on(g, sphG(0.013 * s, 6), basicM(0xffffff), sx * 0.082 * s, 0.327 * s, 0.366 * s, 0, 0, 0, false); } return g; }; }

// ---------- Bark Blaster: same face, properly made body ----------
{ const base = BBL.createBlaster; BBL.createBlaster = function () {
  const b = base(), root = b.object, { m, S, on, rb, side, lz, bolts } = WS, blue = m('enamel', '#3f9fe0'), yel = m('poly', '#ffc42e');
  root.children.forEach(o => { if (!o.isMesh || !o.material.color) return; const h = o.material.color.getHex(), t = o.geometry.type; if (t === 'BoxGeometry') { o.visible = false; return; } if (h === 0x46aee6) o.material = t === 'TorusGeometry' ? m('steel', '#4aaeea', { metalness: 0.55 }) : blue; else if (h === 0xffc83a) o.material = yel; });
  root.children.filter(o => !o.visible).forEach(o => root.remove(o));
  on(root, side('bbrec', [[-0.54, 0.09], [-0.54, 0.2], [0.24, 0.2], [0.3, 0.14], [0.22, 0.07], [-0.1, 0.06], [-0.3, 0.05]], 0.17, 0.028), blue); on(root, side('bbgr', [[-0.46, 0.08], [-0.29, 0.08], [-0.32, -0.06], [-0.33, -0.16], [-0.37, -0.32], [-0.52, -0.31], [-0.52, -0.24], [-0.47, -0.08]], 0.13, 0.036), S.black()); on(root, rb(0.136, 0.036, 0.18, 0.012), yel, 0, -0.325, -0.445);
  on(root, side('bbtr', [[-0.19, 0.08], [-0.15, 0.08], [-0.155, 0.02], [-0.13, -0.03], [-0.165, -0.025], [-0.19, 0.02]], 0.034, 0.008), m('poly', '#e5453a')); bolts(root, 0.086, [[0.14, -0.49], [0.14, 0.2]]);
  // charge cells along the top and a real tail plug
  on(root, rb(0.09, 0.05, 0.3, 0.014), S.gun(), 0, 0.565, -0.12); for (let i = 0; i < 4; i++) on(root, rb(0.06, 0.016, 0.045, 0.005), stdM(0x7ff3ff, { emissive: 0x2fd8ff, emissiveIntensity: 0.9 }), 0, 0.592, -0.23 + i * 0.07, 0, 0, 0, false);
  on(root, lz('bbtail', [[0, -0.83], [0.035, -0.82], [0.05, -0.79], [0.035, -0.75], [0.05, -0.72], [0.085, -0.7]], 20), S.black(), 0, 0.32, 0); return b;
}; }

// =====================================================================
