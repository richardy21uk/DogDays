// 16. PICKUPS
// =====================================================================
const pickupRoom = () => Math.max(5, players.length + 1);      // more dogs, more to pick up
function spawnPickup(forceType) {
  if (pickups.length >= pickupRoom() || (!cfg.pickups && !forceType)) return;
  let type = forceType;
  if (!type) {
    const r = dice();
    if (r < 0.2) type = 'treat';
    else if (r < 0.38 && cfg.powerups) type = pick(Object.keys(POWERUPS));
    else if (r < 0.56) type = pick(Object.keys(THROWABLES));
    else type = pick(Object.keys(WEAPONS).filter(k => k !== 'blaster'));
  }
  for (let tries = 0; tries < 40; tries++) {
    const x = rand(-15 * AS, 15 * AS), z = rand(-15 * AS, 15 * AS);
    if (isBlocked(x, z, 1.6) || (MODES[mode].zone && zoneOut(x, z, 3))) continue;
    if (pickups.some(pk => Math.hypot(pk.x - x, pk.z - z) < 5)) continue;
    if (players.some(p => p.alive && Math.hypot(p.x - x, p.z - z) < 3)) continue;
    const model = buildPickupModel(type);
    model.group.position.set(x, 0, z);
    scene.add(model.group);
    pickups.push({ id: pickupIdC++, group: model.group, inner: model.inner, x, z, type, t: rand(0, 6) });
    return;
  }
}
function clearPickups() { pickups.forEach(pk => scene.remove(pk.group)); pickups = []; }

// =====================================================================
