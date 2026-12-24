// 20. MAIN LOOP
// =====================================================================
let turnN = 0;
function update(dt, t) {
  updateEffects(dt);
  updatePodium(dt, t);
  pickups.forEach(pk => { pk.t += 0.05 * dt; pk.inner.rotation.y += 0.03 * dt; pk.inner.position.y = 1.1 + Math.sin(pk.t) * 0.18; });
  obstacles.forEach(o => { o.mesh.position.y += (o.targetY - o.mesh.position.y) * Math.min(1, 0.12 * dt); });
  if (centerT > 0) { centerT -= dt; if (centerT <= 0) hideCenter(); }
  if (annT > 0) { annT -= dt; if (annT <= 0) hide('announce'); }

  if (netRole === 'client') { clientUpdate(dt, t); return; }
  if (netRole === 'host') netTick(dt);
  if (state === 'menu') { players.forEach(p => idleAnim(p, t)); return; }

  aimRay();
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const md = MODES[mode];

  if (state === 'countdown') {
    const before = Math.ceil(stateTimer / 60);
    if (gateOpen(dt)) stateTimer -= dt;
    const after = Math.ceil(stateTimer / 60);
    if (after !== before && after > 0) { showCenter(String(after), $('centerSub').textContent, 0); fx('beep'); }
    if (stateTimer <= 0) { state = 'playing'; showCenter('BARK!', '', 45); fx('go'); }
  } else if (state === 'playing') {
    roundTime += dt;
    shiftTimer += dt;
    if (shiftTimer >= 900) {
      shiftTimer = 0;
      obstacles.forEach(o => { if (o.shifting && !o.dead) { o.active = !o.active; o.targetY = o.active ? 0 : -2.6; } });
      fx('shift'); addShake(0.15);
    }
    pickupTimer += dt;
    if (pickupTimer >= 360 * 4 / Math.max(4, players.length)) { pickupTimer = 0; spawnPickup(); }
    if (md.zone) {
      const prev = zoneR;
      const zs = zoneAt(roundTime); zoneR = zs.r;
      if (zs.shrinking && !p_zoneWasShrinking) { try { sfx.zone(); sfx.whoosh && sfx.whoosh(); } catch (e) {} }
      if (!zs.shrinking && !zs.last && zs.next <= 3 && zs.next !== p_zoneTick) { p_zoneTick = zs.next; wplay('tickH', 0.7, 1 + (3 - zs.next) * 0.12, 0); }
      p_zoneWasShrinking = zs.shrinking;
      if (zs.last && netRole !== 'client') {            // final circle wanders so nobody can camp the middle
        if (!zoneDrift.t || Math.hypot(zoneDrift[0] - zoneCX, zoneDrift[1] - zoneCZ) < 0.3) { const a = dice() * 6.283, d = dice() * (HALF - ZONE_MIN - 3); zoneDrift = [Math.cos(a) * d, Math.sin(a) * d]; zoneDrift.t = 1; }
        const dx = zoneDrift[0] - zoneCX, dz = zoneDrift[1] - zoneCZ, L = Math.hypot(dx, dz) || 1, st = Math.min(L, 0.018 * dt);
        zoneCX += dx / L * st; zoneCZ += dz / L * st;
      }
      if (prev === ZONE_MAX && zoneR < ZONE_MAX) { fx('zone'); catcherCall(); if (netRole === 'host') netEvents.push(['f']); }
    } else zoneR = ZONE_MAX;
    if (md.timed && roundTime >= DM_TIME) { endMatch(); return; }
    updateMode(dt); if (state !== 'playing') return;
    updateHazard(dt); updateStrikes(dt); updateGas(dt); updateNpcs(dt);
  } else if (state === 'roundEnd') {
    stateTimer -= dt;
    if (stateTimer <= 0) { if (roundEnd_matchOver) endMatch(); else startRound(); return; }
  }
  updateZoneVisual(t);
  if (state !== 'matchEnd') { const n = players.length; turnN = (turnN + 1) % 5040; for (let i = 0; i < n; i++) updatePlayer(players[turnN & 1 ? n - 1 - i : i], dt, pads); }      // take turns going first: the first dog in the list used to win most close calls
  updateBullets(dt);
  updateBombs(dt);
  drawArc(players.filter(p => p.alive && p.charging && localHuman(p)).map(p => ({ p, D: throwDist(p), kind: p.throwType })));
  drawLaser(players.find(p => localHuman(p) && p.alive && p.weapon === 'sniper'));
  renderObjective(obj, t); renderHazard(hz, hzStatic, t); renderStrikes(strikes, t); renderGas(gas, t);
  if (waveState) waveInfo = { wave: waveState.wave, left: npcs.filter(n => n.alive && n.type !== 'mailman').length + waveState.queue.length };
  potatoInfo = obj && obj.kind === 'potato' ? { holder: obj.holder, fuse: obj.fuse } : { holder: -1, fuse: 0 };
}
function updateZoneVisual(t) {
  if (zoneMesh) {
    const vis = MODES[mode] && MODES[mode].zone && (state === 'playing' || state === 'roundEnd') && zoneR < HALF * 1.45;
    zoneMesh.visible = zoneRing.visible = vis;
    zoneMesh.scale.set(zoneR, 1, zoneR); zoneRing.scale.set(zoneR, zoneR, 1); zoneMesh.position.x = zoneRing.position.x = zoneCX; zoneMesh.position.z = zoneRing.position.z = zoneCZ;
    zoneMesh.material.opacity = 0.12 + Math.sin(t * 0.005) * 0.05;
  }
}
let lastT = performance.now(), timeScale = 1;
var frame;      // set up further down

// =====================================================================
