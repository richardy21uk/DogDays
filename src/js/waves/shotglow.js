// =====================================================================
// CAT WAVES 6b. SHOTS YOU CAN SEE: a dark edge, a coloured glow and a tail behind every shot the pack fires, plus a splash where it lands.
//     They have a layer of their own, so however much is going on they never get dropped to make room. Yours are strong, friends' are softer.
// =====================================================================
const SHO = (() => {
  //   sc: how much bigger the shot itself is drawn. halo: the glow. tail: how long and how wide. dark: how strong the edge is
  const LOOK = {
    blaster: { sc: 1.15, halo: 0, tail: [0, 0] }, kibble: { sc: 1.9, halo: 1.9, tail: [2.6, 0.95] }, tennis: { sc: 1.55, halo: 2.2, tail: [5, 1.0] }, squeaky: { sc: 1.45, halo: 2.9, tail: [2.6, 1.3] }, bone: { sc: 1.8, halo: 3.7, tail: [4.2, 1.7] },
    frisbee: { sc: 1.75, halo: 3.5, tail: [4.6, 1.9] }, flea: { sc: 2.2, halo: 2.0, tail: [3.2, 0.85] }, sniper: { sc: 2.0, halo: 2.4, tail: [8.5, 1.25] }, back: { sc: 1, halo: 1.7, tail: [2, 0.8] },
  };
  const HEAT = [0xc8ff2e, 0xe6ff4a, 0xfff06a, 0xffe9a0, 0xffffff], N = 420; let L = null, pops = [], beams = [], root = null;
  const ink = b => (b.glow ? b.glow : b.k === 'blaster' ? new THREE.Color(barkOf(b.c && b.c.p).hex).getHex() : b.k === 'tennis' ? HEAT[Math.min(4, b.heat | 0)] : b.k === 'back' ? 0x9dffa8 : CWW[b.k] ? CWW[b.k].col : 0xffffff);
  const blobTex = () => canvasTex('cwsBlob', 128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 62); for (const [p, a] of [[0, 1], [0.42, 0.88], [0.62, 0.42], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const tailTex = () => canvasTex('cwsTail', 256, 64, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1), v = Math.abs(y / (h - 1) * 2 - 1), W = 0.12 + 0.88 * Math.pow(u, 0.8), a = Math.max(0, 1 - Math.pow(v / W, 2.2)) * Math.pow(u, 1.25) * Math.min(1, (1 - u) * 14), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } c.putImageData(im, 0, 0); });
  const popTex = () => canvasTex('cwsPop', 256, 256, (c, w) => { c.translate(128, 128); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, r = i % 2 ? 54 : i % 4 ? 96 : 122; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
  const badge = (k, e) => canvasTex('cwsB' + k, 96, 96, (c, w) => { c.fillStyle = 'rgba(14,10,34,.86)'; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill(); c.strokeStyle = '#' + new THREE.Color(k === 'bug' ? 0x7dff5a : 0x35c4ff).getHexString(); c.lineWidth = 6; c.beginPath(); c.arc(48, 48, 43, 0, 7); c.stroke(); if (k === 'bug') { c.strokeStyle = c.fillStyle = '#b8ff9a'; c.lineWidth = 5; c.lineCap = 'round'; for (const s of [-1, 1]) for (const [y, u] of [[38, -9], [50, 0], [62, 10]]) { c.beginPath(); c.moveTo(48 + s * 12, y); c.lineTo(48 + s * 28, y + u); c.stroke(); } c.beginPath(); c.ellipse(48, 54, 14, 20, 0, 0, 7); c.fill(); c.beginPath(); c.arc(48, 28, 10, 0, 7); c.fill(); return; } c.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, 48, 52); });
  function open(g) {
    close(); root = g; const V = CWM.Bills, tint = F => { F.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F.max * 3).fill(1), 3); const q = new THREE.Color(); F.tint = h => { const a = F.m.instanceColor.array, i = (F.n - 1) * 3; if (i < 0) return; q.setHex(h); a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b; }; const e = F.end.bind(F); F.end = () => { e(); if (F.n) F.m.instanceColor.needsUpdate = true; }; return F; };
    const mk = (tex, n, order, op, deep) => { const F = tint(new V(g, tex, n, order, false)); F.m.material.opacity = op; F.m.material.depthTest = !!deep; return F; };
    // 0 is this player, 1 is everybody else
    L = { set: [0, 1].map(i => ({ dark: mk(blobTex(), N, 17, i ? 0.16 : 0.42, 1), halo: mk(blobTex(), N, 18, i ? 0.24 : 0.5, 1), tdark: mk(tailTex(), N, 15, i ? 0.1 : 0.3, 1), tail: mk(tailTex(), N, 16, i ? 0.24 : 0.52, 1), pop: mk(popTex(), 60, 25, i ? 0.26 : 0.8) })), rib: [mk(CWM.beamTex(), 340, 14, 0.55, 1), mk(CWM.beamTex(), 340, 15, 0.88, 1), mk(CWM.beamTex(), 340, 16, 0.95, 1)], bug: new V(g, badge('bug', '🐛'), 60, 27, false), drop: new V(g, badge('drop', '💧'), 60, 27, false) }; jet = jets3();
  }
  const every = () => (L ? [...L.set.flatMap(s => Object.values(s)), ...L.rib, L.bug, L.drop] : []);
  function close() { every().forEach(F => F.free()); if (jet) jet.forEach(m => { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); jet = null; L = null; pops = []; beams = []; }
  function pop(x, z, col, s = 2.5, c = null) { s *= 0.86; if (pops.length > 70) pops.shift(); pops.push({ x, z, col, s, t: 0, a: r01() * 6.28, me: !c || c.p === localDog() ? 0 : 1 }); }
  // a full charge leaves its line in the air for a moment
  function beam(c, lv) { if (beams.length > 14) beams.shift(); beams.push({ x: c.p.x, z: c.p.z, a: c.a, t: 0, w: 1.5 + lv * 0.12, me: c.p === localDog() }); }
  // a jet of water: one smooth ribbon from the nozzle through all of this dog's drops, wider as it goes. Three layers: dark edge, water, white core
  const RP = 52, RD = 24; let jet = null, jn = 0;
  function jets3() {
    const ix = []; for (let d = 0; d < RD; d++) for (let i = 0; i < RP - 1; i++) { const a = (d * RP + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    return [[0.42, 13], [0.72, 14], [0.7, 15]].map(([op, order], j) => { const g = new THREE.BufferGeometry(), n = RD * RP * 2; for (const [k, z] of [['position', 3], ['uv', 2], ['color', 3]]) { const a = new THREE.BufferAttribute(new Float32Array(n * z), z); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: jetTex(), vertexColors: true, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; root.add(m); return m; });
  }
  const jetTex = () => canvasTex('cwsJet', 64, 64, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.abs(x / (w - 1) * 2 - 1), a = clamp((1 - v) * 3.2, 0, 1), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } c.putImageData(im, 0, 0); });
  const JW = [2.5, 1.85, 0.6], JC = [[[0.02, 0.1, 0.2], [0.02, 0.1, 0.2]], [[0.03, 0.42, 1], [0.06, 0.2, 0.42]], [[1, 1, 1], [0.35, 0.62, 0.8]]];
  function ribbon(S, me, c) {
    if (jn >= RD || S.length < 2) return; S.sort((a, b) => a.t - b.t); const P = S.slice(0, RP - 1).map((b, i) => { const o = S[Math.max(0, i - 1)], n = S[Math.min(S.length - 1, i + 1)], o2 = S[Math.max(0, i - 2)], n2 = S[Math.min(S.length - 1, i + 2)]; return [(o2.x + o.x * 2 + b.x * 3 + n.x * 2 + n2.x) / 9, (o2.z + o.z * 2 + b.z * 3 + n.z * 2 + n2.z) / 9, b.t]; });
    if (c && c.fire && S[0].t < 8) { const q = muzzleAt(c.p); P.unshift([q.x, q.z, 0]); } const d = jn++;
    for (let j = 0; j < 3; j++) { const A = jet[j].geometry.attributes, p = A.position.array, u = A.uv.array, k = A.color.array, C = JC[j][me ? 0 : 1]; for (let i = 0; i < RP; i++) { const q = P[Math.min(i, P.length - 1)], a = P[Math.max(0, Math.min(i, P.length - 1) - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, end = i >= P.length - 1 ? 0.35 : 1, w = (0.28 + Math.min(1, q[2] / 20) * 0.5 + Math.sin(q[2] * 0.9 - cw.time * 0.9) * 0.07) * JW[j] * (me ? 1 : 0.72) * end, o = (d * RP + i) * 2; for (const s of [0, 1]) { const e = (o + s) * 3, f = s ? 1 : -1; p[e] = q[0] - dz / l * w * f; p[e + 1] = CWF.y + 0.05 * j - 0.1; p[e + 2] = q[1] + dx / l * w * f; u[(o + s) * 2] = s; u[(o + s) * 2 + 1] = i * 0.2; k[e] = C[0]; k[e + 1] = C[1]; k[e + 2] = C[2]; } } }
    const b = S[S.length - 1]; if (VX.n < 640 && r01() < (me ? 0.8 : 0.3)) VX.put(VX.DROP, b.x + rr(-0.6, 0.6), CWF.y, b.z, { vx: rr(-0.1, 0.1), vz: rr(-0.1, 0.04), vy: rr(0.06, 0.16), g: 0.012, s: 0.5, e: 0.2, life: 20, c: 0xd8f6ff, floor: false });
  }
  function draw(dt) {
    if (!L) return; const all = every(), Y = CWF.y, me = localDog(), jets = new Map(); all.forEach(F => F.begin());
    for (const b of pshots) {
      const K = LOOK[b.k], mine = b.c && b.c.p === me, S = L.set[mine ? 0 : 1]; if (b.k === 'hose') { if (!b.big && !b.small) { const id = (b.c ? b.c.p.id : 9) * 3 + 1 + (b.side || 0); (jets.get(id) || jets.set(id, []).get(id)).push(b); } if (!b.small) continue; }
      if (!K && b.k !== 'hose') continue; const q = K || { halo: 1.4, tail: [2.4, 0.8] }, big = (b.sc || 1) > 3, s = (b.sc || 1) * (b.small ? 0.62 : 1), col = ink(b), v = Math.hypot(b.vx, b.vz), h = b.k === 'blaster' ? (big ? 0 : s > 2 ? 3 : 0) : (big ? b.r * 2.3 : q.halo * s * 0.84) * (mine ? 1 : 0.85), hot = b.k === 'tennis' ? 1 + Math.min(4, b.heat | 0) * 0.12 : 1;
      if (h) { S.dark.put(b.x, Y - 0.3, b.z, 0, h * hot * 1.35 + 0.3); S.dark.tint(0x0a0722); S.halo.put(b.x, Y - 0.2, b.z, 0, h * hot); S.halo.tint(col); }
      if (v > 0.12 && q.tail[0] && !b.park) { const l = q.tail[0] * Math.min(1, b.t / 5) * Math.min(1.4, 0.55 + v * 0.55) * (big ? 1.8 : Math.sqrt(s)) * hot, w = q.tail[1] * (big ? b.r * 1.5 : s) * hot, a = CWM.heading(b.vx, b.vz), x = b.x - b.vx / v * l * 0.46, z = b.z - b.vz / v * l * 0.46; if (l > 0.3) { S.tdark.put(x, Y - 0.36, z, a, l * 1.08, w * 1.7); S.tdark.tint(0x0a0722); S.tail.put(x, Y - 0.26, z, a, l, w); S.tail.tint(col); } }
    }
    jn = 0; for (const S of jets.values()) { const c = S[0].c; ribbon(S, c && c.p === me, c); } for (const m of jet) { m.visible = jn > 0; m.geometry.setDrawRange(0, jn * (RP - 1) * 6); if (jn) for (const k of ['position', 'uv', 'color']) m.geometry.attributes[k].needsUpdate = true; }
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i], life = p.s > 4 ? 15 : 9; if ((p.t += dt) > life) { pops.splice(i, 1); continue; } const u = p.t / life, s = p.s * (0.45 + 0.75 * (1 - (1 - u) ** 3)) * (u > 0.6 ? 1 - (u - 0.6) * 1.9 : 1), F = L.set[p.me].pop; F.put(p.x, Y + 0.5, p.z, p.a, s * 1.22); F.tint(0x120a2e); F.put(p.x, Y + 0.52, p.z, p.a, s); F.tint(p.col); F.put(p.x, Y + 0.54, p.z, p.a + 0.3, s * 0.5); F.tint(0xffffff); }
    for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; if ((b.t += dt) > 16) { beams.splice(i, 1); continue; } const k = 1 - b.t / 16, l = 40, X = Math.sin(b.a), Z = -Math.cos(b.a), a = CWM.heading(X, Z), x = b.x + X * (l / 2 + 1.6), z = b.z + Z * (l / 2 + 1.6), w = b.w * (b.me ? 1 : 0.65) * k; [[2.2, 0x3a1c00], [1.55, 0xffc53a], [0.6, 0xffffff]].forEach(([m, col], j) => { L.rib[j].put(x, Y + j * 0.04, z, a, l, w * m); L.rib[j].tint(col); }); }
    // where a charging acorn is going to go
    for (const p of players) { const c = dogOf(p); if (!(c.chg > 6) || !cwUp(c) || c.w[c.cur] !== 'sniper') continue; const q = Math.min(1, c.chg / CHARGE), l = 6 + 26 * q, X = Math.sin(c.a), Z = -Math.cos(c.a), a = CWM.heading(X, Z), m = p === me, w = (m ? 0.5 : 0.25) * (q >= 0.97 ? 1.5 + Math.sin(cw.time * 0.8) * 0.4 : 0.5 + q * 0.5); L.rib[0].put(p.x + X * (l / 2 + 1.8), Y - 0.1, p.z + Z * (l / 2 + 1.8), a, l, w * 2.4); L.rib[0].tint(0x2a1500); L.rib[1].put(p.x + X * (l / 2 + 1.8), Y, p.z + Z * (l / 2 + 1.8), a, l, w * 1.3); L.rib[1].tint(q >= 0.97 ? 0xfff6cf : 0xffb63a); }
    // which cats are itchy and which are soaked
    for (const f of foes) { if (f.dead || f.en) continue; const y = 2.5 + f.r * 1.1, b = f.burn > 0, w = f.wet > 0; if (b) L.bug.put(f.x - (w ? 0.6 : 0), y + Math.sin(cw.time * 0.3 + f.id) * 0.12, f.z, Math.sin(cw.time * 0.4 + f.id) * 0.25, 1.25); if (w) L.drop.put(f.x + (b ? 0.6 : 0), y, f.z, 0, 1.15); }
    all.forEach(F => F.end());
  }
  return { open, close, draw, pop, beam, ink, LOOK };
})();
