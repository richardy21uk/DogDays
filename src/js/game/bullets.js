// 15. BULLETS
// =====================================================================
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; if (!b) continue;      // a knockout can end the round and clear the shots while we're still going through them
    const m = b.mesh; b.age += dt; b.life -= dt;
    if (b.type === 'squeaky') {
      let tgt = null, bd = 30;
      for (const e of [...enemiesOf(b.owner), ...npcEnemies(b.owner)]) { const d = Math.hypot(e.x - m.position.x, e.z - m.position.z); if (d < bd) { bd = d; tgt = e; } }
      if (tgt) {
        const cur = Math.atan2(b.vx, b.vz), want = Math.atan2(tgt.x - m.position.x, tgt.z - m.position.z);
        const na = cur + clamp(wrapAngle(want - cur), -WEAPONS.squeaky.homing * dt, WEAPONS.squeaky.homing * dt);
        b.vx = Math.sin(na) * b.speed; b.vz = Math.cos(na) * b.speed;
      }
      m.rotation.y = Math.atan2(b.vx, b.vz);
      m.position.y = 1.5 + Math.sin(b.age * 0.4) * 0.15;
      if (dice() < 0.02 * dt) fx('squeak');
    } else if (b.type === 'bone') {
      m.rotation.y += 0.45 * dt;
      if (b.age > 26 && b.owner.alive) {
        const cur = Math.atan2(b.vx, b.vz), want = Math.atan2(b.owner.x - m.position.x, b.owner.z - m.position.z);
        const na = cur + clamp(wrapAngle(want - cur), -0.13 * dt, 0.13 * dt);
        b.vx = Math.sin(na) * b.speed; b.vz = Math.cos(na) * b.speed;
        if (Math.hypot(b.owner.x - m.position.x, b.owner.z - m.position.z) < 1.5) { b.life = 0; const o = b.owner; if (o.weapon === 'bone' && !b.npc) { if (o.reloadT > 0) { o.reserve++; o.reloadT = Math.max(1, o.reloadT * 0.6); } else o.mag = Math.min(WEAPONS.bone.mag, o.mag + 1); fx('boneCatch', o.id); } }      // caught: that one's yours to throw again
      }
    } else if (b.type === 'frisbee') {
      const a = Math.atan2(b.vx, b.vz) + b.curve * dt; b.vx = Math.sin(a) * b.speed; b.vz = Math.cos(a) * b.speed; m.rotation.y += 0.5 * dt;
    } else if (b.type === 'hose') {
      m.position.y = Math.max(0.3, 1.5 - b.age * 0.04); m.scale.setScalar(1 + b.age * 0.05);
    } else if (b.type === 'blaster') {
      m.scale.setScalar(1 + b.age * 0.008);
    } else if (b.type === 'tennis') {
      m.position.y = 1.0 + Math.abs(Math.sin(b.age * 0.18)) * 1.0;
    }
    let remove = b.life <= 0;
    const w = WEAPONS[b.type] || {};
    const dist = Math.hypot(b.vx, b.vz) * dt, steps = Math.max(1, Math.ceil(dist / 0.45));
    for (let s = 0; s < steps && !remove; s++) {
      m.position.x += b.vx * dt / steps; m.position.z += b.vz * dt / steps;
      const x = m.position.x, z = m.position.z;
      if (Math.abs(x) > HALF - 0.3 || Math.abs(z) > HALF - 0.3) {
        if (b.type === 'bone' && !b.back && b.owner && b.owner.alive && !b.npc) {      // off the wall and home again
          b.back = 1; b.age = Math.max(b.age, 27); impactFx('bone', x, m.position.y, z); m.position.x = clamp(x, -HALF + 0.31, HALF - 0.31); m.position.z = clamp(z, -HALF + 0.31, HALF - 0.31);
          const a = Math.atan2(b.owner.x - m.position.x, b.owner.z - m.position.z); b.vx = Math.sin(a) * b.speed; b.vz = Math.cos(a) * b.speed;
        } else if (b.bounces > 0) {
          b.bounces--; fx('bounce', b.type, r1(x), r1(z)); if (b.type === 'tennis') b.dmg *= 1.18;
          if (Math.abs(x) > HALF - 0.3) { b.vx *= -1; m.position.x = Math.sign(x) * (HALF - 0.31); }
          if (Math.abs(z) > HALF - 0.3) { b.vz *= -1; m.position.z = Math.sign(z) * (HALF - 0.31); }
        } else { remove = true; impactFx(b.type, x, m.position.y, z); }
        continue;
      }
      for (const o of obstacles) {
        if (!o.active) continue;
        const ox = Math.abs(x - o.x), oz = Math.abs(z - o.z);
        if (ox < o.hx + 0.2 && oz < o.hz + 0.2) {
          if (b.bounces > 0) {
            b.bounces--; fx('bounce', b.type, r1(x), r1(z)); if (b.type === 'tennis') b.dmg *= 1.18;
            if ((o.hx + 0.2 - ox) < (o.hz + 0.2 - oz)) { b.vx *= -1; m.position.x = o.x + Math.sign(x - o.x) * (o.hx + 0.21); }
            else { b.vz *= -1; m.position.z = o.z + Math.sign(z - o.z) * (o.hz + 0.21); }
          } else { remove = true; impactFx(b.type, x, m.position.y, z); hitCover(o, b.dmg || 10, x, z); }
          break;
        }
      }
      if (remove) break;
      for (const p of players) {
        if (!p.alive || p === b.owner || b.hit.has(p) || (p.lowT > 0 && !(p.slideT > 0 && p.slideT < 25))) continue;
        if (b.npc ? false : (b.owner && !canHurt(b.owner, p))) continue;
        if (Math.hypot(x - p.x, z - p.z) < p.r + 0.35) {
          b.hit.add(p);
          damage(p, b.dmg, b.npc ? null : b.owner, b.vx, b.vz, b.npc ? 'cat' : b.type); hitDogFX(b);
          if (b.type !== 'bone' && !w.pierce) { remove = true; break; }
        }
      }
      if (remove || b.npc) continue;
      for (const n of npcs) {
        if (!n.alive || b.hit.has(n) || !canHitNpc(b.owner, n)) continue;
        if (Math.hypot(x - n.x, z - n.z) < n.r + 0.35) {
          b.hit.add(n); hitNpc(n, b.dmg, b.owner, b.vx, b.vz); hitDogFX(b);
          if (b.type !== 'bone' && !w.pierce) { remove = true; break; }
        }
      }
    }
    if (remove) { scene.remove(m); if (bullets[i] === b) bullets.splice(i, 1); }
  }
}

// =====================================================================
