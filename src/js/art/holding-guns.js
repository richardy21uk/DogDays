// both paws land on the gun: if a paw can't reach its spot, it slides back along the barrel until it can
poseArms = function (m, maxStretch) {
  const h = m.parts.holder, w = h.children[0], gr = (w && w.userData.grips) || DEFAULT_GRIPS, A = m.parts.arms;
  for (const [arm, g] of [[A[1], gr.r], [A[0], gr.l]]) {
    const x = h.position.x + g[0], y = h.position.y + g[1]; let z = h.position.z + g[2];
    if (arm.userData.ik && !maxStretch) { const r = arm.userData.ik.a * 1.9, dx = x - arm.position.x, dy = y - arm.position.y, far = Math.sqrt(Math.max(0.01, r * r - dx * dx - dy * dy)); z = Math.min(z, arm.position.z + far); }
    aimArm(arm, x, y, z, m.armLen, maxStretch);
  }
};
function holdGun(m, recoil = 0) { const h = m.parts.holder; h.position.y += m.parts.arms[0].position.y - 0.38 - m.hipY - 0.75; h.position.z = m.holdZ - recoil * 0.12; poseArms(m); }
{ const b = animateDog; animateDog = function (p, dt) {
  b(p, dt); const m = p.model; if (!m || !m.meshDog) return; if (m.ptr) m.ptr.visible = true;
  const bombArm = p.charging || p.throwAnim > 0, A = m.parts.arms[0], el = A.userData.elbow; let q, e; if (bombArm) { q = A.quaternion.clone(); e = el && el.rotation.x; }   // this paw is busy with a throw
  holdGun(m, p.recoil || 0); if (bombArm) { A.quaternion.copy(q); if (el) el.rotation.x = e; }
}; }
{ const b = idleAnim; idleAnim = function (p, t) {
  b(p, t); const m = p.model; if (!m || !m.meshDog) return; if (m.ptr) m.ptr.visible = false;
  const br = Math.sin(t * 0.0022 + p.id), blink = (t * 0.001 + p.id * 1.3) % 4 < 0.12; m.parts.holder.position.set(0, m.hipY + 0.75 + br * 0.012, 0.5); holdGun(m);
  m.parts.torso.scale.y = 1 + br * 0.008; m.parts.eyes.forEach(e => { e.userData.sy = e.userData.sy || e.scale.y; e.scale.y = blink ? e.userData.sy * 0.15 : e.userData.sy; });
}; }

// ================= DROP-OUTS: tab hidden, controller unplugged, graphics reset =================
