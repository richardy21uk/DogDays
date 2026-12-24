// 69. WEATHER: rain with wet ground and splashes, thunderstorms, drifting fog, sandstorms and blizzards. All of it is drawn on the
//     graphics card, so there is a lot of it and it costs next to nothing. The host decides what strikes where
// =====================================================================
const WX_ALL = ['rain', 'storm', 'fog', 'sandstorm', 'blizzard'], WX_TXT = { rain: '🌧️ Rain: slippery floor', storm: '⛈️ Thunderstorm: slippery floor, watch for lightning', fog: '🌫️ Fog', sandstorm: '🏜️ Sandstorm: watch for gusts', blizzard: '❄️ Blizzard: slippery floor and gusts' };
const WX_ODDS = { park: [['rain', 0.3], ['fog', 0.07]], yard: [['rain', 0.28], ['fog', 0.07]], night: [['rain', 0.24], ['fog', 0.2]], beach: [['sandstorm', 0.2], ['rain', 0.13]], snow: [['blizzard', 0.36], ['fog', 0.07]], rooftop: [['rain', 0.26], ['fog', 0.07]] };
const STORMY = 0.45, isWet = () => weather === 'rain' || weather === 'storm' || weather === 'blizzard', isRain = () => weather === 'rain' || weather === 'storm';
// what the chosen setting means on this map (it doesn't rain on the snow or snow on the beach); undefined = leave it to chance
function wxFit(key, w) { if (!isOut(key) || w === 'clear') return null; if (key === 'snow' && (w === 'rain' || w === 'storm')) return 'blizzard'; if (w === 'blizzard' && key !== 'snow') return undefined; if (w === 'sandstorm' && key !== 'beach') return undefined; return WX_ALL.includes(w) ? w : undefined; }
rollWeather = function (key) { const f = wxFit(key, cfg.wx); if (f !== undefined) return f; for (const [w, p] of WX_ODDS[key] || []) if (dice() < p * (w === 'fog' && tod === 'morning' ? 3 : 1)) return w === 'rain' && dice() < STORMY ? 'storm' : w; return null; };
function wxLabel() { const out = isOut(themeKey), el = $('wxTag'); el.textContent = [out ? TOD_NAME[tod] : '', weather ? WX_TXT[weather] : ''].filter(Boolean).join('  ·  '); el.classList.toggle('hidden', !el.textContent || state === 'menu'); }
// ---------- wind: the same gusts for everybody, worked out by the host ----------
const GUST = { v: 0, net: 0, up: false }, wxT = { value: 0 };
const WIND = { rain: [0.5, 0.12], storm: [2.2, 0.35], sandstorm: [10, 0.3], blizzard: [6, 0.6], fog: [0.35, 0.2] };
// ---------- one shader for everything that falls or flies: streaks, flakes and grains, wrapped in a box round the camera ----------
const PU = { t: wxT, mid: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() }, len: { value: 1 }, wid: { value: 0.02 }, col: { value: new THREE.Color() }, op: { value: 0.5 }, curl: { value: 0 }, round: { value: 0 }, off: { value: new THREE.Vector3() }, amt: { value: 1 } };
const partMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: PU, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 seed; uniform float t, len, wid, curl, round, amt; uniform vec3 mid, vel, off; varying vec2 vQ; varying float vA, vS;
    void main(){ vS = 0.72 + 0.5 * fract(seed.w * 7.0); vec3 B = vec3(62.0, 30.0, 62.0), p = seed.xyz * B + off * (0.8 + 0.4 * seed.w); p += curl * vec3(sin(t * 1.3 + seed.w * 40.0), 0.35 * sin(t * 1.9 + seed.x * 50.0), cos(t * 1.1 + seed.y * 40.0));
      p = mod(p - mid + B * 0.5, B) - B * 0.5 + mid; p.y = p.y - mid.y + B.y * 0.5; if (p.y < 0.0) p.y += B.y;
      vec3 C = cameraPosition - p; float d = length(C); vec3 v = normalize(vel), s, u; float k = 0.65 + 0.7 * seed.w;
      if (round > 0.5) { s = normalize(cross(vec3(0.0, 1.0, 0.0), C)); u = normalize(cross(C, s)); s *= wid * k; u *= wid * k; u += v * len * 0.12; } else { s = normalize(cross(v, C)) * wid * max(1.0, d * 0.055); u = v * len * k; }
      p += s * position.x + u * position.y; vQ = position.xy * 2.0; vA = smoothstep(1.5, 6.0, d) * (1.0 - smoothstep(48.0, 74.0, d)) * step(seed.w * 0.999, amt) * smoothstep(0.0, 0.5, p.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform vec3 col; uniform float op, round; varying vec2 vQ; varying float vA, vS;
    void main(){ float a = round > 0.5 ? 1.0 - smoothstep(0.25, 1.0, length(vQ)) : max(0.0, 1.0 - vQ.x * vQ.x) * (1.0 - smoothstep(0.1, 1.0, abs(vQ.y))); gl_FragColor = vec4(col * (round > 0.5 ? 1.0 : vS), clamp(a * vA * op, 0.0, 1.0)); }` });
const inst = (n, base, extra) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };
// ---------- splashes: little rings and crowns, each in a new place every time ----------
const SPL = { t: wxT, hs: { value: 22 }, col: PU.col, amt: { value: 1 } };
const splashMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: SPL, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 seed; uniform float t, hs, amt; varying vec2 vQ; varying float vU, vK; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    void main(){ float T = t * (1.6 + seed.w) + seed.z * 9.0, c = floor(T), u = fract(T); vec2 p = (vec2(h(c * 0.37 + seed.x * 91.0), h(c * 0.71 + seed.y * 57.0)) - 0.5) * 2.0 * hs; float crown = step(0.62, seed.w); float r = crown > 0.5 ? 0.2 : 0.07 + u * 0.3;
      vec3 w = crown > 0.5 ? vec3(p.x, 0.02, p.y) : vec3(p.x + position.x * 2.0 * r, 0.05, p.y + position.y * 2.0 * r);
      if (crown > 0.5) { vec3 C = normalize(cameraPosition - w); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), C)); w += s * position.x * (0.2 + u * 0.2) + vec3(0.0, (position.y + 0.5) * 0.26 * sin(min(u * 3.6, 3.1416)), 0.0); }
      vQ = position.xy * 2.0; vU = crown > 0.5 ? min(u * 1.15, 1.0) : u; vK = crown; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); if (seed.y > amt) gl_Position = vec4(2.0); }`,
  fragmentShader: `uniform vec3 col; varying vec2 vQ; varying float vU, vK; void main(){ float r = length(vQ), a; if (vK > 0.5) { float x = vQ.x, y = vQ.y * 0.5 + 0.5; a = (1.0 - smoothstep(0.0, 0.24, abs(abs(x) - y * 0.75))) * (1.0 - y * 0.5) * (1.0 - vU); } else a = (1.0 - smoothstep(0.0, 0.2, abs(r - 0.8))) * (1.0 - vU); if (a < 0.01) discard; gl_FragColor = vec4(col * 1.25, a * 0.75); }` });
