// =====================================================================
// CAT WAVES 7. DRAWING IT: dogs on the run, cats, bosses, shots and warnings
// =====================================================================
const CWR = (() => {
  let root = null, flocks = null, B = null, bossM = null, guns = null, wave = -1; const Y = CWF.y, FL = 0.18, col = new THREE.Color(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
  const HOVER = { catnip: 1.6, heli: 2.2, blimp: 1.8, whiskers: 0.7 };      // the bosses who don't touch the ground
  const tinted = F => { F.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F.max * 3).fill(1), 3); F.tint = hex => { const a = F.m.instanceColor.array, i = (F.n - 1) * 3; if (i < 0) return; col.setHex(hex); a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; }; const e = F.end.bind(F); F.end = () => { e(); if (F.n) F.m.instanceColor.needsUpdate = true; }; return F; };
  // ---------- the real shots from the other modes, drawn many at a time ----------
  // the bark is a shader of its own, so it has to be told that it's being drawn in bulk
  function bulk(mat) { const m = mat.clone(); if (mat.isShaderMaterial) { m.uniforms = mat.uniforms; m.vertexShader = mat.vertexShader.replace('modelViewMatrix * vec4(p, 1.0)', 'modelViewMatrix * instanceMatrix * vec4(p, 1.0)').replace('normalMatrix * vec3(d', 'normalMatrix * mat3(instanceMatrix) * vec3(d'); } return m; }
  class Ammo {
    constructor(type, max) { this.max = max; this.n = 0; this.L = []; const o = buildProjectile(type); if (type === 'blaster') { o.children[0].scale.set(1, 1, 1); o.children[0].rotation.set(0, 0, 0); } o.updateMatrixWorld(true); const by = new Map(); o.traverse(q => { if (!q.isMesh) return; const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); g.applyMatrix4(q.matrixWorld); const k = q.material.uuid + Object.keys(g.attributes).sort(); (by.get(k) || by.set(k, { mat: q.material, o: q.renderOrder, L: [] }).get(k)).L.push(g); }); for (const b of by.values()) { const g = b.L.length > 1 ? mergeGeometries(b.L) : b.L[0]; if (b.L.length > 1) b.L.forEach(q => q.dispose()); const m = new THREE.InstancedMesh(g, bulk(b.mat), max); m.frustumCulled = false; m.renderOrder = b.o; m.count = 0; root.add(m); this.L.push(m); } }
    begin() { this.n = 0; }
    put(x, y, z, rx, ry, rz, sx, sz) { if (this.n >= this.max) return; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sx, sz)); for (const m of this.L) m.setMatrixAt(this.n, _m); this.n++; }
    end() { for (const m of this.L) { m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = true; } }
    free() { for (const m of this.L) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
  }
  function open(w) {
    close(); wave = w; root = new THREE.Group(); root.name = 'cwSky'; scene.add(root); flocks = CWM.foeFlocks(root, w); B = { es: {}, ps: {}, am: {}, loot: {} }; guns = {}; const V = CWM.Bills;
    B.warn = tinted(new V(root, CWM.beamTex(), 60, 5, true, 1)); B.edge = tinted(new V(root, CWM.spotTex(), 60, 5, false, 1)); B.mark = tinted(new V(root, CWM.ringTex(), 60, 6, false, 1)); B.line = tinted(new V(root, CWM.beamTex(), 80, 6, false, 1)); B.beam = tinted(new V(root, CWM.beamTex(), 160, 21, true, 2)); B.core = tinted(new V(root, CWM.beamTex(), 160, 22, false, 2));
    for (const k of CWW_KEYS) if (k !== 'hose') B.am[k] = new Ammo(k, k === 'blaster' || k === 'kibble' || k === 'flea' ? 260 : 70);
    B.ps.back = new V(root, CWM.pic('back', CWM.PSHOT.back), 120, 24); for (const k in CWM.ESHOT) B.es[k] = new V(root, CWM.pic(k, CWM.ESHOT[k]), 900, 30); B.dot = tinted(new V(root, CWM.pic('dot', c => { c.fillStyle = 'rgba(20,4,24,.95)'; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill(); }), 24, 31));
    for (const k of CWP_KEYS) if (k !== 'crate') B.loot[k] = new V(root, CWM.iconTex(CWP[k].icon, CWP[k].col), 12, 26); B.pup = new CWM.Flock(CWM.puppy().geo(), 20); root.add(B.pup.m);
  }
  function close() { if (!root) return; bossGone(); Object.values(flocks).flat(3).forEach(f => f.free()); for (const F of [B.warn, B.edge, B.mark, B.line, B.beam, B.core, B.dot, B.pup, ...Object.values(B.am), ...Object.values(B.ps), ...Object.values(B.es), ...Object.values(B.loot)]) F.free(); scene.remove(root); root = flocks = B = guns = null; wave = -1; }
  // a weapon lying on the track is the weapon itself, turning on the spot
  function gunAt(k, i) { const L = guns[k] || (guns[k] = []); if (!L[i]) { const g = new THREE.Group(), w = buildWeaponModel(k); w.scale.setScalar(1.7); g.add(w); g.rotation.z = 0.35; root.add(g); L[i] = g; } return L[i]; }
  // ---------- the boss ----------
  function bossUp(k) { bossGone(); const m = CWM.boss(k), sk = CWM.skin(), own = sk.clone(); own.userData = { fold: null }; for (const o of m.meshes) if (o.material === sk) o.material = own; m.own = own; m.k = k; m.g.position.set(0, 0, 0); m.g.updateMatrixWorld(true); m.lift = -new THREE.Box3().setFromObject(m.g).min.y + (HOVER[k] || 0); m.g.position.set(0, m.lift, -60); root.add(m.g); bossM = m; }
  function bossGone() { if (!bossM) return; root && root.remove(bossM.g); cwFree(bossM.g); bossM.own.dispose(); bossM = null; }
  function drawBoss(dt, t) {
    const b = cwBoss; if (!b) { if (bossM) bossGone(); return; } const id = b.k; if (!bossM || bossM.k !== id) bossUp(id); const m = bossM, g = m.g, u = b.gone ? Math.min(1, b.mt / 150) : 0, was = b.vis || 0; b.vis = was + dt; const air = HOVER[id];
    // an end boss drops in over the wall; the halfway ones drive in down the track
    let drop = 0; if (b.end && b.vis < 70 && !b.gone) drop = 34 * (1 - (b.vis / 70) ** 2); else if (b.end && was < 70 && !b.gone) { addShake(0.8); cwSnd('boom', b.x, 0.9, 0.8); ringFX(b.x, b.z, 0xffffff, 14, 36); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; VX.put(VX.PUFF, b.x + Math.cos(a) * 2, 0.5, b.z + Math.sin(a) * 2, { vx: Math.cos(a) * 0.16, vz: Math.sin(a) * 0.16, vy: 0.02, drag: 0.05, s: 1.4, e: 3.4, life: 40, c: 0xd8cbb8, a: 0.6 }); } }
    const lean = clamp((b.x - (m.lx ?? b.x)) / Math.max(dt, 0.1) * 1.2, -0.25, 0.25); m.lx = b.x; m.lean = (m.lean || 0) + (lean - (m.lean || 0)) * Math.min(1, 0.1 * dt); g.position.set(b.x + (b.gone ? rr(-0.3, 0.3) : 0), m.lift + drop + (air ? Math.sin(b.vis * 0.045) * 0.35 : Math.abs(Math.sin(b.vis * 0.12)) * 0.12) - u * u * 5, b.z); g.rotation.set(u * 0.7, Math.sin(b.vis * 0.02) * 0.08 + u * 3 + m.lean * 0.6, air ? -m.lean : 0); g.scale.setScalar((1 + (b.fl || 0) * 0.012) * (1 - u * 0.55));
    const f = clamp(b.fl || 0, 0, 1), hot = b.inv > 0 && Math.floor(b.vis / 5) % 2 ? 0.5 : 0; m.own.emissive.setRGB(f * 0.1 + hot, f * 0.07 + hot * 0.2, f * 0.05 + hot * 0.2); const T = localDog() || players[0], ha = clamp(Math.atan2(T.x - b.x, T.z - b.z), -0.8, 0.8);
    for (const c of [m, ...(m.more || [])]) { if (c.head) { c.head.rotation.y += (ha - c.head.rotation.y) * Math.min(1, 0.08 * dt); c.head.rotation.x = -0.1 + Math.sin(b.vis * 0.06) * 0.05; } if (c.arms) c.arms.forEach((a, i) => { const s = i ? 1 : -1, on = b.arm === s ? Math.max(0, Math.sin((b.mt || 0) * 0.137)) : 0; a.rotation.y = s * (Math.sin(b.vis * 0.05 + i * 2) * 0.18 - on * 1.1); a.rotation.x = Math.sin(b.vis * 0.07 + i) * 0.12 - on * 0.5; }); } if (m.anim) m.anim(b.vis);
    if (b.gone && Math.floor(b.mt / 9) !== Math.floor((b.mt - dt) / 9)) { boomFX(b.x + rr(-4, 4), b.z + rr(-4, 4), rr(0.9, 2)); cwSnd('boom', b.x, 0.6, rr(0.9, 1.3)); addShake(0.3); }
  }
  // ---------- dogs: the same running, aiming and recoil as every other mode ----------
  function drawDog(c, dt, t) {
    const p = c.p, m = p.model; if (!m) return; const gun = CWW[c.w[c.cur]] ? c.w[c.cur] : 'blaster', down = c.down > 0; if (p.weapon !== gun) p.setWeapon(gun);
    const hide = c.out || c.digT > 0 || (c.inv > 0 && c.inv < 400 && !down && c.loafT <= 0 && c.ramT <= 0 && c.twirlT <= 0 && c.roll <= 0 && Math.floor(c.inv / 4) % 2 === 1); m.group.visible = !hide; if (c.out) return;
    const k = Math.min(1, 0.35 * dt); c.sgx = (c.sgx || 0) + (clamp(c.gx || 0, -1, 1) - (c.sgx || 0)) * k; c.sgz = (c.sgz || 0) + (clamp(c.gz || 0, -1, 1) - (c.sgz || 0)) * k;
    p.angle = Math.PI - (c.a || 0); p.vx = c.sgx * 0.62; p.vz = c.sgz * 0.62; p.dashT = down ? 0 : c.roll * 0.62; p.lowT = down ? 5 : 0; p.chargeT = c.ramT > 0 ? 5 : 0; p.reloadT = 0; p.stunT = 0; p.hurtT = Math.max(0, (p.hurtT || 0) - dt); p.flash = Math.max(0, (p.flash || 0) - 0.12 * dt); p.recoil = Math.max(0, (p.recoil || 0) - 0.12 * dt); p.bubbleT = Math.max(0, (p.bubbleT || 0) - dt); animateDog(p, dt);
    const G = m.group; m.ring.visible = true; if (m.ptr) m.ptr.visible = !p.isBot && !down; if (c.twirlT > 0) G.rotation.y += c.spin * 5; if (c.ramT > 0) G.scale.multiplyScalar(1.3); if (hide) return;
    if (c.flash) { const w = c.flash; c.flash = ''; const me = p === localDog(); if (MUZZLE[w] && VX.n < (me ? 640 : 380) && (me || r01() < 0.5) && (w !== 'flea' && w !== 'hose' || r01() < 0.5)) { const q = muzzleAt(p); MUZZLE[w](q.x, q.y, q.z, Math.sin(p.angle), Math.cos(p.angle), p); } }
    const sp = Math.hypot(c.sgx, c.sgz); if (!down && sp > 0.05) { c.foot = (c.foot || 0) + sp * dt; if (c.foot > 2.1) { c.foot = 0; if (p === localDog()) stepSnd(0.6); if (VX.n < 500) VX.put(VX.PUFF, p.x + rr(-0.3, 0.3), 0.2, p.z + 0.7, { vz: 0.06, vy: 0.01, s: 0.35, e: 1.0, life: 18, c: DUST[themeKey] || 0xcbbba4, a: 0.4 }); } if (c.ramT > 0 && VX.n < 600) VX.put(VX.PUFF, p.x + rr(-1, 1), 0.4, p.z + 1.2, { vz: 0.1, vy: 0.02, s: 1, e: 2.2, life: 22, c: DUST[themeKey] || 0xcbbba4, a: 0.6 }); }
  }
  const DUST = { park: 0xb7a67e, yard: 0xb7a67e, beach: 0xe2c98c, snow: 0xffffff, night: 0x9a8f80 };
  // ---------- the streaks behind shots, the same ones as the other modes ----------
  const quiet = () => VX.n > 520 || FX_SCALE() < 1;
  function trail(b, me) {
    const T = TRAIL[b.k]; if (!T || b.small) return; const h = b.k === 'hose'; if (b._x === undefined) { b._x = b.x; b._z = b.z; return; } if (!h && !me && quiet()) { b._x = b.x; b._z = b.z; return; } const dx = b.x - b._x, dz = b.z - b._z, l = Math.hypot(dx, dz); if (l < (h ? 0.9 : 0.6)) return; const x = b._x + dx / 2, z = b._z + dz / 2; b._x = b.x; b._z = b.z; if (l > 7) return;
    if (b.k === 'bone') { b.mesh = b.mesh || { position: { x: 0, y: Y, z: 0 }, rotation: { y: 0 } }; b.mesh.position.x = b.x; b.mesh.position.z = b.z; b.mesh.rotation.y = b.t * 0.45; } b.age = b.t; T(x, Y, z, { dx: dx / l, dy: 0, dz: dz / l, r: 0 }, l * 1.25, b);
  }
  // ---------- everything that isn't a dog ----------
  function draw(dt, t) {
    if (!root || wave !== cw.wave) return; const all = Object.values(flocks).flat(3), hopZ = CWF.top - 4, me0 = localDog(); all.forEach(f => f.begin());
    for (const f of foes) {
      const set = flocks[f.k] && flocks[f.k][f.v % 3]; if (!set) continue; const dx = (f.x - (f.lx ?? f.x)) / Math.max(dt, 0.2), dz = (f.z - (f.lz ?? f.z)) / Math.max(dt, 0.2) + cw.v; f.lx = f.x; f.lz = f.z; f.ln = (f.ln || 0) + (clamp(dx * 2.4, -0.5, 0.5) - (f.ln || 0)) * 0.15; const run = set.length > 1, go = clamp(Math.hypot(dx, dz), 0, 0.5); f.ph2 = (f.ph2 ?? f.id) + (0.07 + go * 0.95) * (dz < -0.02 ? -1 : 1) * dt; const F = set[run ? ((Math.floor(f.ph2 / 6.283 * CWM.STEPS) % CWM.STEPS) + CWM.STEPS) % CWM.STEPS : 0];
      const hop = cw.dock ? Math.max(0, 1 - ((f.z - hopZ) / 3.2) ** 2) * 3.6 : 0, wob = f.st > 0 ? Math.sin(t * 0.05) * 0.3 : 0, y = hop + (run ? Math.abs(Math.sin(f.ph2)) * 0.16 : f.k === 'yarn' ? 0 : Math.abs(Math.sin(f.t * 0.3)) * 0.04), ry = f.k === 'glide' || f.k === 'dart' ? f.ry : f.ln; F.put(f.x, y, f.z, ry + wob, 0, f.k === 'glide' ? -f.ln * 0.7 : 0, 1 + f.fl * 0.1, 1 + f.fl * 2.4 + (f.burn > 0 ? 0.35 : 0)); const S = flocks['~' + f.k]; if (S) S.put(f.x, 1.45 + y, f.z, f.ln, f.t * 0.16, 0, 1, 1 + f.fl * 2.4);
    }
    all.forEach(f => f.end());
    for (const k in B.es) B.es[k].begin(); for (const b of eshots) { const n = ESH_KEYS[b.k], K = ESH[n], s = K.s * (b.fuse ? 1 + 0.18 * Math.sin(b.t * (0.15 + b.t / b.fuse * 0.6)) : Math.min(1, 0.4 + b.t * 0.08)); B.es[n].put(b.x, Y, b.z, K.dir ? CWM.heading(b.vx, b.vz * 0.81) : b.t * 0.06, s); } for (const k in B.es) B.es[k].end();
    for (const k in B.am) B.am[k].begin(); B.ps.back.begin();
    for (const b of pshots) {
      const h = Math.atan2(b.vx, b.vz), k = b.k, F = B.am[k]; if (k === 'back') { B.ps.back.put(b.x, Y, b.z, 0, 1.1); continue; } trail(b, b.c.p === me0); if (!F) continue;
      if (k === 'blaster') { const q = Math.min(1, b.t / 6), e = 1 - (1 - q) * (1 - q), z = (0.86 + (b.id * 0.381 % 1) * 0.3) * (b.small ? 0.6 : 1); F.put(b.x, Y, b.z, 0, h, b.t * 0.16 + b.id, (0.5 + 0.7 * e) * z, (0.2 + 0.9 * e) * z); }
      else if (k === 'bone' || k === 'frisbee') F.put(b.x, Y, b.z, 0, b.t * 0.45, 0, 1.15, 1.15); else if (k === 'tennis' || k === 'kibble') F.put(b.x, Y, b.z, b.t * 0.3, b.id, 0, 1.15, 1.15); else if (k === 'squeaky') F.put(b.x, Y, b.z, 0, h, Math.sin(b.t * 0.3) * 0.25, 1.1, 1.1); else F.put(b.x, Y, b.z, 0, h, 0, 1.2, 1.2);
    }
    for (const k in B.am) B.am[k].end(); B.ps.back.end();
    for (const k of ['beam', 'core', 'line', 'warn', 'edge', 'mark', 'dot', 'pup']) B[k].begin(); const line = (x, z, x2, z2, w, c, bright = 1) => { const l = Math.hypot(x2 - x, z2 - z) || 0.1, a = CWM.heading(x2 - x, z2 - z); B.beam.put((x + x2) / 2, Y, (z + z2) / 2, a, l, w * 1.8); B.beam.tint(c); if (bright) { B.core.put((x + x2) / 2, Y + 0.05, (z + z2) / 2, a, l, w * 0.8); B.core.tint(0xffffff); } }, ring = (x, z, s, c, y = FL) => { B.mark.put(x, y, z, 0, s); B.mark.tint(c); };
    for (const p of players) {
      const c = dogOf(p); if (c.out) continue; const me = cwMine(p) && !p.isBot; if (c.digT > 0) ring(p.x, p.z, 3 + Math.sin(t * 0.02), 0xa67a46);
      if (me && c.down <= 0) { B.dot.put(p.x, Y, p.z, 0, c.slow ? 0.8 : 0.5); B.dot.tint(c.inv > 0 ? 0x8fe4ff : 0xffffff); } if (c.down > 0) { ring(p.x, p.z, 6.8 + Math.sin(t * 0.006) * 0.3, 0xff5c7a); if (c.rev > 0) ring(p.x, p.z, 6.8 * Math.min(1, c.rev / 70), 0x7dff8a, FL + 0.03); }
      if (c.shield > 0) ring(p.x, p.z, 4.4, 0x40c4ff, 1.0); if (c.loafT > 0) ring(p.x, p.z - 0.5, 9.2, 0xffc05c); if (c.twirlT > 0) ring(p.x, p.z, 7.6, 0xf2a7c3, 1.0); if (c.decoy) ring(c.decoy.x, c.decoy.z, 4 + Math.sin(t * 0.02) * 0.6, 0xb388ff);
      for (let i = 0; i < c.pup; i++) if (cwUp(c)) B.pup.put(p.x + (i ? 2.2 : -2.2), 0.68 + Math.abs(Math.sin(t * 0.012 + i * 2)) * 0.22, p.z + 0.4, 0, Math.sin(t * 0.012 + i * 2) * 0.12, -c.bank * 0.2, 1.1);
    }
    if (cw.leash > 0) for (const [a, b] of leashLinks()) { let x = a.p.x, z = a.p.z; for (let i = 1; i <= 5; i++) { const q = i / 5, nx = lerp(a.p.x, b.p.x, q) + (i < 5 ? rr(-0.35, 0.35) : 0), nz = lerp(a.p.z, b.p.z, q) + (i < 5 ? rr(-0.35, 0.35) + Math.sin(q * 3.14) * 0.8 : 0); line(x, z, nx, nz, 0.28, 0x9f8bff); x = nx; z = nz; } }
    for (const d of danger) { const on = d.t >= d.warn && d.t < d.warn + d.on, u = Math.min(1, d.t / d.warn), fade = d.t > d.warn + d.on ? 1 - (d.t - d.warn - d.on) / 10 : 1; if (d.k === 'spot') { B.edge.put(d.x, FL, d.z, 0, d.w * 2.3 * (on ? 1.1 : 1)); B.edge.tint(on ? 0xffffff : 0xff4060); if (!on && fade === 1) { B.edge.put(d.x, FL + 0.03, d.z, 0, d.w * 2.3 * u); B.edge.tint(0xff9a3c); } } else { const s = d.k === 'lane' ? 0 : Math.sin(d.a), c = d.k === 'lane' ? 1 : Math.cos(d.a), x2 = d.x + s * 60, z2 = d.z + c * 60; if (on || fade < 1) line(d.x, d.z, x2, z2, d.w * 0.62 * fade, 0xff3a5a); else { const a = CWM.heading(s, c), blink = 0.35 + 0.65 * Math.abs(Math.sin(d.t * 0.16)); B.warn.put((d.x + x2) / 2, FL, (d.z + z2) / 2, a, 60, d.w * 1.5); B.warn.tint(col.setRGB(0.75 * blink, 0.1 * blink, 0.16 * blink).getHex()); for (const q of [-1, 1]) { B.line.put((d.x + x2) / 2 + q * c * d.w / 2, FL + 0.02, (d.z + z2) / 2 - q * s * d.w / 2, a, 60, 0.3); B.line.tint(0xff5a70); } } } }
    for (const k in B.loot) B.loot[k].begin(); const used = {}, bit = me0 ? 1 << me0.id : 0;
    for (const l of loot) { if (l.got & bit) continue; if (l.t > 780 && Math.floor(l.t / 7) % 2) continue; const c = CWP[l.k].col, b = Math.sin(t * 0.006 + l.id) * 0.18; ring(l.x, l.z, 2.9 + b, l.k === 'crate' ? CWW[lootGun(l)].col : c); if (l.k === 'crate') { const k = lootGun(l), i = used[k] | 0, g = gunAt(k, i); used[k] = i + 1; g.visible = true; g.position.set(l.x, 1.3 + b, l.z); g.rotation.y = t * 0.0022 + l.id; } else B.loot[l.k].put(l.x, 1.3 + b, l.z, Math.sin(t * 0.003 + l.id) * 0.15, 2.1); }
    for (const k in guns) guns[k].forEach((g, i) => { if (g) g.visible = i < (used[k] | 0); });
    for (const k of ['beam', 'core', 'line', 'warn', 'edge', 'mark', 'dot', 'pup']) B[k].end(); for (const k in B.loot) B.loot[k].end(); drawBoss(dt, t);
  }
  return { open, close, draw, drawDog, bossUp, get root() { return root; }, get wave() { return wave; } };
})();
