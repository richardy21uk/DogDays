// =====================================================================
// CAT WAVES 2. MODELS: every cat is one mesh drawn many times over, so a full screen costs next to nothing
// =====================================================================
const CWM = (() => {
  const V = THREE.Vector3, _p = new V(), _s = new V(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  // what each colour is made of, so fur looks like fur and tin looks like tin. k.as('cloth', () => ...) overrides it
  const KIND = { plain: 0, fur: 1, cloth: 2, metal: 3, wood: 4, card: 5, rubber: 6, skin: 7, gloss: 8, feather: 9, gold: 10, lamp: 11, belly: 12, leather: 13, timber: 14, eye: 15, snow: 16, ice: 17, glass: 18, paint: 19, vinyl: 20, tuft: 1.25, tuftb: 12.25, tuftf: 9.25 }, OF = {};
  for (const [k, L] of Object.entries({ metal: 'c9d0d8 9aa4ad dfe5ea d9dee6 8f99a6 e6ecf0 dfe6ec dfe8ee c9d0d6 e9eef2 6b7683 7d8590', gold: 'ffc93c c9962f d2a23c ffd76b ffcf40 e0a010 c8a24a', wood: 'b98552 8a5d34 d8a566 8a5a34 6b4226 a8763e 8a5d2c 6b4a2f 5a4630 c8935c a8783c 5a3a20 4a3524', card: 'c99a62 a67a46 c8a06a', rubber: '22252e 23252e 1c1e24 22252c 2b2f38 15171d 2e323c', gloss: '101014 15151c 1a1a1a 15151d', skin: 'e8b48c' })) for (const h of L.split(' ')) OF['#' + h] = KIND[k];
  const lite = () => settings.quality === 'low' || window.__autoLow || touchMode;
  // a box with its corners rounded by the same amount however it's stretched
  function roundBox(a, b, c) {
    const w = [Math.abs(a), Math.abs(b), Math.abs(c)], r = Math.min(0.075, Math.min(...w) * 0.3), base = cachedKeep('cwrb', () => new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)), g = base.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { const n = [0, 0, 0], p = [P.getX(i), P.getY(i), P.getZ(i)].map((v, q) => { const h = w[q] / 2, o = Math.abs(v) > 0.4, u = Math.sign(v) * (o ? h : h - r); if (o) n[q] = Math.sign(v); return u; }), l = Math.hypot(...n); if (l > 1.01) for (let q = 0; q < 3; q++) if (n[q]) p[q] = n[q] * (w[q] / 2 - r + r / l); P.setXYZ(i, ...p); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); } return g;
  }
  // a cylinder with its rims rounded off
  function roundCyl(a, b, n, sx, sy, sz) {
    const Ra = a, Rb = b, e = Math.min(0.06, sy * 0.25, Math.min(sx, sz) * 0.3) / Math.max(0.01, Math.min(sx, sz)), ey = Math.min(0.06, sy * 0.25, Math.min(sx, sz) * 0.3), h = sy / 2, R = [[0, -h, 0, -1], [Rb - e, -h, 0, -1], [Rb, -h + ey, 1, 0], [Ra, h - ey, 1, 0], [Math.max(0, Ra - e), h, 0, 1], [0, h, 0, 1]], p = [], N = [], put = (r, i) => { const t = i / n * 6.28319, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(c / sx, s / sz) || 1; p.push(r[0] * c * sx, r[1], r[0] * s * sz); N.push(r[2] * c / sx / l, r[3], r[2] * s / sz / l); };
    for (let q = 0; q < 5; q++) for (let i = 0; i < n; i++) { put(R[q], i); put(R[q + 1], i); put(R[q + 1], i + 1); if (q) { put(R[q], i); put(R[q + 1], i + 1); put(R[q], i + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
  }
  // a smooth, tapering tube through some points: tails, necks, hoses. r: how thick at each point
  function tube(pts, r, n = 10, sq = 1) {
    if (lite()) n = Math.min(n, 7); const C = new THREE.CatmullRomCurve3(pts.map(q => new V(...q))), S = Math.max(4, (pts.length - 1) * (lite() ? 2 : 4)), F = C.computeFrenetFrames(S), g = new THREE.BufferGeometry(), P = [], N = [], I = [], at = u => { const f = Math.min(r.length - 1.001, u * (r.length - 1)), q = Math.floor(f); return r[q] + (r[q + 1] - r[q]) * (f - q); }, c = new V(), ring = (u, k, R, back) => { C.getPointAt(u, c); const T = F.tangents[k]; for (let j = 0; j <= n; j++) { const a = j / n * 6.28319, x = Math.cos(a), y = Math.sin(a) * sq, X = F.normals[k], Y = F.binormals[k], nx = x * X.x + y * Y.x, ny = x * X.y + y * Y.y, nz = x * X.z + y * Y.z, l = Math.sqrt(1 - Math.min(1, back * back)); P.push(c.x + nx * R * l + T.x * back * R, c.y + ny * R * l + T.y * back * R, c.z + nz * R * l + T.z * back * R); N.push(nx * l + T.x * back, ny * l + T.y * back, nz * l + T.z * back); } };
    let k = 0; for (const b of [-1, -0.72]) { ring(0, 0, at(0), b); k++; } for (let i = 0; i <= S; i++) { ring(i / S, i, at(i / S), 0); k++; } for (const b of [0.72, 1]) { ring(1, S, at(1), b); k++; } for (let q = 0; q < k - 1; q++) for (let j = 0; j < n; j++) { const a = q * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  // a kit that can nest: k.at(x, y, z, scale, ry, rx, rz, () => { ...parts... }). plain: leave the shapes as simple as they come (for shots, hundreds at a time)
  function kit(plain) {
    const L = [], S = [new THREE.Matrix4()], top = () => S[S.length - 1], mat = (x, y, z, s, ry, rx, rz) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s)); let kind = null; const fine = !plain && !lite(), top1 = settings.quality !== 'medium';
    const k = {
      add(g, col, x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) {
        const u = g.userData, A = Array.isArray(s) ? s : [s, s, s], own = !u.cw; if (fine && u.cw === 'box' && Math.min(...A) > 0.045) { g = roundBox(...A); s = 1; } else if (fine && u.cw === 'cyl' && Math.min(...A) > 0.045) { g = roundCyl(u.a, u.b, !top1 ? u.n : Math.max(A[0], A[2]) > 0.51 ? Math.max(u.n, 22) : Math.max(u.n, 12), ...A); s = 1; } else { if (fine && top1 && u.cw === 'ball') g = G.ball(u.n < 7 ? 8 : u.n < 9 ? 11 : u.n < 13 ? 15 : u.n < 17 ? 20 : 26); g = g.index ? g.toNonIndexed() : g.clone(); }
        for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.applyMatrix4(mat(x, y, z, s, ry, rx, rz).premultiply(top())); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3), N = g.attributes.normal, kd = new Float32Array(n).fill(kind ?? OF[String(col).toLowerCase()] ?? 0); for (let i = 0; i < n; i++) { const q = plain ? 1 : 0.9 + 0.1 * N.getY(i); a[i * 3] = c.r * q; a[i * 3 + 1] = c.g * q; a[i * 3 + 2] = c.b * q; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kd', new THREE.BufferAttribute(kd, 1)); L.push(g); return k; },
      at(x, y, z, s, ry, rx, rz, f) { S.push(mat(x, y, z, s, ry, rx, rz).premultiply(top())); f(); S.pop(); return k; },
      as(what, f) { const was = kind; kind = KIND[what]; f(); kind = was; return k; },
      geo() { const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; },
      mesh(parent) { const m = new THREE.Mesh(k.geo(), skin()); m.castShadow = true; m.userData.cwOwn = true; if (parent) parent.add(m); return m; },
    };
    return k;
  }
  // one material for everybody. Each part says what it's made of, and the surface is worked out from that: fur with stripes, woven cloth, wood grain, brushed tin
  const SURF = `
    float cwH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float cwN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(cwH(i), cwH(i + vec3(1, 0, 0)), f.x), mix(cwH(i + vec3(0, 1, 0)), cwH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(cwH(i + vec3(0, 0, 1)), cwH(i + vec3(1, 0, 1)), f.x), mix(cwH(i + vec3(0, 1, 1)), cwH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
  // U: a boss's own dials (how battered it is, how wide its pupils are)
  function dressSkin(m, U) {
    if (lite()) return m; m.onBeforeCompile = s => { if (U) Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute float kd; varying float vKd; varying vec3 vCw; varying vec3 vCn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKd = kd; vCw = position; vCn = normal;');
      s.fragmentShader = (U ? 'uniform float uDmg, uPup, uHot;\n#define CHIP (0.83 - uDmg * 0.17)\n' : 'const float uPup = 1.0;\n#define CHIP 0.8\n') + 'varying float vKd; varying vec3 vCw; varying vec3 vCn;\nfloat cwR = 0.5, cwM = 0.0, cwB = 0.0, cwF = 0.0, cwE = 0.0;' + SURF + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { int k = int(vKd + 0.5); vec3 P = vCw; vec3 fw = fwidth(P); float px = max(fw.x, max(fw.y, fw.z)), near = 1.0 - smoothstep(0.02, 0.07, px); float v = 1.0;
          if (k == 1 || k == 12) { float a = cwN(P * vec3(30.0, 11.0, 22.0)), b = cwN(P * 5.0); v = 0.93 + 0.12 * b + (a - 0.5) * 0.3 * near; if (k == 1) { float t = sin((P.z + 0.35 * abs(P.x)) * 10.5 + b * 3.2); v *= 1.0 - 0.42 * smoothstep(0.3, 0.6, t) * smoothstep(0.0, 0.55, vCn.y); } cwB = a * 0.012 * near; cwR = 0.88; cwF = 0.42; }
          else if (k == 9) { float a = cwN(P * vec3(16.0, 26.0, 9.0)); v = 0.92 + 0.16 * a; cwB = a * 0.014 * near; cwR = 0.8; cwF = 0.3; }
          else if (k == 2) { float fine = 1.0 - smoothstep(0.006, 0.017, px), w = sin(P.x * 95.0) * sin(P.y * 95.0 + P.z * 95.0) * fine, b = cwN(P * 3.0); v = 0.92 + 0.14 * b + w * 0.05; cwB = w * 0.002 + b * 0.03 * near; cwR = 0.93; cwF = 0.12; }
          else if (k == 3 || k == 10) { float a = cwN(P * vec3(4.0, 60.0, 4.0)); v = 0.95 + 0.1 * a * near; cwR = k == 10 ? 0.24 : 0.32 + 0.12 * a; cwM = k == 10 ? 0.62 : 0.5; }
          else if (k == 4) { float b = cwN(P * vec3(1.6, 5.0, 1.6)), g = sin((P.x + P.y * 1.3 + b * 1.1) * 14.0), f = cwN(P * vec3(9.0, 60.0, 5.0)); v = 0.9 + 0.07 * g * near + 0.12 * f; cwB = (g * 0.006 + f * 0.006) * near; cwR = 0.72; }
          else if (k == 14) { float b = cwN(P * vec3(3.0, 1.2, 3.0)), g = sin((P.x + P.z + b * 0.5) * 34.0), f = cwN(P * vec3(42.0, 3.0, 42.0)); v = 0.9 + 0.05 * g * near + 0.14 * f + 0.05 * b; cwB = (g * 0.003 + f * 0.004) * near; cwR = 0.74; }
          else if (k == 5) { float a = cwN(P * vec3(40.0, 5.0, 40.0)), b = cwN(P * 2.2); v = 0.9 + 0.1 * a * near + 0.12 * b; cwB = a * 0.005 * near; cwR = 0.92; }
          else if (k == 6) { float a = cwN(P * 34.0); v = 0.95 + 0.14 * a * near; cwB = a * 0.004 * near; cwR = 0.78; }
          else if (k == 7) { v = 0.97 + 0.06 * cwN(P * 5.0); cwR = 0.62; cwF = 0.2; }
          else if (k == 13) { float a = cwN(P * 26.0); v = 0.86 + 0.22 * a; cwB = a * 0.008 * near; cwR = 0.55; }
          else if (k == 15) { vec2 e = P.xy; float a = atan(e.y, e.x), d = length(e), I = 0.66, q = d / I, w = fwidth(d) + 0.01; float ray = 0.72 + 0.4 * cwN(vec3(a * 9.0, q * 1.6, 3.0)); vec3 iris = diffuseColor.rgb * mix(1.45, 0.6, smoothstep(0.2, 1.0, q)) * ray; iris = mix(iris, vec3(0.012), smoothstep(0.84, 1.0, q)); vec2 pp = e / vec2(0.15 * uPup, 0.52); iris = mix(vec3(0.008), iris, smoothstep(0.86, 1.06, length(pp))); vec3 wh = mix(vec3(0.93, 0.93, 0.9), vec3(0.78, 0.5, 0.48), smoothstep(0.78, 1.05, d)); diffuseColor.rgb = P.z > 0.0 ? mix(iris, wh, smoothstep(I - w, I + w, d)) : wh; float gl = 1.0 - smoothstep(0.1, 0.15, length(e - vec2(0.2, 0.3))), g2 = 1.0 - smoothstep(0.04, 0.08, length(e - vec2(-0.2, -0.24))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), P.z > 0.0 ? max(gl, g2 * 0.55) : 0.0); cwR = 0.1; cwE = 0.22; }
          else if (k == 16) { float b = cwN(P * 2.1), a = cwN(P * 17.0); v = 0.9 + 0.12 * b + 0.05 * a; diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.74, 0.85, 1.0), diffuseColor.rgb, smoothstep(-0.55, 0.45, vCn.y + (b - 0.5) * 0.5)); cwB = (b * 0.09 + a * 0.012 * near); cwR = 0.86; cwF = 0.16; cwE = step(0.965, cwH(floor(P * 46.0))) * near * 0.9; }
          else if (k == 17) { float b = cwN(P * vec3(3.0, 1.2, 3.0)); v = 0.8 + 0.36 * b; cwB = b * 0.03; cwR = 0.08; cwF = 0.9; cwE = 0.12; }
          else if (k == 18) { cwR = 0.04; cwF = 0.55; cwM = 0.2; }
          else if (k == 19) { float b = cwN(P * 1.7), c = cwN(P * 8.0), ch = smoothstep(CHIP, CHIP + 0.04, b * 0.62 + c * 0.42) * near; v = 0.95 + 0.07 * b; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.33, 0.31), ch * 0.8); cwB = -ch * 0.004; cwR = mix(0.2, 0.6, ch); cwM = mix(0.08, 0.6, ch); cwF = 0.1; }
          else if (k == 20) { float b = cwN(P * vec3(2.0, 5.0, 2.0)); v = 0.97 + 0.05 * b; cwB = b * 0.012 * near; cwR = 0.2; cwF = 0.22; }
          else if (k == 8) { cwR = 0.08; } else if (k == 11) { cwE = 0.9; cwR = 0.3; } else { v = 0.98 + 0.04 * cwN(P * 6.0); cwR = 0.42; }
          diffuseColor.rgb *= v;` + (U ? `
          if (k != 15 && k != 11) { diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(-0.95, 0.15, vCn.y));       // darker underneath
            float s1 = cwN(P * 1.5 + 4.0), s2 = cwN(P * 6.0), so = smoothstep(0.92 - uDmg * 0.42, 1.02 - uDmg * 0.3, s1 * 0.72 + s2 * 0.36); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.032), so * 0.78); cwR = mix(cwR, 0.95, so); cwF *= 1.0 - so; }` : '') + ` }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = cwR; metalnessFactor = cwM;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (cwB != 0.0) { vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX); float dt = dot(sX, R1); vec3 gr = sign(dt) * (dFdx(cwB) * R1 + dFdy(cwB) * R2); normal = normalize(abs(dt) * normal - gr); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (cwE + cwF * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0));`);
    }; m.customProgramCacheKey = () => (U ? 'cwskin4b' : 'cwskin4'); return m;
  }
  const skin = () => matCacheGet('cwskin' + (lite() ? 'l' : ''), () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); m.userData.fold = null; return dressSkin(m); });
  const tag = (g, o) => { Object.assign(g.userData, o); return g; };
  const G = { tube, ball: (n = lite() ? 10 : 14) => cachedKeep('cwb' + n, () => tag(new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), { cw: 'ball', n })), box: () => cachedKeep('cwbx', () => tag(new THREE.BoxGeometry(1, 1, 1), { cw: 'box' })), cyl: (a = 1, b = 1, n = 12) => cachedKeep(`cwc${a},${b},${n}`, () => tag(new THREE.CylinderGeometry(a, b, 1, n), { cw: 'cyl', a, b, n })), cone: (n = 10) => cachedKeep('cwco' + n, () => new THREE.ConeGeometry(1, 1, n)), tor: (r = 0.15, n = 20) => cachedKeep(`cwt${r},${n}`, () => new THREE.TorusGeometry(1, r, lite() ? 6 : 9, Math.round(n * (lite() ? 1 : 1.5)))) };
  const keep = new Map(); function cachedKeep(k, f) { let g = keep.get(k); if (!g) keep.set(k, g = f()); return g; }
  const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();

  // ---------- a cat, looking towards the bottom of the screen ----------
  const HATS = {
    flower(k) { for (let i = 0; i < 5; i++) k.add(G.ball(6), '#ff8fc0', 0.3 + Math.cos(i * 1.257) * 0.13, 1.5, 0.35 + Math.sin(i * 1.257) * 0.13, 0.1); k.add(G.ball(6), '#ffd54f', 0.3, 1.55, 0.35, 0.09); },
    straw(k) { k.add(G.cyl(), '#e8c66a', 0, 1.42, 0.24, [0.7, 0.05, 0.66], 0, -0.12).add(G.cyl(0.8, 1), '#e8c66a', 0, 1.6, 0.27, [0.46, 0.34, 0.46], 0, 0.1).add(G.cyl(), '#c8412f', 0, 1.5, 0.29, [0.48, 0.09, 0.48], 0, 0.1); },
    shades(k) { for (const s of [-1, 1]) k.add(G.box(), '#15151c', s * 0.26, 1.12, 0.93, [0.4, 0.26, 0.12], 0, -0.4).add(G.box(), '#5fd8ff', s * 0.2, 1.18, 0.99, [0.1, 0.1, 0.04], 0, -0.4); k.add(G.box(), '#15151c', 0, 1.18, 0.93, [0.2, 0.06, 0.08], 0, -0.4); },
    santa(k) { k.add(G.cyl(), '#ffffff', 0, 1.4, 0.3, [0.5, 0.16, 0.5], 0, 0.1).add(G.cone(), '#d8302f', 0.05, 1.8, 0.2, [0.45, 0.8, 0.45], 0, -0.25, -0.15).add(G.ball(8), '#ffffff', 0.13, 2.2, 0.08, 0.16); },
    hard(k) { k.add(G.ball(), '#ffb81c', 0, 1.3, 0.3, [0.58, 0.45, 0.58]).add(G.cyl(), '#ffb81c', 0, 1.32, 0.4, [0.66, 0.05, 0.72]).add(G.box(), '#e09a00', 0, 1.7, 0.3, [0.12, 0.1, 0.9]); },
    cone(k) { k.add(cachedKeep('cwvc', () => new THREE.CylinderGeometry(1.25, 0.5, 1, 18, 1, true)), '#dff3f7', 0, 1.0, 0.72, [0.82, 0.62, 0.82], 0, 0.75).add(cachedKeep('cwvd', () => { const q = new THREE.CylinderGeometry(1.2, 0.46, 1, 18, 1, true).scale(-1, 1, 1), n = q.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] *= -1; return q; }), '#eef9fc', 0, 1.0, 0.72, [0.82, 0.62, 0.82], 0, 0.75); },
    chef(k) { k.add(G.cyl(), '#ffffff', 0, 1.5, 0.28, [0.42, 0.34, 0.42]); for (let i = 0; i < 5; i++) k.add(G.ball(8), '#f6f6f6', Math.cos(i * 1.257) * 0.28, 1.82, 0.28 + Math.sin(i * 1.257) * 0.28, 0.3); k.add(G.ball(8), '#ffffff', 0, 1.95, 0.28, 0.3); },
    mask(k) { k.add(G.box(), '#1d1d25', 0, 1.12, 0.82, [1.05, 0.26, 0.24], 0, -0.4).add(G.box(), '#1d1d25', 0.62, 1.2, 0.2, [0.3, 0.1, 0.5], 0.4); },
    bow(k) { for (const s of [-1, 1]) k.add(G.cone(8), '#e0457b', s * 0.26, 1.52, 0.35, [0.2, 0.36, 0.14], 0, 0, s * 1.57); k.add(G.ball(8), '#ffd54f', 0, 1.52, 0.37, 0.11); },
    crown(k) { k.add(G.cyl(1.05, 1, 10), '#ffc93c', 0, 1.5, 0.28, [0.42, 0.24, 0.42]); for (let i = 0; i < 6; i++) k.add(G.cone(6), '#ffc93c', Math.cos(i * 1.047) * 0.4, 1.74, 0.28 + Math.sin(i * 1.047) * 0.4, [0.1, 0.28, 0.1]).add(G.ball(6), i % 2 ? '#ff3f6c' : '#4fd8ff', Math.cos(i * 1.047) * 0.42, 1.52, 0.28 + Math.sin(i * 1.047) * 0.42, 0.07); },
    pirate(k) { k.add(G.ball(), '#22222c', 0, 1.42, 0.28, [0.55, 0.36, 0.5]).add(G.cyl(1, 1, 3), '#22222c', 0, 1.42, 0.34, [0.95, 0.12, 0.75], 0.0, -0.3).add(G.ball(8), '#ffffff', 0, 1.6, 0.74, 0.13).add(G.box(), '#ffc93c', 0, 1.4, 0.72, [1.3, 0.06, 0.05], 0, -0.3); },
    fedora(k) { k.add(G.cyl(), '#2a2a33', 0, 1.42, 0.32, [0.85, 0.05, 0.8], 0, 0.12).add(G.cyl(0.82, 1), '#2a2a33', 0, 1.64, 0.28, [0.48, 0.42, 0.48], 0, 0.12).add(G.cyl(), '#c8412f', 0, 1.5, 0.3, [0.5, 0.1, 0.5], 0, 0.12); },
    nurse(k) { k.add(G.box(), '#ffffff', 0, 1.52, 0.3, [0.75, 0.3, 0.4], 0, 0.15).add(G.box(), '#e0303a', 0, 1.56, 0.52, [0.26, 0.08, 0.05], 0, 0.15).add(G.box(), '#e0303a', 0, 1.56, 0.52, [0.08, 0.26, 0.05], 0, 0.15); },
    mirror(k) { k.add(G.cyl(), '#3a4048', 0, 1.36, 0.3, [0.6, 0.1, 0.6]).add(G.cyl(), '#dfe8ee', 0, 1.62, 0.72, [0.26, 0.06, 0.26], 0, 1.1).add(G.cyl(), '#6f8796', 0, 1.62, 0.76, [0.08, 0.06, 0.08], 0, 1.1); },
  };
  function cat(k, o = {}) {
    const fur = o.fur || '#f09a3c', dk = shade(fur, 0.62), lt = o.belly || '#fff4e4', eye = o.eye || '#b6ff4d';
    if (!o.head) {
      k.as('fur', () => k.add(G.ball(16), fur, 0, 0.56, -0.38, [0.54, 0.5, 0.76]).add(G.ball(), fur, 0, 0.62, 0.12, [0.46, 0.46, 0.42]).add(G.ball(), fur, 0, 0.5, -0.8, [0.47, 0.44, 0.4])).as('belly', () => k.add(G.ball(), lt, 0, 0.43, -0.12, [0.42, 0.4, 0.62]).add(G.ball(10), lt, 0, 0.55, 0.42, [0.3, 0.32, 0.22]));
      if (o.step === undefined) for (const s of [-1, 1]) k.as('fur', () => k.add(G.ball(8), fur, s * 0.42, 0.3, 0.3, [0.19, 0.17, 0.3]).add(G.ball(), fur, s * 0.44, 0.34, -0.72, [0.2, 0.28, 0.34])).as('belly', () => k.add(G.ball(8), lt, s * 0.42, 0.28, 0.52, 0.17).add(G.ball(8), lt, s * 0.5, 0.18, -0.46, [0.15, 0.12, 0.24]));
      else for (const s of [-1, 1]) for (const f of [0, 1]) { const w = Math.sin(o.step + (s > 0 === !!f ? 0 : Math.PI)); k.at(s * 0.3, 0.4, f ? 0.2 : -0.72, 1, 0, w * 0.8, 0, () => k.as('fur', () => k.add(tube([[0, 0.08, 0], [0, -0.25, f ? 0.02 : -0.05], [0, -0.56, 0]], [0.2, 0.155, 0.13], 9), fur)).as('belly', () => k.add(G.ball(8), lt, 0, -0.62 + Math.max(0, w) * 0.05, 0.07, [0.17, 0.12, 0.23]))); }
      const T = [[0, 0.6, -1.02], [0.1, 0.72, -1.28], [0.24, 0.96, -1.42], [0.2, 1.24, -1.46], [0.02, 1.46, -1.52], [-0.1, 1.62, -1.62]]; k.as('fur', () => k.add(tube(T, [0.14, 0.155, 0.16, 0.155, 0.14, 0.11], 9), fur).add(G.ball(8), dk, -0.1, 1.64, -1.63, [0.13, 0.15, 0.13]).add(G.tor(0.32, 12), dk, 0.21, 1.1, -1.45, [0.13, 0.13, 0.13], 0, 1.5));
    }
    k.as('fur', () => k.add(G.ball(16), fur, 0, 0.98, 0.45, [0.66, 0.57, 0.58]));
    for (const s of [-1, 1]) {
      k.as('fur', () => k.add(G.cone(14), fur, s * 0.41, 1.5, 0.32, [0.27, 0.54, 0.15], s * 0.35, -0.12, -s * 0.28)).as('skin', () => k.add(G.cone(12), '#ff9fb0', s * 0.415, 1.46, 0.405, [0.17, 0.37, 0.09], s * 0.35, -0.12, -s * 0.28)).as('fur', () => k.add(G.ball(10), fur, s * 0.46, 0.84, 0.62, [0.2, 0.18, 0.2]));
      k.as('gloss', () => k.add(G.ball(12), '#ffffff', s * 0.25, 1.12, 0.86, [0.2, 0.21, 0.15]).add(G.ball(12), shade(eye, 0.55), s * 0.25, 1.12, 0.925, [0.16, 0.18, 0.1]).add(G.ball(12), eye, s * 0.25, 1.1, 0.945, [0.135, 0.145, 0.09]).add(G.ball(10), '#101014', s * 0.25, 1.13, 0.99, [0.055, 0.14, 0.06]).add(G.ball(6), '#ffffff', s * 0.25 + 0.05, 1.2, 1.035, 0.034));
      k.as('fur', () => k.add(G.ball(12), fur, s * 0.255, 1.2, 0.84, [0.225, 0.16, 0.165], 0, -0.25, s * 0.3)).add(G.box(), dk, s * 0.27, 1.34, 0.9, [0.36, 0.08, 0.13], 0, -0.3, s * 0.38);      // heavy eyelids and cross eyebrows
      k.as('belly', () => k.add(G.ball(10), lt, s * 0.12, 0.84, 0.97, [0.165, 0.13, 0.125])); for (const q of [0, 1]) k.add(G.box(), '#ffffff', s * 0.5, 0.88 - q * 0.1, 0.92, [0.42, 0.018, 0.018], -s * 0.2, 0, s * (q * 0.2 - 0.05)); k.add(G.cone(5), '#ffffff', s * 0.09, 0.71, 1.03, [0.03, 0.1, 0.03], 0, 3.14);
    }
    k.add(G.ball(8), '#8a2436', 0, 0.735, 0.98, [0.1, 0.06, 0.07]);
    k.as('gloss', () => k.add(G.ball(8), '#ff7f95', 0, 0.93, 1.07, [0.085, 0.06, 0.06])); for (const x of [-0.16, 0, 0.16]) k.add(G.box(), dk, x, 1.47, 0.58, [0.07, 0.05, x ? 0.26 : 0.34], 0, 0.5); if (o.hat && HATS[o.hat]) HATS[o.hat](k); return k;
  }
  // ---------- the everyday cats ----------
