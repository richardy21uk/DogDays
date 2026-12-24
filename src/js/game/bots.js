// 12. BOT AI
// =====================================================================
function steer(px, pz, ang, dir) {
  const offs = [0, 0.45 * dir, -0.45 * dir, 0.95 * dir, -0.95 * dir, 1.5 * dir, -1.5 * dir, Math.PI];
  for (const off of offs) {
    const a = ang + off;
    let ok = true;
    for (const d of [1.4, 2.7]) if (isBlocked(px + Math.sin(a) * d, pz + Math.cos(a) * d, 1.1)) { ok = false; break; }
    if (ok) return { mx: Math.sin(a), mz: Math.cos(a) };
  }
  return { mx: Math.sin(ang), mz: Math.cos(ang) };
}
function findCover(p, threats) {
  const t = threats[0]; if (!t) return null;
  let best = null, bestScore = -Infinity;
  for (const o of obstacles) {
    if (!o.active) continue;
    const a = Math.atan2(o.x - t.x, o.z - t.z), cd = Math.max(o.hx, o.hz) + p.r + 0.9;
    const cx = o.x + Math.sin(a) * cd, cz = o.z + Math.cos(a) * cd;
    if (isBlocked(cx, cz, p.r + 0.2) || hasLOS(t.x, t.z, cx, cz, 0.1)) continue;
    let s = -Math.hypot(cx - p.x, cz - p.z) * 1.4 + Math.min(Math.hypot(cx - t.x, cz - t.z), 18) * 0.5 + (o.shifting ? 0 : 4.5);
    if (zoneOut(cx, cz, 2)) s -= 20;
    for (let i = 1; i < threats.length; i++) if (hasLOS(threats[i].x, threats[i].z, cx, cz, 0.1)) s -= 8;
    if (s > bestScore) { bestScore = s; best = { x: cx, z: cz, obs: o }; }
  }
  return best;
}
function nearestPickup(p, filter, maxD) {
  let best = null, bd = maxD;
  for (const pk of pickups) { if (!filter(pk.type)) continue; const d = Math.hypot(pk.x - p.x, pk.z - p.z); if (d < bd) { bd = d; best = pk; } }
  return best;
}
function botInput(p, dt) {
  const D = DIFF[difficulty], out = { mx: 0, mz: 0, shoot: false, reload: false, dash: false, bite: false, special: false };
  p.aiDecision -= dt;
  if (p.aiDecision <= 0) { p.aiDecision = rand(14, 45); if (dice() < 0.6) p.aiStrafe *= -1; p.aiJitter = (dice() - 0.5) * 2 * D.jitter; p.aiPause = dice() < 0.18 ? rand(8, 22) : 0; }
  p.aiPause = Math.max(0, (p.aiPause || 0) - dt);
  p.aiSpecCd = (p.aiSpecCd || 0) - dt;
  if (mode === 'potato') return botPotato(p, dt, D, out);
  const foes = [...enemiesOf(p), ...npcEnemies(p)];
  const goal = botGoal(p);
  if (!foes.length) {
    if (goal) { const st = steer(p.x, p.z, Math.atan2(goal[0] - p.x, goal[1] - p.z), p.aiStrafe); out.mx = st.mx; out.mz = st.mz; }
    return out;
  }
  let target = null, best = Infinity;
  if (p.aiBrave === undefined) p.aiBrave = 0.35 + dice() * 0.65;          // each bot gets its own nerve
  for (const e of foes) { const d = Math.hypot(e.x - p.x, e.z - p.z), s = d - (hasLOS(p.x, p.z, e.x, e.z) ? 8 : 0) - (e.type === 'boss' ? 4 : 0) - (e.hp !== undefined && e.hp < 40 ? 7 * p.aiBrave : 0) - (e === p.aiGrudge ? 6 : 0) - (e === p.aiTarget ? 3 : 0) + (players.length > 4 ? 3.5 * players.reduce((n, q) => n + (q !== p && q.alive && q.isBot && q.aiTarget === e ? 1 : 0), 0) : 0); if (s < best) { best = s; target = e; } }
  p.aiTarget = target;
  if (obj && obj.kind === 'fetch' && obj.carrier >= 0 && players[obj.carrier].team !== p.team && players[obj.carrier].alive) target = players[obj.carrier];
  const ex = target.x, ez = target.z, dist = Math.hypot(ex - p.x, ez - p.z);
  const clear = hasLOS(p.x, p.z, ex, ez);
  p.aiSee = clear ? p.aiSee + dt : 0;
  const w = WEAPONS[p.weapon], reloading = p.reloadT > 0, toE = Math.atan2(ex - p.x, ez - p.z);
  let ang = toE;
  const treat = nearestPickup(p, t => t === 'treat', 22);
  const loot = nearestPickup(p, t => t !== 'treat', p.weapon === 'blaster' ? 26 : 8);
  const finishHim = target.hp !== undefined && target.hp < 35 && clear && dist < 14 && p.hp > 25;   // smell blood: press in
  if (MODES[mode].zone && zoneOut(p.x, p.z, p.aiBrave > 0.7 && finishHim ? -1.5 : 1.2) && zoneR < ZONE_MAX - 1) { p.aiState = 'ZONE'; ang = Math.atan2(zoneCX - p.x, zoneCZ - p.z); }
  else if (p.hp < 30 + 25 * (1 - p.aiBrave) && treat && !finishHim) { p.aiState = 'HEAL'; ang = Math.atan2(treat.x - p.x, treat.z - p.z); }
  else if (!p.carrying && !finishHim && ((reloading && dist < 9 && p.aiBrave < 0.75) || (p.hp < 18 + 20 * (1 - p.aiBrave) && dist < 14))) {
    p.aiState = 'COVER';
    p.aiCoverT -= dt;
    if (!p.aiCover || p.aiCoverT <= 0 || !p.aiCover.obs.active || hasLOS(ex, ez, p.aiCover.x, p.aiCover.z, 0.1)) { p.aiCover = findCover(p, [target, ...foes.filter(f => f !== target)]); p.aiCoverT = 30; }
    if (p.aiCover) { const dc = Math.hypot(p.aiCover.x - p.x, p.aiCover.z - p.z); ang = dc > 0.7 ? Math.atan2(p.aiCover.x - p.x, p.aiCover.z - p.z) : toE + Math.PI / 2 * p.aiStrafe; }
    else ang = Math.atan2(p.x - ex, p.z - ez) + 0.5 * p.aiStrafe;
  }
  else if (loot && !goal) { p.aiState = 'LOOT'; ang = Math.atan2(loot.x - p.x, loot.z - p.z); }
  else if (finishHim) { p.aiState = 'PUSH'; ang = toE + 0.25 * p.aiStrafe; if (dist > 5 && p.dashCd <= 0 && dice() < 0.02 * dt * p.aiBrave) out.dash = true; }
  else if (!clear) { p.aiState = 'FLANK'; ang = toE + 0.65 * p.aiStrafe; }
  else {
    p.aiState = 'ENGAGE';
    const range = { kibble: 6, bone: 10, squeaky: 14, hose: 5, flea: 10, sniper: 20, frisbee: 12 }[p.weapon] || 12;
    const r2 = range * (1.15 - p.aiBrave * 0.45), fwd = dist > r2 + 2 ? 0.9 : dist < r2 - 2 ? -0.6 : 0.25 * p.aiBrave;
    const sa = toE + Math.PI / 2 * p.aiStrafe, side = (p.aiPause > 0 ? 0.15 : 0.85);
    ang = Math.atan2(Math.sin(toE) * fwd + Math.sin(sa) * side, Math.cos(toE) * fwd + Math.cos(sa) * side);
  }
  if (goal && p.aiState !== 'HEAL' && p.aiState !== 'ZONE' && (p.carrying || dist > 8 || p.aiState === 'LOOT')) { ang = Math.atan2(goal[0] - p.x, goal[1] - p.z); p.aiState = 'OBJECTIVE'; }
  if (dist < 2.9 + (target.r || 0) * 0.5) { out.bite = true; if (p.aiState === 'ENGAGE') ang = toE + 0.3 * p.aiStrafe; }
  let dx = 0, dz = 0, danger = false;
  for (const b of bullets) {
    if (b.owner === p || (b.owner && !canHurt(b.owner, p))) continue;
    const rx = p.x - b.mesh.position.x, rz = p.z - b.mesh.position.z, d = Math.hypot(rx, rz);
    if (d < 9 && d > 0.01) {
      const bs = Math.hypot(b.vx, b.vz) || 1;
      if ((rx * b.vx + rz * b.vz) / (d * bs) > 0.85) { const pa = Math.atan2(b.vx, b.vz) + Math.PI / 2 * p.aiStrafe; dx += Math.sin(pa) * 1.4; dz += Math.cos(pa) * 1.4; if (d < 4.5) danger = true; }
    }
  }
  if (Math.hypot(dx, dz) > 0.1 && dice() < D.dodge * (1.1 - p.aiBrave * 0.45)) {
    ang = Math.atan2(Math.sin(ang) * 0.6 + dx, Math.cos(ang) * 0.6 + dz);
    if (danger && p.dashCd <= 0 && dice() < D.dodge * 0.08 * dt) out.dash = true;
  }
  if (p.specCd <= 0 && p.aiSpecCd <= 0) {
    const sp = SPECIALS[bIdx(p)].id;
    const use = (sp === 'slide' && danger) || (sp === 'blink' && ((p.hp < 35 && dist < 10) || (dist > 14 && clear && !goal))) || (sp === 'snort' && dist < 4.2) || (sp === 'charge' && dist < 9 && clear && Math.abs(wrapAngle(toE - p.angle)) < 0.3);
    if (use) { out.special = true; p.aiSpecCd = rand(60, 180); }
  }
  if (p.bombs > 0 && p.aiBombCd <= 0 && dist > 6 && dist < 18 && p.aiState !== 'ZONE' && (!clear || dice() < 0.012 * dt)) {
    p.aiBombCd = rand(260, 480);
    p.angle = toE + rand(-0.06, 0.06) * (1 + D.jitter * 4);
    out.throwDist = clamp(dist + rand(-1.2, 1.2) * (1 + D.jitter * 3), 2, 20);
  }
  if (p.aiState === 'ENGAGE' && dist > 9 && dist < 16 && p.dashCd <= 0 && p.aiBrave > 0.6 && dice() < 0.006 * dt) out.dash = true;
  const st = steer(p.x, p.z, ang, p.aiStrafe);
  out.mx = st.mx; out.mz = st.mz;
  const tf = dist / w.speed * D.lead, tvx = target.vx || 0, tvz = target.vz || 0;
  const lx = ex + tvx * tf, lz = ez + tvz * tf;
  const useLead = hasLOS(p.x, p.z, lx, lz);
  const want = Math.atan2((useLead ? lx : ex) - p.x, (useLead ? lz : ez) - p.z) + p.aiJitter * (dist > 6 ? 1 : 0.3);
  const diff = wrapAngle(want - p.angle);
  p.angle += clamp(diff, -D.turn * dt, D.turn * dt);
  out.shoot = !reloading && !p.carrying && clear && Math.abs(diff) < D.cone && dist < 26 && p.aiSee > D.react && !(p.weapon === 'kibble' && dist > 11) && !(p.weapon === 'hose' && dist > 7) && !(p.weapon === 'flea' && dist > 16);
  out.reload = !reloading && !clear && p.mag < w.mag && p.mag <= Math.ceil(w.mag / 3) && (p.reserve === Infinity || p.reserve > 0);
  return out;
}

// =====================================================================
