// 11. COMBAT
// =====================================================================
function startReload(p) {
  if (!p.alive || p.reloadT > 0) return;
  const w = WEAPONS[p.weapon];
  if (p.mag >= w.mag || (p.reserve !== Infinity && p.reserve <= 0)) return;
  p.reloadDur = p.reloadT = w.reload;
  fx('reloadStart', p.id, p.weapon);
}
function fire(p) {
  if (p.cooldown > 0 || p.reloadT > 0 || !p.alive || p.carrying) return;
  if (p.mag <= 0) { startReload(p); return; }
  const w = WEAPONS[p.weapon];
  p.cooldown = w.rate / (p.pw.double > 0 ? 2 : 1); p.mag--;
  p.recoil = p.weapon === 'hose' || p.weapon === 'flea' ? 0.35 : 1;
  if (p.st) p.st.shots++;
  if (p.weapon !== 'hose' || (p.hoseN = (p.hoseN | 0) + 1) % 3 === 1) fx('shot', p.id, p.weapon);      // sound, flash and shake all hang off this one event, here and on everyone else's screen
  const mx = p.x + Math.sin(p.angle) * 1.9 * p.sizeMul, mz = p.z + Math.cos(p.angle) * 1.9 * p.sizeMul;
  for (let i = 0; i < w.count; i++) {
    const a = p.angle + (dice() - 0.5) * w.spread;
    const spd = w.speed * (p.weapon === 'kibble' || p.weapon === 'hose' ? rand(0.85, 1.15) : 1);
    const mesh = buildProjectile(p.weapon);
    mesh.position.set(mx, 1.5, mz);
    mesh.rotation.y = a;
    scene.add(mesh);
    bullets.push({ id: bulletIdC++, mesh, type: p.weapon, owner: p, team: p.team, vx: Math.sin(a) * spd, vz: Math.cos(a) * spd, speed: spd, dmg: w.dmg * (p.golden ? 1.35 : 1), life: w.life, age: 0, bounces: w.bounces || 0, hit: new Set(), trailT: 0, curve: w.curve ? (dice() < 0.5 ? -1 : 1) * w.curve : 0 });
  }
  if (p.mag <= 0) {
    if (p.weapon !== 'blaster' && p.reserve <= 0) { fx('dry', p.id); p.setWeapon('blaster'); }
    else startReload(p);
  }
}
function bite(p) {
  if (p.biteCd > 0 || !p.alive) return;
  p.biteCd = 38; p.biteAnim = 12;
  fx('chomp');
  const dmg = 28 * (p.pw.big > 0 ? 1.5 : 1);
  for (const t of enemiesOf(p)) {
    const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2.9 * p.sizeMul && Math.abs(wrapAngle(Math.atan2(dx, dz) - p.angle)) < 0.95) damage(t, dmg, p, dx, dz, 'bite');
  }
  for (const n of npcEnemies(p)) {
    const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2.9 * p.sizeMul + n.r * 0.5 && Math.abs(wrapAngle(Math.atan2(dx, dz) - p.angle)) < 1.0) hitNpc(n, dmg, p, dx, dz);
  }
}
const BOMB = { max: 4, fuse: 95, radius: 5.2, dmg: 72 };

