function placeLamps() {
  if (!theme || !theme.lamps || !arenaGroup) { return; }
  const spots = [], free = (x, z) => !isBlocked(x, z, 0.7) && Math.abs(x) < HALF && Math.abs(z) < HALF;
  if (themeKey === 'night') { const k = HZ_BAND.night * AS + 0.85; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { let x = sx * HALF * 0.5; for (let i = 0; i < 24 && !free(x, sz * k); i++) x = sx * HALF * 0.5 + (i % 2 ? 1 : -1) * (i + 1) * 0.35; spots.push([x, sz * k, sz > 0 ? Math.PI / 2 : -Math.PI / 2]); } }   // on the pavement, leaning over the road
  else { const e = HALF - 0.55; spots.push([-e, 0, 0], [e, 0, Math.PI], [0, -e, -Math.PI / 2], [0, e, Math.PI / 2]); }                              // against the walls, facing in
  spots.forEach(([x, z, r], i) => {
    const g = new THREE.Group(), m = M.metal('lamp', '#37474f'); mk(cylG(0.22, 0.28, 0.3, 14), m, 0, 0.15, 0, g); mk(cylG(0.09, 0.13, 4.6, 12), m, 0, 2.4, 0, g);
    mk(cachedGeo('lamparm', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(0.05, 5.15, 0), new THREE.Vector3(1.0, 5.1, 0)), 14, 0.07, 8)), m, 0, 0, 0, g);
    mk(cachedGeo('lamphood', () => new THREE.CylinderGeometry(0.12, 0.34, 0.26, 18)), m, 1.05, 5.0, 0, g); mk(cachedGeo('lampbulb', () => new THREE.SphereGeometry(0.22, 14, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2)), basicM(0xffe7a8), 1.05, 4.88, 0, g, false);
    g.position.set(x, 0, z); g.rotation.y = r; arenaGroup.add(g); const l = lampLights[i]; if (l) l.position.set(x + Math.cos(r) * 1.05, 4.6, z - Math.sin(r) * 1.05);
  });
}
addLamp = function () {};

// ================= NO MORE FLICKER: two faces in exactly the same place fight over who gets drawn =================
function antiFlicker(root) {
  const B = []; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4();
  root.traverse(o => { if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return; mm.multiplyMatrices(inv, o.matrixWorld); const e = mm.elements; const ax = [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]]; if (ax.some(v => Math.max(...v.map(Math.abs)) < 0.999 * Math.hypot(...v))) return; const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv); B.push({ o, mn: b.min.toArray(), mx: b.max.toArray(), ax }); });
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.o.material === b.o.material) continue;
    for (let k = 0; k < 3; k++) { const u = (k + 1) % 3, v = (k + 2) % 3, ou = Math.min(a.mx[u], b.mx[u]) - Math.max(a.mn[u], b.mn[u]), ov = Math.min(a.mx[v], b.mx[v]) - Math.max(a.mn[v], b.mn[v]); if (ou < 0.03 || ov < 0.03) continue;
      if (Math.abs(a.mx[k] - b.mx[k]) < 0.006 || Math.abs(a.mn[k] - b.mn[k]) < 0.006) { const small = (a.mx[u] - a.mn[u]) * (a.mx[v] - a.mn[v]) < (b.mx[u] - b.mn[u]) * (b.mx[v] - b.mn[v]) ? a : b, L = small.mx[k] - small.mn[k], loc = small.ax.findIndex(w => Math.abs(w[k]) > 0.9 * Math.hypot(...w)); if (loc < 0) continue; const f = (L + 0.05) / L; small.o.scale.setComponent(loc, small.o.scale.getComponent(loc) * f); small.mn[k] -= 0.025; small.mx[k] += 0.025; } } }
}
{ const b = addObstacle; addObstacle = function (...a) { const n = obstacles.length; b(...a); if (obstacles.length > n) try { antiFlicker(obstacles[obstacles.length - 1].mesh); } catch (e) { console.warn('flicker', e); } }; }
// a tidier forklift
PROPS.forklift = () => {
  const g = new THREE.Group(), y = stdM(0xf6b52a, { roughness: 0.45, metalness: 0.15 }), blk = M.metal('fork', '#333c42'), seat = stdM(0x23262b, { roughness: 0.9 }), box = (w, h, d, m, x, yy, z, s = true) => mk(boxG(w, h, d), m, x, yy, z, g, s);
  box(1.75, 0.55, 1.2, y, -0.05, 0.72, 0); box(0.62, 0.85, 1.28, y, -1.02, 0.98, 0); box(0.5, 0.16, 0.9, blk, -1.02, 1.49, 0, false); box(0.5, 0.42, 1.06, y, 0.62, 1.12, 0);                       // chassis, counterweight, dash
  box(0.62, 0.18, 0.62, seat, -0.36, 1.09, 0, false); const bk = box(0.14, 0.62, 0.6, seat, -0.7, 1.42, 0, false); bk.rotation.z = 0.14;                                                   // seat
  const w = mk(torG(0.19, 0.03, 20), seat, 0.34, 1.52, 0, g, false); w.rotation.set(0, Math.PI / 2, 0.5, 'YXZ'); mk(cylG(0.025, 0.025, 0.36, 8), blk, 0.45, 1.4, 0, g, false).rotation.z = 0.6;
  for (const z of [-0.52, 0.52]) { mk(cylG(0.045, 0.045, 1.62, 10), blk, -1.0, 2.2, z, g); const f = mk(cylG(0.045, 0.045, 1.72, 10), blk, 0.6, 2.14, z, g); f.rotation.z = 0.13; }
  for (const z of [-0.52, 0.52]) box(1.62, 0.07, 0.09, blk, -0.25, 3.02, z); for (let i = 0; i < 5; i++) box(0.07, 0.06, 0.98, blk, -0.95 + i * 0.35, 3.02, 0, false);                      // roll cage, open so you can see in
  for (const z of [-0.4, 0.4]) box(0.13, 2.5, 0.13, blk, 1.02, 1.42, z); box(0.08, 0.12, 0.66, blk, 1.02, 2.58, 0, false); box(0.08, 0.12, 0.66, blk, 1.02, 1.5, 0, false); box(0.09, 0.5, 1.02, blk, 1.15, 0.62, 0);   // mast and carriage
  for (const z of [-0.32, 0.32]) { box(1.15, 0.07, 0.17, blk, 1.77, 0.31, z); }
  for (const [x, r] of [[-0.88, 0.32], [0.62, 0.38]]) for (const z of [-0.68, 0.68]) { mk(cylG(r, r, 0.26, 22), M.rubber(), x, r, z, g).rotation.x = Math.PI / 2; mk(cylG(r * 0.48, r * 0.48, 0.29, 14), y, x, r, z, g, false).rotation.x = Math.PI / 2; }
  mk(cylG(0.09, 0.11, 0.16, 12), stdM(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 0.7 }), -1.0, 3.13, 0.0, g, false); for (const z of [-0.4, 0.4]) mk(sphG(0.09, 12), basicM(0xfff3c4), 0.88, 1.2, z, g, false);
  return { g, hx: 1.6, hz: 0.75, rotatable: true };
};

// ================= WAVES, SNOW AND PIGEONS SHOVE YOU ABOUT, THEY DON'T HURT =================
