// 41. GRAPHICS OVERHAUL
//     real sky light and reflections, contact shadows, smooth edges, drifting cloud shade, colour grading, living grass and sea
// =====================================================================
// sun, hemi, fill: light strengths; at: where the sun stands; env: how strongly the sky lights things (0 = studio light for indoor halls)
// fog: start and end; ao: contact shadows; cloud: drifting shade; sat/con: colour and contrast; lo/hi: tint of the shadows and highlights
const LOOK = {
  park:    { sun: 4.2, hemi: 0.6,  fill: 0.25, at: [24, 30, 15],  env: 0.95, fog: [70, 230], ao: 0.95, cloud: 0.3,  sat: 1.0, con: 1.06, lo: [0.98, 1.0, 1.04],  hi: [1.05, 1.01, 0.95] },
  yard:    { sun: 4.1, hemi: 0.6,  fill: 0.25, at: [26, 28, 12],  env: 0.9,  fog: [70, 230], ao: 0.95, cloud: 0.22, sat: 1.02, con: 1.06, lo: [0.98, 1.0, 1.04],  hi: [1.05, 1.01, 0.94] },
  snow:    { sun: 2.7, hemi: 0.42, fill: 0.12, at: [28, 19, 18],  env: 0.55, fog: [60, 200], ao: 1.0,  cloud: 0.16, sat: 1.12, con: 1.14, lo: [0.9, 0.98, 1.1], hi: [1.05, 1.0, 0.94] },
  beach:   { sun: 3.9, hemi: 0.5,  fill: 0.2,  at: [26, 30, 12],  env: 0.72, fog: [90, 330], ao: 0.95, cloud: 0.12, sat: 1.05, con: 1.06, lo: [0.99, 1.0, 1.03],  hi: [1.05, 1.01, 0.95] },
  night:   { sun: 2.3, hemi: 1.15, fill: 0.45,  at: [-20, 28, -20], env: 0,   fog: [55, 190], ao: 1.0,  cloud: 0,    sat: 1.1,  con: 1.08, lo: [0.86, 0.96, 1.2],  hi: [1.1, 1.02, 0.86] },
  vet:     { sun: 2.7, hemi: 0.55, fill: 0.25, at: [22, 30, 15],  env: 0,    fog: [80, 260], ao: 1.0,  cloud: 0,    sat: 1.05, con: 1.1,  lo: [0.95, 1.0, 1.07],  hi: [1.03, 1.01, 0.96] },
  kitchen: { sun: 2.8, hemi: 0.5,  fill: 0.22, at: [22, 28, 18],  env: 0,    fog: [80, 260], ao: 1.0,  cloud: 0,    sat: 1.05, con: 1.1,  lo: [0.96, 0.99, 1.06], hi: [1.06, 1.01, 0.92] },
  show:    { sun: 2.6, hemi: 0.7,  fill: 0.3,  at: [14, 34, 18],  env: 0,    fog: [70, 230], ao: 0.95, cloud: 0,    sat: 1.06, con: 1.08, lo: [0.94, 0.95, 1.14], hi: [1.06, 1.01, 0.92] },
  rooftop: { sun: 6.2, hemi: 1.25, fill: 0.9, at: [-28, 21, -24], env: 1.5, fog: [70, 260], ao: 1.0,  cloud: 0.12, sat: 1.02, con: 1.05, lo: [0.96, 0.96, 1.12],   hi: [1.06, 1.0, 0.92] },
};
for (const k in LOOK) { THEMES[k].sunI = LOOK[k].sun; THEMES[k].hemiI = LOOK[k].hemi; SKIES[k].sun = LOOK[k].at; }
SKIES.snow.top = 0x5f9bd6; SKIES.snow.hor = 0xe3eefa; SKIES.snow.clouds = 0.45;
SKIES.beach.bot = 0xe6d2a8; THEMES.beach.hemiSky = 0xfff6e6; THEMES.rooftop.hemiSky = 0xe8c6c8; THEMES.rooftop.hemiGround = 0x6a5a66;
// spilled oil: an uneven slick with a rainbow sheen instead of a black disc; puddles get the same natural outline
const blobShape = (r, seed) => { const s = new THREE.Shape(), n = 22; for (let i = 0; i <= n; i++) { const a = (i % n) / n * 6.283, d = r * (0.8 + 0.16 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 3 + seed * 2.3) + 0.05 * Math.sin(a * 5 + seed * 4)); i ? s.lineTo(Math.cos(a) * d, Math.sin(a) * d) : s.moveTo(Math.cos(a) * d, Math.sin(a) * d); } return new THREE.ShapeGeometry(s); };
const blobMat = {};
const blob = (kind, r) => { const m = mk(blobShape(r, rand(0, 20)), blobMat[kind] || (blobMat[kind] = kind === 'oil' ? new THREE.MeshPhysicalMaterial({ color: 0x0b0c10, roughness: 0.34, metalness: 0.2, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520], transparent: true, opacity: 0.62, depthWrite: false }) : new THREE.MeshStandardMaterial({ color: 0x5d7f8c, roughness: 0.34, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false })), 0, 0.02, 0, null, false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };
DECOR.oil = () => blob('oil', rand(0.6, 1.2)); DECOR.puddle = () => blob('puddle', rand(0.8, 1.4));
THEMES.snow.hemiSky = 0xcfe2ff; THEMES.snow.sun = 0xffeed6;
const GFX = { ao: true, samples: touchMode ? 2 : 4, on: true };
const windU = { value: 0 };                             // one shared clock for grass, leaves, sea and cloud shade