const wheels = (k, l, r, w = 0.22, col = '#23252e') => { for (const [x, z] of l) { const s = x < 0 ? -1 : 1; k.add(G.cyl(1, 1, 18), col, x, r, z, [r, w, r], 0, 0, 1.571).add(G.cyl(1, 1, 12), '#d9dee6', x + s * w * 0.12, r, z, [r * 0.56, w, r * 0.56], 0, 0, 1.571).add(G.cyl(1, 1, 8), '#8f99a6', x + s * w * 0.2, r, z, [r * 0.2, w, r * 0.2], 0, 0, 1.571); } };
  const RUNNERS = new Set(['kit', 'umb']), ONE = new Set(['bub', 'piano', 'trojan', 'mouse']), STEPS = 6;      // these have legs, so they're built in six poses
  const BUILD = {
    kit(k, w) { k.at(0, 0.62, 0.1, 0.95, 0, 0, 0, () => cat(k, w)); },
    // a skateboard, leaning into every turn
    glide(k, w) { k.add(G.box(), '#e23b3b', 0, 0.42, 0, [0.9, 0.12, 2.3]).add(G.box(), '#e23b3b', 0, 0.54, 1.3, [0.9, 0.12, 0.55], 0, -0.5).add(G.box(), '#e23b3b', 0, 0.54, -1.3, [0.9, 0.12, 0.55], 0, 0.5).add(G.box(), '#23252e', 0, 0.49, 0, [0.84, 0.03, 2.2]); wheels(k, [[-0.38, 0.8], [0.38, 0.8], [-0.38, -0.8], [0.38, -0.8]], 0.2, 0.2, '#ffd54f'); k.at(0, 0.38, 0, 0.9, 0, 0, 0, () => cat(k, w)); k.add(G.tor(0.3, 14), '#4fc3ff', 0, 1.0, 0.2, [0.46, 0.46, 0.34], 0, 0.4).add(G.box(), '#4fc3ff', 0.25, 1.1, -0.75, [0.24, 0.05, 1.2], 0.2, 0.15); },
    // a firework on wheels
    dart(k, w) { k.add(G.cyl(), '#e23b3b', 0, 0.72, -0.2, [0.42, 2.2, 0.42], 0, 1.571).add(G.cone(), '#ffd54f', 0, 0.72, 1.25, [0.44, 0.8, 0.44], 0, 1.571); for (const s of [-1, 1]) k.add(G.box(), '#ffd54f', s * 0.5, 0.95, -1.1, [0.5, 0.06, 0.7], 0, 0, s * 0.5); wheels(k, [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.8], [0.5, -0.8]], 0.32); k.at(0, 0.92, -0.25, 0.8, 0, 0, 0, () => cat(k, { ...w, fur: '#2b2c36', belly: '#8e8f9c', eye: '#ffef5c', hat: null })); k.add(G.tor(0.3, 14), '#e23b3b', 0, 1.58, -0.05, [0.42, 0.42, 0.3], 0, 0.4).add(G.box(), '#e23b3b', 0.2, 1.62, -0.9, [0.22, 0.05, 1.1], 0.2); },
    box(k, w) { const c = '#c99a62', d = '#a67a46'; for (const [x, z, a, b] of [[0, 1, 2.2, 0.12], [0, -1, 2.2, 0.12], [1.05, 0, 0.12, 2], [-1.05, 0, 0.12, 2]]) k.add(G.box(), c, x, 0.65, z, [a, 1.3, b]); k.add(G.box(), d, 0, 0.1, 0, [2.1, 0.1, 2]).add(G.box(), c, 1.5, 1.15, 0, [0.95, 0.08, 1.9], 0, 0, -0.45).add(G.box(), c, -1.5, 1.15, 0, [0.95, 0.08, 1.9], 0, 0, 0.45).add(G.box(), '#e8d6a8', 0, 0.7, 1.07, [0.5, 1.2, 0.02]); k.at(0, 0.55, -0.2, 1, 0, 0, 0, () => cat(k, { ...w, head: true })); },
    vac(k, w) { k.add(G.cyl(), '#2e323c', 0, 0.3, 0, [1.45, 0.42, 1.45]).add(G.cyl(0.92, 1, 20), '#d9dee6', 0, 0.58, 0, [1.4, 0.2, 1.4]).add(G.tor(0.08, 24), '#4fd8ff', 0, 0.68, 0, [1.05, 1.05, 1], 0, 1.571).add(G.box(), '#15171d', 0, 0.28, 1.25, [1.5, 0.3, 0.5]); k.at(0, 0.55, -0.2, 0.95, 0, 0, 0, () => cat(k, w)); },
    // an umbrella held out in front like a shield
    umb(k, w) {
      const gore = cachedKeep('cwum2', () => { const g = new THREE.SphereGeometry(1, 8, 9, 0, Math.PI / 4, 0, 1.2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const c = i % 9 / 8, v = Math.floor(i / 9) / 9, dip = Math.sin(c * Math.PI) * v * v; p.setXYZ(i, p.getX(i) * (1 - dip * 0.07), p.getY(i) + dip * 0.1, p.getZ(i) * (1 - dip * 0.07)); } g.computeVertexNormals(); return g; }), inn = cachedKeep('cwum3', () => { const g = gore.toNonIndexed(), p = g.attributes.position; g.deleteAttribute('uv'); for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a); } g.computeVertexNormals(); return g; });
      k.at(0, 0.98, 0.3, 1, 0, 1.2, 0, () => { k.as('cloth', () => { for (let i = 0; i < 8; i++) k.add(gore, i % 2 ? '#fff6ec' : '#e0457b', 0, 0, 0, [1.7, 1.25, 1.7], i * 0.7854).add(inn, i % 2 ? '#d8c8c0' : '#9c2c55', 0, -0.03, 0, [1.66, 1.2, 1.66], i * 0.7854); }); for (let i = 0; i < 8; i++) k.add(tube([[0, 1.24, 0], [0.88, 1.08, 0], [1.6, 0.46, 0]].map(([x, y]) => [x * Math.cos(i * 0.7854), y, -x * Math.sin(i * 0.7854)]), [0.025, 0.025, 0.02], 5), '#dfe5ea'); k.add(G.cone(8), '#dfe5ea', 0, 1.42, 0, [0.07, 0.4, 0.07]).add(G.cyl(), '#dfe5ea', 0, 0.35, 0, [0.055, 1.8, 0.055]).add(tube([[0, -0.4, 0], [0, -0.75, 0], [0.12, -0.92, 0], [0.26, -0.78, 0]], [0.07, 0.08, 0.08, 0.07], 8), '#8a5a34'); });
      k.at(0, 0.62, -0.75, 1, 0, 0, 0, () => cat(k, w));
    },
    // a toy tank with a laser pointer for a barrel
    snip(k, w) { k.add(G.box(), '#6f8c4a', 0, 0.75, 0, [1.7, 0.6, 2.4]).add(G.box(), '#5b7539', 0, 0.8, 1.25, [1.6, 0.4, 0.4], 0, -0.5).add(G.cyl(0.85, 1, 16), '#7f9c57', 0, 1.2, -0.1, [0.95, 0.5, 0.95]); for (const s of [-1, 1]) { k.add(G.box(), '#23252e', s * 1.05, 0.45, 0, [0.5, 0.7, 2.7]); for (const z of [-0.9, -0.3, 0.3, 0.9]) k.add(G.cyl(1, 1, 10), '#9aa4ad', s * 1.32, 0.42, z, [0.25, 0.06, 0.25], 0, 0, 1.571); } k.add(G.cyl(), '#c9202f', 0, 1.3, 1.4, [0.17, 1.6, 0.17], 0, 1.571).add(G.ball(8), '#ff6b7c', 0, 1.3, 2.25, 0.18); k.at(0, 1.15, -0.25, 0.92, 0, 0, 0, () => cat(k, { ...w, fur: '#e8dcc6', belly: '#fff', eye: '#5fc8ff' })); },
    // too big to walk: pushed about in his own basket
    fat(k, w) { k.add(G.cyl(1, 0.8, 18), '#d8b27a', 0, 0.85, 0, [1.7, 0.9, 1.5]).add(G.tor(0.12, 22), '#b78b50', 0, 1.3, 0, [1.65, 1.45, 1], 0, 1.571).add(G.ball(), '#e0457b', 0, 1.2, 0, [1.4, 0.25, 1.25]); wheels(k, [[-1.15, 0.95], [1.15, 0.95], [-1.15, -0.95], [1.15, -0.95]], 0.36, 0.26); k.at(0, 0.95, 0, [1.55, 1.3, 1.35], 0, 0, 0, () => cat(k, w)); },
    // three times the trouble: each cat is drawn on its own, so the tower shrinks as you hit it
    stack() {},
    bub(k, w) { k.at(0, 1.1, 0, 0.9, 0, 0.2, 0, () => cat(k, { ...w, hat: null })); k.add(G.ball(8), '#ffd21f', 0.5, 1.0, 0.7, 0.22).add(G.ball(6), '#ff7a1a', 0.5, 1.05, 0.95, [0.1, 0.05, 0.1]); for (let i = 0; i < 6; i++) k.add(G.ball(6), '#ffffff', Math.cos(i) * 0.75, 0.75 + (i % 2) * 0.12, Math.sin(i) * 0.7, 0.2); },
    // a grand piano, played badly
    piano(k, w) { const b = '#17171d'; k.add(G.box(), b, 0.2, 1.15, -0.5, [3.0, 0.7, 2.4]).add(G.cyl(1, 1, 18), b, -0.5, 1.15, -1.7, [0.85, 0.7, 0.85]).add(G.box(), b, 0.2, 2.35, -1.3, [2.9, 0.1, 2.3], 0, -0.75).add(G.box(), '#c9962f', 0.2, 1.53, -0.6, [2.6, 0.04, 2.0]).add(G.box(), '#fffdf4', 0.2, 1.38, 0.95, [2.7, 0.14, 0.6]).add(G.box(), b, 0.2, 1.1, 0.95, [3.0, 0.4, 0.75]); for (let i = 0; i < 11; i++) if (i % 7 !== 2 && i % 7 !== 6) k.add(G.box(), b, -1.0 + i * 0.24, 1.48, 0.85, [0.12, 0.1, 0.36]); wheels(k, [[-1.0, 0.7], [1.4, 0.7], [0.2, -1.9]], 0.4, 0.24, '#c9962f'); k.at(0.2, 1.5, -0.6, 1.0, 0, 0, 0, () => cat(k, { ...w, hat: 'bow' })); },
    // nobody would ever suspect a wooden dog
    trojan(k, w) { const a = '#b98552', b = '#8a5d34', c = '#d8a566'; k.add(G.box(), a, 0, 2.1, -0.4, [2.0, 1.7, 3.2]); for (let i = 0; i < 4; i++) k.add(G.box(), b, 0, 1.5 + i * 0.4, -0.4, [2.06, 0.05, 3.26]); for (const s of [-1, 1]) for (const z of [-1.6, 0.8]) k.add(G.box(), b, s * 0.75, 0.9, z, [0.42, 1.1, 0.5]); k.add(G.box(), c, 0, 3.4, 1.2, [1.5, 1.3, 1.4]).add(G.box(), a, 0, 3.15, 2.2, [0.9, 0.7, 0.9]).add(G.box(), '#1a1a1a', 0, 3.4, 2.7, [0.4, 0.28, 0.12]).add(G.box(), '#e0303a', 0, 2.72, 1.3, [1.6, 0.22, 1.5]).add(G.cyl(), '#ffd54f', 0, 2.5, 2.1, [0.25, 0.08, 0.25], 0, 1.571).add(G.box(), a, 0, 3.4, -2.1, [0.25, 1.3, 0.25], 0, -0.4); for (const s of [-1, 1]) k.add(G.box(), b, s * 0.9, 3.35, 1.0, [0.28, 1.1, 0.7], 0, 0, s * 0.2).add(G.ball(8), '#ffffff', s * 0.4, 3.7, 1.92, 0.2).add(G.ball(6), '#1a1a1a', s * 0.36, 3.7, 2.08, 0.1); k.add(G.box(), '#15151c', 0.5, 2.2, 1.22, [0.6, 0.3, 0.06]).add(G.ball(6), '#b6ff4d', 0.38, 2.22, 1.25, 0.08).add(G.ball(6), '#b6ff4d', 0.62, 2.22, 1.25, 0.08); wheels(k, [[-0.95, -1.6], [0.95, -1.6], [-0.95, 0.8], [0.95, 0.8]], 0.5, 0.26); },
    mouse(k) { const g = '#ffc93c', d = '#e0a010'; k.add(G.ball(), g, 0, 0.6, -0.2, [0.6, 0.55, 0.95]).add(G.ball(10), g, 0, 0.75, 0.75, [0.45, 0.42, 0.5]).add(G.ball(6), '#ff7f95', 0, 0.72, 1.28, 0.1); for (const s of [-1, 1]) k.add(G.ball(10), d, s * 0.45, 1.2, 0.5, [0.36, 0.36, 0.1]).add(G.ball(6), '#1a1a1a', s * 0.2, 0.9, 1.12, 0.07).add(G.ball(6), d, s * 0.4, 0.15, 0.3, 0.15).add(G.ball(6), d, s * 0.4, 0.15, -0.6, 0.15); k.add(tube([[0, 0.5, -1.05], [0.2, 0.52, -1.4], [0.02, 0.66, -1.75], [-0.18, 0.86, -1.98], [0.02, 1.05, -2.15]], [0.1, 0.085, 0.07, 0.055, 0.035], 8), d); for (const s of [-1, 1]) for (const q of [0, 1]) k.add(G.box(), '#fff4c8', s * 0.42, 0.74 - q * 0.09, 1.12, [0.4, 0.018, 0.018], -s * 0.25, 0, s * (0.08 - q * 0.2)); k.as('skin', () => { for (const s of [-1, 1]) k.add(G.ball(10), '#ffb0a0', s * 0.45, 1.2, 0.56, [0.24, 0.25, 0.06]); }); },
    yarn(k, w) { k.at(0, 2.55, 0, 0.95, 0, 0, 0, () => cat(k, w)); },
  };
  // the parts that turn on their own
  const spinKit = { bub(k) { k.add(G.ball(16), '#ffffff', 0, 0, 0, 1.55).add(G.ball(8), '#ffffff', -0.55, 0.85, 0.85, 0.24); }, yarn(k) { const c = '#e0457b'; k.add(G.ball(18), c, 0, 0, 0, 1.45); for (let i = 0; i < 7; i++) k.add(G.tor(0.05, 26), i % 2 ? shade(c, 1.35) : shade(c, 0.72), 0, 0, 0, 1.47, i * 0.9, i * 1.3); } };

  // ---------- a flock: up to `max` copies of one kind ----------
  class Flock {
    constructor(geo, max, mat) { this.m = new THREE.InstancedMesh(geo, mat || skin(), max); this.m.frustumCulled = false; this.m.castShadow = true; this.m.receiveShadow = false; this.max = max; this.n = 0; this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.m.count = 0; }
    begin() { this.n = 0; }
    put(x, y, z, ry, rx, rz, s, glow = 1) { if (this.n >= this.max) return; _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); this.m.setMatrixAt(this.n, _m); const a = this.m.instanceColor.array, i = this.n * 3; a[i] = a[i + 1] = a[i + 2] = glow; this.n++; }
    end() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; } }
    free() { if (this.m.parent) this.m.parent.remove(this.m); this.m.geometry.dispose(); this.m.dispose(); }
  }
  const _m = new THREE.Matrix4();
  const parts = { kit, G, tube, dressSkin, BUILD, shade, wheels, RUNNERS, ONE, spinKit };
  function foeFlocks(root, m) {
    const wave = Math.max(m, cw.wave), W = WAVES[m], out = {}, kinds = new Set([...W.foes, 'kit', 'dart', 'glide', 'fat', 'mouse', ...(wave > 4 ? ['bub'] : []), ...(wave > 3 ? ['trojan'] : []), ...(wave > 6 ? ['piano'] : [])]); kinds.delete('stack'); for (const q of BARK_KINDS) if (BARKS[W.map].includes(q) || q === 'squirrel' || q === 'postman' || q === 'door' || Object.values(MOMENTS).some(M => M.barks && M.barks.includes(q) && M.from <= wave)) kinds.add(q);
    for (const f of kinds) { const n = f === 'kit' ? 40 : 24; const one = ONE.has(f); out[f] = W.furs.map((fur, i) => one && i ? null : Array.from({ length: RUNNERS.has(f) ? STEPS : 1 }, (_, q) => { const k = kit(); BUILD[f](k, { fur, hat: W.hat, bird: parts.BIRDS[W.map], seed: i, step: RUNNERS.has(f) ? q / STEPS * 6.283 : undefined }); const F = new Flock(k.geo(), n); root.add(F.m); return F; })); if (one) out[f] = [out[f][0], out[f][0], out[f][0]]; if (spinKit[f]) { const k = kit(); spinKit[f](k); out['~' + f] = new Flock(k.geo(), n, f === 'bub' ? matCacheGet('cwbub', () => { const q = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false }); q.userData.fold = null; return q; }) : null); if (f === 'bub') out['~bub'].m.castShadow = false; root.add(out['~' + f].m); } }
    return out;
  }

  // ---------- pictures for shots: flat, bright, with a white middle and a dark edge so they read on snow and at night ----------
  const S = 128, pic = (key, f) => canvasTex('cwp_' + key, S, S, (c, w) => { c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); c.lineJoin = c.lineCap = 'round'; f(c); });
  const ringed = (c, path, col, core) => { c.lineWidth = 16; c.strokeStyle = 'rgba(20,4,24,.92)'; path(1); c.stroke(); c.fillStyle = col; path(1); c.fill(); c.fillStyle = core || '#fff'; path(0.56); c.fill(); };
  const circ = (c, r) => k => { c.beginPath(); c.arc(0, 0, r * k, 0, 7); };
  const PSHOT = {
    back: c => ringed(c, circ(c, 40), '#7dff8a'),      // a cat shot on its way home
  };
  // flat pictures, all of one kind in a single draw. They face the camera, or lie on the floor
  const quad = () => cachedKeep('cwq', () => new THREE.PlaneGeometry(1, 1));
  const UP = [0, 1, 0], faceCam = (y, z) => { UP[1] = y; UP[2] = z; };      // the camera's "up". It only changes when somebody picks another view
  class Bills {
    constructor(root, tex, max, order, glow, flat) { this.flat = !!flat; const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: flat === 1, side: THREE.DoubleSide, fog: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending }); m.userData.fold = null; this.m = new THREE.InstancedMesh(quad(), m, max); this.m.frustumCulled = false; this.m.renderOrder = order; this.max = max; this.n = 0; this.m.count = 0; root.add(this.m); }
    begin() { this.n = 0; }
    put(x, y, z, a, w, h = w) { if (this.n >= this.max) return; const c = Math.cos(a), s = Math.sin(a), M = this.m.instanceMatrix.array, i = this.n++ * 16, uy = this.flat ? 0 : UP[1], uz = this.flat ? -1 : UP[2]; M[i] = c * w; M[i + 1] = s * uy * w; M[i + 2] = s * uz * w; M[i + 3] = 0; M[i + 4] = -s * h; M[i + 5] = c * uy * h; M[i + 6] = c * uz * h; M[i + 7] = 0; M[i + 8] = 0; M[i + 9] = -uz; M[i + 10] = uy; M[i + 11] = 0; M[i + 12] = x; M[i + 13] = y; M[i + 14] = z; M[i + 15] = 1; }
    end() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.m.instanceMatrix.needsUpdate = true; }
    free() { if (this.m.parent) this.m.parent.remove(this.m); this.m.material.dispose(); this.m.dispose(); }
  }
  const heading = (vx, vz) => Math.atan2(-vz, vx);
  const beamTex = () => canvasTex('cwbeam', 8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); for (const [p, a] of [[0, 0], [0.18, 0.35], [0.36, 0.95], [0.5, 1], [0.64, 0.95], [0.82, 0.35], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const spotTex = () => canvasTex('cwspot', 256, 256, (c, w) => { c.translate(w / 2, w / 2); const g = c.createRadialGradient(0, 0, 20, 0, 0, 122); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(0.86, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 122, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.stroke(); });
  const ringTex = () => canvasTex('cwring', 256, 256, (c, w) => { c.translate(w / 2, w / 2); const g = c.createRadialGradient(0, 0, 60, 0, 0, 122); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 122, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.stroke(); });
  const iconTex = (icon, col) => canvasTex('cwicon' + icon + col, 128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.translate(64, 64); c.fillStyle = 'rgba(14,10,34,.9)'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.lineWidth = 9; c.strokeStyle = '#' + col.toString(16).padStart(6, '0'); c.beginPath(); c.arc(0, 0, 53, 0, 7); c.stroke(); c.font = '62px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(icon, 0, 5); });

  // ---------- the puppy who comes along ----------
  function puppy() {
    const k = kit(), f = '#f0c07a', d = '#a8672e', c = '#fff4e4'; k.as('belly', () => { k.add(tube([[0, 0.1, -0.42], [0, 0.03, -0.12], [0, 0, 0.25], [0, 0, 0.56]], [0.28, 0.37, 0.4, 0.33], 16), f).add(G.ball(14), d, 0.14, 0.17, 0.32, [0.31, 0.27, 0.28]).add(G.ball(14), c, 0, -0.16, 0.05, [0.31, 0.26, 0.48]).add(G.ball(18), f, 0, 0.34, -0.45, [0.4, 0.37, 0.38]).add(G.ball(12), d, 0.17, 0.44, -0.63, [0.2, 0.22, 0.2]).add(G.ball(12), c, 0, 0.23, -0.8, [0.21, 0.17, 0.18]);
      for (const s of [-1, 1]) k.add(tube([[s * 0.26, 0.62, -0.42], [s * 0.44, 0.5, -0.42], [s * 0.47, 0.22, -0.45]], [0.1, 0.15, 0.12], 10, 1), d); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.42]) k.add(tube([[x, -0.12, z], [x, -0.36, z + 0.02], [x, -0.54, z]], [0.14, 0.11, 0.1], 9), f).add(G.ball(10), c, x, -0.6, z - 0.05, [0.13, 0.08, 0.17]); k.add(tube([[0, 0.12, 0.66], [0, 0.34, 0.86], [0.03, 0.6, 0.88], [0.02, 0.76, 0.76]], [0.1, 0.09, 0.075, 0.05], 9), f).add(G.ball(8), c, 0.02, 0.78, 0.75, 0.07); });
    k.as('gloss', () => { k.add(G.ball(10), '#1a1a1a', 0, 0.29, -0.97, [0.085, 0.065, 0.06]); for (const s of [-1, 1]) k.add(G.ball(10), '#1a1a1a', s * 0.15, 0.44, -0.79, [0.065, 0.08, 0.05]).add(G.ball(6), '#ffffff', s * 0.15 + 0.02, 0.475, -0.835, 0.02); }); k.add(G.ball(8), '#ff7f95', 0.04, 0.12, -0.92, [0.06, 0.03, 0.09]); k.as('leather', () => k.add(G.tor(0.18, 18), '#e0303a', 0, 0.12, -0.2, [0.33, 0.33, 0.4])); k.add(G.cyl(1, 1, 12), '#ffc93c', 0, -0.22, -0.32, [0.08, 0.03, 0.08], 0, 1.3); return k;
  }

  // ---------- bosses ----------
  const prop = (g, type, s, x, y, z, ry = 0, rx = 0) => { const p = PROPS[type]().g, h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(rx, ry, 0, 'YXZ'); h.scale.setScalar(s); h.add(p); g.add(h); return h; };
  const swirl = (g, o, x, y, z, s, sp = 0.2) => { const h = new THREE.Group(); h.position.set(x, y, z); h.scale.setScalar(s); g.add(h); o.mesh(h); return t => { h.rotation.y = t * sp; }; };
  const BOSS = {};      // filled in by barkers.js and bossmodels.js
  Object.assign(parts, { BOSS, prop, swirl, HATS, SURF, KIND, lite, cachedKeep, roundBox });
  function boss(id) { const g = new THREE.Group(); g.rotation.order = 'YXZ'; let c = {}; try { c = BOSS[id](g) || {}; } catch (e) { console.warn('boss', id, e); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); const mats = []; g.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) mats.push(o); }); return { g, ...c, meshes: mats }; }
  return { kit, G, tube, dressSkin, cat, Flock, foeFlocks, Bills, heading, faceCam, PSHOT, pic, beamTex, spotTex, ringTex, iconTex, puppy, boss, STEPS, wheels, parts, skin, cachedKeep, up: () => [UP[1], UP[2]] };
})();

