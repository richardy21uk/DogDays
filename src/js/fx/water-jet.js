// =====================================================================
// WATER: the Hydrant Hose's jet, in every mode. A ribbon that starts at the tip of the nozzle and follows the shots: thin, glassy and fast where it leaves,
//     wider, whiter and more broken the further it gets. Loose drops and mist come off it, it has a shadow, and it splashes where it lands.
// =====================================================================
const WATER = (() => {
  const JETS = touchMode ? 8 : 26, PTS = 44, n = JETS * 2 * PTS * 2, geo = new THREE.BufferGeometry(), att = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }, aP = att('position', 3), aQ = att('aQ', 4), aK = att('aK', 2), ix = [];
  for (let d = 0; d < JETS * 2; d++) for (let i = 0; i < PTS - 1; i++) { const a = (d * PTS + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(ix);
  const U = { uT: { value: 0 }, uL: { value: 1 }, uB: { value: 0 } }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'attribute vec4 aQ; attribute vec2 aK; varying vec4 vQ; varying vec2 vK; void main(){ vQ = aQ; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // vQ: across (-1 to 1), how far along, how far along as a share, strength. vK: is it the shadow, and a number that makes each jet different
    fragmentShader: `uniform float uT, uL, uB; varying vec4 vQ; varying vec2 vK;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float v = vQ.x, f = vQ.z, e = 1.0 - abs(v), s = vQ.y - uT * 0.72;
        if (vK.x > 0.5) { float a = smoothstep(0.0, 0.75, e) * 0.24 * vQ.w * (1.0 - 0.55 * f); gl_FragColor = vec4(0.01, 0.02, 0.04, a); }
        else {
          float big = ns(vec2(s * 0.62, v * 1.7 + vK.y)), wob = v * (5.0 + 3.0 * f) + vK.y * 3.1 + sin(s * 0.9 + vK.y) * 0.5, stag = ns(vec2(wob * 2.3, 7.7)) * 5.0, fine = 0.62 * ns(vec2(s * 0.75 + stag, wob)) + 0.38 * ns(vec2(s * 1.9 - stag, wob * 2.1)), tiny = ns(vec2(s * 4.2, v * 9.0 - vK.y));
          float rag = 0.06 + 0.5 * f, a = smoothstep(0.0, 0.16 + 0.22 * f, e - rag * (0.15 + 0.85 * big) * (0.6 + 0.5 * tiny));      // edges tear as it goes
          a *= 1.0 - 0.85 * smoothstep(0.55, 1.05, f) * smoothstep(0.46, 0.74, fine * 0.65 + tiny * 0.35);      // then holes open up
          float strand = smoothstep(0.46, 0.76, fine), shine = smoothstep(0.24, 0.0, abs(v + 0.3 + (big - 0.5) * 0.45)) * (1.0 - 0.6 * f), froth = smoothstep(0.35, 1.0, f) * (0.4 + 0.6 * tiny);
          vec3 c = mix(vec3(0.13, 0.27, 0.36), vec3(0.42, 0.62, 0.72), big); c = mix(c, vec3(0.02, 0.23, 0.4), uB * 0.8);      // deeper on snow and pale floors, or it vanishes
          c = mix(c, vec3(0.88, 0.95, 1.0), clamp(strand * 0.55 + shine * 0.8 + froth * 0.55 * (1.0 - 0.6 * uB), 0.0, 1.0)); c *= mix(0.62, 1.0, smoothstep(0.0, 0.45, e));
          gl_FragColor = vec4(c * uL, a * vQ.w * clamp(0.62 + 0.3 * strand + 0.4 * shine + 0.25 * froth, 0.0, 0.96)); }
        if (gl_FragColor.a < 0.004) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 13; mesh.visible = false; scene.add(mesh); let nj = 0;
  const dir = new THREE.Vector3(), R = (a, b) => a + dice() * (b - a), mix = (a, b, u) => a + (b - a) * u;
  function strip(P, w, str, seed, shadow, cut, wave, tail = 2.2) {
    const L = P[P.length - 1][3], o = nj++ * PTS * 2;
    for (let i = 0; i < PTS; i++) {
      const p = P[Math.min(i, P.length - 1)], a = P[Math.max(0, Math.min(i, P.length - 1) - 1)], b = P[Math.min(P.length - 1, i + 1)], f = wave ? 0.42 : p[3] / Math.max(L, 9); let tx = b[0] - a[0], ty = shadow ? 0 : b[1] - a[1], tz = b[2] - a[2];
      let sx, sy, sz; if (shadow) { sx = -tz; sy = 0; sz = tx; } else { const vx = p[0] - camera.position.x, vy = p[1] - camera.position.y, vz = p[2] - camera.position.z; sx = ty * vz - tz * vy; sy = tz * vx - tx * vz; sz = tx * vy - ty * vx; }
      const l = Math.hypot(sx, sy, sz) || 1, W = wave ? w : w * (0.15 + 0.8 * Math.pow(f, 0.8)) * (shadow ? 0.9 : 1), al = str * (cut ? clamp(p[3] / 2.5, 0, 1) : 1) * clamp((L - p[3]) / tail, 0, 1);
      for (const s of [0, 1]) { const q = o + i * 2 + s, k = (s ? 1 : -1) * W / l; aP.setXYZ(q, p[0] + sx * k, shadow ? 0.13 : p[1] + sy * k, p[2] + sz * k); aQ.setXYZW(q, s ? 1 : -1, p[3], f, al); aK.setXY(q, shadow ? 1 : 0, seed); }
    }
  }
  const reach = new Map();
  // S: the shots, nearest first, as [x, y, z]. from: the nozzle tip, or null once the trigger's let go
  function jet(S, from, o, dt) {
    if (nj > JETS * 2 - 2 || S.length < (from ? 1 : 3)) return; let K = S;
    for (let q = 0; q < 2; q++) K = K.map((p, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)]; return i === 0 && from ? p : [(a[0] + p[0] * 2 + b[0]) / 4, p[1], (a[2] + p[2] * 2 + b[2]) / 4]; });
    if (from) {      // it leaves the nozzle dead straight and eases on to the line of the shots
      K = K.filter(p => (p[0] - from.x) * o.X + (p[2] - from.z) * o.Z > 0.7); if (!K.length) return; const a = K[0], A = Math.hypot(a[0] - from.x, a[2] - from.z), t = (a[0] - from.x) * o.X + (a[2] - from.z) * o.Z, ox = from.x + o.X * t - a[0], oz = from.z + o.Z * t - a[2];
      K = [[from.x, from.y, from.z], ...K.map(p => { const d = Math.hypot(p[0] - from.x, p[2] - from.z), u = Math.max(0, 1 - (d - A) / 6), k = u * u * (3 - 2 * u); return [p[0] + ox * k, mix(p[1], from.y, k), p[2] + oz * k]; })];
    }
    // shots come and go in steps, so the end of the jet is eased between them; stopped by something, it runs right up to it
    if (from && K.length > 1) { const a = K[K.length - 2], b = K[K.length - 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, far = Math.hypot(b[0] - from.x, b[2] - from.z), was = reach.get(o.seed) || 0, now = clamp(was - 0.2 * dt, far, far + 2.3), add = now - far + (o.hit ? 0.6 : 0); reach.set(o.seed, now); if (add > 0.05) K = [...K, [b[0] + (b[0] - a[0]) / l * add, b[1], b[2] + (b[2] - a[2]) / l * add]]; } else reach.delete(o.seed);
    const P = [], N = K.length - 1, per = Math.max(1, Math.floor((PTS - 1) / N)); let d = 0; for (let i = 0; i < N && P.length < PTS - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], e = K[Math.min(N, i + 2)]; for (let j = 0; j < per; j++) { const t = j / per, t2 = t * t, t3 = t2 * t, g = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t3), p = [g(0), g(1), g(2), 0]; const l = P[P.length - 1]; if (l) d += Math.hypot(p[0] - l[0], p[2] - l[2]); p[3] = d; P.push(p); } }
    { const e = K[N], l = P[P.length - 1]; P.push([e[0], e[1], e[2], d + Math.hypot(e[0] - l[0], e[2] - l[2])]); } if (P.length < 3) return; const len = P[P.length - 1][3], w = (o.w || 1), str = o.a ?? 1;
    const tail = o.hit ? 0.7 : 2.2; strip(P, w * 1.1, str, o.seed, true, !from, 0, tail); strip(P, w, str, o.seed, false, !from, 0, tail);
    if (dt <= 0 || VX.n > (o.me ? 700 : 420)) return; const many = (o.me ? 1 : 0.35) * FX_SCALE() * dt, chance = k => dice() < k * many;
    for (let i = 0; i < 4; i++) if (chance(0.8)) { const u = 0.12 + 0.88 * Math.sqrt(dice()), i0 = Math.min(P.length - 2, Math.floor(u * (P.length - 1))), p = P[i0], q = P[i0 + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, X = (q[0] - p[0]) / l, Z = (q[2] - p[2]) / l, f = p[3] / len, sp = R(0.2, 0.42), j = R(0.03, 0.12) * (dice() < 0.5 ? -1 : 1) * (0.35 + f);      // drops torn off the sides
      VX.put(VX.DROP, p[0] - Z * j * 5 * w, p[1], p[2] + X * j * 5 * w, { m: 2, st: 0.45, vx: X * sp - Z * j, vy: R(0, 0.09), vz: Z * sp + X * j, g: 0.011, drag: 0.03, s: R(0.14, 0.32) * w, e: 0.08, life: R(16, 28), c: o.gold ? 0xffdc7a : pick3(), a: 0.85 }); }
    const e = P[P.length - 1]; if (chance(0.5)) VX.put(VX.PUFF, e[0] + R(-0.5, 0.5), e[1] - 0.1, e[2] + R(-0.5, 0.5), { vx: o.X * 0.07, vz: o.Z * 0.07, vy: 0.004, drag: 0.05, s: 0.7 * w, e: R(1.7, 2.6) * w, life: 24, in: 4, c: 0xe9f3f7, a: 0.2, vr: 0.02 });
    if (chance(0.16)) VX.put(VX.DOT, e[0] + R(-0.8, 0.8), 0.1, e[2] + R(-0.8, 0.8), { m: 1, s: R(0.9, 1.7), life: 170, c: 0x0a1218, a: 0.2, fade: 0.6, floor: false });      // wet ground
  }
  // a wall of water rolling up the track: P is its line, left to right
  function wall(P, dt, me) {
    if (nj > JETS * 2 - 3 || P.length < 2) return; const g = (h, back, k) => { const N = P.length - 1, Q = []; for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1) * N, j = Math.min(N - 1, u | 0), t = u - j, x = mix(P[j][0], P[j + 1][0], t); Q.push([x, h + Math.sin(x * 1.1 + U.uT.value * 0.11 + k) * 0.22 + Math.sin(x * 2.7 - U.uT.value * 0.17) * 0.1, mix(P[j][1], P[j + 1][1], t) + back + Math.sin(x * 0.8 + k * 2) * 0.25, x - P[0][0]]); } return Q; };
    strip(g(0, 0.6, 0), 1.7, 1, 0, true, true, 1); strip(g(0.5, 1.5, 2), 1.0, 0.6, 3.7, false, true, 1); strip(g(1.15, 0, 0), 1.25, 1, 8.2, false, true, 1);
    if (dt > 0 && VX.n < 640) for (const [x, z] of P) { if (dice() < 0.4 * dt * FX_SCALE()) VX.put(VX.PUFF, x + R(-1, 1), R(1, 2.1), z + R(-0.5, 0.4), { vz: -0.3, vy: 0.03, s: 0.8, e: 2.4, life: 18, in: 2, c: 0xeef6f9, a: 0.4, vr: 0.02 }); if (dice() < 0.55 * dt * FX_SCALE()) VX.put(VX.DROP, x + R(-1, 1), R(1.4, 2.2), z, { m: 2, st: 0.5, vx: R(-0.06, 0.06), vz: R(-0.62, -0.4), vy: R(0.03, 0.15), g: 0.011, s: R(0.12, 0.26), e: 0.06, life: R(18, 30), c: pick3(), a: 0.9 }); }
  }
  const INK = [0xf4fbff, 0xcfe4ee, 0xa9c8d6], pick3 = () => INK[dice() * 3 | 0];
  // hits something: a burst of drops thrown back off it, a sheet of spray and a bit of mist. (X, Z): the way it came from
  function splash(x, y, z, X, Z, s = 1) {
    const k = FX_SCALE(); for (let i = Math.round(8 * k + 1); i-- > 0;) { const a = (X || Z ? Math.atan2(X, Z) + R(-1.35, 1.35) : R(0, 6.28)), v = R(0.06, 0.2) * s; VX.put(VX.DROP, x, y, z, { m: 2, st: 0.9, vx: Math.sin(a) * v, vy: R(0.05, 0.19) * s, vz: Math.cos(a) * v, g: 0.012, s: R(0.15, 0.34) * s, e: 0.08, life: R(18, 32), c: pick3(), a: 0.9 }); }
    VX.put(VX.SPLASH, x, y, z, { s: 0.5 * s, e: 1.5 * s, r: R(0, 6.28), life: 9, c: 0xe4f1f7, a: 0.5 }); if (dice() < 0.6) VX.put(VX.PUFF, x, y, z, { vx: X * 0.05, vy: 0.02, vz: Z * 0.05, s: 0.6 * s, e: 2 * s, life: 22, in: 2, c: 0xeef6f9, a: 0.36, vr: 0.02 });
  }
  // one loose lump of water on its own: a few drops flying in a bunch
  function glob(x, y, z, vx, vz, s, id, a = 1) { const v = Math.hypot(vx, vz) || 1, q = { dx: vx / v, dy: 0, dz: vz / v, m: 2 }; for (let i = 0; i < 4; i++) { const u = Math.sin(id * 7.3 + i * 2.4), w = Math.cos(id * 3.1 + i * 1.7); VX.now(VX.DROP, x - q.dx * i * 0.32 * s - q.dz * u * 0.2 * s, y + w * 0.12, z - q.dz * i * 0.32 * s + q.dx * u * 0.2 * s, (0.34 - i * 0.05) * s, INK[i % 3], 0.8 * a, { ...q, st: 0.5 * s }); } }
  function flush(dt = 0) { U.uT.value = (U.uT.value + dt) % 2000; mesh.visible = nj > 0; geo.setDrawRange(0, nj * (PTS - 1) * 6); if (nj) { U.uL.value = VX.light; U.uB.value = BRIGHT.has(themeKey) ? 1 : 0; for (const a of [aP, aQ, aK]) a.needsUpdate = true; } nj = 0; }
  return { jet, splash, wall, glob, flush, mesh };
})();
// the ordinary modes: every dog's shots strung together, whoever is hosting. On a friend's screen a shot doesn't say whose it is, so it goes to the nearest hose when it first turns up
const hoseLines = new Map();
onFrame(function (dt) {
  if (mode === 'waves') { if (!inAir()) { WATER.flush(0); TRL.clear(); } return; } try {
    for (const L of hoseLines.values()) L.length = 0; const add = (b, o) => { if (o) (hoseLines.get(o) || hoseLines.set(o, []).get(o)).push(b); };
    for (const b of bullets) if (b.type === 'hose') add(b, b.owner);
    for (const b of clientBullets.values()) if (b.type === 'hose') { if (b._of === undefined) { b._of = null; let d = 49; for (const p of players) { const q = (p.x - b.mesh.position.x) ** 2 + (p.z - b.mesh.position.z) ** 2; if (p.weapon === 'hose' && q < d) { d = q; b._of = p; } } } add(b, b._of); }
    const d = paused && netRole !== 'client' ? 0 : dt * timeScale;
    for (const [p, L] of hoseLines) { if (!L.length) { hoseLines.delete(p); continue; } L.sort((a, b) => a.age - b.age); const k = p.sizeMul > 1.2 ? 2 : 1.55, o = { X: Math.sin(p.angle), Z: Math.cos(p.angle), w: k, me: p === localDog(), seed: (p.id || 0) * 1.7, gold: p.golden };
      let run = [], first = true; const end = () => { if (run.length) { const from = first && run[0].age < 7 && p.alive !== false && p.weapon === 'hose' ? muzzleAt(p).clone() : null; WATER.jet(run.map(b => [b.mesh.position.x, b.mesh.position.y, b.mesh.position.z]), from, { ...o, hit: run[run.length - 1].age < 16 }, d); first = false; } run = []; };
      for (const b of L) { const l = run[run.length - 1]; if (l && (b.age - l.age > 9 || Math.hypot(b.mesh.position.x - l.mesh.position.x, b.mesh.position.z - l.mesh.position.z) > 7)) end(); run.push(b); } end(); }
    WATER.flush(d);
  } catch (e) { if (!WATER.warned) { WATER.warned = 1; console.warn('water', e); } }
});