// ---------- the picture: scene -> contact shadows -> cloud shade and colour grade -> glow -> screen ----------
const lookU = {
  dbg: { value: 0 }, tC: { value: null }, tD: { value: null }, tAO: { value: null }, pi: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, apx: { value: new THREE.Vector2() }, aoK: { value: 1 }, fog: { value: new THREE.Vector2(70, 230) },
  cloud: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, lo: { value: new THREE.Vector3(1, 1, 1) }, hi: { value: new THREE.Vector3(1, 1, 1) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, haze: { value: 0 }, time: windU,
};
const fsVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const aoMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: fsVert,
  uniforms: { tD: lookU.tD, pi: lookU.pi, asp: { value: 1 }, p11: { value: 1 }, px: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D tD; uniform mat4 pi; uniform float asp, p11; uniform vec2 px; varying vec2 vUv;
    vec3 vp(vec2 u){ u = (floor(u / px) + 0.5) * px; float d = texture2D(tD, u).x; vec4 p = pi * vec4(vec3(u, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main(){
      vec2 uv0 = vUv - 0.5 * px; if (texture2D(tD, uv0).x >= 0.99999) { gl_FragColor = vec4(1.0, 1e4, 0.0, 1.0); return; }
      vec3 P = vp(uv0), l = vp(uv0 - vec2(px.x, 0.0)), r = vp(uv0 + vec2(px.x, 0.0)), b = vp(uv0 - vec2(0.0, px.y)), t = vp(uv0 + vec2(0.0, px.y));
      vec3 dx = abs(r.z - P.z) < abs(P.z - l.z) ? r - P : P - l, dy = abs(t.z - P.z) < abs(P.z - b.z) ? t - P : P - b;
      vec3 N = normalize(cross(dx, dy)); float dist = -P.z, sum = 0.0;
      vec2 g = mod(floor(gl_FragCoord.xy), 4.0); float rot = (g.x * 4.0 + g.y) * 0.3927 + mod(g.x + g.y, 2.0) * 3.14159;
      const float R = 1.5; float rad = min(R * p11 * 0.5 / dist, 0.16);
      for (int i = 0; i < 14; i++) { float k = (float(i) + 0.5) / 14.0, a = float(i) * 2.39996 + rot, rr = rad * mix(k, sqrt(k), 0.4);
        vec3 v = vp(uv0 + vec2(cos(a) / asp, sin(a)) * rr) - P; float vv = dot(v, v), f = max(1.0 - vv / (R * R), 0.0);
        float len = sqrt(vv) + 0.0001; sum += f * f * max(dot(v, N) / len - 0.14 - 0.02 / len, 0.0) * 1.16; }
      gl_FragColor = vec4(clamp(1.0 - sum * 4.6 / 14.0, 0.0, 1.0), dist, 0.0, 1.0);
    }` });
const lookMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: fsVert, uniforms: lookU,
  fragmentShader: `uniform sampler2D tC, tD, tAO; uniform mat4 pi, cw; uniform vec2 apx, fog; uniform float dbg, aoK, cloud, sat, con, haze, time; uniform vec3 lo, hi, sunDir, sunCol; varying vec2 vUv;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec3 c = max(texture2D(tC, vUv).rgb, 0.0); float d = texture2D(tD, vUv).x; vec4 q = pi * vec4(vec3(vUv, d) * 2.0 - 1.0, 1.0); vec3 V = q.xyz / q.w; float dist = -V.z, far = smoothstep(fog.x, fog.y, dist);
      vec3 W = (cw * vec4(V, 1.0)).xyz, eye = cw[3].xyz, dir = normalize(W - eye);
      if (d < 0.99999) {
        if (aoK > 0.0) { float s = 0.0, w = 0.0; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec2 a = texture2D(tAO, vUv + (vec2(float(x), float(y)) - 1.5) * apx).rg; float k = max(0.0, 1.0 - abs(a.g - dist) * 1.6) + 0.0001; s += a.r * k; w += k; }
          float ao = mix(1.0, s / w, aoK * (1.0 - far)); c *= mix(vec3(ao), vec3(1.0), (1.0 - ao) * vec3(0.22, 0.14, 0.2)); }
        if (cloud > 0.0) { vec2 u = (W.xz + W.y * sunDir.xz / max(sunDir.y, 0.2) * -1.0) * 0.034 + vec2(time * 0.018, time * 0.007); float m = n2(u) * 0.65 + n2(u * 2.3 + 5.0) * 0.35; c *= 1.0 - cloud * smoothstep(0.48, 0.72, m) * (1.0 - far); }
        c += sunCol * haze * far * pow(max(dot(dir, sunDir), 0.0), 6.0);
      }
      float L = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(L), c, sat), 0.0);
      c *= mix(lo, hi, smoothstep(0.02, 0.75, L));
      c = pow(c / 0.32, vec3(con)) * 0.32;
      vec2 e = vUv - 0.5; c *= 1.0 - dot(e, e) * 0.34;
      gl_FragColor = vec4(dbg > 0.5 ? vec3(texture2D(tAO, vUv).r) : c, 1.0);
    }` });
const sceneRT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: GFX.samples }); sceneRT.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType);
const aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
class LookPass extends Pass {
  constructor() { super(); this.quad = new FullScreenQuad(lookMat); this.needsSwap = true; }
  setSize(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); sceneRT.setSize(w, h); const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2); aoRT.setSize(aw, ah); aoMat.uniforms.px.value.set(1 / w, 1 / h); lookU.apx.value.set(1 / aw, 1 / ah); }
  render(r, writeBuffer) {
    if (sceneRT.samples !== GFX.samples) { sceneRT.samples = GFX.samples; sceneRT.dispose(); }
    r.setRenderTarget(sceneRT); r.render(scene, camera);
    lookU.tC.value = sceneRT.texture; lookU.tD.value = sceneRT.depthTexture; lookU.pi.value.copy(camera.projectionMatrixInverse); lookU.cw.value.copy(camera.matrixWorld);
    if (scene.fog) lookU.fog.value.set(scene.fog.near, scene.fog.far);
    if (GFX.ao && lookU.aoK.value > 0) { aoMat.uniforms.asp.value = camera.aspect; aoMat.uniforms.p11.value = camera.projectionMatrix.elements[5]; this.quad.material = aoMat; r.setRenderTarget(aoRT); this.quad.render(r); lookU.tAO.value = aoRT.texture; }
    const k = lookU.aoK.value; if (!GFX.ao) lookU.aoK.value = 0; this.quad.material = lookMat; r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(r); lookU.aoK.value = k;
  }
}
composer.passes[0] = new LookPass(); composer.setSize(innerWidth, innerHeight);
renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.radius = 2.2; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.045;

// ---------- every outdoor arena is lit by, and reflects, its own sky ----------
const envCache = {};
function skyEnv(key) {
  const g = LOOK[key].env; if (!g) return envTex; const id = key + tod + (weather || ''); if (envCache[id]) return envCache[id].texture;
  const m = skyDome.material.clone(), U = m.uniforms, S = skyDome.material.uniforms; for (const k in S) if (S[k].value && S[k].value.clone) U[k].value = S[k].value.clone(); else U[k].value = S[k].value;
  for (const k of ['top', 'hor', 'bot', 'cloudCol']) { const c = U[k].value, L = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(new THREE.Color(L, L, L), 0.5).multiplyScalar(g); } U.sunCol.value.multiplyScalar(0.6 * g); U.stars.value = 0; U.moonK.value = 0; U.bolt.value = 0; U.sunK.value *= 0.12; if (tod === 'night') for (const k of ['top', 'hor', 'bot', 'cloudCol']) U[k].value.set(SKIES[key][k]).multiplyScalar(1.7);
  { const c = U.overCol.value, L = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(new THREE.Color(L, L, L), 0.5).multiplyScalar(tod === 'night' ? 1.4 : g); }
  const s = new THREE.Scene(), b = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m); b.frustumCulled = false; s.add(b);
  const rt = pmrem.fromScene(s, 0.01); b.geometry.dispose(); m.dispose(); envCache[id] = rt; envLRU.push(id); if (envLRU.length > 4) { const o = envLRU.shift(); envCache[o].dispose(); delete envCache[o]; } return rt.texture;
}
{ const b = applySky; applySky = function (key) { b(key); const K = LOOK[key]; if (!K) return;
  scene.fog.near = K.fog[0]; scene.fog.far = K.fog[1]; fillLight.intensity = K.fill;
  const R = HALF * 1.45 + 2, C = sun.shadow.camera; C.left = C.bottom = -R; C.right = C.top = R; C.near = 1; C.far = 130; C.updateProjectionMatrix(); sun.position.multiplyScalar(60 / sun.position.length());
  lookU.aoK.value = K.ao; lookU.cloud.value = K.cloud; lookU.sat.value = K.sat; lookU.con.value = K.con; lookU.lo.value.set(...K.lo); lookU.hi.value.set(...K.hi); lookU.sunDir.value.set(...K.at).normalize(); lookU.sunCol.value.set(THEMES[key].sun); lookU.haze.value = K.env ? 0.35 : 0;
}; }

// ---------- leaves stir in the breeze ----------
function sway(mat, amt = 0.05) {
  if (!mat || mat.userData.sway) return mat; mat.userData.sway = 1; const old = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { if (old) old.call(mat, sh, r); sh.uniforms.windT = windU; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; float g = smoothstep(0.4, 2.5, wp.y); transformed.xz += vec2(sin(windT * 1.5 + wp.x * 0.7 + wp.y * 0.9), cos(windT * 1.2 + wp.z * 0.8)) * ${amt.toFixed(3)} * g; }`); };
  mat.customProgramCacheKey = () => 'sway' + amt; mat.needsUpdate = true; return mat;
}
{ const b = M.leaf; M.leaf = (...a) => sway(b(...a)); }

