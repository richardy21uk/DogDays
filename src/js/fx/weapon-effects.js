// 53. WEAPON EFFECTS: every weapon has its own muzzle, trail, bounce and impact.
//     All of it is drawn in a single call from one sheet of hand-painted shapes.
// =====================================================================
const VX = (() => {
  // ---------- the sheet: 4 x 7 cells ----------
  const DOT = 0, STAR = 1, PUFF = 2, STREAK = 3, RING = 4, DROP = 5, CRUMB = 6, FUZZ = 7, SPARK = 8, FEATHER = 9, CHIP = 10, ARC = 11, BUG = 12, CONE = 13, SPLASH = 14, SLASH = 15, POP = 16, BLOB = 17, TAIL = 18, FANG = 19, FLAME = 20, BUBBLE = 21, AIM = 22, CRACK = 23, LINE = 24;
  const C = 128, cv = document.createElement('canvas'); cv.width = C * 4; cv.height = C * 7;
  const x = cv.getContext('2d'), r = mkRng(4242), T = Math.PI * 2;
  const cell = (k, f) => { x.save(); x.beginPath(); x.rect((k % 4) * C + 1, (k >> 2) * C + 1, C - 2, C - 2); x.clip(); x.translate((k % 4) * C + C / 2, (k >> 2) * C + C / 2); f(); x.restore(); };
  const glow = (px, py, R, a, col = '255,255,255') => { const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.45, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, T); x.fill(); };
  const poly = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  cell(DOT, () => glow(0, 0, 58, 1));
  cell(STAR, () => { glow(0, 0, 40, 0.9); const n = 9; for (let q = 0; q < 2; q++) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * T + q * 0.2, R = i % 2 ? 13 : 34 + r() * 24; pts.push([Math.cos(a) * R, Math.sin(a) * R]); } x.globalAlpha = q ? 1 : 0.5; poly(pts, '#fff'); } });
  cell(PUFF, () => { for (let i = 0; i < 26; i++) { const a = r() * T, d = r() * 30; glow(Math.cos(a) * d, Math.sin(a) * d, 16 + r() * 14, 0.3, '150,150,150'); } for (let i = 0; i < 16; i++) { const a = -2.4 + r() * 1.8, d = 8 + r() * 24; glow(Math.cos(a) * d, Math.sin(a) * d, 9 + r() * 9, 0.4, '255,255,255'); } });
  cell(STREAK, () => { const g = x.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); for (let i = 0; i < 12; i++) { x.globalAlpha = 0.2; x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 60, 26 * (1 - i / 12) + 2, 0, 0, T); x.fill(); } });
  cell(RING, () => { for (let i = 0; i < 9; i++) { x.globalAlpha = 0.16; x.lineWidth = 15 - i * 1.5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, 50, 0, T); x.stroke(); } });
  cell(DROP, () => { x.fillStyle = 'rgba(190,225,255,.8)'; x.beginPath(); x.moveTo(-52, 0); x.quadraticCurveTo(-4, -26, 24, -24); x.arc(24, 0, 24, -T / 4, T / 4); x.quadraticCurveTo(-4, 26, -52, 0); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(26, -9, 12, 6, 0.3, 0, T); x.fill(); });
  const lump = (n, R, w, dark, mid, lite) => { const pts = Array.from({ length: n }, (_, i) => { const a = i / n * T, k = R * (1 - w + r() * w); return [Math.cos(a) * k, Math.sin(a) * k]; }); poly(pts, dark); poly(pts.map(([a, b]) => [a * 0.82 - 4, b * 0.82 - 5]), mid); poly(pts.map(([a, b]) => [a * 0.42 - 12, b * 0.42 - 14]), lite); };
  cell(CRUMB, () => lump(11, 50, 0.34, '#777', '#c4c4c4', '#fff'));
  cell(FUZZ, () => { x.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = r() * T, b = a + (r() - 0.5) * 2.4, R = 20 + r() * 32; x.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; x.lineWidth = 1.5 + r() * 2; x.beginPath(); x.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); x.quadraticCurveTo(Math.cos(b) * R * 0.7, Math.sin(b) * R * 0.7, Math.cos(a) * R, Math.sin(a) * R); x.stroke(); } });
  cell(SPARK, () => { glow(0, 0, 26, 0.9); for (const [a, b] of [[58, 5], [5, 58], [26, 4], [4, 26]]) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-a, 0); x.quadraticCurveTo(0, 0, 0, -b); x.quadraticCurveTo(0, 0, a, 0); x.quadraticCurveTo(0, 0, 0, b); x.quadraticCurveTo(0, 0, -a, 0); x.fill(); } glow(0, 0, 11, 1); });
  cell(FEATHER, () => { x.rotate(-0.5); x.fillStyle = '#ddd'; x.beginPath(); x.moveTo(-54, 0); x.bezierCurveTo(-20, -30, 34, -26, 52, -4); x.bezierCurveTo(34, 20, -14, 24, -54, 0); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(-58, 1); x.quadraticCurveTo(0, -8, 48, -4); x.stroke(); x.strokeStyle = 'rgba(120,120,120,.6)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const q = -34 + i * 9; x.beginPath(); x.moveTo(q, -4); x.lineTo(q + 11, -20 + Math.abs(i - 5)); x.moveTo(q, -3); x.lineTo(q + 11, 13 - Math.abs(i - 5)); x.stroke(); } });
  cell(CHIP, () => { poly([[-50, -6], [-10, -30], [46, -14], [30, 14], [-22, 24]], '#8a8a8a'); poly([[-46, -7], [-9, -27], [42, -14], [4, 0]], '#fff'); poly([[4, 0], [42, -14], [28, 12], [-18, 20]], '#b5b5b5'); });
  cell(ARC, () => { x.lineCap = 'round'; [[20, 6, 1], [36, 7, 0.75], [52, 7, 0.5]].forEach(([R, w, a]) => { for (let i = 0; i < 4; i++) { x.strokeStyle = `rgba(255,255,255,${a * 0.35})`; x.lineWidth = w * (1.9 - i * 0.42); x.beginPath(); x.arc(-24, 0, R, -0.72, 0.72); x.stroke(); } }); });
  cell(BUG, () => { x.strokeStyle = '#444'; x.lineWidth = 5; x.lineCap = 'round'; for (const s of [-1, 1]) for (const k of [-16, 2, 20]) { x.beginPath(); x.moveTo(k, s * 14); x.lineTo(k - 10, s * 34); x.lineTo(k - 20, s * 40); x.stroke(); } x.fillStyle = '#888'; x.beginPath(); x.ellipse(-4, 0, 36, 21, 0, 0, T); x.fill(); x.fillStyle = '#bbb'; x.beginPath(); x.ellipse(-8, -5, 22, 9, 0, 0, T); x.fill(); x.fillStyle = '#666'; x.beginPath(); x.arc(34, 0, 13, 0, T); x.fill(); });
  cell(CONE, () => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.17, L = 116 - Math.abs(i - 3) * 20 - r() * 12; x.save(); x.translate(-60, 0); x.rotate(a); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(L * 0.5, -13, L, 0); x.quadraticCurveTo(L * 0.5, 13, 0, 5); x.fill(); x.restore(); } });
  cell(SPLASH, () => { const n = 13; for (let i = 0; i < n; i++) { const a = i / n * T, R = 34 + r() * 20; x.strokeStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; x.lineCap = 'round'; x.lineWidth = 4 + r() * 5; x.beginPath(); x.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.stroke(); } x.lineWidth = 7; x.strokeStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(0, 0, 25, 0, T); x.stroke(); });
  cell(SLASH, () => { x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(-14, 0, 62 - i, -1.05, 1.05); x.arc(-34 + i * 5, 0, 66 - i * 3, 0.95, -0.95, true); x.fill(); } });
  // the comic ones: solid shapes that still read from high up
  cell(POP, () => { const n = 11, pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * T, R = i % 2 ? 27 + r() * 5 : 46 + r() * 15; pts.push([Math.cos(a) * R, Math.sin(a) * R]); } poly(pts, '#fff'); });
  cell(BLOB, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); for (const [p, a] of [[0, 1], [0.42, 0.88], [0.62, 0.42], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); });
  cell(TAIL, () => { const im = x.createImageData(124, 124); for (let j = 0; j < 124; j++) for (let i = 0; i < 124; i++) { const u = i / 123, v = Math.abs(j / 123 * 2 - 1), W = 0.12 + 0.86 * Math.pow(u, 0.8), a = Math.max(0, 1 - Math.pow(v / W, 2.2)) * Math.pow(u, 1.25) * Math.min(1, (1 - u) * 12), q = (j * 124 + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = a * 255; } x.putImageData(im, 2 * C + 2, 4 * C + 2); });
  cell(FANG, () => { x.fillStyle = '#fff'; x.strokeStyle = '#3a0d12'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-58, -34); x.quadraticCurveTo(0, -62, 58, -34); x.lineTo(50, 6); x.lineTo(39, -14); x.lineTo(29, 40); x.lineTo(16, -12); x.lineTo(8, 6); x.lineTo(0, -10); x.lineTo(-8, 6); x.lineTo(-16, -12); x.lineTo(-29, 40); x.lineTo(-39, -14); x.lineTo(-50, 6); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ff7f92'; x.beginPath(); x.moveTo(-55, -35); x.quadraticCurveTo(0, -60, 55, -35); x.quadraticCurveTo(0, -38, -55, -35); x.fill(); });
  cell(FLAME, () => { const lick = (n, R0, R1, col, tw) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * T, b = (i + 0.5) / n * T, c = (i + 1) / n * T, R = R1 * (0.75 + r() * 0.3); if (!i) x.moveTo(Math.cos(a) * R0, Math.sin(a) * R0); x.quadraticCurveTo(Math.cos(a + 0.1) * R * 0.8, Math.sin(a + 0.1) * R * 0.8, Math.cos(b + tw) * R, Math.sin(b + tw) * R); x.quadraticCurveTo(Math.cos(b + 0.25) * R0 * 1.1, Math.sin(b + 0.25) * R0 * 1.1, Math.cos(c) * R0, Math.sin(c) * R0); } x.fill(); }; x.globalAlpha = 0.75; lick(9, 30, 61, '#d0d0d0', 0.3); x.globalAlpha = 1; lick(8, 23, 48, '#eaeaea', 0.32); lick(7, 13, 32, '#ffffff', 0.3); });
  cell(BUBBLE, () => { x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(0, 0, 46, 0, T); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 46, 0, T); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-17, -20, 13, 8, -0.7, 0, T); x.fill(); });
  cell(AIM, () => { x.strokeStyle = '#fff'; x.lineWidth = 8; for (let i = 0; i < 4; i++) { const a = i / 4 * T + 0.3; x.beginPath(); x.arc(0, 0, 47, a, a + 1); x.stroke(); const b = i / 4 * T; poly([[Math.cos(b) * 24, Math.sin(b) * 24], [Math.cos(b - 0.17) * 44, Math.sin(b - 0.17) * 44], [Math.cos(b + 0.17) * 44, Math.sin(b + 0.17) * 44]], '#fff'); } });
  cell(CRACK, () => { x.lineCap = 'round'; for (let i = 0; i < 9; i++) { let a = i / 9 * T + r() * 0.4, q = 6, X = Math.cos(a) * q, Y = Math.sin(a) * q; for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 0.9; const n = 9 + r() * 7, X2 = X + Math.cos(a) * n, Y2 = Y + Math.sin(a) * n; x.strokeStyle = `rgba(255,255,255,${1 - j * 0.2})`; x.lineWidth = 6 - j * 1.4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke(); X = X2; Y = Y2; } } });
  cell(LINE, () => { x.lineWidth = 3.2; x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i / 16 * T; x.beginPath(); x.arc(0, 0, 59, a, a + 0.25); x.stroke(); } });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.anisotropy = 4;

  // ---------- one instanced quad for the lot ----------
  const MAX = touchMode ? 420 : 1200, base = new THREE.PlaneGeometry(1, 1), sheet = max => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv; return [g, ...['iP', 'iV', 'iA', 'iC'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; })]; };
  const [geo, aP, aV, aA, aC] = sheet(MAX);     // position+size, direction+mode, rot/cell/stretch/glow, colour
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { m: { value: tex } },
    vertexShader: `attribute vec4 iP, iV, iA, iC; varying vec2 vU; varying vec4 vC; varying float vG;
      void main(){ vec2 c = position.xy; float s = sin(iA.x), k = cos(iA.x); vec2 q = vec2(c.x * k - c.y * s, c.x * s + c.y * k) * iP.w; vec4 mv;
        if (iV.w < 0.5) { mv = viewMatrix * vec4(iP.xyz, 1.0); mv.xy += q; }                                          // faces you
        else if (iV.w < 1.5) mv = viewMatrix * vec4(iP.xyz + vec3(q.x, 0.0, -q.y), 1.0);                              // lies on the ground
        else if (iV.w < 2.5) { mv = viewMatrix * vec4(iP.xyz, 1.0); vec2 d = (viewMatrix * vec4(iV.xyz, 0.0)).xy; float L = length(d); d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
          mv.xy += d * c.x * (iP.w + iA.z * L) + vec2(-d.y, d.x) * c.y * iP.w; }                                       // stretched along the way it is going
        else { vec3 n = normalize(iV.xyz + 1e-5), u = normalize(cross(vec3(0.0, 1.0, 0.0), n)), w = cross(n, u); mv = viewMatrix * vec4(iP.xyz + u * q.x + w * q.y, 1.0); }   // a hoop round the barrel
        gl_Position = projectionMatrix * mv; vU = (vec2(mod(iA.y, 4.0), 6.0 - floor(iA.y / 4.0)) + 0.012 + uv * 0.976) / vec2(4.0, 7.0); vC = iC; vG = iA.w; }`,
    fragmentShader: `uniform sampler2D m; varying vec2 vU; varying vec4 vC; varying float vG;
      void main(){ vec4 t = texture2D(m, vU); gl_FragColor = vec4(t.rgb * vC.rgb, t.a * vC.a); if (gl_FragColor.a < 0.004) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 1.0 - vG; }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 14; mesh.visible = false; scene.add(mesh);
  // a second layer under the first for things drawn afresh every frame: the glow round a shot, its tail, a laser. It has its own room, so a busy fight never costs you the sight of a shot
  const NMAX = touchMode ? 260 : 700, [ngeo, nP, nV, nA, nC] = sheet(NMAX), nmesh = new THREE.Mesh(ngeo, mat); nmesh.frustumCulled = false; nmesh.renderOrder = 10; nmesh.visible = false; scene.add(nmesh); let nn = 0;
  function now(k, X, Y, Z, s, c, a, o) {
    if (nn >= NMAX) return; const i = nn++ * 4, q = rgb(c), O = o || NONE; nP.array[i] = X; nP.array[i + 1] = Y; nP.array[i + 2] = Z; nP.array[i + 3] = s; nV.array[i] = O.dx || 0; nV.array[i + 1] = O.dy || 0; nV.array[i + 2] = O.dz || 0; nV.array[i + 3] = O.m || 0;
    nA.array[i] = O.r || 0; nA.array[i + 1] = k; nA.array[i + 2] = O.st || 0; nA.array[i + 3] = O.glow || 0; nC.array[i] = q[0]; nC.array[i + 1] = q[1]; nC.array[i + 2] = q[2]; nC.array[i + 3] = a;
  }
  const NONE = {}, flush = () => { ngeo.instanceCount = nn; nmesh.visible = nn > 0; if (nn) for (const a of [nP, nV, nA, nC]) { if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, nn * 4); } a.needsUpdate = true; } nn = 0; };
  // everything put down inside here comes out k times the size
  let SZ = 1; const sized = (k, f) => { const o = SZ; SZ = k; try { f(); } finally { SZ = o; } };

  const L = [], pool = [], cc = new THREE.Color(), lin = new Map();
  const rgb = h => { let c = lin.get(h); if (!c) { cc.setHex(h); lin.set(h, c = [cc.r, cc.g, cc.b]); } return c; };
  const mode = { face: 0, flat: 1, streak: 2, hoop: 3 };
  // k: shape, s to e: size from start to end, life, c: colour (c2: turns into), a: how solid, glow: 0 paint, 1 light, up to 3 for a hot core
  function put(k, X, Y, Z, o) {
    if (L.length >= MAX) return null; const p = pool.pop() || {}, a = rgb(o.c ?? 0xffffff), b = o.c2 === undefined ? a : rgb(o.c2);
    p.k = k; p.x = X; p.y = Y; p.z = Z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.g = o.g || 0; p.dr = o.drag || 0; p.s = o.s ?? 0.3; p.e = o.e ?? p.s; if (SZ !== 1) { p.s *= SZ; p.e *= SZ; const u = 1 + (SZ - 1) * 0.6; p.vx *= u; p.vy *= u; p.vz *= u; } p.t = -(o.wait || 0); p.life = o.life || 20; p.a = a; p.b = b; p.al = o.a ?? 1; p.gl = o.glow || 0; p.r = o.r ?? rand(0, 6.283); p.vr = o.vr || 0; p.st = o.st || 0; p.m = o.m || 0; p.dx = o.dx ?? 0; p.dy = o.dy ?? 0; p.dz = o.dz ?? 0; p.fx = o.dx !== undefined; p.fl = o.floor !== false; p.in = o.in || 0; p.fade = o.fade || 1;
    L.push(p); return p;
  }
  function tick(dt) {
    if (dt > 0) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { pool.push(p); L[i] = L[L.length - 1]; L.pop(); continue; } if (p.t < 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g) p.vy -= p.g * dt; if (p.dr) { const q = Math.exp(-p.dr * dt); p.vx *= q; p.vy *= q; p.vz *= q; } p.r += p.vr * dt;
      if (p.g && p.fl && p.y < 0.07) { p.y = 0.07; if (p.vy < -0.05) { p.vy *= -0.32; p.vx *= 0.6; p.vz *= 0.6; } else { p.vy = p.vx = p.vz = 0; p.g = 0; p.vr = 0; } } }
    let n = 0; const dim = BRIGHT.has(themeKey);
    for (const p of L) { if (p.t < 0) continue; const q = p.t / p.life, z = 1 - (1 - q) * (1 - q), i = n * 4, gl = Math.min(1, p.gl) * (dim ? 0.35 : 1), hot = p.gl > 1 ? p.gl : 1, al = p.al * Math.pow(1 - q, p.fade) * (p.in ? Math.min(1, p.t / p.in) : 1);
      aP.array[i] = p.x; aP.array[i + 1] = p.y; aP.array[i + 2] = p.z; aP.array[i + 3] = p.s + (p.e - p.s) * z;
      aV.array[i] = p.fx ? p.dx : p.vx; aV.array[i + 1] = p.fx ? p.dy : p.vy; aV.array[i + 2] = p.fx ? p.dz : p.vz; aV.array[i + 3] = p.m;
      aA.array[i] = p.r; aA.array[i + 1] = p.k; aA.array[i + 2] = p.st; aA.array[i + 3] = gl;
      for (let j = 0; j < 3; j++) aC.array[i + j] = (p.a[j] + (p.b[j] - p.a[j]) * q) * hot * (p.gl ? 1 : unlit); aC.array[i + 3] = al; n++; }
    geo.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of [aP, aV, aA, aC]) { if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); } a.needsUpdate = true; }
  }
  let unlit = 1; const night = v => { unlit = v; };         // painted bits aren't lit by the scene, so darken them after dark
  return { put, now, flush, sized, tick, night, mesh, mode, get n() { return L.length; }, clear: () => { while (L.length) pool.push(L.pop()); }, DOT, STAR, PUFF, STREAK, RING, DROP, CRUMB, FUZZ, SPARK, FEATHER, CHIP, ARC, BUG, CONE, SPLASH, SLASH, POP, BLOB, TAIL, FANG, FLAME, BUBBLE, AIM, CRACK, LINE, cv };
})();

const { put: vput, mode: VM } = VX, calm = () => settings.reduceFlash === 'on', vN = n => { const q = n * FX_SCALE(); return Math.floor(q) + (dice() < q % 1 ? 1 : 0); };
const vLight = (x, y, z, c, i) => lightFlash(x, y, z, c, i * (calm() ? 0.2 : 1));
// a burst of bits: thrown along (nx, nz), spread by w, slowing and falling
function vBits(k, n, x, y, z, o) { for (let i = vN(n); i-- > 0;) { const a = rand(0, 6.283), sp = rand(o.v0 ?? 0.03, o.v1 ?? 0.14), t = o.push || 0; vput(k, x + rand(-0.08, 0.08), y + rand(-0.08, 0.08), z + rand(-0.08, 0.08), { ...o, c: Array.isArray(o.c) ? pick(o.c) : o.c, vx: Math.cos(a) * sp + (o.nx || 0) * t * rand(0.4, 1), vz: Math.sin(a) * sp + (o.nz || 0) * t * rand(0.4, 1), vy: rand(o.u0 ?? 0.02, o.u1 ?? 0.14), s: (o.s ?? 0.2) * rand(0.7, 1.3), e: (o.e ?? o.s ?? 0.2) * rand(0.8, 1.2), life: (o.life || 24) * rand(0.75, 1.25), vr: (o.vr || 0) * rand(-1, 1) }); } }
const vFlash = (x, y, z, c, s, life = 5) => { if (calm()) return; vput(VX.DOT, x, y, z, { s: s * 1.5, e: s * 0.7, life: life + 1, c, a: 0.55, glow: 1 }); vput(VX.STAR, x, y, z, { s, e: s * 1.25, life, c, glow: 1.6 }); vput(VX.STAR, x, y, z, { s: s * 0.5, e: s * 0.6, life: life * 0.8, c: 0xffffff, glow: 2 }); };
const vSmoke = (n, x, y, z, o) => vBits(VX.PUFF, n, x, y, z, { v0: 0.004, v1: 0.03, u0: 0.006, u1: 0.025, drag: 0.05, vr: 0.02, s: 0.4, e: 1.2, life: 34, a: 0.42, in: 3, ...o });
const vHoop = (x, y, z, dx, dz, s, e, life, c, a = 0.8, v = 0, wait = 0) => vput(VX.RING, x, y, z, { m: VM.hoop, dx, dz, vx: dx * v, vz: dz * v, drag: 0.08, s, e, life, c, a, glow: 0.7, wait });

// where the barrel really ends, whatever the size of the dog or the tilt of the gun
const _mz = new THREE.Vector3();
function muzzleAt(p) {
  const h = p.model && p.model.parts.holder, w = h && h.children[0];
  if (w && w.userData.muzzle) { w.updateWorldMatrix(true, false); _mz.set(0, 0.02, w.userData.muzzle).applyMatrix4(w.matrixWorld); if (Math.hypot(_mz.x - p.x, _mz.z - p.z) < 5) return _mz; }
  return _mz.set(p.x + Math.sin(p.angle) * 1.9 * p.sizeMul, 1.5, p.z + Math.cos(p.angle) * 1.9 * p.sizeMul);
}
const MUZZLE = {
  // a bark is sound: hoops of pressure and rippling arcs, nothing burns
  blaster: (x, y, z, X, Z, p) => { for (let i = 0; i < 3; i++) vHoop(x + X * i * 0.2, y, z + Z * i * 0.2, X, Z, 0.16, 1.15 - i * 0.22, 13, barkInk.hoop[i], 0.85, 0.05, i * 2); vput(VX.ARC, x + X * 0.45, y, z + Z * 0.45, { m: VM.streak, dx: X, dz: Z, vx: X * 0.09, vz: Z * 0.09, drag: 0.1, s: 0.7, e: 1.5, life: 11, c: barkInk.arc, a: 0.9, glow: 0.8 }); vSmoke(2, x, y, z, { nx: X, nz: Z, push: 0.05, c: 0xdfefff, a: 0.2, s: 0.3, e: 0.9, life: 20 }); vLight(x, y + 0.3, z, barkInk.hoop[1], 12); },
  // a tin of biscuits going off: crumbs, a proper blast and a cloud that hangs about
  kibble: (x, y, z, X, Z) => { vFlash(x, y, z, 0xffb45a, 1.5, 5); if (!calm()) vput(VX.CONE, x + X * 0.75, y, z + Z * 0.75, { m: VM.streak, dx: X, dz: Z, s: 1.7, e: 2.1, life: 5, c: 0xffc070, glow: 1.5 }); vBits(VX.CRUMB, 11, x, y, z, { nx: X, nz: Z, push: 0.26, v0: 0.01, v1: 0.07, u0: 0, u1: 0.1, g: 0.011, s: 0.13, life: 34, c: [0x9a6232, 0xc08a4c, 0x6e431f], vr: 0.4 }); vSmoke(6, x, y, z, { nx: X, nz: Z, push: 0.1, c: 0xd9c6ae, c2: 0x9d9186, s: 0.45, e: 1.7, life: 46, a: 0.5 }); vLight(x, y + 0.3, z, 0xffa040, 42); },
  // air pressure, not fire: a white jet, a hoop and a bit of felt
  tennis: (x, y, z, X, Z) => { vput(VX.CONE, x + X * 0.5, y, z + Z * 0.5, { m: VM.streak, dx: X, dz: Z, s: 1.0, e: 1.5, life: 8, c: 0xf4ffe0, a: 0.55, glow: 0.3 }); vHoop(x, y, z, X, Z, 0.2, 0.95, 10, 0xeeffc0, 0.75, 0.04); vSmoke(3, x, y, z, { nx: X, nz: Z, push: 0.09, c: 0xffffff, s: 0.28, e: 0.95, life: 24, a: 0.4 }); vBits(VX.FUZZ, 4, x, y, z, { nx: X, nz: Z, push: 0.1, g: 0.002, drag: 0.05, c: 0xdcff50, s: 0.2, life: 30, vr: 0.1 }); },
  // party popper with a duck in it
  squeaky: (x, y, z, X, Z) => { vFlash(x, y, z, 0xffdf5a, 1.05, 5); vBits(VX.CHIP, 9, x, y, z, { nx: X, nz: Z, push: 0.15, v1: 0.09, u0: 0.04, u1: 0.16, g: 0.008, drag: 0.03, s: 0.15, life: 40, vr: 0.5, c: [0xffd23f, 0xff5fa2, 0x4cc9ff, 0x7be07b] }); vBits(VX.FEATHER, 2, x, y, z, { nx: X, nz: Z, push: 0.05, u0: 0.03, u1: 0.07, g: 0.0012, drag: 0.05, s: 0.34, life: 60, vr: 0.06, c: 0xffe26a }); vSmoke(3, x, y, z, { nx: X, nz: Z, push: 0.08, c: 0xfff3c4, s: 0.35, e: 1.1, life: 26 }); vLight(x, y + 0.3, z, 0xffd23f, 14); },
  // thrown, not fired: a cream sweep of the arm
  bone: (x, y, z, X, Z, p) => { vput(VX.SLASH, x + X * 0.1, y, z + Z * 0.1, { m: VM.flat, r: p.angle - Math.PI / 2, s: 1.9, e: 2.5, life: 11, c: 0xfff4da, a: 0.8, glow: 0.4 }); vBits(VX.PUFF, 3, x, y, z, { nx: X, nz: Z, push: 0.07, v1: 0.03, u1: 0.03, drag: 0.06, c: 0xf2e6cc, s: 0.25, e: 0.7, life: 20, a: 0.4 }); },
  frisbee: (x, y, z, X, Z, p) => { vput(VX.SLASH, x, y, z, { m: VM.flat, r: p.angle - Math.PI / 2, s: 1.7, e: 2.9, life: 10, c: 0xff6b5c, a: 0.85, glow: 0.7 }); vput(VX.SLASH, x, y + 0.03, z, { m: VM.flat, r: p.angle - Math.PI / 2, s: 1.3, e: 2.3, life: 8, c: 0xffffff, a: 0.6, glow: 0.8 }); vBits(VX.SPARK, 3, x, y, z, { nx: X, nz: Z, push: 0.14, u1: 0.05, drag: 0.08, c: 0xffc4ae, s: 0.24, e: 0.05, life: 13, glow: 1.3 }); },
  // a flick, and a few that fell off
  flea: (x, y, z, X, Z) => { if (!calm()) vput(VX.CONE, x + X * 0.22, y, z + Z * 0.22, { m: VM.streak, dx: X, dz: Z, s: rand(0.4, 0.62), life: 3.5, c: 0xffe0b0, a: 0.85, glow: 1.2 }); if (dice() < 0.45) vBits(VX.BUG, 1, x, y, z, { nx: X, nz: Z, push: 0.05, v1: 0.05, u0: 0.07, u1: 0.13, g: 0.011, s: 0.15, life: 38, c: 0xa5745c, vr: 0.3 }); if (dice() < 0.3) vSmoke(1, x, y, z, { nx: X, nz: Z, push: 0.05, c: 0xd8cabc, s: 0.18, e: 0.55, life: 16, a: 0.35 }); },
  hose: (x, y, z, X, Z) => { vput(VX.SPLASH, x, y, z, { s: 0.35, e: 0.75, life: 7, c: 0xd9f3ff, a: 0.6, glow: 0.25 }); vBits(VX.DROP, 3, x, y, z, { m: VM.streak, st: 0.08, nx: X, nz: Z, push: 0.16, v1: 0.05, u0: 0, u1: 0.07, g: 0.009, s: 0.1, life: 18, c: 0xc4ecff }); vSmoke(1, x, y, z, { nx: X, nz: Z, push: 0.12, c: 0xe6f7ff, s: 0.3, e: 1.0, life: 18, a: 0.25 }); },
  // the big one: side vents, a rolling smoke hoop, haze along the barrel
  sniper: (x, y, z, X, Z) => { vFlash(x, y, z, 0xff9a5a, 1.7, 6); if (!calm()) { vput(VX.CONE, x + X * 1.1, y, z + Z * 1.1, { m: VM.streak, dx: X, dz: Z, s: 1.6, e: 2.6, st: 1.2, life: 6, c: 0xffb07a, glow: 1.7 }); for (const s of [-1, 1]) vput(VX.CONE, x - Z * s * 0.4, y, z + X * s * 0.4, { m: VM.streak, dx: -Z * s, dz: X * s, s: 0.8, e: 1.2, life: 5, c: 0xffc08a, glow: 1.4 }); } vHoop(x + X * 0.3, y, z + Z * 0.3, X, Z, 0.3, 2.1, 24, 0xe8d6c8, 0.55, 0.09); vSmoke(7, x, y, z, { nx: X, nz: Z, push: 0.12, c: 0xe2d8d0, c2: 0x9c948e, s: 0.4, e: 1.9, life: 56, a: 0.42 }); vBits(VX.SPARK, 5, x, y, z, { m: VM.streak, st: 0.35, nx: X, nz: Z, push: 0.35, v1: 0.08, drag: 0.07, c: 0xffcf9a, s: 0.07, life: 14, glow: 1.6 }); vLight(x, y + 0.3, z, 0xff8a50, 60);
    vput(VX.CRUMB, x - X * 0.9, y + 0.1, z - Z * 0.9, { vx: -Z * 0.07, vy: 0.14, vz: X * 0.07, g: 0.012, s: 0.19, life: 70, c: 0x8a5a34, vr: 0.3, fade: 0.25 }); },
};
const OWN_SHAKE = { blaster: 0.14, kibble: 0.42, tennis: 0.16, squeaky: 0.24, bone: 0.1, frisbee: 0.1, flea: 0.05, hose: 0.02, sniper: 0.55 };
function muzzleFX(p, w) {
  if (!MUZZLE[w] || !p.model || state === 'menu') return; const m = muzzleAt(p), X = Math.sin(p.angle), Z = Math.cos(p.angle); MUZZLE[w](m.x, m.y, m.z, X, Z, p);
  if (p.golden) vBits(VX.SPARK, 4, m.x, m.y, m.z, { nx: X, nz: Z, push: 0.1, u1: 0.08, drag: 0.05, c: 0xffe27a, s: 0.3, e: 0.05, life: 20, glow: 1.6, vr: 0.1 });
  if (netRole === 'client') p.recoil = Math.max(p.recoil || 0, w === 'hose' || w === 'flea' ? 0.35 : 1);
  if (p === localDog()) addShake(OWN_SHAKE[w]);
}

// ---------- in flight ----------
// the bark's colours. Cat Waves swaps these for each dog's own just before drawing its flash or its hit
const BARK_INK = { hoop: [0x9fe4ff, 0x4fb8ff, 0x2a8cff], arc: 0xb0e4ff }; let barkInk = BARK_INK;
const TRAIL = {
  tennis: (x, y, z, d, L) => { vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.34, e: 0.05, st: L, life: 13, c: 0xd4ff3a, a: 0.5, glow: 0.6 }); if (dice() < 0.18) vput(VX.FUZZ, x, y, z, { vy: -0.004, s: 0.12, life: 26, c: 0xe4ff7a, a: 0.8 }); },
  squeaky: (x, y, z, d, L) => { vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.4, e: 0.05, st: L, life: 15, c: 0xffcf3a, a: 0.45, glow: 0.7 }); if (dice() < 0.3) vput(VX.PUFF, x, y, z, { vy: 0.01, s: 0.2, e: 0.6, life: 26, c: 0xfff6da, a: 0.45, in: 2 }); },
  bone: (x, y, z, d, L, b) => { const p = b.mesh.position, a = b.mesh.rotation.y; for (const s of [-1, 1]) { const tx = p.x + Math.sin(a) * 0.42 * s, tz = p.z + Math.cos(a) * 0.42 * s, q = s < 0 ? '_u' : '_w', o = b[q]; if (o) { const ux = tx - o[0], uz = tz - o[1], D = Math.hypot(ux, uz); if (D > 0.05 && D < 4) vput(VX.STREAK, (tx + o[0]) / 2, p.y, (tz + o[1]) / 2, { m: 2, dx: ux / D, dy: 0, dz: uz / D, r: 0, s: 0.2, e: 0.04, st: D * 1.3, life: 11, c: 0xfff1cf, a: 0.6, glow: 0.4 }); } b[q] = [tx, tz]; } },
  frisbee: (x, y, z, d, L, b) => { for (const s of [-1, 1]) vput(VX.STREAK, x - d.dz * 0.32 * s, y, z + d.dx * 0.32 * s, { ...d, m: 2, s: 0.13, e: 0.02, st: L, life: 16, c: s < 0 ? 0xff5a4a : 0xffffff, a: 0.75, glow: 0.7 }); },
  sniper: (x, y, z, d, L) => { vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.2, e: 0.02, st: L * 1.5, life: 12, c: 0xffe2c4, glow: 1.8 }); vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.42, e: 0.5, st: L * 1.6, life: 30, c: 0xff8a50, c2: 0xb8a89c, a: 0.4, glow: 0.25, vy: 0.003 }); },
  flea: (x, y, z, d, L) => vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.09, e: 0.02, st: L, life: 5, c: 0xffd9a8, a: 0.8, glow: 0.8 }),
  hose: (x, y, z, d, L, b) => { const w = 0.3 + b.age * 0.022; vput(VX.STREAK, x, y, z, { ...d, m: 2, vx: d.dx * 0.12, vz: d.dz * 0.12, s: w * 1.5, e: w * 1.7, st: L * 1.6, life: 8, c: 0x7fd0ff, a: 0.75 }); vput(VX.DROP, x + rand(-0.06, 0.06), y + rand(-0.06, 0.06), z + rand(-0.06, 0.06), { ...d, m: 2, vx: d.dx * 0.12, vy: -0.01, vz: d.dz * 0.12, s: w * 0.7, e: 0.1, st: L * 0.8, life: 9, c: 0xeafaff, a: 0.95, glow: 0.2 }); if (dice() < 0.35) vput(VX.DROP, x, y, z, { m: 2, st: 0.06, vx: d.dx * 0.25 + rand(-0.05, 0.05), vy: rand(-0.02, 0.06), vz: d.dz * 0.25 + rand(-0.05, 0.05), g: 0.009, s: 0.1, life: 18, c: 0xd4f2ff }); if (dice() < 0.22) vput(VX.PUFF, x, y, z, { vy: -0.01, s: 0.4, e: 1.1, life: 16, c: 0xe8f8ff, a: 0.28 }); },
  kibble: (x, y, z, d, L) => { if (dice() < 0.5) vput(VX.STREAK, x, y, z, { ...d, m: 2, s: 0.14, e: 0.02, st: L, life: 7, c: 0xc99460, a: 0.5 }); },
};
function trailFX(dt) {
  if (dt <= 0) return; const go = b => { const m = b.mesh; if (!m || !TRAIL[b.type]) return; const p = m.position; if (b._tx === undefined) { const back = Math.min(1.6, b.vx !== undefined ? b.speed * b.age : 1.2), h = b.vx !== undefined ? Math.atan2(b.vx, b.vz) : b.h || 0; b._tx = p.x - Math.sin(h) * back; b._ty = p.y; b._tz = p.z - Math.cos(h) * back; if (b.type === 'hose') m.visible = false; }
    const dx = p.x - b._tx, dy = p.y - b._ty, dz = p.z - b._tz, L = Math.hypot(dx, dy, dz); if (L < 0.12) return; const x = b._tx + dx / 2, y = b._ty + dy / 2, z = b._tz + dz / 2; b._tx = p.x; b._ty = p.y; b._tz = p.z; if (L > 6) return;
    if (FX_SCALE() < 1) { b._skip = !b._skip; if (b._skip && b.type !== 'sniper') return; } TRAIL[b.type](x, y, z, { dx: dx / L, dy: dy / L, dz: dz / L, r: 0 }, L * 1.25, b); };
  for (const b of bullets) go(b); for (const b of clientBullets.values()) go(b);
}

// ---------- hits: which way does the surface face? ----------
function faceAt(x, z) {
  const e = HALF - 1.2; if (Math.abs(x) > e || Math.abs(z) > e) return Math.abs(x) > Math.abs(z) ? [-Math.sign(x), 0] : [0, -Math.sign(z)];
  for (const o of obstacles) { if (!o.active) continue; const ax = x - o.x, az = z - o.z, ox = Math.abs(ax) - o.hx, oz = Math.abs(az) - o.hz; if (ox < 0.45 && oz < 0.45) return ox > oz ? [Math.sign(ax), 0] : [0, Math.sign(az)]; }
  return [0, 0];
}
const HIT = {
  blaster: (x, y, z, X, Z) => { for (let i = 0; i < 3; i++) vput(VX.RING, x, y, z, { m: X || Z ? VM.hoop : 0, dx: X, dz: Z, s: 0.25, e: 2.5 - i * 0.55, life: 16, c: barkInk.hoop[i], a: 0.8, glow: 0.7, wait: i * 2.5 }); vBits(VX.ARC, 5, x, y, z, { m: VM.streak, nx: X, nz: Z, push: 0.1, v0: 0.05, v1: 0.12, drag: 0.09, c: barkInk.arc, s: 0.35, e: 0.7, life: 14, a: 0.8, glow: 0.6 }); vSmoke(3, x, y, z, { nx: X, nz: Z, push: 0.05, c: 0xe4eef5, s: 0.35, e: 1.1, life: 24, a: 0.32 }); vLight(x, y, z, 0x4cc3ff, 8); },
  kibble: (x, y, z, X, Z) => { vBits(VX.CRUMB, 4, x, y, z, { nx: X, nz: Z, push: 0.1, v1: 0.07, u0: 0.03, u1: 0.13, g: 0.011, s: 0.12, life: 40, c: [0x9a6232, 0xc08a4c, 0x6e431f], vr: 0.4 }); vSmoke(2, x, y, z, { nx: X, nz: Z, push: 0.06, c: 0xd8bd98, s: 0.4, e: 1.15, life: 24, a: 0.6 }); },
  tennis: (x, y, z, X, Z) => { vput(VX.RING, x, y, z, { m: X || Z ? VM.hoop : 0, dx: X, dz: Z, s: 0.2, e: 1.3, life: 11, c: 0xe8ff8a, a: 0.8, glow: 0.5 }); vBits(VX.FUZZ, 9, x, y, z, { nx: X, nz: Z, push: 0.06, v1: 0.06, u0: 0, u1: 0.07, g: 0.0015, drag: 0.05, c: [0xd4ff3a, 0xeaffa0], s: 0.2, life: 44, vr: 0.08 }); vSmoke(1, x, y, z, { nx: X, nz: Z, push: 0.04, c: 0xf2f5e4, s: 0.3, e: 0.8, life: 18, a: 0.35 }); },
  squeaky: (x, y, z, X, Z) => { vFlash(x, y, z, 0xffe070, 1.5, 6); vput(VX.RING, x, y, z, { s: 0.4, e: 2.6, life: 14, c: 0xffd23f, a: 0.7, glow: 0.7 }); vBits(VX.CHIP, 16, x, y, z, { nx: X, nz: Z, push: 0.08, v0: 0.05, v1: 0.17, u0: 0.05, u1: 0.22, g: 0.008, drag: 0.03, s: 0.17, life: 52, vr: 0.5, c: [0xffd23f, 0xff5fa2, 0x4cc9ff, 0x7be07b] }); vBits(VX.FEATHER, 5, x, y, z, { nx: X, nz: Z, push: 0.05, v1: 0.07, u0: 0.04, u1: 0.1, g: 0.0013, drag: 0.05, s: 0.42, life: 80, vr: 0.06, c: [0xffe26a, 0xfff3b0] }); vSmoke(3, x, y, z, { nx: X, nz: Z, push: 0.04, c: 0xfff3c4, s: 0.5, e: 1.5, life: 28 }); vLight(x, y, z, 0xffd23f, 22); },
  bone: (x, y, z, X, Z) => { vput(VX.SPARK, x, y, z, { s: 0.5, e: 1.3, life: 6, c: 0xfff6e0, glow: 1.3 }); vBits(VX.CHIP, 9, x, y, z, { nx: X, nz: Z, push: 0.1, v1: 0.09, u0: 0.03, u1: 0.15, g: 0.011, c: [0xfffaf0, 0xe6dcc4], s: 0.17, life: 42, vr: 0.5 }); vSmoke(4, x, y, z, { nx: X, nz: Z, push: 0.05, c: 0xeadfc6, s: 0.35, e: 1.2, life: 28, a: 0.5 }); },
  frisbee: (x, y, z, X, Z) => { vput(VX.SPARK, x, y, z, { s: 0.6, e: 1.5, life: 6, c: 0xffd2c2, glow: 1.6 }); vBits(VX.STREAK, 10, x, y, z, { m: VM.streak, st: 0.4, nx: X, nz: Z, push: 0.2, v0: 0.06, v1: 0.2, u0: 0, u1: 0.12, g: 0.006, drag: 0.05, c: [0xff7a5c, 0xffd0a0], s: 0.07, life: 16, glow: 1.4 }); vBits(VX.CHIP, 4, x, y, z, { nx: X, nz: Z, push: 0.08, u0: 0.04, u1: 0.13, g: 0.011, c: 0xff5252, s: 0.14, life: 36, vr: 0.5 }); },
  flea: (x, y, z, X, Z) => { vSmoke(1, x, y, z, { nx: X, nz: Z, push: 0.05, c: 0xcdbba8, s: 0.15, e: 0.55, life: 15, a: 0.5 }); vput(VX.SPARK, x, y, z, { s: 0.34, e: 0.1, life: 4, c: 0xffe6c4, glow: 1.2 }); if (dice() < 0.5) vBits(VX.BUG, 1, x, y, z, { nx: X, nz: Z, push: 0.05, u0: 0.07, u1: 0.13, g: 0.011, s: 0.15, life: 42, c: 0xa5745c, vr: 0.3 }); },
  hose: (x, y, z, X, Z) => { vput(VX.SPLASH, x, y, z, { m: X || Z ? VM.hoop : 0, dx: X, dz: Z, s: 0.4, e: 1.2, life: 9, c: 0xd9f3ff, a: 0.75, glow: 0.2 }); vBits(VX.DROP, 5, x, y, z, { m: VM.streak, st: 0.1, nx: X, nz: Z, push: 0.08, v1: 0.09, u0: 0.03, u1: 0.13, g: 0.012, s: 0.1, life: 24, c: 0xbfe9ff }); if (dice() < 0.3) { vSmoke(1, x, y, z, { nx: X, nz: Z, push: 0.04, c: 0xf0faff, s: 0.4, e: 1.2, life: 20, a: 0.28 }); vput(VX.DOT, x + X * 0.6, 0.075, z + Z * 0.6, { m: VM.flat, s: 0.7, e: 1.5, life: 110, c: 0x16323f, a: 0.32, in: 4 }); } },
  sniper: (x, y, z, X, Z) => { vFlash(x, y, z, 0xffa468, 1.5, 6); vput(VX.RING, x, y, z, { m: X || Z ? VM.hoop : 0, dx: X, dz: Z, s: 0.3, e: 2.4, life: 13, c: 0xffb48a, a: 0.8, glow: 0.8 }); vBits(VX.STREAK, 12, x, y, z, { m: VM.streak, st: 0.7, nx: X, nz: Z, push: 0.3, v0: 0.05, v1: 0.2, u0: 0, u1: 0.18, g: 0.007, drag: 0.05, c: [0xffd9a8, 0xff9a5a], s: 0.07, life: 18, glow: 1.7 }); vBits(VX.CHIP, 10, x, y, z, { nx: X, nz: Z, push: 0.14, v1: 0.1, u0: 0.05, u1: 0.2, g: 0.012, c: [0x8a5a34, 0xb98452, 0x5f3d22], s: 0.2, life: 52, vr: 0.5 }); vSmoke(6, x, y, z, { nx: X, nz: Z, push: 0.08, c: 0xddd2c6, c2: 0xa39a92, s: 0.45, e: 1.8, life: 48, a: 0.5 }); vLight(x, y, z, 0xff7043, 34); },
};
HIT.hairball = (x, y, z, X, Z) => { vBits(VX.FUZZ, 7, x, y, z, { nx: X, nz: Z, push: 0.06, u1: 0.08, g: 0.003, drag: 0.04, c: 0x9a7a6c, s: 0.26, life: 40, vr: 0.1 }); vSmoke(2, x, y, z, { c: 0xb9a89c }); };
// soft: it hit a dog, so no masonry, just the weapon's own bits and a thump of air
function impactFx(type, x, y, z, soft) {
  if (netRole === 'host') netEvents.push(soft ? ['i', PROJ.indexOf(type), r1(x), r1(z), 1] : ['i', PROJ.indexOf(type), r1(x), r1(z)]);
  const [X, Z] = soft ? [0, 0] : faceAt(x, z), o = Math.max(Math.abs(x), Math.abs(z)) > HALF - 1.2 ? 0.45 : 0.15; (HIT[type] || HIT.blaster)(x + X * o, y, z + Z * o, X, Z);
  if (!soft) soundAt(x, z, () => wplay('hit_' + type));
}
const flickT = { flea: 0, hose: 0 };       // the two rapid ones don't need a burst for every single pellet
function hitDogFX(b) { const p = b.mesh.position; if (b.type in flickT) { flickT[b.type]++; if (flickT[b.type] % 3) return; } if (WEAPONS[b.type]) impactFx(b.type, p.x, p.y, p.z, true); }
function bounceFX(type, x, z) {
  const [X, Z] = faceAt(x, z), y = 1.3, c = type === 'frisbee' ? 0xff8a78 : 0xe4ff6a; vput(VX.RING, x, y, z, { m: X || Z ? VM.hoop : 0, dx: X, dz: Z, s: 0.15, e: 1.05, life: 10, c, a: 0.75, glow: 0.6 });
  if (type === 'frisbee') vBits(VX.STREAK, 6, x, y, z, { m: VM.streak, st: 0.35, nx: X, nz: Z, push: 0.18, u1: 0.08, drag: 0.06, c: 0xffc0a0, s: 0.06, life: 13, glow: 1.4 }); else vBits(VX.FUZZ, 4, x, y, z, { nx: X, nz: Z, push: 0.06, u1: 0.05, g: 0.002, drag: 0.05, c: 0xd4ff3a, s: 0.17, life: 32, vr: 0.1 });
  soundAt(x, z, () => wplay('bounce_' + (type === 'frisbee' ? 'frisbee' : 'tennis')));
}
sfx.bounce = (type, x, z) => { if (Number.isFinite(+x + +z)) bounceFX(type === 'frisbee' ? 'frisbee' : 'tennis', clamp(+x, -HALF, HALF), clamp(+z, -HALF, HALF)); }; SFX_OK.add('bounce');

// ---------- explosions: a comic flash, a rolling fireball, a shock ring, dust, things flying, and a burnt patch ----------
function explosionFx(x, z, sc = 1) {
  if (netRole === 'host') netEvents.push(['x', r1(x), r1(z), sc]);
  sfx.boom(); vLight(x, 2, z, 0xffa040, 130 * sc); const y = 1.2, r = rand(0, 6.283);
  if (!calm()) { vput(VX.DOT, x, y, z, { s: 9 * sc, e: 6 * sc, life: 9, c: 0xffb060, a: 0.75, glow: 1.3 }); [[1.12, 0x3a0f04, 11, 0.9], [0.98, 0xff6a1a, 10, 1], [0.76, 0xffc93a, 9, 1], [0.48, 0xffffff, 8, 1]].forEach(([k, c, life, a], i) => vput(VX.POP, x, y + 1.4 + i * 0.05, z, { s: 5.2 * sc * k, e: 9 * sc * k, life, r: r + i * 0.12, c, a, fade: i ? 0.35 : 1.1 })); }
  vput(VX.RING, x, 0.13, z, { m: VM.flat, s: 1.5 * sc, e: 13.4 * sc, life: 22, c: 0xfff0d0, a: 0.95, glow: 0.35 }); vput(VX.RING, x, 0.12, z, { m: VM.flat, s: 1 * sc, e: 11 * sc, life: 26, c: 0xff8a3a, a: 0.7, glow: 0.3, wait: 2 });
  for (let i = vN(15); i-- > 0;) { const a = rand(0, 6.283), v = rand(0.03, 0.14) * sc; vput(VX.FLAME, x + Math.cos(a) * 0.5, y + rand(-0.4, 0.8), z + Math.sin(a) * 0.5, { vx: Math.cos(a) * v, vy: rand(0.03, 0.12), vz: Math.sin(a) * v, drag: 0.08, s: 1.5 * sc, e: rand(2.4, 3.8) * sc, life: rand(22, 40), c: pick([0xffe85a, 0xffc030, 0xff9a26]), c2: 0xff5a14, glow: 0.22, a: 1, fade: 0.55, vr: rand(-0.04, 0.04) }); }
  for (let i = vN(11); i-- > 0;) { const a = rand(0, 6.283), v = rand(0.01, 0.06) * sc; vput(VX.PUFF, x + Math.cos(a) * 0.6, y + rand(0.2, 1.2), z + Math.sin(a) * 0.6, { vx: Math.cos(a) * v, vy: rand(0.025, 0.07), vz: Math.sin(a) * v, drag: 0.03, s: 1.5 * sc, e: rand(3, 4.6) * sc, life: rand(55, 95), c: 0xd8cec4, c2: 0x9a928c, a: 0.42, in: 18, vr: rand(-0.015, 0.015), wait: 16 }); }
  for (let i = vN(18); i-- > 0;) { const a = i / 18 * 6.283 + rand(-0.1, 0.1), v = rand(0.16, 0.26) * sc; vput(VX.PUFF, x + Math.cos(a) * 1.1, 0.35, z + Math.sin(a) * 1.1, { vx: Math.cos(a) * v, vy: 0.012, vz: Math.sin(a) * v, drag: 0.075, s: 0.9 * sc, e: 2.4 * sc, life: rand(30, 48), c: 0xe6dac6, a: 0.55, vr: rand(-0.02, 0.02) }); }
  vBits(VX.STREAK, 24, x, y, z, { m: VM.streak, st: 1.6, v0: 0.14, v1: 0.46, u0: 0.08, u1: 0.4, g: 0.012, drag: 0.02, c: [0xffe0a0, 0xffb050, 0xffffff], s: 0.16, life: 32, glow: 1.6 });
  vBits(VX.CRUMB, 12, x, y, z, { v0: 0.06, v1: 0.24, u0: 0.16, u1: 0.42, g: 0.014, c: [0xe0303a, 0xffd23f, 0x4a4038], s: 0.36, life: 85, vr: 0.4, fade: 0.4 });
  vput(VX.CRACK, x, 0.09, z, { m: VM.flat, s: 5 * sc, e: 5.6 * sc, life: 260, c: 0x1c1410, a: 0.65, fade: 0.5 });
  addDecal(x, z, rand(2.3, 2.8) * sc, scorchMat); boomShake(x, z, sc);
}
// burnt ground: darkest in the middle, ragged at the edge
scorchMat.map = canvasTex('scorch2', 256, 256, (c, w) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 120); for (const [p, a] of [[0, 1], [0.35, 0.85], [0.7, 0.3], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); c.clearRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w); const r = mkRng(77); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 40 + r() * 40, e = d + 14 + r() * 30; c.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.4})`; c.lineWidth = 2 + r() * 6; c.beginPath(); c.moveTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.lineTo(128 + Math.cos(a + 0.05) * Math.min(120, e), 128 + Math.sin(a + 0.05) * Math.min(120, e)); c.stroke(); } }); scorchMat.opacity = 0.46; scorchMat.needsUpdate = true;

onFrame(function (dt, t) { try { const d = paused && netRole !== 'client' ? 0 : dt * timeScale * (killcam && netRole !== 'client' ? 0.3 : 1); VX.night(THEMES[themeKey] && THEMES[themeKey].lamps ? 0.62 : 0.95); VX.sized(mode === 'waves' ? 1 : 1.45, () => trailFX(d)); VX.tick(d); } catch (e) { if (!VX.warned) { VX.warned = 1; console.warn('weapon effects', e); } } });

// =====================================================================
