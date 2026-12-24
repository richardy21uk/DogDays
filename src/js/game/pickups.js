// 16. PICKUPS
// =====================================================================
const EDGE_GUNS = ['sniper', 'bone', 'squeaky', 'flea', 'tennis'], atEdge = pk => players.length > 4 && Math.max(Math.abs(pk.x), Math.abs(pk.z)) > HALF * 0.74;
const pickupRoom = () => Math.max(5, players.length + 1);      // more dogs, more to pick up
function spawnPickup(forceType) {
  if (pickups.length >= pickupRoom() || (!cfg.pickups && !forceType)) return;
  let type = forceType; const far = !type && players.length > 4 && dice() < 0.45;      // in big matches the best things turn up out by the walls
  if (far) type = cfg.powerups && dice() < 0.3 ? pick(['big', 'double', 'shield']) : pick(EDGE_GUNS);
  if (!type) {
    const r = dice();
    if (r < 0.2) type = 'treat';
    else if (r < 0.38 && cfg.powerups) type = pick(Object.keys(POWERUPS));
    else if (r < 0.56) type = pick(Object.keys(THROWABLES));
    else type = pick(Object.keys(WEAPONS).filter(k => k !== 'blaster'));
  }
  for (let tries = 0; tries < 40; tries++) {
    let x = rand(-15 * AS, 15 * AS), z = rand(-15 * AS, 15 * AS); if (far && tries < 30) { const e = (dice() < 0.5 ? -1 : 1) * rand(0.76, 0.9) * HALF, q = rand(-0.85, 0.85) * HALF; if (dice() < 0.5) { x = e; z = q; } else { x = q; z = e; } }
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
