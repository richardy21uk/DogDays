// =====================================================================
// CAT WAVES 6b. WHAT THE CATS SHOOT: every kind is a little model of its own with a glowing tail, a flash where it leaves and a splash where it lands,
//     and every warning on the ground turns into something you can see coming: a giant paw, raking claws, a proper laser.
// =====================================================================
//   c: its colour (and its tail's), h: the hottest part, len: how long the tail is, spin: turns as it flies (otherwise it points where it's going), s: size
const SHOT_FX = {
  orb: { c: 0xff2f98, h: 0xffc4e6, len: 3.0, s: 0.62 }, fish: { c: 0xff7a1a, h: 0xffe2b0, len: 2.7, s: 0.74 }, yarn: { c: 0xf0263c, h: 0xffb0b0, len: 3.4, s: 0.74, roll: 1 }, milk: { c: 0x2fa8ff, h: 0xe8f7ff, len: 2.8, s: 0.62 }, claw: { c: 0xa630ff, h: 0xf0d0ff, len: 2.6, s: 0.92 },
  star: { c: 0xffa000, h: 0xfff0b0, len: 2.4, s: 0.76, spin: 0.42 }, mine: { c: 0xff2f4f, h: 0xffd0d0, len: 0, s: 0.86 }, nut: { c: 0xd07a2a, h: 0xffe0b0, len: 2.2, s: 0.66, roll: 1 }, mail: { c: 0xf04a5c, h: 0xffffff, len: 2.4, s: 0.74, flap: 1 }, honk: { c: 0xffb000, h: 0xfff0a0, len: 0.9, s: 0.8 },
};
const EFX = (() => {
  let g = null, F = {}, glow = null, tail = null, hot = null, floor = null, chev = null, tick = null, paw = null, blob = null; const col = new THREE.Color(), Y = CWF.y;
  // lit like everything else, but with a light of its own so it never gets lost in the dark
  const mat = () => matCacheGet('cwshot', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }); m.userData.fold = null; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * 0.34;'); }; m.customProgramCacheKey = () => 'cwshot'; return m; });
  const arc = (r, a) => CWM.cachedKeep(`cwarc${r},${a}`, () => new THREE.TorusGeometry(1, r, 6, 14, a).rotateZ(Math.PI / 2 - a / 2).rotateX(Math.PI / 2));      // lies flat
  // ---------- the models. They all face the bottom of the screen ----------
  const MAKE = {
    // a cross little spirit
    orb(k, G) { k.add(G.ball(12), '#ff2f98', 0, 0, 0, 1).add(G.ball(10), '#ff8ccb', 0, 0.42, 0.1, [0.78, 0.7, 0.78]); for (const s of [-1, 1]) k.add(G.cone(5), '#c4126c', s * 0.58, 0.78, -0.35, [0.34, 0.72, 0.3], 0, -0.3, -s * 0.35).add(G.ball(8), '#fff6fb', s * 0.36, 0.72, 0.58, [0.27, 0.25, 0.27]).add(G.ball(6), '#2a0618', s * 0.33, 0.86, 0.72, 0.14).add(G.box(), '#7a0a45', s * 0.36, 0.98, 0.5, [0.5, 0.1, 0.13], s * 0.5); k.add(G.cone(6), '#ff2f98', 0, 0, -1.0, [0.62, 1.1, 0.62], 0, -1.571); },
    fish(k, G) { k.add(G.ball(12), '#ff7a1a', 0, 0, 0.1, [0.5, 0.46, 1.08]).add(G.ball(10), '#ffd9a0', 0, -0.1, 0.18, [0.42, 0.42, 0.92]).add(G.cone(4), '#e2520c', 0, 0, -1.15, [0.95, 0.9, 0.2], 0, 1.571).add(G.cone(4), '#e2520c', 0, 0.42, -0.05, [0.12, 0.6, 0.6], 0, -0.5).add(G.ball(6), '#7a1f0a', 0, 0, 1.12, [0.2, 0.14, 0.14]); for (const s of [-1, 1]) k.add(G.ball(8), '#ffffff', s * 0.34, 0.26, 0.66, 0.2).add(G.ball(6), '#15060a', s * 0.4, 0.36, 0.72, 0.11).add(G.cone(4), '#ffa64d', s * 0.62, 0, 0.05, [0.4, 0.5, 0.1], 0, 1.571, s * 1.1); for (const z of [-0.45, -0.1, 0.25]) k.add(G.box(), '#ffb066', 0, 0.42, z, [0.62, 0.08, 0.1]); },
    yarn(k, G) { k.add(G.ball(12), '#e01f36', 0, 0, 0, 0.94); for (let i = 0; i < 7; i++) k.add(G.tor(0.085, 18), i % 2 ? '#ff6272' : '#a80f22', 0, 0, 0, 0.92, i * 0.9, i * 1.3, i * 0.5); },
    milk(k, G) { k.add(G.ball(12), '#eaf8ff', 0, 0, 0.18, [0.74, 0.7, 0.8]).add(G.cone(10), '#7ccaff', 0, 0, -0.75, [0.66, 1.45, 0.62], 0, -1.571).add(G.ball(6), '#ffffff', 0.22, 0.46, 0.4, 0.2); for (const [x, y, z, r] of [[0.62, 0.2, -0.7, 0.2], [-0.56, 0.1, -1.0, 0.16], [0.2, 0.3, -1.6, 0.14]]) k.add(G.ball(6), '#bfe6ff', x, y, z, r); },
    claw(k, G) { for (const [x, q] of [[-0.62, 0.86], [0, 1.08], [0.62, 0.86]]) k.add(G.cone(6), '#c65cff', x, 0, 0.28 * q, [0.2, 1.9 * q, 0.26], 0, 1.571).add(G.cone(6), '#f6e2ff', x, 0.12, 0.42 * q, [0.1, 1.5 * q, 0.14], 0, 1.571).add(G.cone(6), '#7416c4', x, 0, -0.92 * q, [0.2, 0.62, 0.24], 0, -1.571); },
    star(k, G) { for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.add(G.cone(4), i % 2 ? '#ffb300' : '#ffc93c', Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, [0.36, 1.0, 0.2], a, 1.571); } k.add(G.cyl(1, 1, 10), '#ffcf40', 0, 0.02, 0, [0.46, 0.3, 0.46]).add(G.cyl(1, 1, 8), '#8a4a00', 0, 0.12, 0, [0.16, 0.2, 0.16]); },
    mine(k, G) { k.add(G.ball(14), '#33202e', 0, 0, 0, 1).add(G.tor(0.09, 20), '#ff2f4f', 0, 0, 0, 0.98, 0, 1.571).add(G.cyl(), '#6b5560', 0, 0.96, 0, [0.34, 0.24, 0.34]).add(G.ball(8), '#ff5a6e', 0, 1.18, 0, 0.27); for (const s of [-1, 1]) k.add(G.cone(4), '#33202e', s * 0.6, 0.78, -0.2, [0.3, 0.62, 0.26], 0, 0, -s * 0.4).add(G.ball(8), '#ffe14a', s * 0.36, 0.52, 0.72, [0.2, 0.2, 0.14]).add(G.box(), '#120a10', s * 0.36, 0.56, 0.82, [0.06, 0.26, 0.1]).add(G.box(), '#cbb8c4', s * 0.86, 0.24, 0.7, [0.6, 0.04, 0.04], -s * 0.4); k.add(G.ball(6), '#ff8fa8', 0, 0.34, 0.92, 0.1); },
    nut(k, G) { k.add(G.ball(12), '#c9782c', 0, 0, 0.22, [0.7, 0.7, 0.92]).add(G.cone(8), '#e8a552', 0, 0, 1.16, [0.24, 0.4, 0.24], 0, 1.571).add(G.ball(10), '#6b3d1a', 0, 0, -0.35, [0.82, 0.82, 0.55]).add(G.cyl(), '#4a2a12', 0, 0, -0.98, [0.12, 0.5, 0.12], 0, 1.571).add(G.ball(6), '#ffd9a0', 0.26, 0.5, 0.4, [0.14, 0.1, 0.34]); },
    mail(k, G) { k.add(G.box(), '#fffaf0', 0, 0, 0, [1.9, 0.16, 1.3]).add(G.box(), '#e8dcc6', 0, -0.05, 0, [2.0, 0.12, 1.4]); for (const s of [-1, 1]) k.add(G.box(), '#d9384a', s * 0.44, 0.1, -0.28, [1.1, 0.06, 0.13], -s * 0.62); k.add(G.cyl(1, 1, 10), '#d9384a', 0, 0.12, 0.08, [0.24, 0.1, 0.24]).add(G.box(), '#3f8fd8', 0.68, 0.1, 0.42, [0.3, 0.05, 0.26]); },
    honk(k) { for (const [r, z, c] of [[0.42, -0.7, '#ffe680'], [0.82, -0.62, '#ffc400'], [1.24, -0.55, '#ff9a00']]) k.add(arc(0.13 / Math.sqrt(r), 1.7), c, 0, 0, z, [r, 1, r], Math.PI); },
  };
  // the giant paw that comes down on you
  function pawKit(fur) { const k = CWM.kit(), G = CWM.G, d = CWM.parts.shade(fur, 0.8); k.add(G.ball(16), fur, 0, 0.42, 0, [0.95, 0.5, 0.88]); for (const [x, z] of [[-0.68, 0.52], [-0.24, 0.8], [0.24, 0.8], [0.68, 0.52]]) k.add(G.ball(10), fur, x, 0.32, z, [0.3, 0.32, 0.34]).add(G.cone(6), '#fff4e2', x * 1.08, 0.16, z + 0.36, [0.09, 0.4, 0.09], x * 0.5, 1.75); k.add(G.cyl(0.62, 0.78, 14), fur, 0, 1.5, -0.42, [0.92, 2.2, 0.92], 0, -0.3).add(G.tor(0.12, 18), d, 0, 1.3, -0.36, [0.62, 0.62, 0.8], 0, 1.27).add(G.tor(0.12, 18), d, 0, 2.0, -0.57, [0.58, 0.58, 0.8], 0, 1.27); return k; }

  // ---------- pictures ----------
  const tailTex = () => canvasTex('cwtail', 256, 64, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = Math.abs(y - h / 2 + 0.5) / (h / 2), wide = 0.1 + 0.86 * Math.pow(u, 0.75) * (u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1), e = Math.max(0, 1 - v / Math.max(0.02, wide)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.pow(e, 0.8) * Math.pow(u, 1.5); } c.putImageData(im, 0, 0); });
  const softTex = () => canvasTex('cwsoft', 128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.62)'); g.addColorStop(0.75, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const chevTex = () => canvasTex('cwvee', 128, 128, (c) => { c.lineJoin = c.lineCap = 'round'; for (const [s, l] of [['rgba(60,0,16,.55)', 34], ['#ffffff', 20]]) { c.strokeStyle = s; c.lineWidth = l; c.beginPath(); c.moveTo(38, 24); c.lineTo(88, 64); c.lineTo(38, 104); c.stroke(); } });
  const tapTex = () => canvasTex('cwpad', 256, 256, (c, w) => { c.translate(128, 128); const g = c.createRadialGradient(0, 0, 10, 0, 0, 124); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.8, 'rgba(255,255,255,.34)'); g.addColorStop(0.92, 'rgba(255,255,255,.95)'); g.addColorStop(0.97, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 124, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; const p = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }; p(0, 26, 34, 27); p(-42, -8, 12, 17, -0.4); p(-16, -32, 13, 19, -0.12); p(16, -32, 13, 19, 0.12); p(42, -8, 12, 17, 0.4); });
  const tint = B => { B.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(B.max * 3).fill(1), 3); const e = B.end.bind(B); B.end = () => { e(); if (B.n) B.m.instanceColor.needsUpdate = true; }; B.col = (hex, k = 1) => { const i = (B.n - 1) * 3, a = B.m.instanceColor.array; if (i < 0) return; col.setHex(hex); a[i] = col.r * k; a[i + 1] = col.g * k; a[i + 2] = col.b * k; }; return B; };
  const all = () => [...Object.values(F), glow, tail, hot, floor, chev, tick, paw, blob];

  function open(w) {
    close(); g = new THREE.Group(); g.name = 'cwTrack'; scene.add(g); const V = CWM.Bills, lite = settings.quality === 'low' || window.__autoLow || touchMode; for (const n of ESH_KEYS) { const k = CWM.kit(1); MAKE[n](k, CWM.G); F[n] = new CWM.Flock(k.geo(), n === 'mine' ? 60 : 420, mat()); F[n].m.castShadow = !lite; g.add(F[n].m); }
    floor = tint(new V(g, tapTex(), 60, 5, false, 1)); chev = tint(new V(g, chevTex(), 260, 6, false, 1)); tick = tint(new V(g, CWM.ringTex(), 80, 6, false, 1)); blob = tint(new V(g, softTex(), 700, 4, false, 1)); glow = tint(new V(g, softTex(), 1000, 7, false, 1)); tail = tint(new V(g, tailTex(), 1000, 8, false, 1)); hot = tint(new V(g, tailTex(), 1000, 9, true, 1));
    // drawn standing up to face you, but still hidden behind anything solid in front
    for (const B of [glow, tail, hot]) { const [uy, uz] = CWM.up(); B.uy = uy; B.uz = uz; } paw = new CWM.Flock(pawKit(WAVES[w].furs[0]).geo(), 24); g.add(paw.m);
  }
  function close() { if (!g) return; for (const f of all()) f.free(); scene.remove(g); g = null; F = {}; }

  // ---------- once a frame ----------
  function draw(dt, t) {
    if (!g) return; const L = all(); for (const f of L) f.begin(); const n = eshots.length, dim = BRIGHT.has(themeKey) ? 0.5 : 1, lo = FX_SCALE() < 1;
    for (const b of eshots) {
      const K = ESH_KEYS[b.k], X = SHOT_FX[K], sp = Math.hypot(b.vx, b.vz), h = sp > 0.001 ? Math.atan2(b.vx, b.vz) : 0, a = CWM.heading(b.vx, b.vz * 0.81), left = clamp((CWF.x + 5 - Math.abs(b.x)) / 3, 0, 1) * clamp((CWF.bot + 6 - b.z) / 2.5, 0, 1), grow = Math.min(1, 0.3 + b.t * 0.09), id = b.id ?? (b.id = Math.random() * 6.28); let s = X.s * grow * left; if (s < 0.02) continue;
      if (b.fuse) {      // ticks faster and swells as it gets there, with a ring closing in on it
        const u = Math.min(1, b.t / b.fuse), on = Math.sin(b.t * (0.16 + u * 0.55)) > 0; s *= 1 + (on ? 0.12 : 0) + u * 0.22; F.mine.put(b.x, Y * 0.62 + Math.abs(Math.sin(b.t * 0.12)) * 0.12, b.z, Math.sin(b.t * 0.3) * 0.12, 0, Math.sin(b.t * 0.5) * 0.06 * (1 + u * 2), s, on ? 1.6 : 0.95); tick.put(b.x, 0.2, b.z, 0, 2.6 + (1 - u) * 6); tick.col(on ? 0xffffff : 0xff2f4f); blob.put(b.x, 0.18, b.z, 0, s * (on ? 6 : 4.2)); blob.col(0xff2f4f); if (!lo && on && VX.n < 520 && r01() < 0.3) VX.put(VX.SPARK, b.x, Y + 1, b.z, { vx: rr(-0.05, 0.05), vz: rr(-0.05, 0.05), vy: 0.08, g: 0.006, s: 0.35, e: 0.05, life: 16, c: 0xffd070, glow: 1.6, floor: false }); continue;
      }
      const len = X.len * s * clamp(0.55 + sp * 3, 0.7, 1.5) * Math.min(1, b.t / 9), beat = 1 + Math.sin(b.t * 0.35 + id) * 0.06, ux = sp ? b.vx / sp : 0, uz = sp ? b.vz / sp : 0;
      if (!F[K].m.castShadow) { blob.put(b.x, 0.16, b.z, 0, s * 2.2); blob.col(0x101018, 1); } glow.put(b.x, Y - 0.12, b.z, 0, s * 3.5 * beat); glow.col(X.c, 0.8);
      if (len > 0.2) { const w = s * 2.3; tail.put(b.x - ux * len * 0.42, Y - 0.06, b.z - uz * len * 0.42, a, len + w * 0.6, w * beat); tail.col(X.c); hot.put(b.x - ux * len * 0.3, Y - 0.02, b.z - uz * len * 0.3, a, len * 0.72 + w * 0.4, w * 0.5); hot.col(X.h, dim); }
      const q = X.spin ? b.t * X.spin + id : h + (K === 'fish' ? Math.sin(b.t * 0.5 + id) * 0.32 : 0), rx = X.roll ? b.t * 0.24 + id : X.spin ? 0.25 : K === 'mail' ? Math.sin(b.t * 0.3 + id) * 0.5 : 0, rz = K === 'mail' ? Math.sin(b.t * 0.21 + id) * 0.6 : K === 'fish' ? Math.sin(b.t * 0.25 + id) * 0.4 : 0; F[K].put(b.x, Y, b.z, q, rx, rz, s * (K === 'honk' ? 0.8 + 0.3 * ((b.t * 0.06 + id) % 1) : 1) * beat, 1.12);
    }
    // a few bits coming off them as they go
    if (n && !lo && VX.n < 480) for (let i = 0; i < Math.min(3, 1 + n / 40); i++) { const b = eshots[Math.floor(Math.random() * n)]; if (b && !b.fuse && Math.abs(b.x) < CWF.x + 2) bits(ESH_KEYS[b.k], b.x, b.z, b.vx, b.vz, 1); }
    for (const d of danger) zone(d, dt, t); for (const f of L) f.end();
  }
  const bits = (K, x, z, vx, vz, n) => { for (let i = 0; i < n; i++) { const o = { vx: vx * 0.25 + rr(-0.03, 0.03), vz: vz * 0.25 + rr(-0.03, 0.03), vy: rr(0, 0.05), life: rr(14, 26), floor: false }, X = SHOT_FX[K], y = CWF.y; if (K === 'milk') VX.put(VX.DROP, x, y, z, { ...o, g: 0.006, s: 0.34, e: 0.1, c: 0xdff3ff }); else if (K === 'yarn') VX.put(VX.FUZZ, x, y, z, { ...o, s: 0.4, e: 0.15, c: 0xff6272, vr: 0.1 }); else if (K === 'mail') VX.put(VX.CHIP, x, y, z, { ...o, s: 0.3, e: 0.2, c: 0xfff6e6, vr: 0.3, g: 0.002 }); else if (K === 'nut') VX.put(VX.CRUMB, x, y, z, { ...o, s: 0.28, e: 0.12, c: 0x9a5f2a, g: 0.006 }); else VX.put(VX.SPARK, x, y, z, { ...o, s: 0.42, e: 0.05, c: X.h, c2: X.c, glow: 1.3 }); } };

  // ---------- warnings, and what follows them ----------
  function zone(d, dt, t) {
    const live = d.t >= d.warn && d.t < d.warn + d.on, u = Math.min(1, d.t / d.warn), after = d.t > d.warn + d.on, fade = after ? 1 - (d.t - d.warn - d.on) / 10 : 1, blink = 0.55 + 0.45 * Math.abs(Math.sin(d.t * (0.1 + u * 0.16)));
    if (d.k === 'spot') {
      const small = d.w < 2; if (!after) { floor.put(d.x, 0.19, d.z, 0, d.w * 2.35); floor.col(live ? 0xffffff : 0xff3352, live ? 1 : blink); if (!live) { tick.put(d.x, 0.22, d.z, 0, d.w * 2.35 * (1.9 - 0.9 * u)); tick.col(0xffb03c); } }
      // what lands: a paw as big as the circle, or something a bird did
      const drop = clamp((d.t - d.warn + 16) / 16, 0, 1), up = after ? 1 - fade : 0; if (drop > 0 && fade > 0) { const y = (1 - drop * drop) * 17 + up * up * 9; if (small) { if (!live && !after) F.milk.put(d.x, y * 0.8 + 0.4, d.z, 0, 1.571, 0, 0.6, 1.1); } else paw.put(d.x, y, d.z - (1 - drop) * 1.5, Math.sin(d.x * 7) * 0.4, 0, 0, d.w * 0.92, 1 + (live ? 0.25 : 0)); } return;
    }
    const lane = d.k === 'lane', sx = lane ? 0 : Math.sin(d.a), cz = lane ? 1 : Math.cos(d.a), a = CWM.heading(sx, cz), aim = d.on < 5;
    if (!live && !after) {      // arrows running the way it's going to go
      const gap = Math.max(2.4, d.w * (lane ? 0.8 : 1.6)), size = clamp(d.w * 0.72, 1.1, 3.4), o = (d.t * (0.16 + u * 0.2)) % gap; for (let q = o + 1.4, i = 0; q < 46 && i < 18; q += gap, i++) { const x = d.x + sx * q, z = d.z + cz * q; if (Math.abs(x) > CWF.x + 3 || z > CWF.bot + 3) break; chev.put(x, 0.24, z, a, size); chev.col(aim ? 0xffa030 : 0xff4a5e, 0.55 + 0.45 * blink); }
      if (!lane && !aim) { const s = 0.6 + u * (1.5 + d.w); glow.put(d.x, Y, d.z + 0.6, 0, s * 2.2); glow.col(0xff2f4f); glow.put(d.x, Y + 0.05, d.z + 0.6, 0, s * (0.9 + 0.2 * Math.sin(d.t * 0.9))); glow.col(0xffe6d8); if (VX.n < 520 && r01() < 0.5) { const q = r01() * 6.283, R = 2.6 + d.w; VX.put(VX.STREAK, d.x + Math.cos(q) * R, Y, d.z + 0.6 + Math.sin(q) * R, { m: VX.mode.streak, vx: -Math.cos(q) * 0.2, vz: -Math.sin(q) * 0.2, s: 0.13, e: 0.04, st: 2, life: 12, c: 0xff8a6a, glow: 1.5, floor: false }); } }
      return;
    }
    if (aim) return;
    if (lane) {      // a paw rakes the whole lane, leaving three glowing gashes behind it
      const q = clamp((d.t - d.warn) / Math.max(8, d.on * 0.55), 0, 1), z = lerp(CWF.top - 6, CWF.bot + 7, q); if (q < 1) { paw.put(d.x, 0.1, z, 0, -0.12, 0, d.w * 0.56, 1.2); if (VX.n < 560) for (const s of [-1, 0, 1]) VX.put(VX.PUFF, d.x + s * d.w * 0.3, 0.4, z - 1, { vx: s * 0.04 + rr(-0.03, 0.03), vz: -0.05, vy: 0.04, s: 0.9, e: 2.4, life: 24, c: 0xe8d8c4, a: 0.55 }); }
      const l = Math.max(0.5, z - (CWF.top - 6)); for (const s of [-1, 0, 1]) { const x = d.x + s * d.w * 0.3; tail.put(x, 0.32, z - l / 2, a, l, d.w * 0.3 * fade); tail.col(0xb02cff); hot.put(x, 0.36, z - l / 2, a, l, d.w * 0.13 * fade); hot.col(0xffe0ff, 1); } return;
    }
    // a laser: rings of light running down it, a flare where it starts and sparks along the way
    glow.put(d.x, Y + 0.1, d.z + 0.4, t * 0.01, (3.4 + d.w * 1.6 + Math.sin(d.t * 1.7) * 0.5) * fade); glow.col(0xff3a5a); glow.put(d.x, Y + 0.15, d.z + 0.4, 0, (1.5 + d.w * 0.8) * fade); glow.col(0xffffff); if (live) { for (let q = (d.t * 0.9) % 3.2 + 1; q < 40; q += 3.2) { const x = d.x + sx * q, z = d.z + cz * q; if (Math.abs(x) > CWF.x + 6 || z > CWF.bot + 4) break; glow.put(x, Y + 0.1, z, a, d.w * 1.9, d.w * 2.3); glow.col(0xffb0a0); } if (VX.n < 560) for (let i = 0; i < 2; i++) { const q = rr(2, 30), s = r01() < 0.5 ? -1 : 1; VX.put(VX.STREAK, d.x + sx * q, Y, d.z + cz * q, { m: VX.mode.streak, vx: cz * s * rr(0.05, 0.2) + sx * 0.12, vz: -sx * s * rr(0.05, 0.2) + cz * 0.12, vy: rr(0, 0.05), s: 0.14, e: 0.03, st: 2.2, life: rr(8, 16), c: r01() < 0.5 ? 0xffd0b0 : 0xff5a6a, glow: 1.7, floor: false }); } }
  }
  return { open, close, draw, bits };
})();

