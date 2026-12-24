// 49. THE VET ON PATROL, THE CONE OF SHAME'S NARROW VIEW, AND WET DOGS
// =====================================================================
// ---------- the vet paces up and down outside the wall, loads up with needles, then throws them in the air ----------
const VET = { load: 300, wind: 36, fly: 46, sp: 0.095, z1: 11, tall: 5.1 }, vetP = () => HALF + 2.9, vetLen = () => 2 * (VET.z1 + vetP()) + 2 * vetP();
// a horseshoe path: up the left side, across the far side and down the right (never behind the near wall, where you couldn't see him)
function vetAt(s) { const P = vetP(), a = VET.z1 + P, R = 2.2; const raw = q => { q = clamp(q, 0, vetLen()); return q < a ? [-P, VET.z1 - q] : q < a + 2 * P ? [-P + (q - a), -P] : [P, -P + (q - a - 2 * P)]; }; const [x0, z0] = raw(s - R), [x1, z1] = raw(s + R), [x, z] = raw(s); return [(x0 + x1 + x * 2) / 4, (z0 + z1 + z * 2) / 4]; }
function vetNearest(x, z) { let b = 0, d = 1e9; for (let s = 0; s < vetLen(); s += 1) { const v = vetAt(s), q = Math.hypot(v[0] - x, v[1] - z); if (q < d) { d = q; b = s; } } return b; }
{ const b = bevReset; bevReset = function () { b(); if (bev && bev.k === 'jab') { bev.s = rand(8, vetLen() - 8); bev.d = dice() < 0.5 ? 1 : -1; [bev.x, bev.z] = vetAt(bev.s); bev.y = 0; } }; }
function vetWalk(dt) {
  if (bev.s === undefined) { bev.s = vetNearest(bev.x, bev.z); bev.d = 1; }          // took over as host half way through
  if (bev.ph === 3) { bev.y = Math.atan2(-bev.x, -bev.z); return; }
  const v = VET.sp * (bev.ph === 0 && bev.t < VET.load ? 1.3 : 1); bev.s += v * bev.d * dt; let lo = 1, hi = vetLen() - 1;
  if (bev.ph !== 0 || bev.t < VET.load) { const side = VET.z1 + 13; if (bev.s < vetLen() / 2) hi = side; else lo = vetLen() - side; }     // the far wall is behind the score, so he loads up and throws from the left or right side
  if (bev.s > hi) bev.d = -1; else if (bev.s < lo) bev.d = 1;
  const [x, z] = vetAt(bev.s); bev.y = Math.atan2(x - bev.x, z - bev.z); bev.x = x; bev.z = z;
}
{ const b = bevStart; bevStart = function () { if (bev.k !== 'jab') return b(); bev.a = 1; bev.spr = jabTargets(); bev.ph = 3; bev.t = VET.wind + VET.fly; bev.rel = false; }; }
{ const b = bevUpdate; bevUpdate = function (dt) {
  if (!bev || bev.k !== 'jab' || state !== 'playing') return b(dt);
  const was = bev.t; vetWalk(dt);
  if (bev.ph === 0 && was >= VET.load && was - dt < VET.load) bevAnnounce('💉 The vet is loading up! Watch the edge!');
  if (bev.ph !== 3) return b(dt);
  bev.t -= dt; if (!bev.rel && bev.t <= VET.fly) { bev.rel = true; bev.spr = jabTargets(); }
  if (bev.t <= 0) { bev.ph = 1; bev.t = JAB.warn; bev.rel = false; bev.spr = jabTargets(); }     // they steer over the dogs while high up, then drop straight down on the crosses
}; }
function vetModel() {
  const g = new THREE.Group(), body = grp(g, 0, 0, 0), coat = stdM(0xf4f8fa, { roughness: 0.75 }), scrub = stdM(0x2fa99a, { roughness: 0.8 }), dk = stdM(0x23323a, { roughness: 0.6 }), skin = stdM(0xe8b48a, { roughness: 0.65 }), glove = stdM(0x5aa9e6, { roughness: 0.4 }), shoe = stdM(0xf0f0ee, { roughness: 0.6 }), hair = stdM(0x6b4630, { roughness: 0.9 }), steel = stdM(0xcfd8dc, { roughness: 0.25, metalness: 0.8 });
  const legs = [-1, 1].map(s => { const l = grp(g, s * 0.3, 2.0, 0); mk(capG(0.24, 1.25, 4, 12), scrub, 0, -0.85, 0, l); const f = mk(capG(0.2, 0.3, 4, 10), shoe, 0, -1.82, 0.14, l); f.rotation.x = Math.PI / 2; mk(boxG(0.42, 0.08, 0.74), stdM(0x3fb8d8), 0, -1.96, 0.13, l, false); return l; });
  // white coat: a flared skirt, a chest, lapels showing the scrubs, pockets and a green cross on the back
  mk(cachedGeo('vetcoat', () => new THREE.LatheGeometry([[0.66, 0], [0.68, 0.06], [0.6, 0.5], [0.52, 0.95], [0.58, 1.5], [0.6, 1.85], [0.46, 2.15], [0.2, 2.28]].map(v => new THREE.Vector2(...v)), 28).scale(1.12, 1, 0.82)), coat, 0, 1.45, 0, body);
  const v = mk(cachedGeo('vetv', () => { const s = new THREE.Shape(); s.moveTo(-0.24, 0.62); s.lineTo(0.24, 0.62); s.lineTo(0, -0.12); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); }), scrub, 0, 2.95, 0.42, body, false); v.rotation.x = -0.1;
  mk(boxG(0.025, 1.25, 0.03), stdM(0xc9d3d8), 0, 2.2, 0.5, body, false); for (const y of [2.05, 2.4, 2.7]) mk(sphG(0.035, 8), dk, 0.07, y, 0.5, body, false);
  for (const s of [-1, 1]) { const p = mk(boxG(0.3, 0.28, 0.05), coat, s * 0.34, 2.0, 0.44, body, false); p.rotation.y = s * 0.3; mk(boxG(0.32, 0.03, 0.06), stdM(0xc9d3d8), s * 0.34, 2.14, 0.45, body, false).rotation.y = s * 0.3; }
  const cr = stdM(0x2fa99a, { roughness: 0.6 }); mk(boxG(0.16, 0.56, 0.04), cr, 0, 2.75, -0.5, body, false); mk(boxG(0.56, 0.16, 0.04), cr, 0, 2.75, -0.5, body, false);
  const st = mk(cachedGeo('vetsteth', () => new THREE.TorusGeometry(0.33, 0.035, 8, 28, Math.PI * 1.35).rotateZ(-Math.PI * 1.175).rotateX(-1.15)), dk, 0, 3.5, 0.06, body, false); st.rotation.y = 0; mk(cylG(0.028, 0.028, 0.55, 8), dk, 0.22, 3.12, 0.47, body, false).rotation.x = -0.12; mk(cylG(0.09, 0.09, 0.05, 14), steel, 0.22, 2.84, 0.52, body, false).rotation.x = Math.PI / 2;
  // head: surgical cap with paw spots, round glasses, mask, tufts of hair
  const head = grp(body, 0, 4.2, 0.02, 0, 1.22); mk(cylG(0.17, 0.2, 0.3, 14), skin, 0, -0.5, 0, head); mk(sphG(0.5, 24), skin, 0, 0, 0, head).scale.set(0.95, 1.05, 0.98);
  for (const s of [-1, 1]) { mk(sphG(0.11, 10), skin, s * 0.49, -0.02, 0, head); mk(sphG(0.14, 10), hair, s * 0.42, 0.06, -0.16, head).scale.set(0.8, 1.3, 1); const e = mk(sphG(0.085, 12), stdM(0xffffff, { roughness: 0.3 }), s * 0.17, 0.1, 0.43, head, false); mk(sphG(0.045, 10), dk, s * 0.165, 0.1, 0.5, head, false); mk(cachedGeo('vetglass', () => new THREE.TorusGeometry(0.145, 0.022, 8, 24)), dk, s * 0.18, 0.1, 0.49, head, false); const br = mk(capG(0.03, 0.14, 4, 8), hair, s * 0.18, 0.3, 0.45, head, false); br.rotation.z = Math.PI / 2 + s * 0.25; }
  mk(boxG(0.08, 0.022, 0.02), dk, 0, 0.12, 0.51, head, false);
  mk(cachedGeo('vetmask', () => new THREE.SphereGeometry(0.53, 24, 12, 0.35, Math.PI - 0.7, 1.62, 0.85)), stdM(0x9fdcec, { roughness: 0.85, side: THREE.DoubleSide }), 0, 0, 0, head); for (const y of [-0.12, -0.2, -0.28]) { const t = mk(cachedGeo('vetpleat', () => new THREE.TorusGeometry(0.5, 0.012, 5, 18, 1.3).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + 1.3 / 2 - Math.PI)), stdM(0x7cc3d6), 0, y, 0.035, head, false); t.rotation.y = Math.PI; t.visible = false; }
  const capT = canvasTex('vetcap', 256, 128, (c, w, h) => { c.fillStyle = '#2fa99a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9fffb'; for (let i = 0; i < 12; i++) { const x = (i * 47 + 20) % w, y = 20 + (i % 3) * 38; c.beginPath(); c.ellipse(x, y + 5, 7, 6, 0, 0, 7); c.fill(); for (const d of [-8, -3, 3, 8]) { c.beginPath(); c.arc(x + d, y - 4 - (Math.abs(d) < 5 ? 3 : 0), 2.6, 0, 7); c.fill(); } } });
  mk(cachedGeo('vetcapg', () => new THREE.SphereGeometry(0.55, 24, 12, 0, 6.2832, 0, 1.3)), new THREE.MeshStandardMaterial({ map: capT, roughness: 0.85 }), 0, 0.12, -0.04, head).scale.set(1, 0.95, 1.03); mk(cachedGeo('vetcapr', () => new THREE.TorusGeometry(0.53, 0.05, 8, 28).rotateX(Math.PI / 2)), scrub, 0, 0.27, -0.04, head, false);
  const arms = [-1, 1].map(s => { const a = grp(body, s * 0.66, 3.28, 0); mk(sphG(0.21, 14), coat, 0, 0, 0, a); mk(capG(0.17, 0.62, 4, 12), coat, 0, -0.42, 0, a); const e = grp(a, 0, -0.84, 0); mk(capG(0.15, 0.5, 4, 12), coat, 0, -0.32, 0, e); mk(cylG(0.17, 0.17, 0.09, 14), glove, 0, -0.66, 0, e, false); mk(sphG(0.17, 12), glove, 0, -0.82, 0.02, e); for (const k of [-1, 0, 1]) mk(capG(0.045, 0.16, 3, 8), glove, k * 0.08, -1.0, 0.05, e, false); a.userData.e = e; return a; });
  // the armful: a fan of small syringes held against the chest
  const load = grp(body, 0, 2.55, 0.72); const N = [[-0.52, 0, 0.5], [-0.26, 0.1, 0.24], [0, 0, 0], [0.26, 0.1, -0.24], [0.52, 0, -0.5]]; N.forEach(([x, z, r]) => { const s = buildSyringe(); s.scale.setScalar(0.34); s.position.set(x * 0.9, 1.9 - Math.abs(x) * 0.5, z + 0.05); s.rotation.set(Math.PI + 0.18, 0, r); s.traverse(o => { if (o.isMesh) o.castShadow = false; }); load.add(s); });
  const sh = mk(new THREE.CircleGeometry(1, 24), basicM(0x1a2a30, { transparent: true, opacity: 0.28, depthWrite: false }), 0, 0.06, 0, g, false); sh.rotation.x = -Math.PI / 2;
  g.scale.setScalar(1.14); g.userData = { body, legs, arms, head, load }; return g;
}
let vetVis = null; const ease = u => u * u * (3 - 2 * u);
function vetRender(dt, t) {
  const on = bev && bev.k === 'jab' && themeKey === 'vet' && state !== 'menu';
  if (!on) { if (vetVis) vetVis.g.visible = false; return; }
  if (!vetVis || vetVis.g.parent !== scene) { vetVis = { g: vetModel(), x: bev.x, z: bev.z, a: bev.y || 0, ph: 0, spd: 0, load: 0, cr: 0 }; scene.add(vetVis.g); }
  const V = vetVis, U = V.g.userData; V.g.visible = true; const far = Math.hypot(V.x - bev.x, V.z - bev.z) > 6, k = far ? 1 : damp(0.3, dt), ox = V.x, oz = V.z; V.x += (bev.x - V.x) * k; V.z += (bev.z - V.z) * k; V.a += wrapAngle((bev.y || 0) - V.a) * damp(0.14, dt);
  const v = far || dt <= 0 ? 0 : Math.hypot(V.x - ox, V.z - oz) / dt; V.spd += (v - V.spd) * damp(0.2, dt); V.ph += V.spd * 1.55 * dt; const mv = clamp(V.spd / 0.08, 0, 1.2), S = Math.sin(V.ph), C = Math.cos(V.ph);
  // what is he up to? 0..1 for the arms: carrying, winding up, throwing
  const T = VET.wind + VET.fly, el = bev.ph === 3 ? T - bev.t : -1; if (Math.abs((V.el ?? -9) - el) > 5 || el < 0) V.el = el; else V.el = lerp(V.el + dt, el, 0.2); const w = V.el, thrown = w >= VET.wind;
  const has = bev.ph === 3 ? !thrown : bev.ph === 0 ? bev.t < VET.load : bev.a < 3 && (bev.ph === 2 || bev.t < 40); V.load += ((has ? 1 : 0) - V.load) * (thrown ? 1 : damp(0.12, dt)); if (has && !V.had && bev.ph === 0) soundAt(V.x, V.z, () => wplay('clink')); V.had = has;
  const wind = w >= 0 && !thrown ? ease(clamp(w / (VET.wind * 0.72), 0, 1)) : 0, up = thrown ? Math.min(1, (w - VET.wind) / 5) * (1 - ease(clamp((w - VET.wind - 22) / 20, 0, 1))) : w >= 0 ? 0 : 0, snap = w >= VET.wind * 0.72 && !thrown ? (w - VET.wind * 0.72) / (VET.wind * 0.28) : 0;
  V.cr += ((wind * (1 - snap) * 0.42 - up * 0.1) - V.cr) * damp(0.5, dt);
  V.g.position.set(V.x, 0, V.z); V.g.rotation.y = V.a; U.body.position.y = -V.cr + Math.abs(C) * 0.07 * mv; U.body.rotation.set(V.cr * 0.45 - up * 0.2 + 0.05 * mv, S * 0.07 * mv, S * 0.04 * mv);
  U.legs.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * S * 0.55 * mv; l.position.y = 2.0 - V.cr * 0.5; l.scale.y = 1 - V.cr * 0.25; });
  const L = V.load, free = 1 - L; U.arms.forEach((a, i) => { const s = i ? 1 : -1, sw = (i ? 1 : -1) * S * 0.6 * mv * free; const lift = Math.max(up, snap * 0.8); a.rotation.set(lerp(lerp(sw, -0.55, L), -2.85, lift) + wind * (1 - snap) * 0.35, 0, lerp(s * 0.1, s * 0.32, lift)); a.userData.e.rotation.set(lerp(lerp(-0.25, -1.25, L), -0.12, lift), 0, lerp(-s * 0.5 * L, 0, lift)); });
  U.head.rotation.set(-0.1 * up - V.cr * 0.2 - up * 0.35, bev.ph === 3 ? 0 : clamp(wrapAngle(Math.atan2(-V.x, -V.z) - V.a), -0.9, 0.9) * 0.75, 0);
  U.load.visible = L > 0.03; U.load.scale.setScalar(Math.max(0.01, L)); U.load.position.y = 2.55 - (1 - L) * 0.4 + snap * 1.3; U.load.children.forEach((s, i) => { s.position.y += ((1.9 - Math.abs(i - 2) * 0.12) + Math.sin(V.ph * 2 + i) * 0.03 * mv - s.position.y) * 0.3; });
  if (thrown && !V.thrown) { sfx.whoosh(); soundAt(V.x, V.z, () => wplay('fling')); for (let i = 0; i < 8; i++) addSprite({ x: V.x + rand(-0.6, 0.6), y: 4.6, z: V.z + rand(-0.6, 0.6), vx: rand(-0.05, 0.05), vy: rand(0.06, 0.16), vz: rand(-0.05, 0.05), grav: 0.005, color: 0xc9fff3, size: 0.3, life: 24, add: true, opacity: 0.7 }); } V.thrown = thrown;
}
// needles in flight from his hands, up and over the arena (the last stretch is the old drop onto the crosses)
const JAB_S = [0.95, 0.8, 0.95];
function jabFly(q, i, dt) {
  const V = vetVis, u = clamp(((V ? V.el : 0) - VET.wind) / VET.fly, 0, 1), s = bev.spr[i]; if (!V || V.el < VET.wind) { q.s.visible = false; q.fx = undefined; return; }
  const f = ease(u), a = i * 2.4, x0 = V.x + Math.cos(a) * 0.5, z0 = V.z + Math.sin(a) * 0.5; q.s.visible = true; q.s.position.set(lerp(x0, s[0], f), 5.2 + (19 - 5.2) * u + Math.sin(u * Math.PI) * 5.5 - 0.35, lerp(z0, s[1], f)); q.fx = q.s.position.x; q.fz = q.s.position.z;
  const g = 0.34 + 0.66 * ease(clamp(u * 1.4, 0, 1)); q.s.scale.set(JAB_S[0] * g, JAB_S[1] * g, JAB_S[2] * g); const spin = (1 - ease(u)) * Math.PI * (i % 2 ? 3 : 5); q.s.rotation.set(spin, i + u * 2, Math.sin(u * Math.PI) * 0.4 * (i % 2 ? 1 : -1));
  const lvl = 1.92; q.s.userData.fluid.scale.y = lvl; q.s.userData.fluid.position.y = 1.98 + lvl / 2; q.s.userData.pl.position.y = 2.08 + lvl;
}

