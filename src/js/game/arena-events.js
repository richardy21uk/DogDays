let bev = null;               // { k, ph, t, x, z, a, tx, tz, gid, y, n, spr: [[x,z]], hit: [] }  (host / local is in charge; clients mirror it)
const BEV_KINDS = { park: 'spr', snow: 'aval', night: 'mag', rooftop: 'heli' };
function bevReset() {
  const k = BEV_KINDS[themeKey];
  bev = k && cfg.hazards ? { k, ph: 0, t: rand(1500, 2300), x: 0, z: 0, y: 24, hit: [] } : null;
  if (themeKey === 'night' && hz && hz.k === 'night') hz.t = 1e9;      // the magnet replaces the old crane drop
}
{ const baseInitB = initHazard; initHazard = function () { baseInitB(); bevReset(); }; }
const bevAuth = () => netRole !== 'client';
function bevAnnounce(s) { if (bevAuth()) announce(s, false); }
function bevStart() {
  const L = HALF - 3;
  if (bev.k === 'spr') {
    bev.spr = []; for (let i = 0; i < 500 && bev.spr.length < 5; i++) { const x = rand(-L, L), z = rand(-L, L); if (!isBlocked(x, z, i < 300 ? 2.6 : 1.8) && bev.spr.every(s => Math.hypot(s[0] - x, s[1] - z) > 10) && !(hzStatic && hzStatic.spr || []).some(s => Math.hypot(s[0] - x, s[1] - z) < 4)) bev.spr.push([r1(x), r1(z)]); }
    bev.ph = 1; bev.t = 100; bevAnnounce('💦 Sprinklers! Hold on to your fur!');
  } else if (bev.k === 'aval') {
    bev.a = dice() < 0.5 ? 1 : -1; bev.z = -(HALF + 4) * bev.a; bev.hit = []; bev.ph = 1; bev.t = 110; bevAnnounce('🏔️ AVALANCHE! Run!');
  } else if (bev.k === 'mag') {
    const live = players.filter(p => p.alive); if (!live.length) { bev.t = 300; return; }
    const v = pick(live); bev.gid = v.id; bev.x = v.x; bev.z = v.z; bev.y = 24; bev.ph = 1; bev.t = 120; bevAnnounce('🧲 The crane magnet is hunting!');
  } else if (bev.k === 'heli') {
    bev.a = dice() < 0.5 ? 1 : -1; bev.x = -(HALF + 30) * bev.a; bev.z = r1(rand(-HALF * 0.5, HALF * 0.5)); bev.tx = r1(rand(-HALF * 0.4, HALF * 0.4)); bev.tz = r1(rand(-HALF * 0.4, HALF * 0.4)); bev.y = 16; bev.ph = 1; bev.t = 150; bevAnnounce('🚁 Helicopter! Hold on!');
  }
}
function bevUpdate(dt) {
  if (!bev || state !== 'playing') return;
  if (bev.ph === 0) { bev.t -= dt; if (bev.t <= 0) bevStart(); return; }
  bev.t -= dt;
  if (bev.k === 'spr') {
    if (bev.ph === 1 && bev.t <= 0) { bev.ph = 2; bev.t = 460; }
    else if (bev.ph === 2) {
      bev.spr.forEach((s, i) => {
        const ang = sprAng(i);
        for (const p of players) { if (!p.alive) continue; const dx = p.x - s[0], dz = p.z - s[1], d = Math.hypot(dx, dz), w = sprHit(ang, dx, dz, d); if (w && !sheltered(p, dx / d, dz / d, 2.5)) { const f = w * 0.036 * dt * (p.shakeT > 0 ? 0.25 : 1); p.kx += dx / d * f + dz / d * f * 0.5; p.kz += dz / d * f - dx / d * f * 0.5; p.slowT = Math.max(p.slowT || 0, 14); soak(p, w * dt * Math.min(1.6, 0.4 + d * 0.22)); } }
      });
      if (bev.t <= 0) { bev.ph = 0; bev.t = rand(1700, 2500); }
    }
  } else if (bev.k === 'aval') {
    if (bev.ph === 1) { addShake(0.12); if (bev.t <= 0) bev.ph = 2; }
    else {
      bev.z += 0.32 * bev.a * dt; addShake(0.08);
      for (const p of players) if (p.alive && Math.abs(p.z - bev.z) < 2.6 && !sheltered(p, 0, bev.a)) { p.kz += 0.07 * bev.a * dt; p.slowT = Math.max(p.slowT || 0, 30); if (!bev.hit.includes(p.id)) { bev.hit.push(p.id); bowlOver(p, 0, bev.a, 0.5, 0.65); } }
      for (const n of npcs) if (n.alive && Math.abs(n.z - bev.z) < 2.6) n.vz = (n.vz || 0) + 0.06 * bev.a * dt;
      if (Math.abs(bev.z) > HALF + 10) { bev.ph = 0; bev.t = rand(1700, 2500); }
    }
  } else if (bev.k === 'mag') {
    const v = players[bev.gid];
    if (bev.ph === 1) {                       // hover over the target and lower down
      if (v && v.alive) { bev.x += (v.x - bev.x) * 0.06 * dt; bev.z += (v.z - bev.z) * 0.06 * dt; }
      bev.y = 2.2 + Math.max(0, bev.t / 120) * 21;
      if (bev.t <= 0) {
        if (v && v.alive && Math.hypot(v.x - bev.x, v.z - bev.z) < 2.4) { bev.ph = 2; bev.t = 170; bev.tx = r1(rand(-HALF + 4, HALF - 4)); bev.tz = r1(rand(-HALF + 4, HALF - 4)); fx('hit'); }
        else { bev.ph = 3; bev.t = 60; }
      }
    } else if (bev.ph === 2) {                // carry the dog off
      bev.y = Math.min(6, bev.y + 0.06 * dt); bev.x += (bev.tx - bev.x) * 0.025 * dt; bev.z += (bev.tz - bev.z) * 0.025 * dt;
      if (v && v.alive) { v.x = bev.x; v.z = bev.z; v.kx = v.kz = 0; v.stunT = Math.max(v.stunT || 0, 4); v.invuln = 0; }
      if (bev.t <= 0 || !v || !v.alive) { if (v && v.alive) { damage(v, 18, null, 0.01, 1, 'crane'); addShake(0.4); } bev.ph = 3; bev.t = 90; }
    } else if (bev.ph === 3) { bev.y = Math.min(24, bev.y + 0.3 * dt); if (bev.t <= 0) { bev.ph = 0; bev.t = rand(1700, 2500); } }
  } else if (bev.k === 'heli') {
    if (bev.ph === 1) { bev.x += (bev.tx - bev.x) * 0.03 * dt; bev.z += (bev.tz - bev.z) * 0.03 * dt; bev.y = 16 - (1 - Math.max(0, bev.t) / 150) * 5; if (bev.t <= 0) { bev.ph = 2; bev.t = 380; } }
    else if (bev.ph === 2) {
      bev.x += Math.sin(roundTime * 0.01) * 0.02 * dt;
      for (const p of players) { if (!p.alive) continue; const dx = p.x - bev.x, dz = p.z - bev.z, d = Math.hypot(dx, dz); if (d < 11 && d > 0.05 && !sheltered(p, dx / d, dz / d, 3.5)) { const f = Math.pow(1 - d / 11, 0.7) * 0.075 * dt; p.kx += dx / d * f; p.kz += dz / d * f; } }
      for (const n of npcs) { const dx = n.x - bev.x, dz = n.z - bev.z, d = Math.hypot(dx, dz); if (n.alive && d < 11 && d > 0.05) { n.vx = (n.vx || 0) + dx / d * 0.03 * dt; n.vz = (n.vz || 0) + dz / d * 0.03 * dt; } }
      if (bev.t <= 0) { bev.ph = 3; bev.t = 160; }
    } else if (bev.ph === 3) { bev.x += 0.35 * bev.a * dt; bev.y += 0.05 * dt; if (bev.t <= 0) { bev.ph = 0; bev.t = rand(1700, 2500); } }
  }
}
// sync to online players
{ const bS = buildSnap; buildSnap = function () { const s = bS(); if (s && bev) s.bv = [bev.k, bev.ph, r1(bev.x), r1(bev.z), r1(bev.y || 0), bev.a || 0, bev.gid ?? -1, bev.spr || 0, Math.round(bev.t)]; return s; }; }
{ const bA = applySnap; applySnap = function (s) { bA(s); if (s && Array.isArray(s.bv)) { const v = s.bv; bev = bev || {}; Object.assign(bev, { k: String(v[0]), ph: v[1] | 0, x: +v[2] || 0, z: +v[3] || 0, y: +v[4] || 0, a: +v[5] || 0, gid: v[6] | 0, spr: Array.isArray(v[7]) ? v[7] : bev.spr, t: +v[8] || 0 }); } else if (s && !s.bv && bev && netRole === 'client') bev = null; }; }