// ---------- leaving, landing and hitting you ----------
const shotFlash = (K, x, z, a, n) => { const X = SHOT_FX[K]; if (!X || Math.abs(x) > CWF.x + 3 || VX.n > 600) return; const lo = FX_SCALE() < 1, s = Math.min(1.5, 0.8 + n * 0.04); VX.put(VX.STAR, x, CWF.y, z, { s: 0.9 * s, e: 2.4 * s, life: 8, c: X.h, c2: X.c, glow: 1.6, floor: false }); if (!lo) { VX.put(VX.RING, x, CWF.y, z, { s: 0.4, e: 2.6 * s, life: 12, c: X.h, c2: X.c, a: 0.8, glow: 0.8, floor: false }); const all = n > 6; for (let i = 0; i < 5; i++) { const q = all ? r01() * 6.283 : a + rr(-0.5, 0.5); EFX.bits(K, x, z, Math.sin(q) * 0.5, Math.cos(q) * 0.5, 1); } } };
const shotSplat = (K, x, z, big) => { const X = SHOT_FX[K]; if (!X || VX.n > 640) return; const n = big ? 7 : 2; if (big) VX.put(VX.RING, x, CWF.y, z, { s: 0.4, e: 3.6, life: 14, c: 0xffffff, c2: X.c, a: 0.9, glow: 1, floor: false }); VX.put(K === 'milk' ? VX.SPLASH : VX.STAR, x, CWF.y, z, { s: big ? 1.2 : 0.6, e: big ? 3 : 1.5, life: big ? 12 : 8, c: X.h, c2: X.c, glow: K === 'milk' ? 0 : 1.4, floor: false }); for (let i = 0; i < n; i++) { const q = r01() * 6.283; EFX.bits(K, x, z, Math.sin(q) * 0.6, Math.cos(q) * 0.6, 1); } };
{ const b = CWE.shot; let last = -9; CWE.shot = function (pat, x, z, a, n, spd, k, ex) { b(pat, x, z, a, n, spd, k, ex); if (pat === 'wall' || !inAir()) return; if (cw.time - last < 2 && cw.time >= last) return; last = cw.time; shotFlash(ESH_KEYS[k], x, z, a, pat === 'ring' ? n : 1); }; }
