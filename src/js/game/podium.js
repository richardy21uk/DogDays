const WIN_BONE = 1.35;
buildTrophy = function () {
  const t = new THREE.Group(), b = buildBone(WIN_BONE, GOLD()); b.rotation.x = Math.PI / 2; t.add(b);   // stands upright, one paw round the middle
  { const m = new THREE.SpriteMaterial({ map: canvasTex('trophyglint', 64, 64, c => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, r = i & 1 ? 4 : 31; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); }), transparent: true, depthWrite: false, opacity: 0 }), g = new THREE.Sprite(m); g.position.set(0.16, 0.62, 0.2); g.scale.setScalar(0.55); g.onBeforeRender = () => { const w = performance.now() * 0.0016; m.opacity = Math.pow(Math.max(0, Math.sin(w)), 8); m.rotation = w * 0.5; }; t.add(g); }      // a glint that comes and goes
  t.userData.grips = { r: [0, -0.1, 0], l: [0, -0.1, 0] }; return t;
};
// how far the head, ears and headwear reach out towards the trophy, whichever way the dance tips the head
function headPoints(d) {
  const root = d.group, inv = new THREE.Matrix4(), out = [], v = new THREE.Vector3(), H = d.parts.head, keep = H.rotation.clone();
  for (const [rx, rz] of [[0, 0], [0, 0.2], [0, -0.2], [-0.5, 0]]) {
    H.rotation.set(rx, 0, rz); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    const seen = new Set(), scan = r => r && r.traverse(o => { if (!o.isMesh || o.visible === false || seen.has(o) || !o.geometry.attributes.position) return; seen.add(o); const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 260)); for (let i = 0; i < p.count; i += st) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (v.x > -0.1) out.push(v.x, v.y, v.z); } });
    scan(H); (Array.isArray(d.parts.ears) ? d.parts.ears : [d.parts.ears]).forEach(scan); scan(d.parts.hat); scan(d.parts.face);
  }
  H.rotation.copy(keep); root.updateMatrixWorld(true); return out;
}
function boneGap(pts, gx, gy, gz, tilt) {               // nearest head point to the bone's surface
  const L = 0.62 * WIN_BONE, ux = Math.sin(tilt), uy = Math.cos(tilt); let m = 9;
  for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - gx, y = pts[i + 1] - gy, z = pts[i + 2] - gz, s = clamp(x * ux + y * uy, -L * 0.8, L * 0.8), end = Math.abs(s) > 0.3 * WIN_BONE ? 0.26 : 0.13; m = Math.min(m, Math.hypot(x - ux * s, y - uy * s, z) - end * WIN_BONE); }
  return m;
}
function winHold(d) {
  const sh = d.parts.arms[1].position, sx = Math.abs(sh.x), reach = (d.parts.arms[1].userData.ik ? d.parts.arms[1].userData.ik.a * 1.9 : d.armLen), pts = headPoints(d); let best = null;
  // from straight up beside the head to nearly level: take the highest hold that leaves clear air
  for (let lift = 0.95; lift >= -0.35 && !(best && best.gap > 0.14); lift -= 0.08) for (const fwd of [0.25, 0.5]) for (const tilt of [0.3, 0.5, 0.7]) {
    const r = reach * 0.97, h = Math.cos(lift) * r, x = sx + h * Math.cos(fwd), y = sh.y + Math.sin(lift) * r, z = sh.z + h * Math.sin(fwd), gap = boneGap(pts, x, y + 0.1, z, tilt); if (!best || gap > best.gap) best = { gap, x, y, z, tilt };
  }
  return best;
}
{ const b = buildPodium; buildPodium = function (w) { b(w); if (hz && hz.ph) { hz.ph = 0; hz.t = 9999; } if (hzVis && hzVis.floodA) hzVis.floodA = 0;   /* no wave or avalanche rolling through the prize-giving */
    if (podium) podium.dogs.forEach((d, i) => { if (w.length > 1) d.group.position.x = i ? 2.3 : -2.3; d.baseX = d.group.position.x; d.win = winHold(d); winPose(d, 0, i); }); }; }
function winPose(d, t, i) {
  const W = d.win; if (!W) return; const s = t * 0.001, h = d.parts.holder, k = Math.sin(s * 5 + i) * 0.05;
  h.position.set(W.x, W.y + 0.1 + k * 0.5, W.z); h.rotation.set(0, 0, -W.tilt + k * 0.6);
  aimArm(d.parts.arms[1], W.x, W.y + k * 0.5, W.z, d.armLen, 1.35);
  const L = d.parts.arms[0], p = Math.sin(s * 9 + i), sx = -Math.abs(L.position.x);                    // the other paw punches the air
  aimArm(L, sx - 0.68, L.position.y + 0.12 + p * 0.22, L.position.z + 0.42, d.armLen, 1.35);
}
{ const b = updatePodium; updatePodium = function (dt, t) {
  b(dt, t); if (!podium) return;
  podium.dogs.forEach((d, i) => {
    const H = d.parts.head.rotation, g = d.group; H.z = clamp(H.z, -0.2, 0.2); H.x = clamp(H.x, -0.5, 0.5);
    g.position.x = d.baseX + (d.breed === 'Shiba' ? Math.sin(t * 0.005) * 0.12 : 0);
    winPose(d, t, i);
  });
}; }


// =====================================================================