// ---------- proper grass: little clumps of curved blades that bend with the wind ----------
const clumpGeo = (() => {
  const v = [], c = [], n = [], r = mkRng(77);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r() * 0.8, d = 0.05 + r() * 0.13, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.2 + r() * 0.2, w = 0.028 + r() * 0.012, l = 0.06 + r() * 0.12, px = -Math.sin(a) * w, pz = Math.cos(a) * w, ox = Math.cos(a) * l, oz = Math.sin(a) * l;
    const A = [x - px, 0, z - pz], B = [x + px, 0, z + pz], C = [x - px * 0.7 + ox * 0.35, h * 0.6, z - pz * 0.7 + oz * 0.35], D = [x + px * 0.7 + ox * 0.35, h * 0.6, z + pz * 0.7 + oz * 0.35], T = [x + ox, h, z + oz];
    for (const [p, k] of [[A, 0.62], [B, 0.62], [C, 0.95], [B, 0.62], [D, 0.95], [C, 0.95], [C, 0.95], [D, 0.95], [T, 1.3]]) { v.push(...p); c.push(k, k, k); n.push(Math.cos(a) * 0.25, 0.97, Math.sin(a) * 0.25); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
})();
const clumpMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.6 });
clumpMat.onBeforeCompile = sh => { sh.uniforms.windT = windU; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 ip = instanceMatrix[3].xyz; float w = sin(windT * 1.7 + ip.x * 0.35 + ip.z * 0.22) * 0.6 + sin(windT * 3.1 + ip.x * 1.3) * 0.25 + 0.3; transformed.xz += vec2(0.8, 0.45) * w * position.y * position.y * 0.9; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };   // both sides of a blade catch the light the same way
const GRASS = { park: [6500, [0x4c9a3a, 0x5fae45, 0x3f8c33, 0x7cbf4e]], yard: [6500, [0x66b34c, 0x78c25a, 0x58a542, 0x93cf66]], beach: [420, [0x9aa65a, 0xb2b26a, 0x8a994c]], rooftop: [0, []] };
{ const b = buildArena; buildArena = function (key, layout) {
  const r = b(key, layout), G = GRASS[key], fl = arenaGroup.children.find(o => o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === ARENA && o.material.normalMap);
  if (fl) { const c = { beach: [1.12, 0.99, 0.86], snow: [0.87, 0.88, 0.91], rooftop: [1.15, 1.12, 1.12] }[key]; if (c) fl.material.color.setRGB(...c); }
  if (G) {
    arenaGroup.children.filter(o => o.isInstancedMesh && o.geometry.type === 'ConeGeometry').forEach(o => { arenaGroup.remove(o); o.dispose(); });   // the old spikes
    const n = Math.round(G[0] * AS * AS * (LITE() ? 0.25 : 1)); if (!n) return r;
    const im = new THREE.InstancedMesh(clumpGeo, clumpMat, n), d = new THREE.Object3D(), c = new THREE.Color(); im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; let i = 0;
    for (let t = 0; t < n * 8 && i < n; t++) {
      const x = rand(-HALF + 0.35, HALF - 0.35), z = rand(-HALF + 0.35, HALF - 0.35), rr = Math.hypot(x, z) / AS, edge = HALF - Math.max(Math.abs(x), Math.abs(z));
      if (key === 'park' && rr > 3.7 && rr < 5.4) continue;                        // the worn path stays bare
      if (key === 'beach' && edge > 2.2) continue;                                 // on the beach it only grows along the fence
      if (key !== 'beach' && Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.48) + Math.sin(x * 0.21 - z * 0.27) * 0.8 < rand(-1.5, 0.7)) continue;   // thick here, thin there
      if (isBlocked(x, z, 0.05) || decorAt.l.some(q => q[2] > 0.7 && Math.hypot(q[0] - x, q[1] - z) < q[2])) continue;
      const s = rand(0.75, 1.25) * (edge < 1.2 ? 1.35 : 1) * (key === 'beach' ? 1.7 : 1); d.position.set(x, 0, z); d.rotation.set(0, rand(0, 6.283), 0); d.scale.set(s, s * rand(0.8, 1.2), s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(pick(G[1])).multiplyScalar(rand(0.85, 1.15))); i++;
    }
    im.count = i; im.name = 'grass'; arenaGroup.add(im);
  }
  return r;
}; }