function canHurt(a, t) {
  if (!a) return true;
  if (a === t || mode === 'waves') return false;
  if (isTeam() && a.team === t.team && !cfg.ff) return false;
  return true;
}
function damage(t, amt, attacker, dx, dz, cause) {
  if (!t.alive || t.invuln > 0 || state !== 'playing') return;
  const selfBlast = attacker === t && ['bomb', 'cluster', 'strike'].includes(cause);
  if (attacker && !selfBlast && !canHurt(attacker, t)) return;
  const L = Math.hypot(dx, dz) || 1;
  if (mode === 'potato' && !['potato', 'zone', 'mower', 'wave', 'crane'].includes(cause)) {
    const kb = cause === 'bite' ? 0.75 : Math.min(0.55, amt * 0.03 + 0.12);
    t.kx += dx / L * kb; t.kz += dz / L * kb; t.flash = 0.6;
    if (t.yelpCd <= 0) { fx('yelp', t.id); t.yelpCd = 10; }
    return;
  }
  if (t.shield > 0 && cause !== 'zone') { t.shield--; if (t.shield <= 0) t.pw.shield = 0; shieldFx(t); t.kx += dx / L * 0.1; t.kz += dz / L * 0.1; return; }
  if (t.pw.big > 0) amt *= 0.8;
  if (t.chargeT > 0) amt *= 0.4;      // head down: a charging dog shrugs most of it off
  t.hp -= amt; t.flash = 1; t.hurtT = 18; if (attacker && attacker !== t) t.aiGrudge = attacker;
  if (attacker && attacker.st && attacker !== t) { attacker.st.dmg += amt; attacker.st.hits++; }
  const kb = cause === 'bite' ? 0.5 : cause === 'charge' ? 0.9 : Math.min(0.35, amt * 0.014) + ((WEAPONS[cause] && WEAPONS[cause].knock) || 0);
  t.kx += dx / L * kb; t.kz += dz / L * kb;
  if (cause === 'hose') t.slowT = Math.max(t.slowT, 25);
  if (t.yelpCd <= 0) { fx('yelp', t.id); fx('hit'); t.yelpCd = 10; }
  if (cause !== 'hose' || dice() < 0.15) bleed(t.x, t.z, dx / L, dz / L, false);
  addShake(localHuman(attacker) || localHuman(t) ? 0.25 : 0.06);
  hurtFrom(t, attacker); if (netRole === 'host') netEvents.push(['h', t.id, attacker ? attacker.id : -1]);
  maimCheck(t);
  if (t.hp <= 0) kill(t, attacker, cause, dx / L, dz / L);
}
function kill(t, attacker, cause, dx = 0, dz = 0) {
  if (!t.alive) return;
  t.alive = false; t.hp = 0; t.deaths++; if (t.st) t.st.deaths++;
  const boom = ['bomb', 'cluster', 'strike', 'potato', 'crane'].includes(cause);
  bleed(t.x, t.z, dx, dz, true);
  if (gore === 'full') bleed(t.x, t.z, -dx * 0.5, -dz * 0.5, true, 1.0);
  goreBurst(t.x, t.z, boom);
  dismember(t, dx * (boom ? 2 : 1), dz * (boom ? 2 : 1));
  fx('splat'); addShake(0.55);
  if (netRole === 'host') netEvents.push(['k', t.id, attacker ? attacker.id : -1, cause, r2(dx), r2(dz)]);
  killFeed(killMsg(t, attacker, cause));
  t.streak = 0; t.catStreak = 0; t.carrying = false; t.hasPotato = false; t.charging = false;
  if (obj && obj.kind === 'fetch' && obj.carrier === t.id) { obj.carrier = -1; obj.bx = r1(t.x); obj.bz = r1(t.z); }
  if (attacker && attacker !== t) {
    attacker.streak++;
    if (attacker.st) { attacker.st.kills++; if (cause === 'bite') attacker.st.biteKills++; if (boom) attacker.st.bombKills++; }
    if (!firstBlood) { firstBlood = true; announce('FIRST BLOOD!'); }
    else if (roundTime - attacker.lastKillAt < 200) { attacker.multi++; announce(attacker.multi >= 3 ? `${attacker.name}: TRIPLE KILL!` : `${attacker.name}: DOUBLE KILL!`); }
    else attacker.multi = 1;
    if (roundTime - attacker.lastKillAt >= 200) attacker.multi = 1;
    attacker.lastKillAt = roundTime;
    onKillStreak(attacker);
  }
  if (MODES[mode].respawn) { if (mode === 'dm') { if (attacker && attacker !== t) attacker.frags++; else t.frags--; } t.respawnT = 130; }
  else checkRoundEnd();
}
var killMsg;      // set up further down
const localHuman = p => p && !p.isBot && !p.remotePeer;
function catcherCall() { killFeed('🚐 <b>The Dog Catcher is coming!</b>'); casterSpeak('The Dog Catcher is coming!'); }
function killFeed(html) {
  const el = document.createElement('div');
  el.className = 'kf'; el.innerHTML = html;
  const kf = document.getElementById('killfeed');
  kf.prepend(el);
  while (kf.children.length > 6) kf.lastChild.remove();
  setTimeout(() => el.remove(), 5000);
}

// =====================================================================