// ---- visuals ----
let bevVis = null;
function bevBuildVis() {
  const g = new THREE.Group(); scene.add(g);
  const V = { g, k: null };
  // sprinkler heads
  V.heads = []; for (let i = 0; i < 7; i++) { const h = sprinklerModel(1.45); g.add(h); h.visible = false; V.heads.push(h); }
  // avalanche: a tumbling wall of snow boulders
  const n = 70, sg = new THREE.IcosahedronGeometry(1, 1), sm = new THREE.MeshStandardMaterial({ color: 0xcfdcee, roughness: 0.75, emissive: 0x1a2a40, emissiveIntensity: 0.25 });
  V.snow = new THREE.InstancedMesh(sg, sm, n); V.snow.castShadow = true; V.snow.frustumCulled = false; V.snowShade = mk(new THREE.PlaneGeometry(HALF * 2 + 30, 6), basicM(0x263238, { transparent: true, opacity: 0.45, depthWrite: false }), 0, 0.06, 0, g, false); V.snowShade.rotation.x = -Math.PI / 2; V.snowShade.visible = false; g.add(V.snow); V.snowD = Array.from({ length: n }, () => ({ x: rand(-1, 1), o: rand(-1.4, 1.4), s: rand(0.9, 2.3), ph: rand(0, 6.28), sp: rand(0.8, 1.6) })); V.snow.visible = false;
  // crane magnet on a cable
  V.mag = grp(g, 0, 20, 0); const mm = stdM(0xd32f2f, { roughness: 0.4, metalness: 0.4 });
  mk(cylG(1.5, 1.5, 0.7, 28), mm, 0, 0, 0, V.mag, false); mk(cylG(1.55, 1.55, 0.12, 28), M.metal('magrim', '#b0bec5'), 0, -0.38, 0, V.mag, false); mk(boxG(0.4, 0.8, 0.4), M.metal('maghook', '#546e7a'), 0, 0.7, 0, V.mag, false);
  V.cable = mk(cylG(0.06, 0.06, 1, 6), DARK(), 0, 0, 0, g, false); V.mag.visible = V.cable.visible = false;
  V.magRing = mk(new THREE.RingGeometry(2.1, 2.5, 40), basicM(0xff1744, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), 0, 0.07, 0, g, false); V.magRing.rotation.x = -Math.PI / 2; V.magRing.visible = false;
  // helicopter
  { const H = buildHeli(); V.heli = H.g; V.rotor = H.rotor; V.tail = H.tail; V.nav = H.nav; V.beam = H.beam; g.add(H.g); H.g.position.y = 16; }
  V.heli.visible = false;
  V.wash = mk(new THREE.RingGeometry(0.5, 11, 48), basicM(0xd7ccc8, { transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), 0, 0.07, 0, g, false); V.wash.rotation.x = -Math.PI / 2; V.wash.visible = false;
  return V;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _pv = new THREE.Vector3(), _sv = new THREE.Vector3();
let heliSnd = null;
function heliSound(level) {
  try {
    if (!audioCtx) return;
    if (!heliSnd && level > 0.01) {
      const o = audioCtx.createOscillator(), lfo = audioCtx.createOscillator(), lg = audioCtx.createGain(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 55; lfo.frequency.value = 11; lg.gain.value = 0.5; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0;
      lfo.connect(lg); lg.connect(g.gain); o.connect(f); f.connect(g); g.connect(sfxGain); o.start(); lfo.start(); heliSnd = { o, lfo, g, lg };
    }
    if (heliSnd) { const v = Math.min(0.12, level * 0.12); heliSnd.g.gain.setTargetAtTime(v, audioCtx.currentTime, 0.2); heliSnd.lg.gain.setTargetAtTime(v * 0.8, audioCtx.currentTime, 0.2); }
  } catch (e) {}
}
function bevRender(t) {
  if (!bevVis || !bevVis.g.parent) { if (state === 'menu' && loader.shown === undefined) return; if (state === 'menu' && performance.now() - loader.shown < 2500) return; bevVis = bevBuildVis(); }      // not while the game's still opening
  const V = bevVis, on = bev && (state === 'playing' || state === 'roundEnd') && bev.ph > 0;
  V.heads.forEach(h => h.visible = false); V.snow.visible = false; V.snowShade.visible = false; V.mag.visible = V.cable.visible = V.magRing.visible = false; V.heli.visible = false; V.wash.visible = false;
  let heliLevel = 0;
  if (on && bev.k === 'spr' && Array.isArray(bev.spr)) {
    bev.spr.forEach((s, i) => {
      const h = V.heads[i]; if (!h) return; h.visible = true; h.position.set(s[0], 0, s[1]);
      h.scale.setScalar(1.45); h.position.y = bev.ph === 1 ? -1.9 * Math.pow(clamp(bev.t / 100, 0, 1), 0.7) : 0;   // they rise out of the grass
    });
  }
  if (on && bev.k === 'aval') {
    V.snow.visible = true; const W = HALF * 2 + 24; V.snowShade.visible = true; V.snowShade.position.z = bev.z + bev.a * 3.5;
    V.snowD.forEach((d, i) => {
      const roll = t * 0.004 * d.sp + d.ph, sz = (bev.ph === 1 ? d.s * 0.5 : d.s) * 1.25;
      _pv.set(d.x * W / 2, sz * 0.7 + Math.abs(Math.sin(roll)) * 0.4, bev.z + d.o * bev.a * 1.2); _e.set(roll, d.ph, roll * 0.5); _q.setFromEuler(_e); _sv.setScalar(sz);
      _m4.compose(_pv, _q, _sv); V.snow.setMatrixAt(i, _m4);
    });
    V.snow.instanceMatrix.needsUpdate = true;
    if (bev.ph === 2) for (let k = 0; k < 8; k++) addSprite({ x: rand(-HALF - 6, HALF + 6), y: rand(1.5, 5), z: bev.z - bev.a * rand(0, 2.5), vx: rand(-0.04, 0.04), vy: rand(0.04, 0.12), vz: bev.a * rand(0.05, 0.15), grav: 0.003, color: 0xffffff, size: rand(0.6, 1.4), grow: 0.03, life: 40, opacity: 0.7 });
  }
  if (on && bev.k === 'mag') {
    V.mag.visible = V.cable.visible = true; V.mag.position.set(bev.x, bev.y, bev.z);
    const top = 40; V.cable.position.set(bev.x, (bev.y + top) / 2, bev.z); V.cable.scale.y = top - bev.y;
    V.magRing.visible = bev.ph === 1; V.magRing.position.set(bev.x, 0.07, bev.z); V.magRing.material.opacity = 0.3 + Math.abs(Math.sin(t * 0.012)) * 0.4;
    if (bev.ph === 1 && dice() < 0.3) addSprite({ x: bev.x + rand(-1, 1), y: bev.y - 0.5, z: bev.z + rand(-1, 1), vx: 0, vy: -0.03, vz: 0, grav: 0, color: 0x82b1ff, size: 0.3, grow: 0.01, life: 20, opacity: 0.8, add: true });
  }
  if (on && bev.k === 'heli') {
    V.heli.visible = true; poseHeli(V, t);
    V.rotor.rotation.y = t * 0.06; V.tail.rotation.x = t * 0.09;
    heliLevel = bev.ph === 2 ? 1 : 0.6;
    if (bev.ph === 2) {
      V.wash.visible = true; V.wash.position.set(bev.x, 0.07, bev.z); V.wash.material.opacity = 0.12 + Math.abs(Math.sin(t * 0.02)) * 0.1;
      for (let k = 0; k < 4; k++) { const a = rand(0, 6.28), r = rand(1, 9); addSprite({ x: bev.x + Math.cos(a) * r, y: 0.3, z: bev.z + Math.sin(a) * r, vx: Math.cos(a) * 0.18, vy: 0.02, vz: Math.sin(a) * 0.18, grav: 0, color: 0xbcaaa4, size: rand(0.5, 1), grow: 0.03, life: 30, opacity: 0.45 }); }
    }
  }
  heliSound(heliLevel);
  // lift the dog the magnet is carrying
  for (const p of players) if (p._lifted && p.model) { p.model.group.position.y = 0; p._lifted = false; }
  if (on && bev.k === 'mag' && bev.ph === 2) { const v = players[bev.gid]; if (v && v.model) { v.model.group.position.set(bev.x, Math.max(0, bev.y - 2.6), bev.z); v._lifted = true; } }
}
VERBS.avalanche = 'got buried by the avalanche';

// ================= FOOTPRINTS, SPLASHES AND DUST =================