// ---------- mist and dust: big soft sheets of cloud that roll through ----------
const MU = { t: wxT, mid: PU.mid, off: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, op: { value: 0.15 }, size: { value: 14 }, high: { value: 3 }, tx: { value: null } };
const mistTex = () => canvasTex('wxmist', 256, 256, (c, w) => { const r = mkRng(12); c.clearRect(0, 0, w, w); for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 78, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.62, q = 16 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(255,255,255,0.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); } });
const mistMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: MU,
  vertexShader: `attribute vec4 seed; uniform float t, size, high; uniform vec3 mid, off; varying vec2 vU; varying float vA, vY, vS; void main(){ vS = 0.8 + 0.4 * fract(seed.w * 5.0); vec2 B = vec2(92.0); vec3 p = vec3(seed.x * B.x + off.x * (0.7 + 0.6 * seed.w), 0.0, seed.z * B.y + off.z); p.xz = mod(p.xz - mid.xz + B * 0.5, B) - B * 0.5; float e = max(abs(p.x), abs(p.z)); p.xz += mid.xz; float k = size * (0.6 + 0.8 * seed.w); p.y = high * (0.25 + seed.y) + k * 0.12;
      vec3 C = cameraPosition - p; float d = length(C); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), C)), u = normalize(cross(C, s)); float a = sin(t * 0.05 + seed.x * 30.0) * 0.25, ca = cos(a), sa = sin(a); vec2 q = mat2(ca, sa, -sa, ca) * position.xy; p += s * q.x * k * 1.7 + u * q.y * k * 0.8; vY = p.y; vU = uv; vA = (1.0 - smoothstep(30.0, 46.0, e)) * smoothstep(5.0, 16.0, d); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: 'uniform sampler2D tx; uniform vec3 col; uniform float op; varying vec2 vU; varying float vA, vY, vS; void main(){ float a = texture2D(tx, vU).a * op * vA * smoothstep(-0.2, 2.2, vY); if (a < 0.003) discard; gl_FragColor = vec4(col * vS, min(a, 0.9)); }' });
// ---------- wet ground: a dark film with puddles that mirror the sky and ripple where the drops land ----------
const WU = { t: wxT, k: { value: 0 }, pud: { value: 0.5 } };
const wetMat = new THREE.MeshStandardMaterial({ color: 0x1a2128, roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
wetMat.onBeforeCompile = s => { s.uniforms.wT = WU.t; s.uniforms.wK = WU.k; s.uniforms.wP = WU.pud; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwXZ = (modelMatrix * vec4(position, 1.0)).xz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec2 wXZ; uniform float wT, wK, wP; float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
    vec2 rip(vec2 p, float sc, float o){ p *= sc; vec2 c = floor(p), n = vec2(0.0); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 g = c + vec2(float(x), float(y)) - step(fract(p), vec2(0.5)); float T = wT * 1.5 + wh(g + o) * 7.0, u = fract(T); vec2 q = g + 0.5 + (vec2(wh(g + floor(T) + o), wh(g - floor(T) + o + 3.0)) - 0.5) * 0.7, d = p - q; float r = length(d), w = sin((r - u * 0.62) * 34.0) * smoothstep(0.13, 0.0, abs(r - u * 0.62)) * (1.0 - u); n += d / max(r, 0.01) * w; } return n; }
    float wPud;`).replace('#include <color_fragment>', '#include <color_fragment>\n float wN = wn(wXZ * 0.21) * 0.6 + wn(wXZ * 0.55 + 7.0) * 0.28 + wn(wXZ * 1.7) * 0.12; wPud = smoothstep(1.0 - wP * 0.62, 1.06 - wP * 0.62, wN) * wK; diffuseColor.a = max(wPud * 0.82, wK * 0.28); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.46, 0.5), wPud);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = 0.85 * wPud;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.5, 0.05, wPud);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 r = (rip(wXZ, 0.9, 0.0) + rip(wXZ, 1.45, 5.0)) * wPud; normal = normalize(normal + (viewMatrix * vec4(r.x, 0.0, r.y, 0.0)).xyz * 0.34); }'); };
