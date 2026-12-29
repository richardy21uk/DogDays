// =====================================================================
// CAT WAVES 6b. SHOTS YOU CAN SEE: a dark edge, a coloured glow and a tail behind every shot the pack fires, plus a splash where it lands.
//     They have a layer of their own, so however much is going on they never get dropped to make room. Yours are strong, friends' are softer.
// =====================================================================
const SHO = (() => {
  //   sc: how much bigger the shot itself is drawn. halo: how far across the soft rim of light round it is
  const LOOK = {
    blaster: { sc: 1.15, halo: 0 }, kibble: { sc: 1.9, halo: 0.95 }, tennis: { sc: 1.55, halo: 1.45 }, squeaky: { sc: 1.45, halo: 1.45 }, bone: { sc: 1.8, halo: 1.75 },
    frisbee: { sc: 1.75, halo: 2.3 }, flea: { sc: 2.2, halo: 1.05 }, sniper: { sc: 2.0, halo: 1.5 }, back: { sc: 1, halo: 1.2 },
  };
  // the colour of the trail and the thin rim of light: each shot's own colour where that's safe, and never the red and orange that mean danger
  const TINT = { kibble: 0xffd58a, squeaky: 0xffe45a, bone: 0xc8fff2, frisbee: 0xe58cff, flea: 0x9dff6a, sniper: 0xffdf8a, back: 0x9dffa8 };
  const HEAT = [0xc8ff2e, 0xdcff3a, 0xf0ff4a, 0xfff06a, 0xfff09a], N = 420; let L = null, pops = [], beams = [], root = null;
  const ink = b => (b.glow ? b.glow : b.k === 'blaster' ? new THREE.Color(barkOf(b.c && b.c.p).hex).getHex() : b.k === 'tennis' ? HEAT[Math.min(4, b.heat | 0)] : b.k === 'back' ? 0x9dffa8 : CWW[b.k] ? CWW[b.k].col : 0xffffff);
  const blobTex = () => canvasTex('cwsBlob', 128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 63); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(0.5 + 0.5 * Math.cos(i / 10 * Math.PI)).toFixed(3)})`); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const popTex = () => canvasTex('cwsPop', 256, 256, (c, w) => { c.translate(128, 128); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, r = i % 2 ? 54 : i % 4 ? 96 : 122; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
  const badge = (k, e) => canvasTex('cwsB' + k, 96, 96, (c, w) => { c.fillStyle = 'rgba(14,10,34,.86)'; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill(); c.strokeStyle = '#' + new THREE.Color(k === 'bug' ? 0x7dff5a : 0x35c4ff).getHexString(); c.lineWidth = 6; c.beginPath(); c.arc(48, 48, 43, 0, 7); c.stroke(); if (k === 'bug') { c.strokeStyle = c.fillStyle = '#b8ff9a'; c.lineWidth = 5; c.lineCap = 'round'; for (const s of [-1, 1]) for (const [y, u] of [[38, -9], [50, 0], [62, 10]]) { c.beginPath(); c.moveTo(48 + s * 12, y); c.lineTo(48 + s * 28, y + u); c.stroke(); } c.beginPath(); c.ellipse(48, 54, 14, 20, 0, 0, 7); c.fill(); c.beginPath(); c.arc(48, 28, 10, 0, 7); c.fill(); return; } c.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, 48, 52); });
  function open(g) {
    close(); root = g; const V = CWM.Bills, tint = F => { F.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F.max * 3).fill(1), 3); const q = new THREE.Color(); F.tint = h => { const a = F.m.instanceColor.array, i = (F.n - 1) * 3; if (i < 0) return; q.setHex(h); a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b; }; const e = F.end.bind(F); F.end = () => { e(); if (F.n) F.m.instanceColor.needsUpdate = true; }; return F; };
    const mk = (tex, n, order, op, deep) => { const F = tint(new V(g, tex, n, order, false, deep === 2 ? 1 : 0)); F.m.material.opacity = op; F.m.material.depthTest = !!deep; return F; };
    // 0 is this player, 1 is everybody else. shade: a soft shadow on the ground, so you can see where a shot really is
    L = { set: [0, 1].map(i => ({ shade: mk(blobTex(), N, 9, i ? 0.16 : 0.34, 2), halo: mk(blobTex(), N, 11, i ? 0.35 : 0.7, 1), pop: mk(popTex(), 60, 25, i ? 0.32 : 1) })), bug: new V(g, badge('bug', '🐛'), 60, 27, false), drop: new V(g, badge('drop', '💧'), 60, 27, false) };
  }
  const every = () => (L ? [...L.set.flatMap(s => Object.values(s)), L.bug, L.drop] : []);
  function close() { every().forEach(F => F.free()); L = null; pops = []; beams = []; }
  // shots landing one after another on the same spot keep one burst going, not a pile of them. True: it's a new one
  function pop(x, z, col, s = 2.5, c = null) {
    s *= 0.8; const me = !c || c.p === localDog() ? 0 : 1; for (const p of pops) if (p.me === me && Math.abs(p.x - x) < 1.5 && Math.abs(p.z - z) < 1.5) { if (p.t > 4) { p.t = 3; p.a += 0.5; p.x = x; p.z = z; } p.s = Math.max(p.s, s); p.col = col; return false; }
    if (pops.length > 70) pops.shift(); pops.push({ x, z, col, s, t: 0, a: r01() * 6.28, me }); return true;
  }
  // a full charge leaves its line in the air for a moment
  function beam(c, lv) { if (beams.length > 14) beams.shift(); beams.push({ x: c.p.x, z: c.p.z, a: c.a, t: 0, w: 1.5 + lv * 0.12, me: c.p === localDog() }); }
  // the hose: this dog's drops strung into one jet that starts at the nozzle (fx/water-jet.js draws it)
  function ribbon(S, me, c, side, dt) {
    if (!c) return; S.sort((a, b) => a.t - b.t); const p = c.p, from = c.fire && S[0].t < 8 ? muzzleAt(p).clone() : null, a = p.angle - side * 0.34, y = CWF.y - 0.15;
    WATER.jet(S.map(b => [b.x, y, b.z]), from, { X: Math.sin(a), Z: Math.cos(a), w: (me ? 1.3 : 1.0) * (tw.big > 1.3 || c.giant > 0 ? 1.35 : 1), a: me ? 1 : 0.62, me, seed: p.id * 1.7 + side, gold: c.lv[c.cur] >= CW_GOLD, hit: S[S.length - 1].t < 15 }, dt);
  }
  function draw(dt) {
    if (!L) return; const all = every(), Y = CWF.y, me = localDog(), jets = new Map(), surge = []; all.forEach(F => F.begin());
    for (const b of pshots) {
      const K = LOOK[b.k], mine = b.c && b.c.p === me, S = L.set[mine ? 0 : 1]; if (b.k === 'hose') { if (b.big) surge.push(b); else if (b.small) WATER.glob(b.x, Y, b.z, b.vx, b.vz, 0.9, b.id || 0, mine ? 1 : 0.6); else { const id = (b.c ? b.c.p.id : 9) * 3 + 1 + (b.side || 0); (jets.get(id) || jets.set(id, []).get(id)).push(b); } continue; }
      if (!K) continue; const big = (b.sc || 1) > 3, s = (b.sc || 1) * (b.small ? 0.62 : 1), hot = b.k === 'tennis' ? Math.min(4, b.heat | 0) : 0, col = b.glow || TINT[b.k] || ink(b), h = big ? b.r * 1.7 : K.halo * s;
      if (h && !(b.park && b.t > b.park)) { S.shade.put(b.x, 0.12, b.z, 0, h * 0.8, h * 0.8); S.shade.tint(0x000000); S.halo.put(b.x, Y, b.z, 0, h * (1 + hot * 0.05)); S.halo.tint(col); }
      if (!b.park) TRL.add(b, b.k, b.x, big ? 1 : Y, b.z, col, (big ? 2.4 : Math.sqrt(s)) * (1 + hot * 0.1), mine ? 1 : 0.5);
    }
    for (const [id, S] of jets) { const c = S[0].c; ribbon(S, c && c.p === me, c, id % 3 - 1, dt); } if (surge.length > 1) { surge.sort((a, b) => a.x - b.x); let run = []; for (const b of surge) { const l = run[run.length - 1]; if (l && (b.x - l.x > 5 || Math.abs(b.z - l.z) > 3)) { WATER.wall(run.map(q => [q.x, q.z]), dt); run = []; } run.push(b); } WATER.wall(run.map(q => [q.x, q.z]), dt); } WATER.flush(dt);
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i], life = p.s > 4 ? 15 : 9; if ((p.t += dt) > life) { pops.splice(i, 1); continue; } const u = p.t / life, s = p.s * (0.45 + 0.75 * (1 - (1 - u) ** 3)) * (u > 0.6 ? 1 - (u - 0.6) * 1.9 : 1), F = L.set[p.me].pop; F.put(p.x, Y + 0.5, p.z, p.a, s * 1.22); F.tint(0x120a2e); F.put(p.x, Y + 0.52, p.z, p.a, s); F.tint(p.col); F.put(p.x, Y + 0.54, p.z, p.a + 0.3, s * 0.5); F.tint(0xffffff); }
    for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; if ((b.t += dt) > 16) { beams.splice(i, 1); continue; } const k = 1 - b.t / 16, l = 40, X = Math.sin(b.a), Z = -Math.cos(b.a), w = b.w * (b.me ? 1 : 0.65) * k; TRL.line(b.x + X * 1.9, Y, b.z + Z * 1.9, b.x + X * l, Y, b.z + Z * l, w * 0.95, 0xffc53a, b.me ? 0.8 : 0.4); }
    // where a charging acorn is going to go
    for (const p of players) { const c = dogOf(p); if (!(c.chg > 6) || !cwUp(c) || c.w[c.cur] !== 'sniper') continue; const q = Math.min(1, c.chg / CHARGE), l = 6 + 26 * q, X = Math.sin(c.a), Z = -Math.cos(c.a), m = p === me, w = (m ? 0.5 : 0.25) * (q >= 0.97 ? 1.5 + Math.sin(cw.time * 0.8) * 0.4 : 0.5 + q * 0.5); { const M = muzzleAt(p); TRL.line(M.x, M.y, M.z, p.x + X * l, Y, p.z + Z * l, w * 1.1, q >= 0.97 ? 0xfff0b0 : 0xffb63a, m ? 0.55 + q * 0.3 : 0.3, q); }; }
    // which cats are itchy and which are soaked
    for (const f of foes) { if (f.dead || f.en) continue; const y = 2.5 + f.r * 1.1, b = f.burn > 0, w = f.wet > 0; if (b) L.bug.put(f.x - (w ? 0.6 : 0), y + Math.sin(cw.time * 0.3 + f.id) * 0.12, f.z, Math.sin(cw.time * 0.4 + f.id) * 0.25, 1.25); if (w) L.drop.put(f.x + (b ? 0.6 : 0), y, f.z, 0, 1.15); }
    all.forEach(F => F.end()); TRL.flush(dt);
  }
  return { open, close, draw, pop, beam, ink, LOOK };
})();
