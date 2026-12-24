// 45. MOVEMENT: legs follow where you run, the body follows where you aim, and everything has weight
// =====================================================================
const RUN = 0.145, _fv = new THREE.Vector3(), _fe = new THREE.Euler(), _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion(), _flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), _fwdQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
const damp = (k, dt) => 1 - Math.exp(-k * dt);                       // the same smoothing whatever the frame rate
const KICK = { blaster: [0.55, 0.5], kibble: [1.25, 1.2], tennis: [0.7, 0.6], squeaky: [1.1, 1.0], bone: [0.5, 0.2], frisbee: [0.6, 0.35], flea: [0.26, 0.22], hose: [0.12, 0.08], sniper: [1.5, 1.5] };   // push back, muzzle climb
// both paws follow the gun, however it is tilted
poseArms = function (m, maxStretch) {
  const h = m.parts.holder, w = h.children[0], gr = (w && w.userData.grips) || DEFAULT_GRIPS, A = m.parts.arms;
  for (const [arm, g] of [[A[1], gr.r], [A[0], gr.l]]) {
    _fv.set(g[0], g[1], g[2]).applyQuaternion(h.quaternion).add(h.position); const { x, y } = _fv; let z = _fv.z;
    const ik = arm.userData.ik; if (!ik || maxStretch) { aimArm(arm, x, y, z, m.armLen, maxStretch); continue; }
    // short arms: the front paw may reach out by up to two fifths to get to its grip, then slides back along the barrel
    const a = ik.a, dx = x - arm.position.x, dy = y - arm.position.y, dz = z - arm.position.z, f = clamp(Math.hypot(dx, dy, dz) / (a * 1.88), 1, arm === A[0] ? 1.42 : 1.12), r = a * f * 1.9; z = Math.min(z, arm.position.z + Math.sqrt(Math.max(0.01, r * r - dx * dx - dy * dy)));
    ik.a = a * f; aimArm(arm, x, y, z, m.armLen); ik.a = a; arm.scale.set(1 + (f - 1) * 0.15, f, 1 + (f - 1) * 0.15);
  }
};
function spring(S, k, target, stiff, dampK, h) { const v = S[k + 'v'] = (S[k + 'v'] || 0) + ((target - (S[k] || 0)) * stiff - (S[k + 'v'] || 0) * dampK) * h; S[k] = (S[k] || 0) + v * h; }
const rebase = o => ({ o, p: o.position.clone() });
{ const base = animateDog; animateDog = function (p, dt) {
  const m = p.model; if (!m) return base(p, dt); const P = m.parts, G = m.group;
  let F = m._F; if (!F) {
    F = m._F = { yaw: p.angle, foot: p.angle, hip: 0, ph: 0, cyc: 0, vx: 0, vz: 0, back: false, wpn: p.weapon, sw: 0, step: 0, px: p.x, pz: p.z, rel: 0 };
    if (!m._rest) { m._rest = { up: [...P.arms, P.tail, P.neckCos].filter(Boolean).map(rebase), legs: P.legs.map(l => ({ x: l.position.x, z: l.position.z })), hx: P.head.position.x }; if (P.ears) P.ears.forEach(e => { e.userData.rx0 = e.rotation.x; e.userData.rz0 = e.rotation.z; }); } Object.assign(F, m._rest);   // measured once, from the untouched model
    P.legs.forEach(l => { l.rotation.order = 'YXZ'; }); G.rotation.order = 'YXZ'; if (p.netYaw === undefined) p.netYaw = 0;
  }
  F.up.forEach(u => u.o.position.copy(u.p)); P.head.position.x = F.hx;
  const recBefore = F.rec || 0; base(p, dt); const h = Math.min(dt, 3), n = Math.max(1, Math.ceil(h / 0.75)), hs = h / n, now = performance.now();
  const live = p.alive, mine = p.id === (netRole === 'client' ? mySlot : hostSlot);
  // ---- which way are we turning and travelling, in the dog's own frame ----
  const oy = F.yaw; F.yaw += wrapAngle(p.angle - F.yaw) * (p.isBot || p.remotePeer || (netRole === 'client' && !mine) ? damp(0.42, h) : 1);
  const turn = clamp(wrapAngle(F.yaw - oy) / Math.max(h, 0.2), -0.3, 0.3), jump = Math.hypot(p.x - F.px, p.z - F.pz) > 6; F.px = p.x; F.pz = p.z;
  const k1 = damp(0.4, h), ax0 = F.vx, az0 = F.vz; if (jump) { F.vx = F.vz = 0; } F.vx += ((p.vx || 0) - F.vx) * k1; F.vz += ((p.vz || 0) - F.vz) * k1;
  const s = Math.sin(F.yaw), c = Math.cos(F.yaw), fwd = (F.vx * s + F.vz * c) / RUN, sid = (F.vx * c - F.vz * s) / RUN, spd = Math.hypot(fwd, sid), mv = Math.min(1, spd), gx = (F.vx - ax0) / Math.max(h, 0.2) / RUN, gz = (F.vz - az0) / Math.max(h, 0.2) / RUN, gf = gx * s + gz * c, gs = gx * c - gz * s;
  const low = p.lowT > 0, dash = p.dashT > 0 && !low, charge = p.chargeT > 0, ice = !!p.onIce;
  // ---- feet: run forwards or backpedal, with the hips turned towards travel ----
  if (mv > 0.14) { const r = Math.atan2(sid, fwd), a = Math.abs(r); if (F.back ? a < 1.25 : a > 1.95) F.back = !F.back; const want = F.back ? wrapAngle(r - Math.PI * Math.sign(r || 1)) : r; F.hip += (clamp(want, -1.25, 1.25) - F.hip) * damp(0.24, h); F.foot = F.yaw + F.hip; F.step = 0; }
  else {  // standing: feet stay planted while the body turns, then shuffle round to catch up
    F.back = false; if (F.step <= 0 && Math.abs(wrapAngle(F.foot - F.yaw)) > 0.62) { F.step = 1; F.from = F.foot; } if (F.step > 0) { F.step = Math.max(0, F.step - h / 13); const q = 1 - F.step; F.foot = F.from + wrapAngle(F.yaw - F.from) * q * q * (3 - 2 * q); } F.foot = F.yaw + clamp(wrapAngle(F.foot - F.yaw), -1.1, 1.1); F.hip += (wrapAngle(F.foot - F.yaw) - F.hip) * damp(0.6, h); }
  const cad = dash ? 0.1 : (0.1 + 0.25 * Math.min(1.5, spd)) * Math.min(1, spd * 4) * (ice ? 0.5 : 1), dph = cad * h * (F.back ? -1 : 1); F.ph += dph; F.cyc += Math.abs(dph);
  if (mv < 0.1) { const rest = Math.round(F.ph / Math.PI - 0.5) * Math.PI + Math.PI / 2; F.ph += (rest - F.ph) * damp(0.2, h); }   // settle onto both feet
  p.walk = F.cyc / 1.6; const ph = F.ph, S1 = Math.sin(ph), C1 = Math.cos(ph), amp = 0.92 * Math.min(1, spd * 1.15), air = dash ? Math.sin(clamp(1 - p.dashT / 10, 0, 1) * Math.PI) : 0; F.air = air;
  const hc = Math.cos(F.hip), hs2 = Math.sin(F.hip);
  P.legs.forEach((l, i) => { const b = F.legs[i], f = ph + (i ? Math.PI : 0), sw = Math.max(0, -Math.sin(f)); l.position.x = b.x * hc + b.z * hs2; l.position.z = -b.x * hs2 + b.z * hc; let t = -Math.cos(f) * amp - sw * 0.22 * mv, kn = 0.1 + sw * 1.6 * mv + 0.12 * mv, ry = F.hip;
    if (F.step > 0) { const q = Math.sin(clamp((1 - F.step) * 2 - i, 0, 1) * Math.PI); t -= q * 0.45; kn += q * 0.9; } if (dash) { const lead = i ? 1 : -1; t = lead * 0.85 * (0.4 + air); kn = 0.25 + (lead < 0 ? 0.55 : 0.2) * air; ry = clamp(Math.atan2(sid, fwd), -1.3, 1.3) * (Math.abs(Math.atan2(sid, fwd)) > 1.95 ? 0 : 1); } if (low) { t = 0; kn = 0.2; ry = 0; }
    l.rotation.set(t, ry, 0, 'YXZ'); const k = l.userData.knee; if (k) k.rotation.x = kn; });
  // ---- weight: lean into starts, stops and turns, with a little overshoot ----
  const tp = low || charge ? 0 : clamp(fwd * 0.12 + gf * 1.9, -0.34, 0.4), tr = low || charge ? 0 : clamp(-(sid * 0.11 + gs * 1.9) - turn * fwd * 0.9, -0.3, 0.3);
  if (dash && !F.wasDash) { F.sqv = (F.sqv || 0) - 0.05; } if (!dash && F.wasDash) { F.sqv = (F.sqv || 0) - 0.06; if (FX_SCALE() === 1) puff(p.x, p.z, 3); } F.wasDash = dash;
  if (mv > 0.7) F.ran = 1; if (F.ran && (mv < 0.35 || gf * fwd + gs * sid < -0.09)) { F.ran = 0; if (live && !ice && state === 'playing') { F.sqv = (F.sqv || 0) - 0.018; if (FX_SCALE() === 1) puff(p.x + F.vx * 3, p.z + F.vz * 3, 2); } }   // skid
  if ((p.recoil || 0) > recBefore + 0.15 && p.recoil > 0.2) { const K = KICK[p.weapon] || KICK.blaster; F.gkv = (F.gkv || 0) + K[0] * 0.13; F.gpv = (F.gpv || 0) + K[1] * 0.15; F.bkv = (F.bkv || 0) + K[0] * 0.035; F.grv = (F.grv || 0) + rand(-1, 1) * K[1] * 0.03; } F.rec = p.recoil || 0;
  if (F.wpn !== p.weapon) { F.wpn = p.weapon; F.sw = 1; } F.sw = Math.max(0, F.sw - h / 15);
  for (let i = 0; i < n; i++) { spring(F, 'lp', tp, 0.05, 0.3, hs); spring(F, 'lr', tr, 0.05, 0.3, hs); spring(F, 'sq', 0, 0.11, 0.3, hs); spring(F, 'gk', 0, 0.09, 0.42, hs); spring(F, 'gp', 0, 0.075, 0.38, hs); spring(F, 'gr', 0, 0.08, 0.4, hs); spring(F, 'bk', 0, 0.06, 0.36, hs); spring(F, 'gy', -turn * 1.5, 0.12, 0.45, hs); spring(F, 'gl', -turn * 1.1, 0.07, 0.36, hs); spring(F, 'er', clamp(-fwd * 0.28 - gf * 3, -0.7, 0.3), 0.07, 0.24, hs); spring(F, 'el', clamp(-gs * 3 - turn * 2.5, -0.6, 0.6), 0.07, 0.24, hs); spring(F, 'tl', clamp(-turn * 5 - sid * 0.35, -0.9, 0.9), 0.05, 0.22, hs); }
  // ---- whole body ----
  const idle = 1 - Math.min(1, mv * 3), br = Math.sin(now * 0.0026 + p.id * 1.7), hopY = (0.5 + 0.5 * Math.cos(ph * 2)) * 0.085 * mv, scale = m.baseScale * (p.sizeMul || 1), da = Math.atan2(sid, fwd);
  let pitch = F.lp, roll = F.lr, y = hopY + air * 0.42 + (rule === 'moon' ? Math.abs(Math.sin(F.cyc * 0.24)) * 1.15 * mv : 0); if (dash) { pitch += Math.cos(da) * 0.34; roll -= Math.sin(da) * 0.34; } if (charge) pitch += 0.42; if (low) { pitch = 1.25; roll = 0; y = 0.5; }
  const sq = clamp((F.sq || 0) + (dash ? 0.05 * air : 0) + br * 0.012 * idle - (0.5 - 0.5 * Math.cos(ph * 2)) * 0.022 * mv, -0.2, 0.16);
  G.rotation.set(pitch, F.yaw, roll, 'YXZ'); G.position.set(p.x, y, p.z); G.scale.set(scale * (1 - sq * 0.5), scale * (1 + sq), scale * (1 - sq * 0.5));
  // the ring, the pointer and the power-up glow stay flat on the floor
  _fq.setFromEuler(_fe.set(pitch, 0, roll, 'YXZ')).invert(); for (const [o, yy, z] of [[m.ring, 0.04, 0], [m.ptr, 0.06, 1.85], [P.aura, 0.06, 0]]) if (o) { _fv.set(0, yy - y / scale, z).applyQuaternion(_fq); o.position.copy(_fv); if (o === m.ptr) o.quaternion.copy(_fq).multiply(_fwdQ); else if (o === m.ring) o.quaternion.copy(_fq).multiply(_flat); }
  if (low) { if (m.meshDog) poseArms(m); return; }
  // ---- chest twists against the hips and carries the head, arms, tail and gun with it ----
  const T = P.torso, fl = (m._fl || 0); T.position.y = m.hipY; const tpX = clamp(0.05 * mv * (F.back ? -0.6 : 1) + F.lp * 0.35 - F.bk * 1.1, -0.35, 0.35) - fl * 0.32, tyY = F.hip * 0.3 + C1 * 0.1 * mv, tzZ = S1 * 0.035 * mv - F.lr * 0.25 + Math.sin(now * 0.0011 + p.id) * 0.015 * idle;
  T.rotation.set(tpX, tyY, tzZ); _fq2.setFromEuler(T.rotation);
  const carry = (o, bx, by, bz) => { _fv.set(bx, by - m.hipY, bz).applyQuaternion(_fq2); o.position.set(_fv.x, _fv.y + m.hipY, _fv.z); };
  for (const u of F.up) carry(u.o, u.p.x, u.p.y, u.p.z); if (P.neckCos) P.neckCos.rotation.set(tpX, tyY, tzZ);
  const bite = p.biteAnim > 0 ? Math.sin(p.biteAnim / 12 * Math.PI) : 0; if (m.headY) carry(P.head, F.hx, m.hipY + m.headY + br * 0.012 * idle, 0.02 + bite * 0.6); else carry(P.head, F.hx, m.hipY + 1.72, 0.02 + bite * 0.6);
  P.head.rotation.set(-pitch * 0.55 - tpX * 0.6 - bite * 0.3 + Math.sin(ph * 2 - 0.7) * 0.03 * mv - fl * 0.5 - F.gp * 0.12, clamp(turn * 1.6, -0.35, 0.35) + Math.sin(now * 0.0009 + p.id * 2.1) * 0.07 * idle, -roll * 0.5 + fl * 0.18 * (m._fs || 1));
  if (P.ears) P.ears.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.x = e.userData.rx0 + F.er * 0.7 + Math.sin(ph * 2 - 1.2) * 0.1 * mv; e.rotation.z = e.userData.rz0 + F.el * 0.6 + sd * (0.1 * mv * (0.5 + 0.5 * Math.cos(ph * 2 - 0.9)) + fl * 0.5); });
  P.tail.rotation.y = F.hip * 0.45 + F.tl + Math.sin(now * (idle > 0.5 ? 0.0075 : 0.011) + p.id * 2) * (p.stunT > 0 ? 0.08 : 0.18 + idle * 0.3); P.tail.rotation.x = clamp(-gf * 1.2 - mv * 0.12 + C1 * S1 * 0.12 * mv, -0.5, 0.5);
  // ---- the gun: kick, sway, swap and reload ----
  if (!m.meshDog) return; const H = P.holder, A0 = P.arms[0], busy = p.charging || p.throwAnim > 0;
  H.position.set(0, P.arms[0].userData.y0 = m.hipY + (F.up[0].p.y - 0.38 - m.hipY), m.holdZ);
  carry(H, 0, H.position.y, m.holdZ); const dur = Math.max(30, p.reloadDur || 60), rq = p.reloadT > 0 ? clamp(1 - p.reloadT / dur, 0, 1) : 0, re = rq > 0 ? Math.min(1, rq * 6, (1 - rq) * 7) : 0, slap = rq > 0 ? Math.max(0, 1 - Math.abs(rq - 0.74) * 14) : 0, sw = F.sw * F.sw;
  const bob = Math.sin(ph) * 0.028 * mv, bob2 = Math.abs(Math.cos(ph)) * 0.022 * mv;
  H.position.x += bob + F.gy * 0.12; H.position.y += bob2 - 0.02 * mv + br * 0.01 * idle - sw * 0.42 - re * 0.05 + slap * 0.06; H.position.z += -clamp(F.gk, -0.1, 0.32) - sw * 0.12 - re * 0.08;
  H.rotation.set(-clamp(F.gp, -0.12, 0.55) + sw * 0.95 - re * 0.34 + slap * 0.12 - tpX * 0.2 - pitch * 0.55, clamp(F.gy, -0.3, 0.3) + re * 0.18, clamp(F.gr + F.gl * 0.6, -0.35, 0.35) - re * 0.55 - roll * 0.5);
  poseArms(m);
  if (busy) { if (p.charging) { const q = p.bombCharge; aimArm(A0, -0.45, m.hipY + 1.4 + q * 0.35, -0.1 - q * 0.35, m.armLen, 1.4); P.bombHand.position.set(-0.45, m.hipY + 1.45 + q * 0.35, -0.1 - q * 0.35); } else { const t = p.throwAnim / 14; aimArm(A0, -0.3, m.hipY + 1.2 + t * 0.4, 0.4 + (1 - t) * 0.5, m.armLen, 1.4); } }
  else if (re > 0) { // the free paw goes to the hip for a fresh clip, then slaps it home
    const gr = (H.children[0] && H.children[0].userData.grips || DEFAULT_GRIPS).l, u = rq < 0.7 ? Math.sin(clamp(rq / 0.7, 0, 1) * Math.PI) : 0; _fv.set(gr[0], gr[1] - slap * 0.05, gr[2]).applyQuaternion(H.quaternion).add(H.position); aimArm(A0, lerp(_fv.x, -0.42, u), lerp(_fv.y, m.hipY + 0.16, u), lerp(Math.min(_fv.z, A0.position.z + 0.7), 0.24, u), m.armLen); }
}; }