// ---------- the Cone of Shame: you only see what is in front of you ----------
const SIGHT = { near: 3.5, far: 19, dark: 0.975, end: 110 }, sightU = { inv: { value: new THREE.Matrix4() }, cam: { value: new THREE.Vector3() }, d: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, n: { value: 0 }, k: { value: 0 }, t: { value: 0 }, eye: { value: 0 }, asp: { value: 1.6 } };
const sightM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: sightU, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  vertexShader: 'uniform mat4 inv; uniform vec3 cam; varying vec3 vD; varying vec2 vP; void main(){ vP = position.xy; vec4 a = inv * vec4(position.xy, 1.0, 1.0); vD = a.xyz / a.w - cam; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform vec3 cam; uniform vec4 d[4]; uniform int n; uniform float k, t, eye, asp; varying vec3 vD; varying vec2 vP;
  void main(){ float see = 0.0, rim = 0.0; vec3 v = vD; vec2 w = v.y < -1e-4 ? cam.xz + v.xz * ((1.0 - cam.y) / v.y) : vec2(1e4);
    for (int i = 0; i < 4; i++) { if (i >= n) break; vec2 q = w - d[i].xy; float r = length(q), c = dot(q / max(r, 1e-3), d[i].zw), open = (1.0 - k) * (1.0 - k) * 46.0;
      float nr = ${SIGHT.near.toFixed(1)} + open, a = 1.0 - smoothstep(nr * 0.82, nr * 1.22, r), ang = acos(clamp(c, -1.0, 1.0)), hw = 0.56 + (1.0 - k) * 2.6;
      float b = (1.0 - smoothstep(hw * 0.86, hw * 1.12, ang)) * (1.0 - smoothstep(${(SIGHT.far * 0.84).toFixed(1)} + open, ${SIGHT.far.toFixed(1)} + open, r)); float s = 1.0 - (1.0 - a) * (1.0 - b); see = max(see, s); }
    rim = smoothstep(0.0, 0.35, see) * (1.0 - smoothstep(0.35, 0.95, see));
    float al = (1.0 - see) * ${SIGHT.dark.toFixed(2)} * smoothstep(0.0, 0.45, k); vec3 col = mix(vec3(0.006, 0.02, 0.028), vec3(0.10, 0.34, 0.40), rim * 0.55);
    if (eye > 0.0) { vec2 p = vP * vec2(asp, 1.0); float r = length(p), R = 0.7 + (1.0 - k) * (1.0 - k) * 2.2, w = max(0.0, r - R), A = atan(p.x, p.y), px = 0.004, edge = smoothstep(R - 0.012, R + 0.004, r), rib = 0.5 + 0.5 * cos(A * 18.0), sheen = pow(0.5 + 0.5 * cos(A - 0.75), 6.0) + 0.5 * pow(0.5 + 0.5 * cos(A + 2.3), 10.0);
      vec3 wall = mix(vec3(0.055, 0.14, 0.175), vec3(0.008, 0.024, 0.032), smoothstep(0.0, 0.62, w)); wall *= 0.86 + 0.14 * rib; wall += vec3(0.30, 0.46, 0.52) * sheen * exp(-w * 5.0) * 0.28; float ring = smoothstep(0.0, 0.006, r - R + 0.012) * (1.0 - smoothstep(0.024, 0.034, r - R)); wall = mix(wall, vec3(0.16, 0.62, 0.80) * (0.75 + 0.5 * sheen), ring);
      float a2 = edge * mix(0.93, 0.992, smoothstep(0.0, 0.3, w)) * smoothstep(0.0, 0.3, k); a2 = max(a2, 0.42 * smoothstep(R - 0.16, R, r) * smoothstep(0.0, 0.3, k) * (1.0 - edge)); col = mix(col, edge > 0.0 ? wall : vec3(0.02, 0.06, 0.08), eye); al = mix(al, a2, eye); }
    gl_FragColor = vec4(col, al); }` }));
sightM.frustumCulled = false; sightM.renderOrder = 9990; sightM.visible = false; scene.add(sightM);
const sightInv = new THREE.Matrix4(); let sightK = 0, flashFx = () => {}; const sees = p => !(p.coneT > SIGHT.end);
function sightTick(dt) {
  // everybody sharing this screen has to be wearing one: a cone on player 1 must not blind player 2
  const all = netRole === 'client' ? [localDog()].filter(Boolean) : players.filter(p => localHuman(p)), me = all.filter(p => p.alive && p.model), on = (state === 'playing' || state === 'roundEnd') && !killcam && me.length > 0 && me.every(p => !sees(p));
  sightK = clamp(sightK + (on ? 0.055 : -0.03) * dt, 0, 1); if (!me.length) sightK = 0; sightM.visible = sightK > 0.001; if (sightM.parent !== scene) scene.add(sightM);
  document.body.classList.toggle('coned', on); if (!sightM.visible) return;
  sightU.eye.value = chaseOn() ? 1 : 0; sightU.asp.value = camera.aspect; sightU.k.value = ease(sightK); sightU.n.value = Math.min(4, me.length); me.slice(0, 4).forEach((p, i) => { const a = p.model.group.rotation.y; sightU.d.value[i].set(p.model.group.position.x, p.model.group.position.z, Math.sin(a), Math.cos(a)); });
}
sightM.onBeforeRender = (r, s, cam) => { cam.updateMatrixWorld(); sightU.inv.value.copy(cam.matrixWorld).multiply(sightInv.copy(cam.projectionMatrix).invert()); sightU.cam.value.setFromMatrixPosition(cam.matrixWorld); };
{ const st = document.createElement('style'); st.textContent = 'body.coned #edgeArrows { opacity: 0; } #edgeArrows { transition: opacity .25s; }'; document.head.appendChild(st); }
// computer players in a cone can't see far or behind them either
{ const b = botInput; botInput = function (p, dt) { const o = b(p, dt); if (!sees(p) && !practice) { const e = p.aiTarget; p.coneWob = (p.coneWob || rand(0, 6)) + 0.05 * dt; p.angle += Math.sin(p.coneWob) * 0.35; if (!e || Math.hypot(e.x - p.x, e.z - p.z) > 11 || Math.sin(p.coneWob * 0.5) > 0.2) o.shoot = false; } return o; }; }

// ---------- soaked: too long under the big sprinklers and you have to stop and shake it off ----------
const WET = { rate: 0.026, dry: 0.0014, shake: 72, grace: 330 };
function soak(p, a) { if (p.shakeT > 0 || p.dryT > 0 || p.invuln > 0 || !p.alive) return; p.soak = (p.soak || 0) + a * WET.rate; if (p.soak >= 1) { p.soak = 0; p.shakeT = WET.shake; p.dryT = WET.shake + WET.grace; if (p.reloadT <= 0 && p.charging) { p.charging = false; p.bombCharge = 0; p.bombDist = null; } } }
sfx.shakeOff = () => {};
{ const b = animateDog; animateDog = function (p, dt) {
  b(p, dt); const m = p.model; if (!m || !p.alive) return; const F = m._F || (m._F = {}), P = m.parts, G = m.group, h = Math.min(dt, 3), top = 2.5 * (p.sizeMul || 1);
  if ((p.soak > 0.45 || p.drip || isRain()) && !(p.shakeT > 0) && dice() < 0.22 * h && FX_SCALE() > 0) addSprite({ x: p.x + rand(-0.6, 0.6), y: rand(0.7, 1.9), z: p.z + rand(-0.5, 0.5), vx: 0, vy: 0, vz: 0, grav: 0.007, color: 0xcfefff, size: 0.13, life: 20, opacity: 0.9 });
  if (p.shakeT > 0 && !F.shk) { F.shk = 0.001; soundAt(p.x, p.z, () => sfx.shakeOff()); }
  if (F.shk > 0) { F.shk += h / WET.shake; if (F.shk >= 1) { F.shk = 0; F.poof = 1; if (p.shakeT > 0) F.shk = 0.999; } }
  if (F.shk > 0 && F.shk < 0.999) {
    const u = F.shk, e = Math.min(1, u * 7) * Math.min(1, (1 - u) * 4), w = u * WET.shake * 0.8;       // starts at the nose and ripples down to the tail, like a real dog
    P.head.rotation.z += e * 0.62 * Math.sin(w); P.head.rotation.y += e * 0.38 * Math.sin(w + 0.6); P.head.rotation.x += e * 0.22; G.rotation.y += e * 0.34 * Math.sin(w - 0.9); G.rotation.z += e * 0.12 * Math.sin(w - 1.3); G.rotation.x += e * 0.16; G.scale.y *= 1 - e * 0.07; G.scale.x *= 1 + e * 0.05; G.scale.z *= 1 + e * 0.05;
    if (P.ears) P.ears.forEach((r, i) => { r.rotation.z += e * 1.05 * Math.sin(w - 1.0); r.rotation.x += e * 0.45 * Math.sin(w - 1.6 + i); }); P.tail.rotation.y += e * 1.1 * Math.sin(w - 2.4); if (P.holder) { P.holder.rotation.z += e * 0.12 * Math.sin(w - 0.5); poseArms(m); }
    // water flies off in a pinwheel, in the direction the coat is swinging
    const n = Math.round(e * 6 * h * (LITE() ? 0.4 : 1)), dir = Math.sign(Math.cos(w - 0.6)) || 1; for (let i = 0; i < n; i++) { const a = dice() * 6.283, s = Math.sin(a), c = Math.cos(a), sp = rand(0.06, 0.17), y = rand(0.5, top); if (i % 3 === 0) sprayEmit(p.x + s * 0.7, y, p.z + c * 0.7, s * sp + c * dir * 0.07, rand(0.03, 0.12), c * sp - s * dir * 0.07); else addSprite({ x: p.x + s * 0.8, y, z: p.z + c * 0.8, vx: s * sp * 1.3 + c * dir * 0.09, vy: rand(0.05, 0.14), vz: c * sp * 1.3 - s * dir * 0.09, grav: 0.009, color: 0xdff5ff, size: rand(0.09, 0.22), life: 24, opacity: 0.95 }); }
  } else if (F.shk >= 0.999 && !(p.shakeT > 0)) F.shk = 0;
  if (F.poof > 0) { F.poof = Math.max(0, F.poof - h / 50); const q = Math.sin(F.poof * Math.PI) * 0.09 * (1 + 0.3 * Math.sin(F.poof * 18)); G.scale.multiplyScalar(1 + q); }     // fluffed up for a moment afterwards
}; }
{ const b = speedMul0; speedMul0 = p => b(p) * (p.shakeT > 0 ? 0.12 : 1); }
onFrameFirst(vetRender); onFrame(sightTick);
Object.assign(window.__dbgX, { soak, vet: () => vetVis, vetModel, sight: () => [sightK, sightM.visible], VET, vetAt, spray: n => { for (let i = 0; i < n; i++) sprayTick(1); }, zoneAt, prac: () => practice, startPractice, coned: p => jabbed(p), vetTick: d => vetRender(d, 0), sightTick, jabRender });



// =====================================================================
