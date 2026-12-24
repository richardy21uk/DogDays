// 14. PLAYER UPDATE & ANIMATION
// =====================================================================
function updatePlayer(p, dt, pads) {
  if (!p.alive) {
    if (MODES[mode].respawn && state === 'playing') { p.respawnT -= dt; if (p.respawnT <= 0) respawnPlayer(p); }
    return;
  }
  for (const k of ['cooldown', 'biteCd', 'dashCd', 'dashT', 'invuln', 'yelpCd', 'biteAnim', 'throwAnim', 'aiBombCd', 'specCd', 'stunT', 'slowT', 'lowT', 'mowT', 'emoteCd', 'bubbleT', 'hurtT', 'coneT', 'shakeT', 'dryT', 'flatT', 'dunkT', 'coldT', 'flashT', 'zapT']) p[k] = Math.max(0, (p[k] || 0) - dt);
  for (const k in p.pw) if (p.pw[k] > 0) { p.pw[k] = Math.max(0, p.pw[k] - dt); if (p.pw[k] === 0) { if (k === 'shield') p.shield = 0; if (k === 'big') p.hp = Math.min(p.hp, 100); } }
  p.flash = Math.max(0, p.flash - 0.12 * dt);
  p.recoil = Math.max(0, p.recoil - 0.15 * dt);
  if (p.reloadT > 0) {
    p.reloadT -= dt * (p.pw.zoom > 0 ? 1.4 : 1);      // quick paws too
    if (p.reloadT <= 0) {
      p.reloadT = 0;
      const w = WEAPONS[p.weapon];
      if (p.reserve === Infinity) p.mag = w.mag;
      else { const n = Math.min(w.mag - p.mag, p.reserve); p.mag += n; p.reserve -= n; }
      fx('reloadDone', p.id, p.weapon);
    }
  }
  const live = state === 'playing';
  const inp = p.remotePeer ? remoteInput(p) : p.isBot ? (live ? botInput(p, dt) : { mx: 0, mz: 0 }) : humanInput(p, dt, pads);
  if (!live || p.stunT > 0) { inp.mx = inp.mz = 0; inp.shoot = inp.bite = inp.dash = inp.reload = inp.bomb = inp.special = false; inp.throwDist = undefined; }
  if (p.soak > 0) p.soak = Math.max(0, p.soak - WET.dry * dt);
  if (p.shakeT > 0 || p.flatT > 0 || p.dunkT > 0 || p.coldT > 0) { inp.shoot = inp.bite = inp.dash = inp.bomb = inp.special = false; inp.throwDist = undefined; }      // too busy shaking the water off
  if (p.coneT > 0) inp.bite = false;      // can't bite in the Cone of Shame
  if (inp.emote !== undefined && inp.emote !== null) emote(p, inp.emote);
  if (inp.throwDist !== undefined) throwBomb(p, inp.throwDist);
  if (inp.bomb && p.bombs > 0) { p.charging = true; p.bombCharge = Math.min(1, p.bombCharge + dt / 45); p.bombDist = inp.bombDist != null ? inp.bombDist : null; }
  else if (p.charging) { throwBomb(p, throwDist(p)); p.charging = false; p.bombCharge = 0; p.bombDist = null; }
  specialGate(p, inp); if (inp.special) useSpecial(p);

  const len = Math.hypot(inp.mx, inp.mz);
  const mx = len > 0 ? inp.mx / Math.max(1, len) : 0, mz = len > 0 ? inp.mz / Math.max(1, len) : 0;
  if (inp.dash && p.dashCd <= 0 && p.chargeT <= 0) {
    const dl = Math.hypot(mx, mz);
    p.dashX = dl > 0.1 ? mx / dl : Math.sin(p.angle); p.dashZ = dl > 0.1 ? mz / dl : Math.cos(p.angle);
    p.dashT = 10; p.dashCd = 75;
    fx('whoosh'); puff(p.x, p.z, 8);
  }
  const SPEED = 0.145 * speedMul(p);
  if (p.chargeT > 0) { p.chargeT -= dt; p.vx = Math.sin(p.angle) * 0.62; p.vz = Math.cos(p.angle) * 0.62; chargeHits(p); if (dice() < 0.6) puff(p.x, p.z, 1); }
  else if (p.dashT > 0) { const ds = dashSpeed(p); p.vx = p.dashX * ds; p.vz = p.dashZ * ds; if (dice() < 0.5) puff(p.x, p.z, 1); }
  else [p.vx, p.vz] = glide(p.vx, p.vz, mx * SPEED, mz * SPEED, dt, p);
  const ox = p.x, oz = p.z;
  p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt;
  const kd = Math.pow(pushKeep(p), dt); p.kx *= kd; p.kz *= kd;
  resolvePlayer(p, mx, mz);
  if (p.chargeT > 0 && Math.hypot(p.x - ox, p.z - oz) < 0.25 * dt) p.chargeT = 0;
  const wantSize = dogSize(p); p.sizeMul += (wantSize - p.sizeMul) * Math.min(1, 0.1 * dt); p.r = 1.1 * p.sizeMul;

  for (let i = pickups.length - 1; i >= 0; i--) {
    const pk = pickups[i];
    if (Math.hypot(p.x - pk.x, p.z - pk.z) > 1.8 * p.sizeMul) continue;
    if (pk.type === 'treat') { if (p.hp >= 100) continue; p.hp = Math.min(100, p.hp + 45); fx('heal'); }
    else if (THROWABLES[pk.type]) {
      if (p.throwType === pk.type) { if (p.bombs >= BOMB.max) continue; p.bombs = Math.min(BOMB.max, p.bombs + 2); }
      else { p.throwType = pk.type; p.bombs = clamp(p.bombs, 2, BOMB.max); }
      fx('pickup');
    }
    else if (POWERUPS[pk.type]) applyPowerup(p, pk.type);
    else if (SNACK[pk.type]) fx('munch', p.id, pk.type);
    else { if (!weaponPickup(p, pk.type)) { p.setWeapon(pk.type); fx('pickup'); } }
    if (p.st) p.st.pickups++;
    puff(pk.x, pk.z, 8, stdM(PICKUP_INFO[pk.type].color, { transparent: true, opacity: 0.8 }), 1);
    scene.remove(pk.group); pickups.splice(i, 1);
  }

  if (inp.reload) startReload(p);
  if (inp.shoot) fire(p);
  if (inp.bite) bite(p);

  if (live && MODES[mode].zone && zoneOut(p.x, p.z)) {
    p.hp -= 0.16 * dt; p.flash = Math.max(p.flash, 0.35);
    if (dice() < 0.05 * dt) bleed(p.x, p.z, 0, 0, false);
    if (p.hp <= 0) kill(p, null, 'zone');
  }
  if (p.alive) animateDog(p, dt);
}
function animateDog(p, dt) {
  const m = p.model; if (!m) return;
  const spd = Math.hypot(p.vx, p.vz) / 0.17;
  p.speedAmt = lerp(p.speedAmt, Math.min(1.5, spd), 0.2);
  p.walk += dt * (0.12 + 0.28 * p.speedAmt);
  const mv = Math.min(1, p.speedAmt), sw = Math.sin(p.walk * 1.6) * 0.75 * mv;
  m.parts.legs[0].rotation.x = sw; m.parts.legs[1].rotation.x = -sw;
  const bob = Math.abs(Math.sin(p.walk * 1.6)) * 0.12 * mv;
  m.parts.torso.position.y = m.hipY + bob;
  m.parts.torso.rotation.z = Math.sin(p.walk * 1.6) * 0.05 * mv;
  m.parts.head.position.y = m.hipY + 1.72 + bob + Math.sin(p.walk * 0.5) * 0.03;
  m.parts.head.position.z = 0.02 + (p.biteAnim > 0 ? Math.sin((p.biteAnim / 12) * Math.PI) * 0.6 : 0);
  m.parts.head.rotation.x = p.biteAnim > 0 ? -0.3 : Math.sin(p.walk * 0.8) * 0.04;
  m.parts.tail.rotation.y = Math.sin(p.walk * 1.6 + performance.now() * 0.0055) * (p.stunT > 0 ? 0.1 : 0.6);
  // face: blink, hurt squint, angry brows, open mouth on bite
  m.blinkT -= dt; const blink = m.blinkT < 0; if (m.blinkT < -6) m.blinkT = rand(90, 300);
  const squint = (p.hurtT || 0) > 0 || p.stunT > 0;
  m.parts.eyes.forEach(e => { e.scale.y = e.userData.sy = e.userData.sy || e.scale.y; e.scale.y = blink || squint ? e.userData.sy * 0.15 : e.userData.sy; });
  const angry = p.recoil > 0.2 || p.chargeT > 0;
  m.parts.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = Math.PI / 2 + s * (angry ? -0.45 : 0.25); b.position.y = angry ? 0.21 : 0.24; });
  m.parts.mouth.scale.y = p.biteAnim > 0 ? 2.2 : 1;
  const h = m.parts.holder;
  h.position.set(0, m.hipY + 0.75 + bob, 0.5 - p.recoil * 0.22);
  h.rotation.x = -p.recoil * 0.25;
  poseArms(m);
  const bh = m.parts.bombHand;
  if (p.charging) {
    const c = p.bombCharge, tx = -0.45, ty = m.hipY + 1.4 + c * 0.35, tz = -0.1 - c * 0.35;
    aimArm(m.parts.arms[0], tx, ty, tz, m.armLen, 1.4);
    bh.visible = true; bh.position.set(tx, ty + 0.05, tz); bh.rotation.y += 0.1 * dt;
  } else {
    bh.visible = false;
    if (p.throwAnim > 0) { const t = p.throwAnim / 14; aimArm(m.parts.arms[0], -0.3, m.hipY + 1.2 + t * 0.4, 0.4 + (1 - t) * 0.5, m.armLen, 1.4); }
  }
  // poses: loaf slide, fetch charge, dash
  const low = p.lowT > 0;
  m.group.rotation.x = low ? 1.25 : p.chargeT > 0 ? 0.45 : p.dashT > 0 ? 0.25 : 0;
  m.group.position.y = low ? 0.5 : 0;
  m.group.scale.setScalar(m.baseScale * (p.sizeMul || 1));
  m.parts.cos.children.forEach(c => { if (c.userData.prop) c.userData.prop.rotation.y += 0.4 * dt; });
  if (m.parts.cos.userData.prop) m.parts.cos.userData.prop.rotation.y += 0.4 * dt;
  // status visuals
  if (p.shield > 0 && !m.parts.bubbleShield) { const s = new THREE.Mesh(sphG(1.6, 20), new THREE.MeshStandardMaterial({ color: 0x40c4ff, transparent: true, opacity: 0.22, roughness: 0.1, emissive: 0x0a3a66, depthWrite: false })); s.position.y = 1.8; m.group.add(s); m.parts.bubbleShield = s; }
  if (m.parts.bubbleShield) { m.parts.bubbleShield.visible = p.shield > 0; m.parts.bubbleShield.material.opacity = 0.15 + 0.05 * p.shield; }
  const anyPw = p.pw && (p.pw.zoom > 0 || p.pw.double > 0 || p.pw.big > 0);
  if (anyPw && !m.parts.aura) { const a = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 36), basicM(0xffffff, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); a.rotation.x = -Math.PI / 2; a.position.y = 0.06; m.group.add(a); m.parts.aura = a; }
  if (m.parts.aura) { m.parts.aura.visible = anyPw; if (anyPw) { m.parts.aura.material.color.setHex(p.pw.zoom > 0 ? POWERUPS.zoom.color : p.pw.double > 0 ? POWERUPS.double.color : POWERUPS.big.color); m.parts.aura.rotation.z += 0.05 * dt; } }
  if (p.stunT > 0 && !m.parts.stars) { const s = new THREE.Group(); for (let i = 0; i < 4; i++) mk(new THREE.OctahedronGeometry(0.12), basicM(0xffeb3b), Math.cos(i * 1.57) * 0.5, 0, Math.sin(i * 1.57) * 0.5, s, false); s.position.y = m.hipY + 2.5; m.group.add(s); m.parts.stars = s; }
  if (m.parts.stars) { m.parts.stars.visible = p.stunT > 0; m.parts.stars.rotation.y += 0.15 * dt; }
  if (p.hasPotato && !m.parts.potato) { const b = buildBomb(1.3); b.position.y = m.hipY + 2.65; m.group.add(b); m.parts.potato = b; }
  if (m.parts.potato) { m.parts.potato.visible = p.hasPotato; if (p.hasPotato) { m.parts.potato.rotation.y += 0.1 * dt; m.parts.potato.scale.setScalar(1 + Math.abs(Math.sin(performance.now() * 0.015)) * 0.15); } }
  if (p.carrying && !m.parts.ballC) { const b = mk(sphG(0.26, 16), new THREE.MeshStandardMaterial({ map: tennisTex().map, emissive: 0x2a3300 }), 0, -0.25, 0.75, m.parts.head); m.parts.ballC = b; }
  if (m.parts.ballC) m.parts.ballC.visible = !!p.carrying;
  if (m.parts.bubble) { m.parts.bubble.visible = (p.bubbleT || 0) > 0; }
  // gore: blood-soaked fur as health drops, dripping when maimed
  const hurt = gore === 'full' ? clamp(1 - p.hp / 100, 0, 1) : 0;
  m.mats[0].color.setRGB(1, 1 - hurt * 0.45, 1 - hurt * 0.5);
  if (gore === 'full' && (p.maimed || p.hp < 30) && dice() < 0.12 * dt) spawnParticle({ x: p.x + rand(-0.4, 0.4), y: 1.4, z: p.z + rand(-0.4, 0.4), vy: 0, mat: bloodMats[0], size: 0.5, life: 50, decal: dice() < 0.3 });
  m.mats.forEach(mt => mt.emissive.setRGB(p.flash, p.flash * 0.9, p.flash * 0.9));
  m.group.visible = p.invuln > 0 ? Math.floor(p.invuln / 5) % 2 === 0 : true;
  p.sync();
}
function idleAnim(p, t) {
  if (!p.model) return;
  const m = p.model;
  m.parts.tail.rotation.y = Math.sin(t * 0.0045 + p.id) * 0.5;
  m.parts.head.rotation.y = Math.sin(t * 0.0015 + p.id * 2) * 0.4;
  m.parts.legs[0].rotation.x = m.parts.legs[1].rotation.x = 0;
  poseArms(m);
}

// =====================================================================
