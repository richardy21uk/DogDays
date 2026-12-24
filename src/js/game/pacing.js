// dogs take more hits before they drop, so a round has time to breathe and the closing ring matters
let TOUGH = 0.33;
{ const bD = damage; damage = function (t, amt, attacker, dx, dz, cause) { return bD(t, attacker && players.includes(attacker) && mode !== 'waves' && mode !== 'potato' ? amt * TOUGH : amt, attacker, dx, dz, cause); }; }
// starting spots are shuffled every round, and with more than four dogs they sit on an even ring so nobody starts boxed in
{ const bS = spawnAll; spawnAll = function () {
  if (state === 'menu' || isTeam() || mode === 'waves' || practice || netRole === 'client') return bS();
  const n = players.length, custom = !!customLayout(), R = HALF * 0.78, spots = [];
  for (let i = 0; i < n; i++) { if (n <= 4 || custom) { spots.push([...players[i].cfg.spawn]); continue; } const a = (i + 0.5) / n * Math.PI * 2; spots.push([Math.sin(a) * R, Math.cos(a) * R]); }
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  players.forEach((p, i) => { let [x, z] = spots[i]; for (let k = 0; k < 60 && isBlocked(x, z, 1.5); k++) { const a = k * 2.4, r = 0.35 * Math.sqrt(k + 1) * 1.6; x = clamp(spots[i][0] + Math.sin(a) * r, -HALF + 2, HALF - 2); z = clamp(spots[i][1] + Math.cos(a) * r, -HALF + 2, HALF - 2); } p.spawn(x, z); p.angle = Math.atan2(-x, -z); p.sync(); });
}; }

// ================= BLOOD, GIBS AND RAGDOLLS =================
