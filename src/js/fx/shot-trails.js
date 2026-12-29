// =====================================================================
// SHOT TRAILS: one clean ribbon behind each shot, in every mode. It remembers where the shot has really been, so it starts at the shot, bends round a bounce,
//     is as wide as the shot at the front and comes to a point at the back. When the shot lands its trail catches it up instead of vanishing.
// =====================================================================
const TRL = (() => {
  // w: how wide at the shot. l: how long. a: how solid. hot: how white the middle is. rail: two thin lines off the edges instead, for a disc
  const LOOK = { tennis: { w: 0.62, l: 4.4, a: 0.6, hot: 0.5 }, kibble: { w: 0.3, l: 1.5, a: 0.45, hot: 0.2 }, squeaky: { w: 0.55, l: 2.2, a: 0.4, hot: 0.35 }, bone: { w: 0.7, l: 3, a: 0.45, hot: 0.45 }, frisbee: { w: 1.1, l: 3.4, a: 0.7, hot: 0.3, rail: 1 }, flea: { w: 0.24, l: 2, a: 0.7, hot: 0.4 }, sniper: { w: 0.42, l: 7, a: 0.85, hot: 1 }, back: { w: 0.4, l: 1.6, a: 0.5, hot: 0.3 } };
  const MAX = touchMode ? 130 : 420, PTS = 12, n = MAX * PTS * 2, geo = new THREE.BufferGeometry(), att = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }, aP = att('position', 3), aQ = att('aQ', 4), aC = att('aC', 4), ix = [];
  for (let d = 0; d < MAX; d++) for (let i = 0; i < PTS - 1; i++) { const a = (d * PTS + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(ix);
  // aQ: across (-1 to 1), how far back (0 at the shot), how solid, how white the middle. aC: colour, and which kind (0 trail, 1 rails, 2 a beam)
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aQ, aC; varying vec4 vQ, vC; void main(){ vQ = aQ; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 vQ, vC; void main(){ float e = 1.0 - abs(vQ.x), f = vQ.y, a, c;
      if (vC.w < 0.5) { a = smoothstep(0.0, 0.7, e) * (1.0 - f) * (1.0 - 0.45 * f); c = smoothstep(0.55, 1.0, e) * (1.0 - f); }
      else if (vC.w < 1.5) { float r = abs(abs(vQ.x) - 0.82); a = (smoothstep(0.18, 0.04, r) + 0.16 * smoothstep(0.0, 0.3, e)) * (1.0 - f) * (1.0 - f); c = smoothstep(0.12, 0.0, r) * (1.0 - f); }
      else { a = smoothstep(0.0, 0.8, e) * smoothstep(0.0, 0.06, f) * smoothstep(1.0, 0.45, f); c = smoothstep(0.5, 0.95, e); }
      gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), c * vQ.w), a * vQ.z); if (gl_FragColor.a < 0.004) discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 12; mesh.visible = false; scene.add(mesh);
  const act = new Map(), lines = [], cols = new Map(), cc = new THREE.Color(), rgb = h => { let c = cols.get(h); if (!c) { cc.setHex(h); cols.set(h, c = [cc.r, cc.g, cc.b]); } return c; }, V = []; let nd = 0;
  for (let i = 0; i < PTS; i++) V.push([0, 0, 0, 0]);
  function ribbon(m, len, w, col, a, hot, kind, loose) {      // V[0..m-1]: the points, front first
    if (nd >= MAX || m < 2 || a <= 0.01) return; const o = nd++ * PTS * 2, C = rgb(col), cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let i = 0; i < PTS; i++) {
      const j = Math.min(i, m - 1), p = V[j], q = V[Math.max(0, j - 1)], r = V[Math.min(m - 1, j + 1)], tx = r[0] - q[0], ty = r[1] - q[1], tz = r[2] - q[2], vx = p[0] - cx, vy = p[1] - cy, vz = p[2] - cz;
      const sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx, l = Math.hypot(sx, sy, sz) || 1, f = Math.min(1, p[3] / len), W = w * 0.5 * (kind === 2 ? 1 : kind === 1 ? 1 - 0.55 * f : 1 - 0.94 * f) * (loose && i === 0 ? 0 : 1) / l;
      for (let s = 0; s < 2; s++) { const k = s ? W : -W, u = o + i * 2 + s; aP.setXYZ(u, p[0] + sx * k, p[1] + sy * k, p[2] + sz * k); aQ.setXYZW(u, s ? 1 : -1, f, a, hot); aC.setXYZW(u, C[0], C[1], C[2], kind); }
    }
  }
  // called for every shot on every frame. k: bigger or smaller than usual. a: softer for friends' shots
  function add(b, type, x, y, z, col, k = 1, a = 1) {
    const K = LOOK[type]; if (!K) return; let T = act.get(b); if (!T) { if (act.size >= MAX) return; act.set(b, T = { h: [], x, y, z }); }
    if (Math.abs(x - T.x) + Math.abs(z - T.z) > 8) T.h.length = 0; T.K = K; T.x = x; T.y = y; T.z = z; T.col = col; T.k = k; T.a = a; T.on = true; T.f = 0;
    const L = K.l * k, h = T.h, l = h[0]; if (!l || Math.hypot(x - l[0], y - l[1], z - l[2]) > L / (PTS - 3)) { h.unshift([x, y, z]); if (h.length > PTS) h.pop(); }
  }
  // a straight beam from one point to another
  const line = (x, y, z, x2, y2, z2, w, col, a, hot = 1) => { lines.push([x, y, z, x2, y2, z2, w, col, a, hot]); };
  function flush(dt = 0) {
    for (const [b, T] of act) {
      if (!T.on) { T.f += dt / 7; if (T.f >= 1) { act.delete(b); continue; } } T.on = false; const L = T.K.l * T.k * (1 - T.f), h = T.h, set = (i, x, y, z, d) => { const v = V[i]; v[0] = x; v[1] = y; v[2] = z; v[3] = d; }; set(0, T.x, T.y, T.z, 0); let m = 1, d = 0, px = T.x, py = T.y, pz = T.z;
      for (let i = 0; i < h.length && m < PTS; i++) { const q = h[i], s = Math.hypot(q[0] - px, q[1] - py, q[2] - pz); if (s < 0.02) continue; if (d + s >= L) { const u = (L - d) / s; set(m++, px + (q[0] - px) * u, py + (q[1] - py) * u, pz + (q[2] - pz) * u, L); d = L; break; } d += s; set(m++, q[0], q[1], q[2], d); px = q[0]; py = q[1]; pz = q[2]; }
      if (d > 0.15) ribbon(m, d, T.K.w * T.k * (1 - T.f * 0.7), T.col, T.K.a * T.a * (1 - T.f * 0.6) * Math.min(1, d / 1.2), T.K.hot, T.K.rail ? 1 : 0, T.f > 0);
    }
    for (const q of lines) { const D = Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]); for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1), v = V[i]; v[0] = q[0] + (q[3] - q[0]) * u; v[1] = q[1] + (q[4] - q[1]) * u; v[2] = q[2] + (q[5] - q[2]) * u; v[3] = u * D; } ribbon(PTS, D, q[6], q[7], q[8], q[9], 2); } lines.length = 0;
    mesh.visible = nd > 0; geo.setDrawRange(0, nd * (PTS - 1) * 6); if (nd) for (const a of [aP, aQ, aC]) { if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, nd * PTS * 2 * a.itemSize); } a.needsUpdate = true; } nd = 0;
  }
  return { add, line, flush, clear: () => { act.clear(); lines.length = 0; flush(0); }, mesh, LOOK, get n() { return act.size; } };
})();
