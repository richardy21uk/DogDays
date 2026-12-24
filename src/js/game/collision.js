// 9. COLLISION / LOS HELPERS
// =====================================================================
const WALL_GAP = 0.42;      // room for a muzzle between a dog and the wall
function isBlocked(x, z, pad = 1.2) {
  if (Math.abs(x) > HALF - pad || Math.abs(z) > HALF - pad) return true;
  for (const o of obstacles) if (o.active && Math.abs(x - o.x) < o.hx + pad && Math.abs(z - o.z) < o.hz + pad) return true;
  return false;
}
function hasLOS(x1, z1, x2, z2, pad = 0.15) {
  const dist = Math.hypot(x2 - x1, z2 - z1), steps = Math.max(6, Math.ceil(dist / 0.6));
  for (let s = 1; s < steps; s++) {
    const t = s / steps, px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t;
    for (const o of obstacles) if (o.active && Math.abs(px - o.x) < o.hx + pad && Math.abs(pz - o.z) < o.hz + pad) return false;
  }
  return true;
}
// Obstacles collide as rounded rectangles, so dogs slide round corners instead of catching on them.
const ROUND = 0.5;
function resolvePlayer(p, inX = 0, inZ = 0) {
  let nx = 0, nz = 0, hitObs = null, deepest = 0;
  for (let pass = 0; pass < 2; pass++) for (const o of obstacles) {
    if (!o.active) continue;
    const c = Math.min(ROUND, o.hx - 0.05, o.hz - 0.05), ex = o.hx - c, ez = o.hz - c, rr = p.r + c;
    const cx = clamp(p.x, o.x - ex, o.x + ex), cz = clamp(p.z, o.z - ez, o.z + ez);
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= rr) continue;
    let ux, uz;
    if (d > 1e-4) { ux = dx / d; uz = dz / d; }
    else { const px = ex - Math.abs(p.x - o.x), pz = ez - Math.abs(p.z - o.z); if (px < pz) { ux = Math.sign(p.x - o.x) || 1; uz = 0; } else { ux = 0; uz = Math.sign(p.z - o.z) || 1; } }
    const pen = rr - d;
    p.x += ux * pen; p.z += uz * pen;
    nx += ux; nz += uz;
    if (pen > deepest) { deepest = pen; hitObs = o; }
  }
  if (hitObs) {
    const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    const vn = p.vx * nx + p.vz * nz;
    if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
    // Corner assist: pushing straight into a face near its edge slides you round it
    const il = Math.hypot(inX, inZ);
    if (il > 0.3 && -(inX * nx + inZ * nz) / il > 0.8) {
      const tx = -nz, tz = nx;
      const along = (p.x - hitObs.x) * tx + (p.z - hitObs.z) * tz;
      const half = Math.abs(tx) * hitObs.hx + Math.abs(tz) * hitObs.hz;
      if (Math.abs(along) > half - 1.4) { const sgn = Math.sign(along) || 1; p.vx += tx * sgn * 0.09; p.vz += tz * sgn * 0.09; }
    }
  }
  for (const q of players) {
    if (q === p || !q.alive) continue;
    const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), m = p.r + q.r;
    if (d < m && d > 1e-3) { const push = (m - d) / 2; p.x += dx / d * push; p.z += dz / d * push; q.x -= dx / d * push; q.z -= dz / d * push; }
  }
  const wl = HALF - p.r - WALL_GAP; p.x = clamp(p.x, -wl, wl);
  p.z = clamp(p.z, -wl, wl);
}

// =====================================================================
