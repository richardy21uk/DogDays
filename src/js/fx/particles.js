// 10. EFFECTS: PARTICLES, BLOOD, GIBS, FLASHES, EXPLOSIONS, SHAKE
// =====================================================================
const bloodMats = [stdM(0xc0392b, { roughness: 0.3 }), stdM(0x7a1414, { roughness: 0.4 })];
const fluffMats = [stdM(0xffffff, { roughness: 1 }), stdM(0xf3e5d0, { roughness: 1 })];
const decalMat = new THREE.MeshBasicMaterial({ color: 0x7d1010, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
let decalSeq = 0;
const scorchMat = new THREE.MeshBasicMaterial({ color: 0x1a1410, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const decalGeo = new THREE.CircleGeometry(1, 18);
const dustMat = stdM(0xd7ccc8, { roughness: 1, transparent: true, opacity: 0.7 });

const partGeo = boxG(0.22, 0.22, 0.22);
let rings = [];
const flashLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffcc66, 0, 14, 2); scene.add(l); return l; });
let flashIdx = 0;
function lightFlash(x, y, z, color, intensity = 30) { const l = flashLights[flashIdx++ % flashLights.length]; l.position.set(x, y, z); l.color.setHex(color); l.intensity = intensity; }

function addShake(a) { shake = Math.max(shake, a); }
function spawnParticle(o) {
  const m = new THREE.Mesh(o.geo || partGeo, o.mat);
  m.position.set(o.x, o.y, o.z);
  m.scale.setScalar(o.size || 1);
  scene.add(m);
  particles.push({ rest: !!o.rest, mesh: m, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life || 60, max: o.life || 60, grav: o.grav ?? 0.015, shrink: !!o.shrink, grow: o.grow || 0, decal: !!o.decal, size: o.size || 1, spin: o.spin ?? 0.15, floor: o.floor ?? 0.05 });
}
function addDecal(x, z, r, mat = decalMat) {
  if ((mat === decalMat && gore !== 'full') || Math.abs(x) > HALF - 0.3 || Math.abs(z) > HALF - 0.3) return;
  const m = new THREE.Mesh(decalGeo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.05, z); m.renderOrder = 10 + (decalSeq++ % 4000);
  m.scale.set(r, r * rand(0.6, 1), 1);
  scene.add(m); decals.push(m);
  if (decals.length > 160) scene.remove(decals.shift());
}
function clearDecals() { decals.forEach(d => scene.remove(d)); decals = []; }
function bleed(x, z, dx, dz, big, y = 1.5) {
  if (netRole === 'host') netEvents.push(['b', r1(x), r1(z), r2(dx), r2(dz), big ? 1 : 0]);
  const n = big ? 34 : 9, mats = gore === 'full' ? bloodMats : fluffMats;
  for (let i = 0; i < n; i++) {
    const a = dice() * Math.PI * 2, s = big ? rand(0.08, 0.3) : rand(0.05, 0.16);
    spawnParticle({ x, y: y + rand(-0.3, 0.3), z, vx: Math.cos(a) * s + dx * 0.3, vy: rand(0.1, big ? 0.38 : 0.24), vz: Math.sin(a) * s + dz * 0.3, mat: pick(mats), size: big ? rand(0.8, 1.9) : rand(0.6, 1.2), life: 90, decal: gore === 'full' && dice() < 0.35 });
  }
  if (gore === 'full') addDecal(x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), big ? rand(1.1, 1.8) : rand(0.4, 0.8));
}
function puff(x, z, n = 6, mat = dustMat, y = 0.3) {
  if (netRole === 'host' && mat === dustMat) netEvents.push(['p', r1(x), r1(z), n, r1(y)]);
  for (let i = 0; i < n; i++) spawnParticle({ geo: projGeo.trail, x: x + rand(-0.3, 0.3), y, z: z + rand(-0.3, 0.3), vx: rand(-0.06, 0.06), vy: rand(0.02, 0.07), vz: rand(-0.06, 0.06), mat, size: rand(1.5, 2.6), life: 26, grav: 0, shrink: true, spin: 0 });
}
function sparks(x, y, z, color, n = 8, speed = 0.18) {
  const mat = additive(color);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), e = rand(-0.3, 1); spawnParticle({ geo: projGeo.trail, x, y, z, vx: Math.cos(a) * speed * rand(0.4, 1), vy: e * speed, vz: Math.sin(a) * speed * rand(0.4, 1), mat, size: rand(0.5, 0.9), life: rand(12, 22), grav: 0.01, shrink: true, spin: 0 }); }
}
function shockRing(x, z, color, size = 4, life = 22, y = 0.08) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: BRIGHT.has(themeKey) ? THREE.NormalBlending : THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m);
  rings.push({ mesh: m, life, max: life, size });
}
function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i], m = p.mesh;
    m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt;
    p.vy -= p.grav * dt; p.life -= dt;
    m.rotation.x += p.spin * dt; m.rotation.y += p.spin * dt;
    if (p.shrink) m.scale.setScalar(Math.max(0.01, p.size * (p.life / p.max)));
    if (p.rest && m.position.y <= p.floor + 0.05 && p.life > 0) {
      if (!p.resting) { p.resting = true; if (p.decal) addDecal(m.position.x, m.position.z, rand(0.2, 0.45)); }
      m.position.y = p.floor + 0.06; p.vx = p.vy = p.vz = 0; p.grav = 0; p.spin = 0;
      if (p.life < 40) m.scale.setScalar(Math.max(0.01, p.size * p.life / 40));
      continue;
    }
    if (m.position.y <= p.floor || p.life <= 0) {
      if (p.decal && m.position.y <= 0.05) addDecal(m.position.x, m.position.z, rand(0.2, 0.45));
      scene.remove(m); particles.splice(i, 1);
    }
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]; f.life -= dt; f.mesh.scale.multiplyScalar(0.8);
    if (f.life <= 0) { scene.remove(f.mesh); flashes.splice(i, 1); }
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.life -= dt; const t = 1 - r.life / r.max;
    r.mesh.scale.setScalar(0.3 + t * r.size); if (!r.ball) r.mesh.scale.z = 1;
    r.mesh.material.opacity = (r.ball ? 0.9 : 0.8) * (1 - t);
    if (r.life <= 0) { scene.remove(r.mesh); r.mesh.material.dispose(); if (!r.ball) r.mesh.geometry.dispose(); rings.splice(i, 1); }
  }
  for (const pl of pools) { pl.t += dt; pl.mesh.scale.setScalar(lerp(0.2, pl.r, Math.min(1, pl.t / 220))); }
  flashLights.forEach(l => { if (l.intensity > 0) { l.intensity *= Math.pow(0.7, dt); if (l.intensity < 0.2) l.intensity = 0; } });
  for (let i = gibs.length - 1; i >= 0; i--) {
    const g = gibs[i], o = g.obj;
    if (!g.rest) {
      g.vy -= 0.022 * dt;
      o.position.x += g.vx * dt; o.position.y += g.vy * dt; o.position.z += g.vz * dt;
      o.rotation.x += g.ax * dt; o.rotation.y += g.ay * dt; o.rotation.z += g.az * dt;
      if (Math.abs(o.position.x) > HALF - 0.4) { o.position.x = Math.sign(o.position.x) * (HALF - 0.4); g.vx *= -0.5; }
      if (Math.abs(o.position.z) > HALF - 0.4) { o.position.z = Math.sign(o.position.z) * (HALF - 0.4); g.vz *= -0.5; }
      if (o.position.y < 0.25) {
        o.position.y = 0.25; g.vy *= -0.38; g.vx *= 0.6; g.vz *= 0.6; g.ax *= 0.6; g.ay *= 0.6; g.az *= 0.6;
        if (g.bleed && gore === 'full') addDecal(o.position.x, o.position.z, rand(0.3, 0.6));
        if (Math.abs(g.vy) < 0.05) g.rest = true;
      }
      if (g.bleed && dice() < 0.35 * dt) spawnParticle({ x: o.position.x, y: o.position.y, z: o.position.z, vy: 0.02, mat: gore === 'full' ? bloodMats[0] : fluffMats[0], size: 0.6, life: 40 });
    }
    g.life -= dt;
    if (g.life < 60) o.scale.setScalar(Math.max(0.01, (g.life / 60) * g.s));
    if (g.life <= 0) { scene.remove(o); gibs.splice(i, 1); }
  }
}
function dismember(p, dx, dz) {
  const m = p.model; if (!m) return;
  m.group.updateMatrixWorld(true);
  m.parts.bombHand.visible = false;
  const list = [m.parts.head, ...m.parts.arms, ...m.parts.legs, m.parts.tail, m.parts.torso, m.parts.holder];
  const L = Math.hypot(dx, dz) || 1;
  for (const part of list) {
    scene.attach(part);
    const ox = part.position.x - p.x, oz = part.position.z - p.z, ol = Math.hypot(ox, oz) || 1;
    gibs.push({
      obj: part, s: part.scale.x,
      vx: ox / ol * rand(0.08, 0.22) + dx / L * rand(0.1, 0.3), vy: rand(0.22, 0.48), vz: oz / ol * rand(0.08, 0.22) + dz / L * rand(0.1, 0.3),
      ax: rand(-0.3, 0.3), ay: rand(-0.3, 0.3), az: rand(-0.3, 0.3), life: rand(400, 520), bleed: part !== m.parts.holder, rest: false,
    });
  }
  scene.remove(m.group);
  p.model = null;
  if (gibs.length > 70) { const g = gibs.shift(); scene.remove(g.obj); }
}

// =====================================================================