// ---------- a real sea: rolling swell, sky in the water, sun glitter, surf on the shallows ----------
const seaMat = new THREE.ShaderMaterial({ fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, top: { value: new THREE.Color(0x1a8fe8) }, hor: { value: new THREE.Color(0xb4f2ff) }, sunDir: { value: new THREE.Vector3(0.6, 0.7, 0.3) }, lum: { value: 1 }, glit: { value: new THREE.Color(1, 0.94, 0.8) } }]),
  vertexShader: `#include <common>
    #include <fog_pars_vertex>
    uniform float time; varying vec3 vW; varying float vOff;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vOff = -position.z; float k = smoothstep(18.0, 60.0, vOff);
      w.y += k * (sin(w.x * 0.16 + time * 0.9) * 0.16 + sin(w.z * 0.3 + time * 1.3 + w.x * 0.05) * 0.24 + sin((w.x + w.z) * 0.09 - time * 0.6) * 0.2);
      vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `#include <common>
    #include <fog_pars_fragment>
    uniform float time, lum; uniform vec3 top, hor, sunDir, glit; varying vec3 vW; varying float vOff;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float hgt(vec2 p){ return n(p * 0.45 + vec2(time * 0.25, time * 0.4)) * 0.6 + n(p * 1.1 - vec2(time * 0.35, -time * 0.5)) * 0.28 + n(p * 2.7 + vec2(-time * 0.6, time * 0.7)) * 0.12; }
    void main(){
      vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; float e = 0.12 + dist * 0.004, a = hgt(p), amp = 0.85 / (1.0 + dist * 0.012);
      vec3 N = normalize(vec3((a - hgt(p + vec2(e, 0.0))) / e * amp, 1.0, (a - hgt(p + vec2(0.0, e))) / e * amp));
      float deep = smoothstep(0.0, 85.0, vOff); vec3 body = mix(vec3(0.10, 0.62, 0.60), vec3(0.012, 0.17, 0.34), pow(deep, 0.6)); body *= (0.8 + 0.4 * a) * lum;
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0); fr = min(fr, 0.62); vec3 R = reflect(-V, N); vec3 sky = mix(hor, top, pow(clamp(R.y, 0.0, 1.0), 0.55));
      vec3 c = mix(body, sky, fr); float s = max(dot(R, sunDir), 0.0); c += glit * (pow(s, 380.0) * 5.0 + pow(s, 40.0) * 0.16);
      float surf = smoothstep(13.0, 0.0, vOff), lace = smoothstep(0.52, 0.72, n(p * 1.6 + vec2(0.0, time * 0.5)) * 0.6 + n(p * 4.0 - time * 0.3) * 0.4); c = mix(c, vec3(0.95, 0.99, 1.0) * lum, lace * surf * 0.7);
      float cap = smoothstep(0.74, 0.86, a) * smoothstep(12.0, 40.0, vOff) * (1.0 - smoothstep(90.0, 220.0, dist)); c = mix(c, vec3(0.95) * lum, cap * 0.5);
      gl_FragColor = vec4(c, smoothstep(-0.2, 5.0, vOff) * 0.45 + smoothstep(3.0, 13.0, vOff) * 0.55);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`, transparent: true });

// ---------- one clock ----------
onFrame(function (dt, t) { windU.value = (t * 0.001) % 10000; seaMat.uniforms.time.value = windU.value; });
// ---------- automatic quality lets go of contact shadows before anything you'd notice more ----------
{ const b = autoQuality; autoQuality = function (now) { const s = perf.stage; b(now); if (perf.stage !== s && perf.stage >= 1 && GFX.ao) { GFX.ao = false; GFX.samples = 2; } }; }
{ const b = applyQuality; applyQuality = function () { perf.stage = 0; perf.noFur = 0; GFX.ao = true; GFX.samples = touchMode ? 2 : 4; b(); }; }


// =====================================================================