// ---------- steering: quick to start, a short glide to stop, and the same online as off ----------
function glide(vx, vz, tx, tz, dt, p) {
  const go = Math.hypot(tx, tz) > 0.001, against = go && vx * tx + vz * tz < 0; const k = p.onIce ? 0.036 : p.wet ? 0.12 : !go ? 0.21 : against ? 0.4 : 0.3, q = damp(k, dt); return [vx + (tx - vx) * q, vz + (tz - vz) * q];
}
const dashSpeed = p => (p.lowT > 0 ? 0.62 : 0.58 * (1.5 - clamp(1 - p.dashT / 10, 0, 1)));      // explosive start that eases into the run; same distance as before
{ const b = idleAnim; idleAnim = function (p, t) { const m = p.model, F = m && m._F; if (F) { F.up.forEach(u => u.o.position.copy(u.p)); m.group.rotation.x = m.group.rotation.z = 0; m.group.position.y = 0; m.group.scale.setScalar(m.baseScale * (p.sizeMul || 1)); m.parts.legs.forEach((l, i) => { l.position.x = F.legs[i].x; l.position.z = F.legs[i].z; l.rotation.set(0, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 0.08; }); m.parts.torso.rotation.set(0, 0, 0); m.parts.head.position.x = F.hx; m.parts.holder.rotation.set(0, 0, 0); m.ring.position.set(0, 0.04, 0); m.ring.quaternion.copy(_flat); m.ptr.position.set(0, 0.06, 1.85); m.ptr.quaternion.copy(_fwdQ); if (m.parts.neckCos) m.parts.neckCos.rotation.set(0, 0, 0); m.parts.tail.rotation.x = 0; m._F = null; } return b(p, t); }; }
Object.assign(window.__dbgX = window.__dbgX || {}, { anim: (p, dt) => animateDog(p, dt), pause: v => { paused = v; }, glide, dashSpeed });

// =====================================================================
