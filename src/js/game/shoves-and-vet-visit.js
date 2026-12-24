// one bump per dog per pass: always a shove, and more often than not it leaves you seeing stars
function bowlOver(p, dx, dz, push, chance = 0.6) { if (!p.alive || p.invuln > 0) return; p.kx += dx * push; p.kz += dz * push; p.hurtT = Math.max(p.hurtT || 0, 14); fx('yelp', p.id); if (dice() < chance) { p.stunT = Math.max(p.stunT || 0, rand(45, 75)); addShake(localHuman(p) ? 0.35 : 0.08); } }

// ================= VET CLINIC: "THE VET WILL SEE YOU NOW" =================
// Giant injections come down through the ceiling. Get jabbed and you're woozy, and you leave wearing the Cone of Shame.
BEV_KINDS.vet = 'jab'; delete THEMES.vet.hz; THEMES.vet.noHazard = true;
const JAB = { warn: 78, stay: 62, r: 1.7, cone: 420 };
{ const b = bevReset; bevReset = function () { b(); if (bev && bev.k === 'jab') { bev.t = rand(420, 660); bev.spr = []; bev.a = 0; } }; }
function jabTargets() {
  const L = HALF - 2.5, out = []; for (const p of players) if (p.alive) { const x = clamp(p.x + (p.vx || 0) * 26 + rand(-1, 1), -L, L), z = clamp(p.z + (p.vz || 0) * 26 + rand(-1, 1), -L, L); if (out.every(s => Math.hypot(s[0] - x, s[1] - z) > 3)) out.push([r1(x), r1(z)]); }
  for (let i = 0; i < 60 && out.length < Math.min(11, players.filter(p => p.alive).length + 4); i++) { const x = rand(-L, L), z = rand(-L, L); if (!isBlocked(x, z, 0.8) && out.every(s => Math.hypot(s[0] - x, s[1] - z) > 4)) out.push([r1(x), r1(z)]); } return out;
}
{ const b = bevStart; bevStart = function () { if (bev.k !== 'jab') return b(); bev.a = 1; bev.spr = jabTargets(); bev.ph = 1; bev.t = JAB.warn + 20; bevAnnounce('💉 The vet will see you now! Mind the needles!'); }; }
{ const b = bevUpdate; bevUpdate = function (dt) {
  if (!bev || bev.k !== 'jab' || state !== 'playing' || bev.ph === 0) return b(dt); bev.t -= dt;
  if (bev.ph === 1 && bev.t <= 0) { bev.ph = 2; bev.t = JAB.stay; for (const p of players) if (p.alive && !(p.invuln > 0) && bev.spr.some(s => Math.hypot(s[0] - p.x, s[1] - p.z) < JAB.r)) jabbed(p); for (const n of npcs.slice()) if (n.alive && bev.spr.some(s => Math.hypot(s[0] - n.x, s[1] - n.z) < JAB.r)) { n.stunT = Math.max(n.stunT, 120); hitNpc(n, 15, null, 0, 1); } }
  else if (bev.ph === 2 && bev.t <= 0) { if (bev.a < 3) { bev.a++; bev.spr = jabTargets(); bev.ph = 3; bev.t = VET.wind + VET.fly; bev.rel = false; } else { bev.ph = 0; bev.t = rand(780, 1150); } }
}; }
function jabbed(p) { p.coneT = JAB.cone; p.stunT = Math.max(p.stunT || 0, 50); p.slowT = Math.max(p.slowT || 0, 110); fx('yelp', p.id); if (netRole === 'host') netEvents.push(['cn', p.id]); killFeed(`<b style="color:${ringHex(p)}">${esc(p.name)}</b> got the Cone of Shame 💉`); }
function coneModel() {
  const g = new THREE.Group(), cone = new THREE.Mesh(cachedGeo('shame', () => new THREE.LatheGeometry([[0.36, -0.12], [0.5, 0.02], [0.84, 0.42], [1.2, 0.86]].map(v => new THREE.Vector2(...v)), 40)), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.42, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); g.add(cone);
  mk(cachedGeo('shamerim', () => new THREE.TorusGeometry(1.2, 0.035, 8, 44).rotateX(Math.PI / 2)), stdM(0x3fb8d8, { roughness: 0.5 }), 0, 0.86, 0, g, false); mk(cachedGeo('shamebase', () => new THREE.TorusGeometry(0.4, 0.05, 8, 32).rotateX(Math.PI / 2)), stdM(0x3fb8d8, { roughness: 0.6 }), 0, -0.08, 0, g, false);
  const seam = mk(boxG(0.09, 1.28, 0.02), stdM(0x3fb8d8, { roughness: 0.6 }), 0, 0.38, -0.8, g, false); seam.rotation.x = -0.71; g.rotation.x = 0.34; g.position.set(0, 0.0, 0.05); return g;
}
function coneTick(dt) { if (netRole === 'client') for (const p of players) if (p.coneT > 0) p.coneT -= dt; for (const p of players) { const m = p.model; if (!m || !m.meshDog) continue; const on = p.coneT > 0 && p.alive; if (on && !m.cone) { m.cone = coneModel(); m.parts.head.add(m.cone); m.cone.userData.t = 0; } if (m.cone) { if (!on) { m.parts.head.remove(m.cone); m.cone = null; } else { m.cone.userData.t = Math.min(1, m.cone.userData.t + 0.08); const u = m.cone.userData.t; m.cone.scale.setScalar(u < 1 ? 1 + Math.sin(u * Math.PI) * 0.25 : p.coneT < 40 ? 1 + 0.04 * Math.sin(p.coneT) : 1); } } } }
// ---- the needles ----
let jabVis = null; const sh2 = m => { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -8; m.material.polygonOffsetUnits = -8; };
function buildSyringe() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xd5dde2, roughness: 0.2, metalness: 0.85 }), wh = stdM(0xf7fafb, { roughness: 0.4 }), teal = stdM(0x2fb3a3, { roughness: 0.5 });
  mk(cylG(0.012, 0.05, 1.5, 10), steel, 0, 0.75, 0, g).rotation.x = Math.PI; mk(cylG(0.16, 0.09, 0.34, 18), teal, 0, 1.62, 0, g); mk(cylG(0.5, 0.22, 0.22, 28), wh, 0, 1.88, 0, g);
  const fluid = mk(cylG(0.44, 0.44, 1, 28), new THREE.MeshStandardMaterial({ color: 0x35d45c, emissive: 0x17a53a, emissiveIntensity: 0.75, roughness: 0.15 }), 0, 2.9, 0, g, false);
  mk(cylG(0.52, 0.52, 2.5, 28, true), new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.17, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), 0, 3.2, 0, g, false);
  for (let i = 0; i < 9; i++) { const t = mk(cachedGeo('jabtick' + (i % 3 ? 0 : 1), () => new THREE.TorusGeometry(0.527, 0.012, 4, 14, i % 3 ? 0.7 : 1.3).rotateX(Math.PI / 2)), stdM(0x3b4a52), 0, 2.2 + i * 0.25, 0, g, false); t.rotation.y = -1.2; }
  mk(cylG(0.62, 0.62, 0.12, 28), wh, 0, 4.48, 0, g); mk(boxG(1.7, 0.1, 0.5), wh, 0, 4.48, 0, g); const pl = new THREE.Group(); g.add(pl); mk(cylG(0.45, 0.45, 0.2, 28), stdM(0x2b2f33), 0, 0, 0, pl, false); mk(cylG(0.13, 0.13, 2.4, 14), wh, 0, 1.25, 0, pl); mk(cylG(0.46, 0.46, 0.12, 24), teal, 0, 2.48, 0, pl);
  g.userData = { fluid, pl }; return g;
}
function jabRender(t) {
  const on = bev && bev.k === 'jab' && bev.ph > 0 && Array.isArray(bev.spr) && (state === 'playing' || state === 'roundEnd');
  if (!jabVis || !jabVis.g.parent) { if (!on) return; const g = new THREE.Group(); scene.add(g); jabVis = { g, it: [], key: '' };
    const mark = canvasTex('jabmark', 256, 256, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 116, 0, 7); c.stroke(); c.setLineDash([22, 16]); c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 94, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.fillRect(108, 62, 40, 132); c.fillRect(62, 108, 132, 40); });
    for (let i = 0; i < 12; i++) { const s = buildSyringe(); s.visible = false; g.add(s); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: mark, color: 0xff3b57, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.1; m.visible = false; m.renderOrder = 14; sh2(m); g.add(m); const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 28), basicM(0x10202a, { transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.09; sh.visible = false; sh.renderOrder = 13; sh2(sh); g.add(sh); jabVis.it.push({ s, m, sh }); } }
  const V = jabVis; V.g.visible = !!on; if (!on) { V.last = 0; return; }
  if (bev.ph === 3) { V.last = 0; V.it.forEach((q, i) => { q.m.visible = q.sh.visible = false; if (bev.spr[i]) jabFly(q, i); else q.s.visible = false; }); return; }
  const T = bev.ph === 1 ? JAB.warn : JAB.stay; if (V.last !== bev.ph + '' + bev.a) { V.last = bev.ph + '' + bev.a; V.est = bev.t; if (bev.ph === 2) { addShake(0.22); for (const [x, z] of bev.spr) { sfx.thud(x, z, 0.8); puff(x, z, 3, dustMat, 0.2); for (let k = 0; k < 5; k++) addSprite({ x, y: 0.4, z, vx: rand(-0.08, 0.08), vy: rand(0.03, 0.1), vz: rand(-0.08, 0.08), grav: 0.006, color: 0x7df09a, size: 0.35, life: 26, add: true, opacity: 0.8 }); } wplay('zap', 0.7); } }
  V.est = Math.abs(V.est - bev.t) > 6 ? bev.t : lerp(V.est, bev.t, 0.5); const el = Math.max(0, V.est);
  V.it.forEach((q, i) => {
    const s = bev.spr[i]; q.s.visible = q.m.visible = q.sh.visible = !!s; if (!s) return; q.s.position.x = q.m.position.x = q.sh.position.x = s[0]; q.s.position.z = q.m.position.z = q.sh.position.z = s[1]; let y, used = 0;
    if (bev.ph === 1) { const u = clamp(el / T, 0, 1); y = u > 0.16 ? 9 + u * 10 : 9 * (u / 0.16) ** 2 * 0.999; const pu = 0.65 + 0.35 * Math.abs(Math.sin(t * (0.008 + (1 - u) * 0.012))); q.m.scale.setScalar(JAB.r * (1 + 0.25 * u)); q.m.rotation.z = t * 0.0008; q.m.material.opacity = pu * Math.min(1, (1.15 - u) * 4); q.sh.scale.setScalar(0.4 + (1 - u) * 1.0); q.sh.material.opacity = 0.12 + (1 - u) * 0.3; q.s.rotation.set(0, i, 0); }
    else { const u = 1 - clamp(el / T, 0, 1); used = clamp(u / 0.4, 0, 1); y = u > 0.6 ? ((u - 0.6) / 0.4) ** 2 * 22 : 0; const w = Math.exp(-u * 14) * 0.12; q.s.rotation.set(Math.sin(u * 70) * w, i, Math.cos(u * 64) * w); q.m.visible = u < 0.25; q.m.material.opacity = 0.6 * (1 - u * 4); q.m.scale.setScalar(JAB.r); q.sh.scale.setScalar(1.1); q.sh.material.opacity = 0.35 * (1 - u); }
    q.s.scale.set(...JAB_S); if (bev.ph === 1 && q.fx !== undefined) { const k = clamp((y - 9) / 9, 0, 1); q.s.position.x = lerp(s[0], q.fx, k); q.s.position.z = lerp(s[1], q.fz, k); }
    q.s.position.y = y - 0.35; const lvl = 1.9 * (1 - used) + 0.02; q.s.userData.fluid.scale.y = lvl; q.s.userData.fluid.position.y = 1.98 + lvl / 2; q.s.userData.pl.position.y = 2.08 + lvl;
  });
}
onFrame(function (dt, t) { try { jabRender(t); coneTick(dt); } catch (e) { if (!jabRender.w) { jabRender.w = 1; console.warn('jab', e); } } });
// bots step off the crosses (the clever ones, anyway)
{ const b = hazardPush; hazardPush = function (p) { if (bev && bev.k === 'jab' && bev.ph === 1 && Array.isArray(bev.spr)) for (const s of bev.spr) { const dx = p.x - s[0], dz = p.z - s[1], d = Math.hypot(dx, dz); if (d < JAB.r + 0.5 && bev.t < 58 && (p.id * 7 + bev.a * 3) % 4) return d > 0.05 ? [dx / d, dz / d] : [1, 0]; } return b(p); }; }
{ const b = buildArena; buildArena = function (key, layout) { const r = b(key, layout); try { placeLamps(); } catch (e) { console.warn('lamps', e); } return r; }; }
if (arenaGroup) placeLamps();

// =====================================================================