// ---------- putting it together ----------
const quadG = new THREE.PlaneGeometry(1, 1), LOOKS = {
  rain: { n: 1700, len: 1.15, wid: 0.03, fall: 25, col: 0xc4d4e4, op: 0.42, splash: 260, wet: 1, mist: 0 }, storm: { n: 3000, len: 1.5, wid: 0.032, fall: 30, col: 0xb4c4d6, op: 0.48, splash: 420, wet: 1, mist: 12, mCol: 0x7d8894, mOp: 0.1, mSize: 16, mHigh: 2.5 },
  fog: { mist: 46, mCol: 0xd3dade, mOp: 0.34, mSize: 15, mHigh: 2.2 }, sandstorm: { n: 1500, len: 0.6, wid: 0.028, fall: 0.8, col: 0xd9a868, op: 0.38, curl: 0.7, mist: 26, mCol: 0xcfa164, mOp: 0.3, mSize: 15, mHigh: 2.6 },
  blizzard: { n: 3600, len: 0.5, wid: 0.15, round: 1, fall: 4.2, col: 0xffffff, op: 0.8, curl: 0.9, mist: 20, mCol: 0xf4f9ff, mOp: 0.34, mSize: 15, mHigh: 3 } };
const wxOff = new THREE.Vector3(), mOff = new THREE.Vector3(); let wxRamp = 0;
function wxClear() { if (!wxFx) return; for (const o of wxFx.o) { scene.remove(o); if (o !== wxFx.wet) o.geometry.dispose(); } wxFx = null; }
applyWeather = function (w) {
  if (w && (!isOut(themeKey) || (w === 'sandstorm' && themeKey !== 'beach'))) w = null; weather = w || null; wxClear(); GUST.v = GUST.net = 0; bolts.warn = null; bolts.t = rand(260, 520); wxRamp = 0; skyLight(themeKey); if (arenaGroup) todPaint(arenaGroup); wxLabel(); if (!w) return;
  const L = LOOKS[w], q = LITE() ? 0.4 : 1, o = [], B = WXB[tod], add = (g, m, ro) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.renderOrder = ro; scene.add(x); o.push(x); return x; }; wxFx = { o, w };
  if (L.n) { PU.len.value = L.len; PU.wid.value = L.wid; PU.op.value = L.op; PU.round.value = L.round ? 1 : 0; PU.curl.value = L.curl || 0; PU.col.value.set(L.col).multiplyScalar(0.28 + 0.72 * B); add(inst(Math.round(L.n * q), quadG), partMat, 950); }
  if (L.splash) { SPL.hs.value = HALF; add(inst(Math.round(L.splash * AS * AS * q), quadG), splashMat, 940); }
  if (L.mist) { MU.tx.value = mistTex(); MU.col.value.set(L.mCol).multiplyScalar(0.12 + 0.88 * B); if (tod === 'sunset' && w !== 'storm') MU.col.value.lerp(skyC.set(0xffb088), 0.3); MU.op.value = L.mOp; MU.size.value = L.mSize; MU.high.value = L.mHigh; add(inst(Math.round(L.mist * (LITE() ? 0.5 : 1)), quadG), mistMat, 945); }
  if (L.wet) { WU.pud.value = { park: 0.62, yard: 0.6, beach: 0.55, night: 0.86, rooftop: 0.86 }[themeKey] || 0.7; WU.k.value = 0; const p = wxFx.wet = add(cachedGeo('wxwet' + ARENA, () => new THREE.PlaneGeometry(ARENA, ARENA).rotateX(-Math.PI / 2)), wetMat, 3); p.position.y = 0.024; p.receiveShadow = true; }
};
updateWeather = function (dt, t) {
  if (wxLabel.m !== (state === 'menu')) { wxLabel.m = state === 'menu'; wxLabel(); } boltTick(dt, t); if (!wxFx) return; const w = wxFx.w, L = LOOKS[w], h = dt / 60, W = WIND[w]; wxT.value = (wxT.value + h) % 1000; wxRamp = Math.min(1, wxRamp + dt / 240);
  // a gust builds, blows and dies away about every seven seconds
  if (netRole !== 'client') GUST.net = w === 'sandstorm' || w === 'blizzard' || w === 'storm' ? Math.pow(Math.max(0, Math.sin(t * 0.0009)), 1.5) * (0.75 + 0.25 * Math.sin(t * 0.00037)) : 0; GUST.v += (GUST.net - GUST.v) * damp(0.08, dt);
  const blow = w === 'sandstorm' || w === 'blizzard'; if (blow && GUST.v > 0.3 && !GUST.up) { GUST.up = true; if (state === 'playing') wplay('gust', 0.9, rand(0.9, 1.1), 0.5); } else if (GUST.v < 0.15) GUST.up = false;
  const vx = W[0] * (1 + GUST.v * (blow ? 1.3 : 0.8)), vy = -(L.fall || 0) * (1 - GUST.v * (blow ? 0.4 : 0)); PU.vel.value.set(vx, vy, vx * W[1] * 0.4); wxOff.addScaledVector(PU.vel.value, h); PU.off.value.copy(wxOff); PU.amt.value = 0.45 + 0.55 * wxRamp; SPL.amt.value = wxRamp; PU.mid.value.set(camLook.x, 15, camLook.z);
  mOff.x += vx * 0.42 * h; mOff.z += vx * W[1] * 0.2 * h; MU.off.value.copy(mOff); if (L.mist) MU.op.value = L.mOp * (blow ? 0.7 + GUST.v * 0.75 : 1);
  if (L.wet) WU.k.value = 0.3 + 0.7 * wxRamp; if (blow) { const F = WXL[w].fog; scene.fog.far = F[1] * (1 - 0.3 * GUST.v); scene.fog.near = F[0] * (1 - 0.3 * GUST.v); }
  if (state === 'playing') for (const p of players) { if (!p.alive) continue; p.wet = isWet(); if (blow && netRole !== 'client') { const f = GUST.v * (w === 'sandstorm' ? 0.0026 : 0.0018) * dt; p.kx += f; p.kz += f * 0.25; } }
};
// ---------- lightning ----------
const BOLT = { every: [300, 760], hit: 0.09, warn: 62, r: 7.5, min: 9, max: 66, stun: [18, 78] }, bolts = { t: 400, warn: null, live: [], glow: 0, flash: null };
const boltMat = (k, o, vc = true) => { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }); m.color.setRGB(2.6 * k, 3.4 * k, 5.5 * k); m.vertexColors = vc; return m; };
// a jagged path from the cloud to the ground that forks on the way down; the same seed gives every player the same bolt
function boltGeo(x, z, h, w, seed, soft, forks = 6) {
  const r = mkRng(seed), P = [], K = [], seg = (a, b, wa, wb) => { const d = b.clone().sub(a).normalize(); for (const s of [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)]) { const n = s.addScaledVector(d, -s.dot(d)).normalize(), put = (e0, e1, k0, k1) => { const q = [[a, e0 * wa, k0], [a, e1 * wa, k1], [b, e1 * wb, k1], [b, e0 * wb, k0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [p, e, k] = q[i]; P.push(p.x + n.x * e, p.y + n.y * e, p.z + n.z * e); K.push(k, k, k); } }; if (soft) { put(-1, -0.4, 0, 0.18); put(-0.4, 0, 0.18, 1); put(0, 0.4, 1, 0.18); put(0.4, 1, 0.18, 0); } else put(-1, 1, 1, 1); } };
  const path = (a, b, amp, n) => { let L = [a, b]; for (let k = 0; k < n; k++) { const M = [L[0]]; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; M.push(p.clone().lerp(q, 0.4 + r() * 0.2).add(new THREE.Vector3((r() - 0.5) * amp, (r() - 0.5) * amp * 0.4, (r() - 0.5) * amp)), q); } L = M; amp *= 0.54; } return L; };
  const draw = (L, w0, w1) => { for (let i = 1; i < L.length; i++) seg(L[i - 1], L[i], lerp(w0, w1, (i - 1) / L.length), lerp(w0, w1, i / L.length)); }, main = path(new THREE.Vector3(x + (r() - 0.5) * h * 0.4, h, z + (r() - 0.5) * h * 0.25), new THREE.Vector3(x, 0.05, z), h * 0.2, 6); draw(main, w * 1.1, w * 0.8);
  for (let k = 0; k < forks; k++) { const i = 6 + Math.floor(r() * 40), a = main[i], l = h * (0.12 + r() * 0.2), an = r() * 6.28; draw(path(a, new THREE.Vector3(a.x + Math.cos(an) * l * 0.8, Math.max(0.4, a.y - l), a.z + Math.sin(an) * l * 0.8), l * 0.28, 4), w * 0.5, w * 0.08); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
function boltShow(x, z, h, w, seed, life) { const g = new THREE.Group(), a = new THREE.Mesh(boltGeo(x, z, h, w, seed), boltMat(1.6, 1)), b = new THREE.Mesh(boltGeo(x, z, h, w * 9, seed, true), boltMat(0.34, 0.6)); for (const m of [a, b]) { m.frustumCulled = false; m.renderOrder = 960; g.add(m); } scene.add(g); bolts.live.push({ g, a, b, t: 0, life }); }
const calmFx = () => document.body.classList.contains('calm');
function skyFlash(k, dir) { bolts.flash = { t: 0, k }; if (dir) skyDome.material.uniforms.boltDir.value.copy(dir).normalize(); }
// electricity crawling over the ground and over anyone who was caught
const arcG = new THREE.BufferGeometry(), arcMax = 2400, arcP = new Float32Array(arcMax * 9); arcG.setAttribute('position', new THREE.BufferAttribute(arcP, 3)); const arcM = new THREE.Mesh(arcG, boltMat(1.1, 0.95, false)); arcM.frustumCulled = false; arcM.visible = false; arcM.renderOrder = 955; scene.add(arcM); let arcT = 0;
const ringM = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); ringM.visible = false; ringM.renderOrder = 15; ringM.position.y = 0.09; scene.add(ringM); let ringT = 0;
function arcs(dt) {
  const src = []; if (bolts.warn) { const u = 1 - clamp(bolts.warn.t / BOLT.warn, 0, 1); src.push([bolts.warn.x, 0.12, bolts.warn.z, 0.8 + u * 2.4, 3 + Math.round(u * 7), 0]); } for (const p of players) if (p.zapT > 0 && p.model) src.push([p.model.group.position.x, 1.3, p.model.group.position.z, 1.05 * (p.sizeMul || 1), 6, 1]);
  arcM.visible = src.length > 0; if (!src.length) return; arcT -= dt; if (arcT > 0) return; arcT = 2.6; let n = 0; const tri = (...v) => { if (n < arcMax) { arcP.set(v, n * 9); n++; } };
  for (const [x, y, z, R, c, body] of src) for (let i = 0; i < c; i++) { let a = rand(0, 6.28), e = rand(-0.9, 0.9), px, py, pz; const da = rand(-0.5, 0.5), N = body ? 7 : 6; for (let k = 0; k <= N; k++) { const u = k / N, r = body ? R * (0.72 + rand(-0.06, 0.12)) : R * u, qx = x + Math.cos(a) * r, qy = body ? y + e * 1.3 : y + rand(0, 0.16), qz = z + Math.sin(a) * r; if (k) { const w = body ? 0.022 : 0.028; tri(px, py - w, pz, qx, qy - w, qz, qx, qy + w, qz); tri(px, py - w, pz, qx, qy + w, qz, px, py + w, pz); tri(px - w, py, pz - w, qx - w, qy, qz - w, qx + w, qy, qz + w); tri(px - w, py, pz - w, qx + w, qy, qz + w, px + w, py, pz + w); } px = qx; py = qy; pz = qz; a += body ? da + rand(-0.35, 0.35) : rand(-0.45, 0.45); e = clamp(e + rand(-0.35, 0.35), -1, 1); } }
  arcG.setDrawRange(0, n * 3); arcG.attributes.position.needsUpdate = true;
}
Object.assign(VERBS, { bolt: 'was struck by lightning' });
// the three things that can happen, on the host and on everybody else's screen alike
function boltFx(e) {
  if (netRole === 'host') netEvents.push(e); const [k, a, b, seed, ids] = e;
  if (k === 'lb') { const d = b, x = Math.cos(a) * d, z = Math.sin(a) * d; skyFlash(clamp(1.25 - d / 260, 0.35, 0.9), new THREE.Vector3(x, 60, z)); if (d < 200) boltShow(x, z, 112, 0.42, seed, 24); wplay('thunder', clamp(1.15 - d / 330, 0.45, 0.95), rand(0.85, 1.1), 1, 0.25 + d / 130); }
  else if (k === 'lw') { bolts.warn = { x: a, z: b, t: BOLT.warn }; soundAt(a, b, () => wplay('crackle', 1)); }
  else if (k === 'ls') { bolts.warn = null; boltShow(a, b, 70, 0.17, seed, 30); skyFlash(1.15, new THREE.Vector3(a, 40, b - 30)); lightFlash(a, 3, b, 0xbfe0ff, 260); soundAt(a, b, () => wplay('strike', 1)); wplay('thunder', 1, 1.05, 1, 0.12); addShake(0.75); addDecal(a, b, 2.4, scorchMat); addDecal(a, b, 1.2, scorchMat); ringT = 1; ringM.position.set(a, 0.09, b);
    sparks(a, 0.4, b, 0xcfeaff, 26, 0.34); sparks(a, 0.3, b, 0xffd27a, 14, 0.26); addSprite({ x: a, y: 0.8, z: b, color: 0xdff0ff, size: 7, life: 9, add: true, opacity: 0.9 }); for (let i = 0; i < 12; i++) addSprite({ x: a + rand(-0.8, 0.8), y: rand(0.2, 0.8), z: b + rand(-0.8, 0.8), vx: rand(-0.035, 0.035), vy: rand(0.02, 0.06), vz: rand(-0.035, 0.035), color: 0x8c8a88, size: rand(0.7, 1.3), grow: 0.018, life: rand(50, 95), opacity: 0.5 });
    const got = players.filter(p => ids & 1 << p.id); for (const p of got) { p.zapT = 58; for (let i = 0; i < 4; i++) addSprite({ x: p.x + rand(-0.4, 0.4), y: rand(1.4, 2.6), z: p.z + rand(-0.4, 0.4), vy: 0.035, vx: 0, vz: 0, color: 0x6d6a68, size: 0.45, grow: 0.012, life: rand(60, 100), opacity: 0.5 }); } if (got.length) killFeed(`⚡ ${got.map(p => `<b style="color:${ringHex(p)}">${esc(p.name)}</b>`).join(', ')} got zapped!`); }
}
{ const b = clientEvent; clientEvent = function (e) { if (Array.isArray(e) && ['lb', 'lw', 'ls'].includes(e[0])) { const f = i => Number.isFinite(+e[i]) ? +e[i] : 0; if (e[0] === 'lb') boltFx(['lb', f(1), clamp(f(2), 60, 400), f(3) | 0]); else boltFx([e[0], clamp(f(1), -HALF, HALF), clamp(f(2), -HALF, HALF), f(3) | 0, f(4) & 255]); return; } return b(e); }; }
function strike(x, z) {
  let ids = 0; for (const p of players) { if (!p.alive || p.invuln > 0) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > BOLT.r) continue; const k = 1 - d / BOLT.r, safe = p.shield > 0; if (!safe) ids |= 1 << p.id; damage(p, Math.round(BOLT.min + (BOLT.max - BOLT.min) * k * k), null, dx || 0.1, dz, 'bolt'); if (p.alive && !safe) { p.stunT = Math.max(p.stunT || 0, lerp(BOLT.stun[0], BOLT.stun[1], k)); p.slowT = Math.max(p.slowT || 0, 70); } }
  for (const n of npcs.slice()) if (n.alive) { const d = Math.hypot(n.x - x, n.z - z); if (d < BOLT.r) { n.stunT = Math.max(n.stunT || 0, 70); hitNpc(n, Math.round(70 * (1 - d / BOLT.r)) + 8, null, n.x - x, n.z - z); } }
  for (const o of obstacles) if (o.active && o.maxHp && Math.hypot(o.x - x, o.z - z) < 1.6 + Math.max(o.hx, o.hz)) hitCover(o, 60, o.x, o.z); boltFx(['ls', r1(x), r1(z), Math.floor(dice() * 1e6), ids]);
}
function boltTick(dt, t) {
  if (weather === 'storm' && state === 'playing' && !paused) {
    if (bolts.warn) { bolts.warn.t -= dt; if (netRole !== 'client' && bolts.warn.t <= 0) { const { x, z } = bolts.warn; bolts.warn = null; strike(x, z); } else if (bolts.warn && bolts.warn.t < -60) bolts.warn = null; }
    else if (netRole !== 'client') { bolts.t -= dt; if (bolts.t <= 0) { bolts.t = rand(...BOLT.every); if (dice() < BOLT.hit) { const L = HALF - 2; boltFx(['lw', r1(rand(-L, L)), r1(rand(-L, L))]); } else boltFx(['lb', r2(rand(0, 6.28)), Math.round(rand(110, 300)), Math.floor(dice() * 1e6)]); } }
  } else if (state !== 'playing') bolts.warn = null;
  for (let i = bolts.live.length - 1; i >= 0; i--) { const B = bolts.live[i]; B.t += dt; const u = B.t / B.life, f = calmFx() ? 0.45 * (1 - u) : (B.t < 4 ? 1 : B.t < 8 ? 0.25 : B.t < 12 ? 0.95 : 1 - u) * (1 - u * 0.4); B.a.material.opacity = Math.max(0, f); B.b.material.opacity = Math.max(0, f * 0.5); if (u >= 1) { scene.remove(B.g); for (const m of [B.a, B.b]) { m.geometry.dispose(); m.material.dispose(); } bolts.live.splice(i, 1); } }
  const F = bolts.flash; if (F) { F.t += dt; const f = calmFx() ? 0.16 * F.k * Math.exp(-F.t / 16) : F.k * (Math.exp(-F.t / 2.6) + (F.t > 8 ? 0.8 * Math.exp(-(F.t - 8) / 5) : 0)); bolts.glow = f; if (F.t > 45) { bolts.flash = null; bolts.glow = 0; } const n = 1 / (0.55 + LB.hemi); hemi.intensity = LB.hemi * (1 + bolts.glow * 1.6) + bolts.glow * 2.2 * n; fillLight.intensity = LB.fill + bolts.glow * 1.8; skyDome.material.uniforms.bolt.value = bolts.glow; }
  const Q = bolts.warn; ringM.visible = ringT > 0 || !!Q; if (Q && ringT <= 0) { const u = 1 - clamp(Q.t / BOLT.warn, 0, 1); ringM.position.set(Q.x, 0.09, Q.z); ringM.scale.setScalar(3.4 - 1.6 * u); ringM.material.opacity = (0.35 + 0.6 * u) * (0.7 + 0.3 * Math.sin(t * 0.05)); if (dice() < 0.35 * dt) addSprite({ x: Q.x + rand(-1, 1) * 2 * u, y: rand(0.1, 0.5), z: Q.z + rand(-1, 1) * 2 * u, vx: 0, vz: 0, vy: rand(0.03, 0.09), color: 0xa8dcff, size: rand(0.18, 0.4), life: 16, add: true, opacity: 0.9 }); }
  if (ringT > 0) { ringT = Math.max(0, ringT - dt / 26); const u = 1 - ringT; ringM.scale.setScalar(0.6 + ease(u) * (BOLT.r - 0.6)); ringM.material.opacity = ringT * 0.9; }
  arcs(dt);
}
onFrame(function (dt, t) { if (netRole === 'client') for (const p of players) if (p.zapT > 0) p.zapT = Math.max(0, p.zapT - dt); });
// a dog with a few thousand volts in it goes rigid, rattles and flickers
{ const b = animateDog; animateDog = function (p, dt) { b(p, dt); const m = p.model; if (!m || !(p.zapT > 0)) return; const k = Math.min(1, p.zapT / 20), G = m.group; G.rotation.z += (Math.random() - 0.5) * 0.2 * k; G.rotation.x += (Math.random() - 0.5) * 0.14 * k; G.position.y += Math.random() * 0.09 * k; if (m.parts.ears) m.parts.ears.forEach(e => { e.rotation.x -= 0.5 * k; }); m.parts.tail.rotation.x -= 0.7 * k; if (!calmFx() && Math.random() < 0.4) p.flash = Math.max(p.flash || 0, 0.55 * k); }; }
{ const b = moodOf; moodOf = function (p, m2, dt, t) { const w = b(p, m2, dt, t); if (p.zapT > 6 && p.alive) { w.lid = 0; w.jaw = 0.55; w.grin = -1; w.low = 0.7; w.up = 0.7; w.ear = 1; w.lx = w.ly = 0; } return w; }; }
// ---------- the clever dogs run from the crackling, and nobody sees far in the murk ----------
{ const b = hazardPush; hazardPush = function (p) { const B = bolts.warn; if (B && weather === 'storm') { const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz); if (d < 5.5 && (p.id * 5 + 2) % 4) return d > 0.05 ? [dx / d, dz / d] : [1, 0]; } return b(p); }; }
const SEE = { fog: 17, sandstorm: 19, blizzard: 20 };
{ const b = botInput; botInput = function (p, dt) { const o = b(p, dt), R = SEE[weather]; if (R && !practice && o.shoot) { const e = p.aiTarget; if (e && Math.hypot(e.x - p.x, e.z - p.z) > R * (1 - 0.2 * GUST.v)) o.shoot = false; } return o; }; }
// ---------- sound: what the wind and rain do to the background, and the new noises ----------
const WX_AMB = { rain: [1900, 0.12, 0.5], storm: [1500, 0.17, 0.4], sandstorm: [760, 0.13, 0.9], blizzard: [560, 0.15, 1.3], fog: [300, 0.03, 0.7] };
Object.assign(WREC, {
  strike: [1.5, 0.95, 2, l => { l.nz(0, 0.05, 7000, 2500, 1.3, { k: 40, drive: 2 }); l.nz(0.012, 0.35, 3800, 500, 1.1, { type: 'lp', k: 13, drive: 2.4 }); for (let i = 0; i < 9; i++) l.kn(0.01 + l.r() * 0.22, [[1500 + l.r() * 4200, 0.006, 0.8], [900 + l.r() * 900, 0.01, 0.4]], 0.8); l.sw(0, 0.7, 120, 26, 1.3, { k: 6, drive: 2 }); l.nz(0.1, 1.3, 420, 70, 0.9, { type: 'lp', a: 0.04, k: 3.4, am: [6, 0.5] }); }],
  crackle: [1.15, 0.4, 2, l => { for (let i = 0; i < 34; i++) { const u = Math.sqrt(l.r()); l.kn(u * 1.05, [[2600 + l.r() * 4600, 0.004, 0.7], [1300 + l.r() * 1500, 0.005, 0.4]], 0.2 + u * 0.7); } l.sw(0, 1.1, 90, 190, 0.35, { shape: 1, a: 0.8, k: 0.5, vib: [50, 0.05] }); l.nz(0, 1.1, 5200, 7600, 0.25, { a: 0.9, k: 0.4, am: [47, 0.8] }); }],
  gust: [3.0, 0.34, 2, l => { l.nz(0, 2.9, 260, 720 * l.j(0.2), 1, { q: 1.5, a: 1.1, k: 1.3, am: [1.3, 0.35] }); l.nz(0.2, 2.5, 700, 1500, 0.4, { q: 3, a: 1.0, k: 1.5, am: [2.1, 0.4] }); }],
}); wtodo.push(['strike', 0], ['strike', 1], ['crackle', 0], ['crackle', 1], ['gust', 0], ['gust', 1]);
// ---------- the two menus in Match settings ----------
{ const t = $('msTime'), w = $('msWx'), show = () => { t.value = TODS.includes(cfg.time) ? cfg.time : 'random'; w.value = cfg.wx === 'clear' || WX_ALL.includes(cfg.wx) ? cfg.wx : 'random'; }; show(); { const b = renderMatchSettings; renderMatchSettings = function () { b(); show(); }; }
  const go = () => { cfg.time = t.value; cfg.wx = w.value; store('cfg', cfg); if (state === 'menu' && netRole !== 'client') { setTime(todPick()); const f = cfg.wx === 'random' ? null : wxFit(themeKey, cfg.wx); applyWeather(f || null); } }; t.addEventListener('change', go); w.addEventListener('change', go); }
if (themeKey && arenaGroup) { TODX.tables(themeKey); todLamps(themeKey); todFind(arenaGroup); setTime(tod); }




// =====================================================================
