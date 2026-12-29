// 40. MORE OBSTACLES: fresh pieces for every arena
//     (every model faces +z, so the layout code can turn its front the right way)
// =====================================================================
const pB = (g, m, w, h, d, x, y, z, s = true) => mk(boxG(w, h, d), m, x, y, z, g, s);
const pC = (g, m, r, h, x, y, z, seg = 14, s = true) => mk(cylG(r, r, h, seg), m, x, y, z, g, s);
const pBar = (g, m, r, a, b, seg = 10) => {   // a round bar from one point to another
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
  const o = mk(cylG(r, r, r3(L), seg), m, 0, 0, 0, g); o.position.copy(A).addScaledVector(D, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); return o;
};
const r3 = v => Math.round(v * 1000) / 1000;
const pTxt = (key, w, h, bg, fg, lines) => new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex('ptxt_' + key, w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach(([t, px, y]) => { c.font = `bold ${px}px sans-serif`; c.fillText(t, w / 2, y * h, w * 0.92); }); }) });
const pFace = (g, m, w, h, x, y, z) => mk(cachedGeo(`pf${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m, x, y, z, g, false);
const STEEL2 = () => stdM(0xc3ccd1, { roughness: 0.28, metalness: 0.75 });
Object.assign(PROPS, {
  // ---------- dog park ----------
  playslide: () => {                                       // tower, ladder and a slide that really runs from the deck to the grass
    const g = new THREE.Group(), red = stdM(0xe53935, { roughness: 0.3 }), rim = stdM(0xffca28, { roughness: 0.4 }), steel = M.metal('play', '#90a4ae'), dk = M.plank('deck', '#a1754f');
    for (const x of [0.55, 1.75]) for (const z of [-0.6, 0.6]) pC(g, steel, 0.08, 2.55, x, 1.27, z, 10); pB(g, dk, 1.45, 0.12, 1.45, 1.15, 1.6, 0); mk(coneG(1.15, 0.7, 4), stdM(0xfdd835, { roughness: 0.6 }), 1.15, 2.85, 0, g).rotation.y = Math.PI / 4;
    for (const z of [-0.62, 0.62]) { pBar(g, rim, 0.05, [0.55, 2.1, z], [1.75, 2.1, z]); pB(g, stdM(0x2f7fc4, { roughness: 0.5 }), 1.1, 0.34, 0.05, 1.15, 1.86, z); }
    for (let i = 0; i < 4; i++) pBar(g, steel, 0.045, [1.95, 0.35 + i * 0.36, -0.42], [1.95, 0.35 + i * 0.36, 0.42], 8); for (const z of [-0.42, 0.42]) pBar(g, steel, 0.055, [1.98, 0, z], [1.86, 1.95, z]);
    const A = [0.45, 1.64], B = [-1.55, 0.3], L = Math.hypot(A[0] - B[0], A[1] - B[1]), an = Math.atan2(A[1] - B[1], A[0] - B[0]), s = grp(g, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0); s.rotation.z = an; pB(s, red, L + 0.1, 0.08, 0.85, 0, 0, 0); for (const z of [-0.44, 0.44]) pB(s, rim, L + 0.1, 0.24, 0.07, 0, 0.09, z);
    pB(g, red, 0.62, 0.08, 0.85, -1.8, 0.27, 0); for (const z of [-0.44, 0.44]) { pB(g, rim, 0.62, 0.22, 0.07, -1.8, 0.36, z); pBar(g, steel, 0.05, [-1.8, 0, z * 0.8], [-1.8, 0.25, z * 0.8]); }
    return { g, hx: 2.1, hz: 0.78, rotatable: true };
  },
  swings: () => {
    const g = new THREE.Group(), fr = stdM(0x2e7dd1, { roughness: 0.45 }), ch = M.metal('chain', '#9aa5ab'), seat = stdM(0xe53935, { roughness: 0.5 });
    for (const s of [-1, 1]) for (const z of [-0.85, 0.85]) pBar(g, fr, 0.09, [s * 2.0, 0, z], [s * 1.75, 2.75, 0]);
    pBar(g, fr, 0.09, [-1.8, 2.75, 0], [1.8, 2.75, 0]);
    [[-0.85, 0.2], [0.85, -0.12]].forEach(([x, k]) => { for (const s of [-0.28, 0.28]) pBar(g, ch, 0.025, [x + s, 2.7, 0], [x + s, 0.72, k], 6); const b = pB(g, seat, 0.75, 0.08, 0.36, x, 0.7, k); b.rotation.x = k * 0.5; });
    return { g, hx: 2.05, hz: 0.85, rotatable: true };
  },
  seesaw: () => {
    const g = new THREE.Group(), y = stdM(0xf6b73c, { roughness: 0.5 }), b = stdM(0x2f7fc4, { roughness: 0.5 });
    const f = mk(cylG(0.5, 0.62, 0.95, 4), b, 0, 0.47, 0, g); f.rotation.y = Math.PI / 4;
    const p = grp(g, 0, 1.0, 0); p.rotation.z = 0.24; pB(p, M.plank('saw', '#d9a066'), 4.2, 0.14, 0.6, 0, 0, 0);
    for (const s of [-1, 1]) { pB(p, y, 0.75, 0.1, 0.7, s * 1.7, 0.11, 0); pB(p, b, 0.08, 0.5, 0.08, s * 1.22, 0.3, 0); pB(p, y, 0.08, 0.08, 0.6, s * 1.22, 0.55, 0); }
    return { g, hx: 2.05, hz: 0.6, rotatable: true };
  },
  log: () => {
    const g = new THREE.Group(), end = stdM(0xd9b98a, { roughness: 0.9 }), cap = stdM(0xd84339, { roughness: 0.5 }), st = stdM(0xf3ead8);
    const l = mk(cylG(0.62, 0.72, 3.6, 20), M.bark(), 0, 0.64, 0, g); l.rotation.z = Math.PI / 2;
    for (const [s, r] of [[-1, 0.63], [1, 0.53]]) { const e = pC(g, end, r, 0.02, s * 1.805, 0.64, 0, 24, false); e.rotation.z = Math.PI / 2; for (const k of [0.33, 0.66]) { const o = mk(torG(r3(r * k), 0.012, 26), stdM(0xa67c4a), s * 1.82, 0.64, 0, g, false); o.rotation.y = Math.PI / 2; } }
    const br = pBar(g, M.bark(), 0.16, [0.7, 1.0, 0.1], [1.0, 1.7, 0.35]); pC(br, end, 0.13, 0.02, 0, 0.386, 0, 12, false);
    [[-1.1, 1.28, 0.1, 0.2], [-0.8, 1.27, -0.15, 0.14], [-1.3, 1.22, -0.25, 0.12]].forEach(([x, y, z, r]) => { mk(cylG(r3(r * 0.35), r3(r * 0.45), 0.24, 10), st, x, y + 0.08, z, g, false); mk(cachedGeo('mcap' + r, () => new THREE.SphereGeometry(r, 16, 8, 0, 6.2832, 0, Math.PI / 2)), cap, x, y + 0.17, z, g); for (let i = 0; i < 4; i++) mk(sphG(0.028, 6), st, x + Math.cos(i * 1.7) * r * 0.62, y + 0.17 + r * 0.76, z + Math.sin(i * 1.7) * r * 0.62, g, false); });
    const ms = mk(sphG(0.55, 14), M.leaf('moss', '#5f8f3a'), 0.1, 1.18, 0, g); ms.scale.set(1.2, 0.24, 0.7);
    return { g, hx: 1.85, hz: 0.7, rotatable: true };
  },
  noticeboard: () => {
    const g = new THREE.Group(), w = M.plank('nb', '#7d5632'), roof = M.plank('nbroof', '#5a7f3c');
    for (const s of [-1.15, 1.15]) pB(g, w, 0.2, 2.5, 0.2, s, 1.25, 0); pB(g, w, 2.5, 1.5, 0.12, 0, 1.6, 0);
    for (const s of [-1, 1]) { const r = pB(g, roof, 2.9, 0.08, 0.62, 0, 2.62, s * 0.24); r.rotation.x = s * 0.6; }
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex('noticeboard', 512, 300, (c, W, H) => {
      c.fillStyle = '#c69a62'; c.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(80,45,15,${rand(0.05, 0.25)})`; c.fillRect(rand(0, W), rand(0, H), 2, 2); }
      const note = (x, y, w2, h2, a, bg, big, small) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w2 / 2 + 4, -h2 / 2 + 5, w2, h2); c.fillStyle = bg; c.fillRect(-w2 / 2, -h2 / 2, w2, h2); c.fillStyle = '#d63031'; c.beginPath(); c.arc(0, -h2 / 2 + 10, 6, 0, 7); c.fill(); c.fillStyle = '#2b2333'; c.textAlign = 'center'; c.font = 'bold 27px sans-serif'; c.fillText(big, 0, 4, w2 - 14); c.font = '16px sans-serif'; c.fillText(small, 0, 32, w2 - 14); c.restore(); };
      note(100, 100, 150, 130, -0.06, '#fff8e1', 'LOST BALL', 'yellow, well chewed'); note(265, 90, 130, 110, 0.05, '#ffe082', 'WANTED', 'the postman'); note(415, 110, 150, 140, -0.03, '#e1f5fe', 'SQUIRREL', 'seen near big tree'); note(180, 225, 170, 95, 0.03, '#f8bbd0', 'FREE STICKS', 'help yourself'); note(375, 232, 170, 90, -0.04, '#dcedc8', 'NO CATS', 'we mean it');
    }) });
    pFace(g, m, 2.2, 1.25, 0, 1.6, 0.066); const bk = pFace(g, m, 2.2, 1.25, 0, 1.6, -0.066); bk.rotation.y = Math.PI;
    return { g, hx: 1.4, hz: 0.52, rotatable: true };
  },
  // ---------- backyard ----------
  shed: () => {
    const g = new THREE.Group(), wall = M.plank('shed', '#7fa06b'), trim = stdM(0xf3efe4, { roughness: 0.8 }), rf = M.plank('shedroof', '#4d4a48');
    pB(g, wall, 2.8, 2.1, 2.2, 0, 1.05, 0);
    const gab = mk(cachedGeo('shedgable', () => { const s = new THREE.Shape(); s.moveTo(-1.4, 0); s.lineTo(1.4, 0); s.lineTo(0, 0.95); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 2.18, bevelEnabled: false }).translate(0, 0, -1.09); }), stdM(0x7a9a66, { roughness: 0.85 }), 0, 2.1, 0, g);
    for (const s of [-1, 1]) { const r = pB(g, rf, 1.95, 0.1, 2.6, s * 0.78, 2.6, 0); r.rotation.z = -s * 0.596; }
    pB(g, M.plank('sheddoor', '#8a5a33'), 1.05, 1.75, 0.08, -0.45, 0.88, 1.12); for (const y of [0.35, 1.4]) pB(g, DARK(), 0.55, 0.07, 0.03, -0.68, y, 1.17, false); mk(sphG(0.06, 10), GOLD(), -0.04, 0.9, 1.19, g, false);
    pB(g, trim, 0.78, 0.78, 0.06, 0.75, 1.3, 1.11); pB(g, stdM(0x8fc7e0, { roughness: 0.1, metalness: 0.2 }), 0.62, 0.62, 0.04, 0.75, 1.3, 1.13, false); pB(g, trim, 0.05, 0.62, 0.05, 0.75, 1.3, 1.14, false); pB(g, trim, 0.62, 0.05, 0.05, 0.75, 1.3, 1.145, false);
    pB(g, M.plank('winbox', '#8a5a33'), 0.8, 0.18, 0.2, 0.75, 0.83, 1.2); for (let i = 0; i < 5; i++) mk(sphG(0.09, 10), stdM([0xff6b9a, 0xffd54f, 0xffffff, 0xba68c8, 0xff7043][i]), 0.45 + i * 0.15, 0.97, 1.22, g, false);
    return { g, hx: 1.5, hz: 1.25, rotatable: true };
  },
  washline: () => {
    const g = new THREE.Group(), w = M.plank('wpole', '#a1754f'), rope = stdM(0xf0ead8);
    for (const s of [-2, 2]) { pB(g, w, 0.16, 2.6, 0.16, s, 1.3, 0); pB(g, w, 0.12, 0.12, 0.9, s, 2.45, 0); }
    for (const z of [-0.3, 0.3]) pBar(g, rope, 0.02, [-2, 2.45, z], [2, 2.45, z], 5);
    const cloth = (c, w2, h, x, z, k) => { const m = mk(cachedGeo(`cloth${w2},${h},${k}`, () => { const q = new THREE.PlaneGeometry(w2, h, 8, 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6 + k) * 0.05 * (0.5 - p.getY(i) / h)); q.computeVertexNormals(); return q; }), stdM(c, { side: THREE.DoubleSide, roughness: 0.95 }), x, 2.44 - h / 2, z, g); for (const s of [-1, 1]) pB(g, stdM(0xe0b27a), 0.04, 0.14, 0.05, x + s * w2 * 0.4, 2.46, z, false); return m; };
    cloth(0x64b5f6, 1.3, 1.5, -1.1, 0.3, 1); cloth(0xffffff, 1.4, 1.65, 0.75, 0.3, 2); cloth(0xff8a65, 0.9, 1.0, -1.2, -0.3, 3); cloth(0xfff176, 1.0, 1.2, 0.1, -0.3, 4); cloth(0x81c784, 0.8, 0.9, 1.3, -0.3, 5);
    mk(cylG(0.45, 0.36, 0.45, 18), stdM(0xd9b26f, { roughness: 1 }), 1.35, 0.23, 0, g); mk(sphG(0.38, 14), stdM(0xf5f5f5), 1.35, 0.42, 0, g).scale.y = 0.45;
    return { g, hx: 2.1, hz: 0.5, rotatable: true };
  },
  wheelbarrow: () => {
    const g = new THREE.Group(), gr = stdM(0x2e8b57, { roughness: 0.45, metalness: 0.2 }), hd = M.plank('barrowh', '#a1754f'), stl = M.metal('barrow', '#6b767c');
    const tub = mk(cachedGeo('barrowtub', () => new THREE.CylinderGeometry(1.0, 0.62, 0.75, 4, 1).rotateY(Math.PI / 4)), gr, 0.1, 0.98, 0, g); tub.scale.z = 0.78;
    const soil = mk(sphG(0.7, 18), stdM(0x5a3a22, { roughness: 1 }), 0.1, 1.3, 0, g); soil.scale.set(0.95, 0.35, 0.72);
    [[-0.2, 0.15], [0.3, -0.12], [0.55, 0.2]].forEach(([x, z], i) => { pC(g, stdM(0x2e7d32), 0.03, 0.4, x, 1.65, z, 6, false); mk(sphG(0.16, 12), stdM([0xff6b9a, 0xffd54f, 0xba68c8][i]), x, 1.88, z, g); });
    const wh = mk(torG(0.36, 0.1, 22), M.rubber(), 1.25, 0.46, 0, g); const hub = pC(g, stl, 0.13, 0.2, 1.25, 0.46, 0); hub.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const sp = pB(g, stl, 0.62, 0.06, 0.05, 1.25, 0.46, 0, false); sp.rotation.z = i * 1.047; }
    for (const s of [-1, 1]) { pBar(g, hd, 0.055, [1.25, 0.46, s * 0.2], [-1.4, 1.0, s * 0.52]); pBar(g, stl, 0.05, [-0.45, 0.8, s * 0.44], [-0.6, 0, s * 0.5]); pBar(g, stdM(0x222222), 0.075, [-1.12, 0.94, s * 0.48], [-1.42, 1.005, s * 0.525]); }
    return { g, hx: 1.5, hz: 0.65, rotatable: true };
  },
  gnome: () => {
    const g = new THREE.Group(), skin = stdM(0xf2b48c, { roughness: 0.6 }), wh = stdM(0xfafafa, { roughness: 0.9 }), blue = stdM(0x2f6fb5, { roughness: 0.6 });
    mk(cylG(0.95, 1.05, 0.35, 28), M.stone(), 0, 0.17, 0, g); for (const s of [-1, 1]) mk(sphG(0.27, 16), stdM(0x5d3a1a), s * 0.28, 0.45, 0.25, g).scale.set(0.85, 0.6, 1.5);
    mk(cylG(0.42, 0.68, 1.1, 24), blue, 0, 1.0, 0, g); const bl = mk(torG(0.6, 0.07, 28), stdM(0x3b2414), 0, 0.85, 0, g); bl.rotation.x = Math.PI / 2; pB(g, GOLD(), 0.22, 0.18, 0.06, 0, 0.85, 0.65);
    mk(sphG(0.42, 24), skin, 0, 1.75, 0, g); mk(sphG(0.12, 14), stdM(0xe88f6b), 0, 1.72, 0.44, g); const be = mk(coneG(0.42, 0.95, 20), wh, 0, 1.25, 0.3, g); be.rotation.x = Math.PI - 0.22; be.scale.z = 0.6;
    for (const s of [-1, 1]) { mk(sphG(0.05, 10), DARK(), s * 0.15, 1.85, 0.37, g, false); const mo = mk(sphG(0.17, 14), wh, s * 0.14, 1.6, 0.38, g); mo.scale.set(1.15, 0.55, 0.6); mo.rotation.z = -s * 0.35; pBar(g, blue, 0.14, [s * 0.42, 1.4, 0], [s * 0.72, 0.95, 0.3]); mk(sphG(0.15, 14), skin, s * 0.74, 0.9, 0.34, g); }
    const hat = mk(coneG(0.47, 1.15, 26), stdM(0xd62f2f, { roughness: 0.6 }), 0, 2.45, -0.04, g); hat.rotation.x = -0.07;
    pBar(g, M.plank('fishrod', '#a1754f'), 0.035, [0.74, 0.4, 0.38], [0.74, 2.0, 0.38]); mk(sphG(0.11, 12), stdM(0xffd54f), 0.74, 2.05, 0.38, g);
    return { g, hx: 0.98, hz: 0.98 };
  },
  // ---------- snow ----------
  skirack: () => {
    const g = new THREE.Group(), w = M.plank('skir', '#8d6e4f'), cols = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xab47bc];
    for (const s of [-1.6, 1.6]) { pB(g, w, 0.18, 1.7, 0.18, s, 0.85, 0); pB(g, w, 0.18, 0.14, 1.1, s, 0.07, 0); } for (const y of [0.55, 1.55]) pB(g, w, 3.3, 0.14, 0.14, 0, y, 0);
    cols.forEach((c, i) => { const x = -1.2 + i * 0.6; for (const k of [-0.09, 0.09]) { const s = grp(g, x + k, 0, 0.2); s.rotation.x = -0.1; pB(s, stdM(c, { roughness: 0.3 }), 0.14, 2.5, 0.05, 0, 1.27, 0); const tip = pB(s, stdM(c, { roughness: 0.3 }), 0.14, 0.36, 0.05, 0, 2.66, 0.07); tip.rotation.x = 0.42; pB(s, stdM(0x263238), 0.13, 0.32, 0.09, 0, 1.12, 0.05, false); } });
    for (const s of [-1.42, 1.42]) { pBar(g, stdM(0x37474f), 0.025, [s, 0.05, 0.3], [s, 1.95, 0.12], 6); mk(torG(0.12, 0.02, 14), stdM(0x37474f), s, 0.18, 0.29, g, false).rotation.x = Math.PI / 2; }
    const sn = mk(sphG(0.5, 16), M.snow(), 0, 0, 0.15, g); sn.scale.set(3.4, 0.4, 1);
    return { g, hx: 1.75, hz: 0.6, rotatable: true };
  },
  campfire: () => {
    const g = new THREE.Group(), bk = M.bark(), end = stdM(0xd9b98a);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const s = mk(sphG(0.24, 10), M.stone(), Math.cos(a) * 0.82, 0.16, Math.sin(a) * 0.82, g); s.scale.set(1.1, 0.8, 1); s.rotation.y = a; }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; pBar(g, bk, 0.1, [Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62], [Math.cos(a) * 0.06, 0.95, Math.sin(a) * 0.06]); }
    const fl = grp(g, 0, 0.15, 0), fm = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); mk(coneG(0.42, 1.3, 12), fm(0xff6d00, 0.75), 0, 0.65, 0, fl, false); mk(coneG(0.27, 0.95, 12), fm(0xffca28, 0.85), 0, 0.5, 0, fl, false); mk(coneG(0.13, 0.55, 10), fm(0xfff8e1, 0.95), 0, 0.32, 0, fl, false);
    for (const s of [-1, 1]) { const l = mk(cylG(0.28, 0.3, 2.0, 16), bk, 0, 0.3, s * 1.35, g); l.rotation.z = Math.PI / 2; for (const k of [-1, 1]) pC(g, end, 0.25, 0.02, k * 1.005, 0.3, s * 1.35, 16, false).rotation.z = Math.PI / 2; const sn = mk(sphG(0.3, 12), M.snow(), rand(-0.5, 0.5), 0.52, s * 1.38, g); sn.scale.set(1.6, 0.35, 0.8); }
    g.userData.smoke = true;
    return { g, hx: 1.1, hz: 1.65, rotatable: true };
  },
  snowmobile: () => {
    const g = new THREE.Group(), red = stdM(0xd32f2f, { roughness: 0.25, metalness: 0.25 }), blk = stdM(0x1f2327, { roughness: 0.7 }), stl = STEEL2();
    pB(g, blk, 2.2, 0.42, 0.7, -0.55, 0.34, 0); for (const s of [-1.6, 0.5]) { const r = pC(g, M.rubber(), 0.24, 0.72, s, 0.32, 0, 18); r.rotation.x = Math.PI / 2; } for (let i = 0; i < 8; i++) pB(g, M.rubber(), 0.08, 0.06, 0.72, -1.5 + i * 0.27, 0.1, 0, false);
    const hood = mk(sphG(0.7, 26), red, 0.85, 0.72, 0, g); hood.scale.set(1.35, 0.62, 0.72); pB(g, red, 1.5, 0.35, 0.72, -0.1, 0.72, 0); pB(g, stdM(0xffffff, { roughness: 0.3 }), 1.3, 0.08, 0.735, -0.1, 0.74, 0, false);
    const seat = mk(capG(0.24, 1.2, 8, 16), blk, -0.75, 0.98, 0, g); seat.rotation.z = Math.PI / 2; seat.scale.z = 1.05; const bk = mk(capG(0.17, 0.3, 6, 12), blk, -1.6, 1.22, 0, g); bk.rotation.x = Math.PI / 2;
    const ws = mk(cachedGeo('snowshield', () => new THREE.CylinderGeometry(0.48, 0.55, 0.62, 18, 1, true, 0.35, Math.PI - 0.7)), new THREE.MeshStandardMaterial({ color: 0x9fdcf5, transparent: true, opacity: 0.55, roughness: 0.05, side: THREE.DoubleSide }), 0.25, 1.35, 0, g); ws.rotation.z = 0.35;
    pBar(g, blk, 0.04, [0.2, 1.38, -0.5], [0.2, 1.38, 0.5]); pBar(g, blk, 0.05, [0.35, 1.0, 0], [0.2, 1.38, 0]); for (const s of [-1, 1]) { mk(sphG(0.13, 14), stdM(0xfff8d6, { emissive: 0x6b5a1c }), 1.6, 0.8, s * 0.24, g, false); const sk = pB(g, stl, 1.35, 0.06, 0.24, 1.2, 0.06, s * 0.6); const tp = pB(g, stl, 0.4, 0.06, 0.24, 2.02, 0.17, s * 0.6); tp.rotation.z = 0.6; pBar(g, stl, 0.045, [1.1, 0.1, s * 0.6], [0.95, 0.62, s * 0.35]); }
    return { g, hx: 2.05, hz: 0.75, rotatable: true };
  },
  hotcocoa: () => {
    const g = new THREE.Group(), w = M.plank('coco', '#a5673f'), cream = stdM(0xfff3dc, { roughness: 0.8 });
    pB(g, w, 2.6, 1.05, 1.0, 0, 0.53, 0.2); pB(g, M.plank('cocotop', '#6d4326'), 2.85, 0.1, 1.2, 0, 1.1, 0.22); for (const s of [-1.25, 1.25]) for (const z of [-0.65, 0.65]) pB(g, w, 0.13, 2.7, 0.13, s, 1.35, z);
    for (let i = 0; i < 6; i++) { const r = pB(g, stdM(i % 2 ? 0xfafafa : 0xc62828, { roughness: 0.8 }), 0.5, 0.07, 1.95, -1.25 + i * 0.5, 2.78, 0.05); r.rotation.x = 0.16; const sc = mk(cachedGeo('scallop', () => new THREE.CylinderGeometry(0.25, 0.25, 0.05, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)), stdM(i % 2 ? 0xfafafa : 0xc62828, { roughness: 0.8 }), -1.25 + i * 0.5, 2.62, 1.0, g); }
    pFace(g, pTxt('cocoa', 384, 128, '#5b2c1a', '#ffe9c9', [['HOT COCOA', 58, 0.4], ['with extra biscuit', 28, 0.78]]), 1.9, 0.63, 0, 0.58, 0.71);
    mk(cylG(0.24, 0.28, 0.5, 20), STEEL2(), -0.85, 1.4, 0.2, g); mk(sphG(0.24, 16), STEEL2(), -0.85, 1.65, 0.2, g).scale.y = 0.45; for (let i = 0; i < 3; i++) { mk(cylG(0.11, 0.09, 0.2, 14), stdM([0xe53935, 0x1e88e5, 0x43a047][i]), 0.05 + i * 0.4, 1.25, 0.4, g); mk(sphG(0.09, 10), cream, 0.05 + i * 0.4, 1.36, 0.4, g, false); }
    const sn = mk(sphG(1, 18), M.snow(), 0, 2.86, 0, g); sn.scale.set(1.35, 0.12, 0.85);
    return { g, hx: 1.42, hz: 0.82, rotatable: true };
  },
  // ---------- beach ----------
  lifeguard: () => {
    const g = new THREE.Group(), w = stdM(0xf7f3ea, { roughness: 0.75 }), red = stdM(0xe03c31, { roughness: 0.5 });
    for (const sx of [-1, 1]) for (const z of [-0.8, 0.8]) pBar(g, w, 0.09, [sx * 1.05, 0, z * 1.15], [sx * 0.8, 1.9, z]);
    pB(g, M.plank('lgdeck', '#d9b98a'), 2.0, 0.12, 1.9, 0, 1.95, 0); for (const y of [0.5, 0.95, 1.4]) pB(g, w, 1.7, 0.09, 0.1, 0, y, 1.08 - y * 0.12);
    pB(g, red, 1.3, 0.14, 0.75, 0, 2.45, -0.15); pB(g, red, 1.3, 0.95, 0.12, 0, 2.95, -0.55); for (const s of [-0.62, 0.62]) { pB(g, w, 0.1, 0.5, 0.1, s, 2.22, 0.15); pB(g, w, 0.1, 0.5, 0.1, s, 2.22, -0.5); pB(g, w, 0.12, 0.1, 0.8, s, 2.78, -0.15); }
    pFace(g, pTxt('lifeg', 256, 96, '#ffffff', '#d62f2f', [['LIFEGUARD', 42, 0.5]]), 1.1, 0.42, 0, 3.0, -0.485);
    const um = mk(coneG(1.35, 0.55, 12), red, 0, 4.0, -0.2, g); pBar(g, w, 0.05, [0, 2.0, -0.75], [0, 4.0, -0.2]); mk(sphG(0.09, 10), w, 0, 4.3, -0.2, g, false);
    const ring = mk(torG(0.36, 0.11, 28), stdM(0xff7043, { roughness: 0.45 }), 1.12, 1.3, 0, g); ring.rotation.y = Math.PI / 2; for (let i = 0; i < 4; i++) { const b = mk(cachedGeo('lifeband', () => new THREE.TorusGeometry(0.36, 0.116, 8, 6, 0.42)), w, 0, 0, 0, ring, false); b.rotation.z = i * Math.PI / 2 + 0.57; }
    return { g, hx: 1.2, hz: 1.05, rotatable: true };
  },
  loungers: () => {
    const g = new THREE.Group(), w = M.plank('lounge', '#e2c08d'), cols = [0x26a69a, 0xff7043];
    for (const [i, s] of [-1, 1].entries()) { const l = grp(g, s * 1.15, 0, 0); for (const x of [-0.42, 0.42]) { pB(l, w, 0.1, 0.12, 2.5, x, 0.45, 0); for (const z of [-1.05, 1.05]) pB(l, w, 0.1, 0.42, 0.1, x, 0.21, z); } const cm = stdM(cols[i], { roughness: 0.9 }), cw = stdM(0xfff8e8, { roughness: 0.9 }); for (let k = 0; k < 5; k++) pB(l, k % 2 ? cw : cm, 0.86, 0.14, 0.34, 0, 0.56, 1.05 - k * 0.34); const b = grp(l, 0, 0.55, -0.5); b.rotation.x = 0.85; for (let k = 0; k < 3; k++) pB(b, k % 2 ? cm : cw, 0.86, 0.14, 0.34, 0, 0.02, -0.17 - k * 0.34); mk(capG(0.12, 0.5, 6, 12), cw, 0, 0.14, -0.85, b).rotation.z = Math.PI / 2; }
    pC(g, stdM(0xfafafa), 0.05, 3.1, 0, 1.55, -0.3, 10); const um = grp(g, 0, 3.05, -0.3); um.rotation.z = 0.1; for (let i = 0; i < 8; i++) mk(cachedGeo('umseg' + i, () => new THREE.ConeGeometry(1.7, 0.6, 4, 1, true, i / 8 * 6.2832, 6.2832 / 8)), stdM(i % 2 ? 0xfff8e8 : 0x26a69a, { side: THREE.DoubleSide, roughness: 0.85 }), 0, 0, 0, um); mk(sphG(0.09, 10), stdM(0xfafafa), 0, 0.33, 0, um, false);
    pC(g, w, 0.3, 0.08, 0, 0.5, 0.35, 18); pC(g, w, 0.05, 0.48, 0, 0.24, 0.35, 8); mk(cylG(0.09, 0.06, 0.24, 12), stdM(0xffb300, { transparent: true, opacity: 0.85 }), 0, 0.66, 0.35, g, false);
    return { g, hx: 1.65, hz: 1.3, rotatable: true };
  },
  rowboat: () => {
    const g = new THREE.Group(), hull = M.plank('hull', '#3f88b5'), inn = M.plank('hullin', '#d9b98a'), wh = stdM(0xfafafa, { roughness: 0.6 });
    const shell = (k, top) => cachedGeo('hull' + k + top, () => { const N = 14, R = 8, v = [], ix = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, w = 0.85 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))) * k, y1 = top + 0.28 * u * u, y0 = 0.1 + (1 - k) * 0.8 + 0.3 * Math.pow(Math.abs(u), 4); for (let j = 0; j <= R; j++) { const a = j / R * Math.PI; v.push(u * 1.95 * (0.96 + 0.04 * k), y1 - (y1 - y0) * Math.pow(Math.sin(a), 0.6), -Math.cos(a) * w); } } for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const uv = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) uv.push(i / N * 2, j / R); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q; });
    const two = m => { const c = m.clone(); c.side = THREE.DoubleSide; return c; }; mk(shell(1, 0.95), matCacheGet('hullA', () => two(hull)), 0, 0, 0, g); mk(shell(0.88, 0.95), matCacheGet('hullB', () => two(inn)), 0, 0.02, 0, g);
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const u0 = i / 14 * 2 - 1, u1 = (i + 1) / 14 * 2 - 1, P = u => [u * 1.95, 0.97 + 0.28 * u * u, s * 0.83 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)))]; pBar(g, wh, 0.06, P(u0), P(u1), 8); }
    for (const x of [-0.8, 0.45]) pB(g, inn, 0.38, 0.08, 1.35, x, 0.78, 0);
    for (const s of [-1, 1]) { pBar(g, inn, 0.04, [-1.3, 0.92, s * 0.35], [0.95, 1.1, s * 0.5]); const bl = pB(g, inn, 0.62, 0.05, 0.24, 1.2, 1.12, s * 0.52); bl.rotation.z = 0.08; }
    for (const x of [-1, 1]) pB(g, M.plank('chock', '#8d6e4f'), 0.25, 0.22, 1.1, x, 0.11, 0);
    return { g, hx: 1.95, hz: 0.88, rotatable: true };
  },
  icecream: () => {
    const g = new THREE.Group(), pink = stdM(0xf8a5c2, { roughness: 0.4 }), cream = stdM(0xfff6e6, { roughness: 0.5 }), stl = STEEL2();
    pB(g, cream, 2.3, 1.05, 1.15, 0, 1.0, 0); pB(g, pink, 2.34, 0.34, 1.19, 0, 0.72, 0); pB(g, stl, 2.45, 0.08, 1.3, 0, 1.56, 0);
    for (const s of [-1, 1]) { const w = mk(torG(0.42, 0.07, 24), M.rubber(), s * 0.75, 0.46, 0.64, g); for (let i = 0; i < 4; i++) { const p = pB(g, stl, 0.8, 0.04, 0.04, s * 0.75, 0.46, 0.64, false); p.rotation.z = i * 0.785; } const w2 = mk(torG(0.42, 0.07, 24), M.rubber(), s * 0.75, 0.46, -0.64, g); for (let i = 0; i < 4; i++) { const p = pB(g, stl, 0.8, 0.04, 0.04, s * 0.75, 0.46, -0.64, false); p.rotation.z = i * 0.785; } }
    for (const s of [-1, 1]) pBar(g, stl, 0.045, [s * 1.05, 1.58, -0.45], [s * 1.05, 2.75, -0.45]); for (let i = 0; i < 6; i++) { const a = pB(g, i % 2 ? cream : pink, 0.42, 0.06, 1.6, -1.05 + i * 0.42, 2.8, 0); a.rotation.x = 0.14; }
    [[-0.7, 0xf48fb1], [-0.25, 0xfff3c4], [0.2, 0x8d5a3b]].forEach(([x, c]) => { pC(g, stl, 0.19, 0.12, x, 1.63, 0.2, 18); mk(sphG(0.17, 14), stdM(c, { roughness: 0.8 }), x, 1.7, 0.2, g); });
    const co = mk(coneG(0.17, 0.5, 14), stdM(0xd9a05b, { roughness: 0.9 }), 0.8, 1.86, 0.15, g); co.rotation.x = Math.PI; mk(sphG(0.21, 14), stdM(0xf48fb1), 0.8, 2.16, 0.15, g); mk(sphG(0.17, 14), stdM(0xfff3c4), 0.8, 2.38, 0.15, g); mk(sphG(0.06, 10), stdM(0xd32f2f), 0.8, 2.57, 0.15, g, false);
    pFace(g, pTxt('icec', 384, 96, '#fff6e6', '#d6336c', [['PUP CONES', 60, 0.52]]), 1.8, 0.42, 0, 1.18, 0.581);
    return { g, hx: 1.22, hz: 0.75, rotatable: true };
  },
  // ---------- junkyard ----------
  washers: () => {
    const g = new THREE.Group(); const one = (x, y, z, r, c, rz = 0) => { const w = grp(g, x, y, z, r); w.rotation.z = rz; pB(w, M.metal('wm' + c, c, 0.12), 1.3, 1.45, 1.2, 0, 0.73, 0); mk(torG(0.4, 0.07, 26), STEEL2(), 0, 0.68, 0.61, w); const d = pC(w, stdM(0x22303a, { roughness: 0.08, metalness: 0.5 }), 0.37, 0.05, 0, 0.68, 0.6, 24, false); d.rotation.x = Math.PI / 2; pB(w, stdM(0x455a64), 1.2, 0.2, 0.03, 0, 1.28, 0.61, false); for (const k of [0.2, 0.42]) { const kn = pC(w, stdM(0xeceff1), 0.07, 0.06, k, 1.28, 0.64, 12, false); kn.rotation.x = Math.PI / 2; } };
    one(-0.75, 0, 0, 0.06, '#d5dadd'); one(0.72, 0, -0.05, -0.12, '#b8c4b0'); one(-0.1, 1.45, -0.02, 0.2, '#c9b8a4');
    const h = mk(torG(0.4, 0.045, 18), M.rubber(), 1.0, 1.5, 0.05, g); h.rotation.x = Math.PI / 2 - 0.08;
    return { g, hx: 1.5, hz: 0.75, rotatable: true };
  },
  roadblock: () => {
    const g = new THREE.Group(), con = stdM(0xa9abad, { roughness: 0.95 }), geo = cachedGeo('jersey', () => { const s = new THREE.Shape(); [[-0.5, 0], [0.5, 0], [0.5, 0.12], [0.28, 0.42], [0.18, 1.35], [-0.18, 1.35], [-0.28, 0.42], [-0.5, 0.12]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.92, bevelEnabled: false }).translate(0, 0, -0.96).rotateY(Math.PI / 2); });
    const st = new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex('hazstripe', 256, 32, (c, w, h) => { c.fillStyle = '#f4b400'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 16, h); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, 0); c.fill(); } }) });
    for (const s of [-1, 1]) { mk(geo, con, s * 0.99, 0, 0, g); for (const f of [-1, 1]) { const p = pFace(g, st, 1.86, 0.26, s * 0.99, 1.02, f * 0.222); p.rotation.y = f > 0 ? 0 : Math.PI; p.rotation.order = 'YXZ'; p.rotation.x = -0.107; } pC(g, stdM(0x3a3a3a), 0.13, 0.08, s * 1.7, 1.39, 0, 14); mk(sphG(0.15, 16), stdM(0xff9100, { emissive: 0xff6d00, emissiveIntensity: 0.9 }), s * 1.7, 1.53, 0, g, false); }
    return { g, hx: 1.98, hz: 0.52, rotatable: true };
  },
  cablereel: () => {
    const g = new THREE.Group(), w = M.plank('reel', '#b98a55'), cab = stdM(0x23272b, { roughness: 0.6 });
    for (const y of [0.1, 1.5]) { pC(g, w, 1.15, 0.14, 0, y, 0, 32); for (let i = 0; i < 3; i++) { const b = pB(g, stdM(0x8a6238, { roughness: 0.9 }), 2.1, 0.03, 0.1, 0, y + 0.08, (i - 1) * 0.55, false); b.scale.x = i === 1 ? 1 : 0.86; } }
    pC(g, w, 0.55, 1.4, 0, 0.8, 0, 20); for (let i = 0; i < 6; i++) { const t = mk(torG(0.68, 0.11, 30), cab, 0, 0.3 + i * 0.2, 0, g); t.rotation.x = Math.PI / 2; } pC(g, DARK(), 0.2, 0.02, 0, 1.575, 0, 16, false);
    const e = mk(cachedGeo('cabend', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.75, 0.55, 0.2), new THREE.Vector3(1.0, 0.35, 0.5), new THREE.Vector3(1.05, 0.12, 0.8), new THREE.Vector3(0.85, 0.09, 1.08)]), 16, 0.09, 8)), cab, 0, 0, 0, g);
    return { g, hx: 1.12, hz: 1.12 };
  },
  gaspump: () => {
    const g = new THREE.Group(), red = M.metal('pump', '#c0392b', 0.18), cr = stdM(0xf3ead6, { roughness: 0.6 });
    pB(g, M.stone(), 2.5, 0.25, 1.5, 0, 0.125, 0); pB(g, red, 1.15, 1.75, 0.8, 0, 1.12, 0); pB(g, cr, 0.95, 0.62, 0.06, 0, 1.52, 0.41); pB(g, stdM(0x20272c, { roughness: 0.2 }), 0.72, 0.34, 0.03, 0, 1.55, 0.45, false);
    pFace(g, pTxt('pump', 256, 96, '#20272c', '#ffd54f', [['00.99', 60, 0.52]]), 0.66, 0.26, 0, 1.55, 0.467); pC(g, cr, 0.14, 0.3, 0, 2.13, 0); const gl = mk(sphG(0.42, 24), stdM(0xfff3cf, { emissive: 0xffc46b, emissiveIntensity: 0.45 }), 0, 2.55, 0, g); gl.scale.z = 0.5; pFace(g, new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex('pumplogo', 128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#c0392b'; c.textAlign = 'center'; c.font = 'bold 40px sans-serif'; c.fillText('WOOF', 64, 62); c.font = 'bold 26px sans-serif'; c.fillText('FUEL', 64, 92); }) }), 0.62, 0.62, 0, 2.55, 0.225);
    const hs = mk(cachedGeo('pumphose', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.58, 1.75, 0), new THREE.Vector3(0.95, 1.5, 0.1), new THREE.Vector3(0.98, 0.7, 0.15), new THREE.Vector3(0.78, 0.6, 0.2), new THREE.Vector3(0.68, 1.2, 0.22)]), 28, 0.05, 8)), DARK(), 0, 0, 0, g); pB(g, STEEL2(), 0.12, 0.3, 0.14, 0.67, 1.32, 0.22); for (const s of [-1.0, 1.0]) { pC(g, stdM(0xf4b400), 0.1, 0.8, s, 0.62, 0.5, 12); }
    return { g, hx: 1.28, hz: 0.78, rotatable: true };
  },
  // ---------- vet clinic ----------
  reception: () => {
    const g = new THREE.Group(), wh = stdM(0xf4f8f8, { roughness: 0.45 }), teal = stdM(0x37a39b, { roughness: 0.5 }), wood = texM(RT.wood());
    pB(g, wh, 3.6, 1.35, 1.1, 0, 0.72, 0); pB(g, teal, 3.64, 0.22, 1.14, 0, 0.28, 0); pB(g, wood, 3.8, 0.1, 1.3, 0, 1.44, 0); pB(g, wood, 3.8, 0.42, 0.14, 0, 1.68, 0.5); pB(g, wood, 3.8, 0.07, 0.36, 0, 1.92, 0.5);
    pFace(g, pTxt('recep', 512, 128, '#f4f8f8', '#2b7a74', [['RECEPTION', 70, 0.42], ['please stay. good dog.', 32, 0.82]]), 2.2, 0.55, 0, 0.86, 0.556);
    pB(g, stdM(0x2b3136), 0.85, 0.55, 0.06, -0.85, 1.98, -0.15); pB(g, stdM(0x74d3f0, { emissive: 0x1d6e8a, emissiveIntensity: 0.6 }), 0.77, 0.47, 0.02, -0.85, 1.98, -0.19, false); pC(g, stdM(0x2b3136), 0.05, 0.25, -0.85, 1.6, -0.15); pB(g, stdM(0x2b3136), 0.4, 0.04, 0.3, -0.85, 1.51, -0.15);
    pC(g, GOLD(), 0.14, 0.04, 0.3, 1.97, 0.5, 18); mk(cachedGeo('bell', () => new THREE.SphereGeometry(0.13, 18, 8, 0, 6.2832, 0, Math.PI / 2)), GOLD(), 0.3, 1.99, 0.5, g); mk(cylG(0.17, 0.13, 0.26, 18), stdM(0xef7d57), 1.35, 1.62, -0.1, g); for (let i = 0; i < 7; i++) { const a = i * 0.9; const l = mk(sphG(0.13, 10), M.leaf('monstera', '#2e7d32'), 1.35 + Math.cos(a) * 0.14, 1.85 + (i % 3) * 0.07, -0.1 + Math.sin(a) * 0.14, g); l.scale.set(0.8, 1.2, 0.8); }
    return { g, hx: 1.88, hz: 0.68, rotatable: true };
  },
  xray: () => {
    const g = new THREE.Group(), wh = stdM(0xeef3f4, { roughness: 0.35 }), gy = stdM(0x8fa3aa, { roughness: 0.5, metalness: 0.3 }), blk = stdM(0x20292e);
    pB(g, gy, 3.0, 0.2, 1.3, 0, 0.1, 0); pB(g, wh, 2.6, 0.7, 0.8, 0, 0.55, 0); pB(g, blk, 3.0, 0.14, 1.15, 0, 0.98, 0); pB(g, stdM(0x4fb5a9, { roughness: 0.8 }), 2.4, 0.08, 0.95, 0.1, 1.08, 0);
    pB(g, wh, 0.32, 2.9, 0.5, -1.25, 1.55, -0.42); pB(g, wh, 1.7, 0.24, 0.36, -0.5, 2.85, -0.42); pBar(g, wh, 0.13, [0.25, 2.85, -0.42], [0.25, 2.85, 0.05]); const hd = pB(g, wh, 0.7, 0.55, 0.65, 0.25, 2.62, 0.05); pB(g, gy, 0.42, 0.26, 0.42, 0.25, 2.25, 0.05); pB(g, stdM(0xffd740, { emissive: 0xffa000, emissiveIntensity: 0.5 }), 0.12, 0.08, 0.02, 0.25, 2.68, 0.385, false);
    pFace(g, new THREE.MeshBasicMaterial({ map: canvasTex('xrayfilm', 256, 192, (c, w, h) => { c.fillStyle = '#0c2733'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#bfeaf5'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(60, 70); c.quadraticCurveTo(130, 45, 200, 72); c.stroke(); c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(90 + i * 15, 60); c.quadraticCurveTo(82 + i * 15, 95, 98 + i * 15, 112); c.stroke(); } c.beginPath(); c.ellipse(42, 62, 26, 19, 0.3, 0, 7); c.fill(); c.fillRect(8, 62, 26, 12); c.lineWidth = 8; for (const x of [80, 95, 180, 196]) { c.beginPath(); c.moveTo(x, 85); c.lineTo(x - 4, 165); c.stroke(); } c.beginPath(); c.moveTo(200, 72); c.quadraticCurveTo(232, 60, 236, 32); c.stroke(); c.fillStyle = '#ff8a80'; c.fillRect(118, 92, 26, 7); for (const x of [118, 144]) for (const y of [91, 100]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }) }), 1.0, 0.75, -0.5, 2.0, -0.18); pB(g, blk, 1.1, 0.85, 0.05, -0.5, 2.0, -0.215);  pB(g, gy, 0.1, 0.5, 0.06, -0.5, 2.55, -0.3);
    return { g, hx: 1.5, hz: 0.65, rotatable: true };
  },
  cages: () => {
    const g = new THREE.Group(), wh = stdM(0xe9eff0, { roughness: 0.4 }), stl = STEEL2(), dk = stdM(0x4b5a60, { roughness: 0.9 });
    pB(g, dk, 2.9, 2.5, 1.1, 0, 1.35, -0.08); pB(g, wh, 3.0, 0.1, 1.3, 0, 0.07, 0); for (const y of [1.33, 2.6]) pB(g, wh, 3.0, 0.1, 1.3, 0, y, 0); for (const x of [-1.46, 0, 1.46]) pB(g, wh, 0.09, 2.55, 1.28, x, 1.34, 0);
    for (const x of [-0.73, 0.73]) for (const y of [0.7, 1.96]) { for (let i = 0; i < 6; i++) pC(g, stl, 0.025, 1.1, x - 0.52 + i * 0.208, y, 0.6, 6, false); for (const k of [-0.52, 0.52]) pB(g, stl, 1.24, 0.05, 0.05, x, y + k, 0.6, false); pB(g, stdM(0xf2c14e), 0.14, 0.12, 0.06, x + 0.56, y, 0.62, false); const bl = pB(g, stdM(x > 0 ? 0x7fb3d5 : 0xe59866, { roughness: 1 }), 1.1, 0.1, 0.07, x, y - 0.52, 0.5, false); }
    // two patients looking out
    for (const [x, y, c] of [[-0.73, 0.55, 0xc98d55], [0.73, 1.8, 0xf1ece2]]) { const f = stdM(c, { roughness: 0.95 }); mk(sphG(0.3, 18), f, x, y, 0.4, g, false).scale.z = 0.6; mk(sphG(0.14, 14), stdM(0xfaf3e6), x, y - 0.08, 0.52, g, false).scale.z = 0.5; mk(sphG(0.05, 10), DARK(), x, y - 0.02, 0.585, g, false); for (const s of [-1, 1]) { mk(sphG(0.035, 8), DARK(), x + s * 0.11, y + 0.08, 0.56, g, false); const e = mk(sphG(0.13, 12), f, x + s * 0.27, y + 0.1, 0.42, g, false); e.scale.set(0.5, 1.2, 0.35); } }
    return { g, hx: 1.5, hz: 0.65, rotatable: true };
  },
  washtub: () => {
    const g = new THREE.Group(), stl = STEEL2(), wh = stdM(0xf7fafa, { roughness: 0.25 }), foam = stdM(0xffffff, { roughness: 1 });
    for (const x of [-1.1, 1.1]) for (const z of [-0.45, 0.45]) pC(g, stl, 0.07, 0.7, x, 0.35, z, 10); pB(g, wh, 2.6, 0.75, 1.25, 0, 0.98, 0); pB(g, stl, 2.72, 0.08, 1.37, 0, 1.36, 0);
    pB(g, stdM(0x7fd0e6, { roughness: 0.05 }), 2.36, 0.03, 1.02, 0, 1.405, 0, false); for (let i = 0; i < 16; i++) mk(sphG(0.2, 12), foam, -0.95 + (i % 8) * 0.27, 1.43 + (i % 3) * 0.05, i < 8 ? -0.25 : 0.25, g, false).scale.setScalar(0.7 + (i * 7 % 5) * 0.12);
    pB(g, texM(RT.floorTile('tub', [142, 200, 196], '#ffffff')), 2.6, 1.1, 0.1, 0, 1.95, -0.58); pBar(g, stl, 0.05, [0.7, 1.7, -0.5], [0.7, 2.3, -0.5]); pBar(g, stl, 0.05, [0.7, 2.3, -0.5], [0.7, 2.3, -0.05]); const sh = mk(cylG(0.08, 0.22, 0.16, 16), stl, 0.7, 2.24, 0.0, g); mk(sphG(0.07, 10), stdM(0xe53935), 0.5, 1.8, -0.48, g); mk(sphG(0.07, 10), stdM(0x1e88e5), 0.9, 1.8, -0.48, g);
    const dk = buildDuck(0.8); dk.position.set(-0.4, 1.68, 0.1); dk.rotation.y = 0.6; g.add(dk); [[-1.0, 0xf48fb1], [-0.75, 0x81c784]].forEach(([x, c]) => { pC(g, stdM(c, { roughness: 0.3 }), 0.1, 0.32, x, 1.58, -0.42, 14); pC(g, wh, 0.05, 0.1, x, 1.78, -0.42, 10, false); });
    return { g, hx: 1.36, hz: 0.7, rotatable: true };
  },
  medcart: () => {
    const g = new THREE.Group(), stl = STEEL2(), teal = stdM(0x3aa99f, { roughness: 0.4 }), wh = stdM(0xf7fafa, { roughness: 0.4 });
    for (const x of [-0.72, 0.72]) for (const z of [-0.4, 0.4]) { const w = pC(g, DARK(), 0.12, 0.1, x, 0.12, z, 14); w.rotation.x = Math.PI / 2; } pB(g, wh, 1.7, 1.15, 1.0, 0, 0.82, 0); for (let i = 0; i < 4; i++) { pB(g, teal, 1.54, 0.23, 0.05, 0, 0.42 + i * 0.27, 0.51); pB(g, stl, 0.5, 0.05, 0.05, 0, 0.45 + i * 0.27, 0.55, false); } pB(g, stl, 1.82, 0.08, 1.12, 0, 1.44, 0);
    [[-0.55, 0xffffff, 0.36], [-0.3, 0x8d5a2b, 0.3], [-0.05, 0x4fc3f7, 0.4]].forEach(([x, c, h]) => { pC(g, stdM(c, { roughness: 0.25 }), 0.1, h, x, 1.48 + h / 2, 0.05, 14); pC(g, stdM(0x37474f), 0.06, 0.08, x, 1.52 + h, 0.05, 10, false); }); const rl = pC(g, wh, 0.17, 0.2, 0.45, 1.65, 0.1, 20); rl.rotation.x = Math.PI / 2; pC(g, stdM(0xd9b98a), 0.07, 0.205, 0.45, 1.65, 0.1, 12, false).rotation.x = Math.PI / 2;
    pBar(g, stl, 0.04, [0.8, 1.4, -0.42], [0.8, 2.85, -0.42]); pBar(g, stl, 0.03, [0.55, 2.82, -0.42], [1.05, 2.82, -0.42]); const bag = mk(sphG(0.2, 14), stdM(0xffd3c7, { transparent: true, opacity: 0.85, roughness: 0.2 }), 0.58, 2.52, -0.42, g); bag.scale.set(0.9, 1.35, 0.45);
    return { g, hx: 0.95, hz: 0.6, rotatable: true };
  },
  skeleton: () => {
    const g = new THREE.Group(), b = stdM(0xf3ecd9, { roughness: 0.55 });
    pB(g, texM(RT.wood()), 2.6, 0.45, 1.2, 0, 0.23, 0); pFace(g, pTxt('skel', 384, 64, '#e8d9a8', '#3b2a12', [['CANIS GOODBOYUS', 36, 0.52]]), 1.5, 0.25, 0, 0.23, 0.606); for (const x of [-0.6, 0.5]) pBar(g, STEEL2(), 0.03, [x, 0.45, 0], [x, 1.62, 0], 6);
    for (let i = 0; i < 9; i++) mk(sphG(0.095, 10), b, -0.85 + i * 0.2, 1.62 + Math.sin(i / 8 * 3.14) * 0.12, 0, g); for (let i = 0; i < 5; i++) { const r = mk(torG(0.3, 0.035, 20), b, 0.02 + i * 0.17, 1.4, 0, g); r.rotation.y = Math.PI / 2; r.scale.y = 1.15; }
    for (const x of [-0.75, 0.68]) for (const s of [-1, 1]) { pBar(g, b, 0.05, [x, 1.5, s * 0.16], [x + (x < 0 ? 0.12 : -0.08), 1.0, s * 0.26], 8); pBar(g, b, 0.045, [x + (x < 0 ? 0.12 : -0.08), 1.0, s * 0.26], [x, 0.52, s * 0.26], 8); mk(sphG(0.075, 10), b, x + (x < 0 ? 0.12 : -0.08), 1.0, s * 0.26, g); mk(sphG(0.09, 10), b, x + 0.06, 0.52, s * 0.26, g).scale.set(1.4, 0.7, 0.9); }
    pBar(g, b, 0.05, [0.78, 1.68, 0], [1.02, 2.02, 0], 8); const sk = mk(sphG(0.27, 18), b, 1.08, 2.18, 0, g); sk.scale.set(1.1, 0.9, 0.85); const mz = mk(capG(0.12, 0.26, 6, 12), b, 1.42, 2.08, 0, g); mz.rotation.z = Math.PI / 2; for (const s of [-1, 1]) mk(sphG(0.085, 12), DARK(), 1.2, 2.24, s * 0.17, g, false); mk(sphG(0.05, 10), DARK(), 1.66, 2.11, 0, g, false);
    for (let i = 0; i < 6; i++) mk(sphG(r3(0.07 - i * 0.007), 8), b, -1.0 - i * 0.1, 1.68 + i * i * 0.022, 0, g, false);
    return { g, hx: 1.42, hz: 0.62, rotatable: true };
  },
  // ---------- kitchen ----------
  sink: () => {
    const g = new THREE.Group(), wood = texM(RT.wood()), door = texM(RT.bead()), stl = STEEL2(), wh = stdM(0xf5f1e8, { roughness: 0.3 });
    pB(g, wood, 3.3, 1.35, 1.35, 0, 0.8, 0); pB(g, stdM(0x7a4520, { roughness: 0.8 }), 3.3, 0.16, 1.25, 0, 0.08, 0); pB(g, texM(RT.slab(), { roughness: 0.6 }), 3.5, 0.16, 1.5, 0, 1.55, 0); for (const x of [-1.05, 1.05]) { pB(g, door, 0.95, 1.1, 0.06, x, 0.8, 0.69); pB(g, stl, 0.06, 0.26, 0.06, x + (x < 0 ? 0.34 : -0.34), 0.95, 0.74, false); }
    pB(g, wh, 1.15, 0.72, 0.3, 0, 1.3, 0.68); pB(g, wh, 1.15, 0.06, 0.16, 0, 1.66, 0.72); pB(g, wh, 1.15, 0.06, 0.1, 0, 1.66, -0.42); for (const s of [-0.53, 0.53]) pB(g, wh, 0.1, 0.06, 1.1, s, 1.66, 0.12); pB(g, stdM(0x8fdcea, { roughness: 0.05 }), 0.98, 0.02, 1.0, 0, 1.642, 0.14, false);
    for (let i = 0; i < 7; i++) mk(sphG(0.1, 10), stdM(0xffffff), -0.3 + i * 0.1, 1.66, 0.1 + (i % 3) * 0.1, g, false); const tp = mk(cachedGeo('swan', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.75, 0), new THREE.Vector3(0, 0.98, 0.22), new THREE.Vector3(0, 0.78, 0.45), new THREE.Vector3(0, 0.62, 0.46)]), 22, 0.05, 10)), stl, 0, 1.63, -0.52, g); for (const s of [-1, 1]) { pC(g, stl, 0.04, 0.2, s * 0.28, 1.73, -0.55, 8); pB(g, stl, 0.22, 0.05, 0.06, s * 0.28, 1.84, -0.55); }
    const rk = grp(g, 1.2, 1.65, 0); pB(rk, stl, 0.8, 0.04, 0.8, 0, 0, 0); [0xffffff, 0x9ad0e8, 0xffffff, 0xf4b6a0].forEach((c, i) => { const p = pC(rk, stdM(c, { roughness: 0.25 }), 0.3, 0.04, -0.27 + i * 0.18, 0.3, 0, 24); p.rotation.z = Math.PI / 2 - 0.12; });
    return { g, hx: 1.75, hz: 0.78, rotatable: true };
  },
  kibblesacks: () => {
    const g = new THREE.Group(), tex = c => new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex('sack' + c, 192, 256, (k, w, h) => { k.fillStyle = c; k.fillRect(0, 0, w, h); k.fillStyle = 'rgba(255,255,255,.9)'; k.beginPath(); k.ellipse(w / 2, h * 0.52, 74, 62, 0, 0, 7); k.fill(); k.fillStyle = c; k.textAlign = 'center'; k.font = 'bold 38px sans-serif'; k.fillText('KIBBLE', w / 2, h * 0.5, 130); k.font = 'bold 22px sans-serif'; k.fillText('10 KG', w / 2, h * 0.62); k.fillStyle = 'rgba(0,0,0,.15)'; k.fillRect(0, 0, w, 18); k.fillRect(0, h - 18, w, 18); }) });
    const geo = cachedGeo('sackgeo', () => { const q = new THREE.BoxGeometry(1.15, 1.6, 0.62, 8, 10, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.575, y = p.getY(i) / 0.8, z = p.getZ(i) / 0.31; const pin = 1 - 0.75 * Math.pow(Math.abs(y), 5); p.setZ(i, z * 0.31 * pin * (1.05 - 0.35 * x * x)); p.setX(i, x * 0.575 * (1 - 0.06 * (1 - y * y))); } q.computeVertexNormals(); return q; });
    const put = (c, x, y, z, rx, ry, rz) => { const s = mk(geo, tex(c), x, y, z, g); s.rotation.set(rx, ry, rz); }; put('#c0392b', -0.68, 0.8, 0.05, -0.06, 0.1, 0); put('#2471a3', 0.62, 0.8, 0, -0.05, -0.12, 0); put('#d68910', -0.02, 0.78, -0.5, 0.04, 0.03, 0); put('#1e8449', 0.0, 1.78, -0.2, -Math.PI / 2 + 0.12, 0, 0.35);
    const op = pC(g, stdM(0xd35d47, { roughness: 0.4 }), 0.35, 0.22, 0.9, 0.11, 0.62, 22); for (let i = 0; i < 14; i++) mk(cachedGeo('kib', () => new THREE.DodecahedronGeometry(0.075)), stdM(0x9c6432), 0.9 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.24 + (i < 5 ? 0.06 : 0), 0.62 + Math.sin(i * 2.4) * 0.07 * Math.sqrt(i), g, false);
    return { g, hx: 1.28, hz: 0.88, rotatable: true };
  },
  pantry: () => {
    const g = new THREE.Group(), w = texM(RT.wood()), dk = stdM(0x6b3d1c, { roughness: 0.85 });
    pB(g, dk, 2.5, 2.7, 0.08, 0, 1.4, -0.42); for (const s of [-1.28, 1.28]) pB(g, w, 0.12, 2.85, 0.95, s, 1.43, 0); for (const y of [0.12, 0.98, 1.84, 2.8]) pB(g, w, 2.5, 0.1, 0.92, 0, y, 0); pB(g, w, 2.8, 0.14, 1.08, 0, 2.92, 0);
    const J = [0xe5533d, 0xf0b429, 0x7cb342, 0x8e5ea2, 0xf6e7c1, 0xd9772b]; for (let r = 0; r < 3; r++) { let x = -1.0; for (let i = 0; x < 1.05; i++) { const k = (i * 5 + r * 3) % 6, h = 0.3 + ((i + r) % 3) * 0.1, y = [0.17, 1.03, 1.89][r]; if (r === 0 && i % 2 === 0) { const s = mk(sphG(0.24, 14), stdM(0xe8d5ae, { roughness: 1 }), x, y + 0.24, 0.05, g); s.scale.y = 1.15; mk(cylG(0.05, 0.1, 0.12, 10), stdM(0xb9873f), x, y + 0.53, 0.05, g, false); x += 0.5; } else { pC(g, stdM(J[k], { roughness: 0.25 }), 0.15, h, x, y + h / 2, 0.08, 16); pC(g, stdM(0xf5f1e8), 0.13, 0.07, x, y + h + 0.03, 0.08, 14, false); x += 0.4; } } }
    return { g, hx: 1.42, hz: 0.55, rotatable: true };
  },
  cakecart: () => {
    const g = new THREE.Group(), stl = STEEL2(), wd = texM(RT.wood());
    for (const x of [-0.95, 0.95]) for (const z of [-0.5, 0.5]) { pC(g, stl, 0.05, 1.3, x, 0.85, z, 10); const w = mk(torG(0.13, 0.05, 16), M.rubber(), x, 0.18, z, g); } pB(g, wd, 2.1, 0.09, 1.2, 0, 0.45, 0); pB(g, wd, 2.2, 0.1, 1.25, 0, 1.45, 0); pBar(g, stl, 0.045, [1.1, 1.7, -0.5], [1.1, 1.7, 0.5]); for (const z of [-0.5, 0.5]) pBar(g, stl, 0.045, [0.95, 1.48, z], [1.1, 1.7, z]);
    pC(g, stdM(0xfafafa, { roughness: 0.2 }), 0.62, 0.06, -0.3, 1.53, 0, 28); [[0.5, 0.36, 1.74, 0xf7c8d6], [0.36, 0.32, 2.07, 0xfff3dc], [0.22, 0.28, 2.36, 0xf7c8d6]].forEach(([r, h, y, c]) => { pC(g, stdM(c, { roughness: 0.6 }), r, h, -0.3, y, 0, 28); const n = Math.round(r * 26); for (let i = 0; i < n; i++) { const a = i / n * 6.283; mk(sphG(0.055, 8), stdM(0xffffff), -0.3 + Math.cos(a) * r, y + h / 2, Math.sin(a) * r, g, false); } }); const bn = buildBone(0.45); bn.position.set(-0.3, 2.62, 0); bn.rotation.y = Math.PI / 2; bn.rotation.x = 0.0; g.add(bn);
    [[0.45, 0.25], [0.7, -0.2], [0.35, -0.3]].forEach(([x, z], i) => { mk(cylG(0.15, 0.1, 0.17, 14), stdM(0x8d5a3b), x, 1.59, z, g); mk(sphG(0.15, 12), stdM([0xf48fb1, 0x9ad0e8, 0xfff3c4][i]), x, 1.72, z, g).scale.y = 0.8; }); for (let i = 0; i < 4; i++) pC(g, stdM(0xfafafa, { roughness: 0.2 }), 0.34, 0.05, 0, 0.53 + i * 0.06, 0, 22);
    return { g, hx: 1.15, hz: 0.65, rotatable: true };
  },
  mixer: () => {
    const g = new THREE.Group(), red = stdM(0xd93a3a, { roughness: 0.22, metalness: 0.15 }), stl = STEEL2(), wood = texM(RT.wood());
    pB(g, wood, 2.2, 0.7, 1.35, 0, 0.35, 0); pB(g, texM(RT.slab(), { roughness: 0.6 }), 2.35, 0.12, 1.5, 0, 0.76, 0);
    pB(g, red, 1.75, 0.16, 0.8, 0, 0.9, 0); mk(capG(0.3, 0.75, 8, 18), red, -0.62, 1.4, 0, g).scale.z = 1.05; const hd = mk(capG(0.34, 0.95, 10, 22), red, 0.05, 2.1, 0, g); hd.rotation.z = Math.PI / 2; pC(g, stl, 0.36, 0.08, 0.5, 2.1, 0, 24).rotation.z = Math.PI / 2; pC(g, stl, 0.12, 0.12, 0.9, 2.1, 0, 14).rotation.z = Math.PI / 2;
    mk(cylG(0.52, 0.32, 0.62, 26, true), matCacheGet('bowlsteel', () => new THREE.MeshStandardMaterial({ color: 0xc3ccd1, roughness: 0.25, metalness: 0.75, side: THREE.DoubleSide })), 0.4, 1.31, 0, g); pC(g, stdM(0xf6e2b3, { roughness: 0.7 }), 0.46, 0.04, 0.4, 1.5, 0, 24, false); pC(g, stl, 0.05, 0.42, 0.4, 1.68, 0, 10); mk(sphG(0.07, 10), stdM(0x222222), -0.35, 1.75, 0.34, g); mk(torG(0.2, 0.03, 16), stl, 0.93, 1.35, 0, g, false);
    return { g, hx: 1.18, hz: 0.76, rotatable: true };
  },
  // ---------- dog show ----------
  aframe: () => {
    const g = new THREE.Group(), bl = M.plank('afr1', '#2f7fc4'), ye = stdM(0xf6b73c, { roughness: 0.6 }), wh = stdM(0xfafafa);
    for (const s of [-1, 1]) { const p = grp(g, s * 1.12, 0.92, 0); p.rotation.z = -s * 0.64; pB(p, bl, 2.72, 0.12, 1.5, 0, 0, 0); pB(p, ye, 0.7, 0.13, 1.52, s * 1.02, 0, 0); for (let i = 0; i < 6; i++) pB(p, wh, 0.07, 0.05, 1.5, s * (-1.05 + i * 0.36), 0.08, 0, false); }
    for (const z of [-0.6, 0.6]) { pBar(g, M.metal('afr', '#78909c'), 0.05, [-1.5, 0.45, z], [1.5, 0.45, z]); } const r = pC(g, ye, 0.11, 1.54, 0, 1.75, 0, 16); r.rotation.x = Math.PI / 2;
    return { g, hx: 2.2, hz: 0.78, rotatable: true };
  },
  winnersteps: () => {
    const g = new THREE.Group(), wh = stdM(0xf7f3ea, { roughness: 0.5 }), pu = stdM(0x5e35b1, { roughness: 0.7 });
    [[0, 1.25, '1', '#ffc93c'], [-1.25, 0.9, '2', '#cfd8dc'], [1.25, 0.65, '3', '#d08b4c']].forEach(([x, h, n, c]) => { pB(g, wh, 1.24, h, 1.4, x, h / 2, 0); pB(g, pu, 1.28, 0.08, 1.44, x, h + 0.04, 0); for (const f of [1, -1]) { const q = pFace(g, new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex('step' + n, 96, 96, k => { k.fillStyle = '#f7f3ea'; k.fillRect(0, 0, 96, 96); k.fillStyle = c; k.beginPath(); k.arc(48, 48, 42, 0, 7); k.fill(); k.strokeStyle = 'rgba(0,0,0,.25)'; k.lineWidth = 4; k.stroke(); k.fillStyle = '#3b2a4a'; k.font = 'bold 60px sans-serif'; k.textAlign = 'center'; k.fillText(n, 48, 69); }) }), 0.52, 0.52, x, h / 2, f * 0.705); if (f < 0) q.rotation.y = Math.PI; } });
    mk(cylG(0.16, 0.1, 0.12, 16), GOLD(), 0, 1.35, 0, g); pC(g, GOLD(), 0.05, 0.24, 0, 1.5, 0, 10); mk(cylG(0.28, 0.12, 0.42, 20), GOLD(), 0, 1.8, 0, g); for (const s of [-1, 1]) mk(torG(0.13, 0.03, 14), GOLD(), s * 0.3, 1.82, 0, g, false);
    return { g, hx: 1.9, hz: 0.74, rotatable: true };
  },
  groomtable: () => {
    const g = new THREE.Group(), stl = STEEL2(), pk = stdM(0xec6fa1, { roughness: 0.6 }), blk = M.rubber();
    pB(g, blk, 2.2, 0.12, 1.2, 0, 1.12, 0); pB(g, stl, 2.26, 0.06, 1.26, 0, 1.04, 0); for (const s of [-1, 1]) { pBar(g, stl, 0.06, [s * 0.9, 1.0, -0.45], [s * 0.6, 0, -0.45]); pBar(g, stl, 0.06, [s * 0.9, 1.0, 0.45], [s * 0.6, 0, 0.45]); pBar(g, stl, 0.05, [s * 0.72, 0.4, -0.45], [s * 0.72, 0.4, 0.45]); } pB(g, stl, 1.35, 0.06, 0.85, 0, 0.42, 0);
    pBar(g, stl, 0.05, [-1.0, 1.1, -0.5], [-1.0, 2.75, -0.5]); pBar(g, stl, 0.05, [-1.0, 2.75, -0.5], [-0.2, 2.75, -0.1]); mk(torG(0.2, 0.035, 20), pk, -0.2, 2.5, -0.1, g); const hb = pC(g, pk, 0.18, 0.4, 0.5, 1.36, 0.1, 18); hb.rotation.z = Math.PI / 2; const nz = mk(cylG(0.1, 0.15, 0.25, 16), DARK(), 0.82, 1.36, 0.1, g); nz.rotation.z = -Math.PI / 2; pB(g, pk, 0.12, 0.3, 0.1, 0.42, 1.2, 0.1); pB(g, stdM(0xf6b73c), 0.5, 0.06, 0.18, -0.35, 1.22, 0.25); for (let i = 0; i < 7; i++) pB(g, stl, 0.02, 0.1, 0.12, -0.52 + i * 0.05, 1.29, 0.25, false);
    pB(g, stdM(0x7e57c2, { roughness: 0.6 }), 0.7, 0.45, 0.5, -0.15, 0.68, 0); [[0.35, 0x4fc3f7], [0.55, 0xffd54f]].forEach(([x, c]) => pC(g, stdM(c, { roughness: 0.3 }), 0.09, 0.36, x, 0.63, 0.1, 12));
    return { g, hx: 1.15, hz: 0.66, rotatable: true };
  },
  tvcamera: () => {
    const g = new THREE.Group(), blk = stdM(0x23272d, { roughness: 0.5 }), gy = stdM(0x6b7680, { roughness: 0.4, metalness: 0.4 });
    mk(cylG(0.85, 0.95, 0.25, 26), blk, 0, 0.2, 0, g); for (let i = 0; i < 3; i++) { const a = i * 2.094; pC(g, DARK(), 0.12, 0.14, Math.cos(a) * 0.75, 0.1, Math.sin(a) * 0.75, 12); } mk(cylG(0.22, 0.34, 1.35, 20), gy, 0, 0.95, 0, g); const h = mk(torG(0.62, 0.05, 28), blk, 0, 1.25, 0, g); h.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const a = i * 2.094; pBar(g, blk, 0.035, [0, 1.25, 0], [Math.cos(a) * 0.62, 1.25, Math.sin(a) * 0.62], 6); }
    const c = grp(g, 0, 2.0, 0); c.rotation.x = 0.08; pB(c, blk, 0.75, 0.72, 1.25, 0, 0, -0.1); pB(c, gy, 0.8, 0.14, 1.0, 0, 0.4, -0.1); const l = mk(cylG(0.27, 0.22, 0.6, 24), blk, 0, 0, 0.8, c); l.rotation.x = Math.PI / 2; const gl = pC(c, stdM(0x5c8fd6, { roughness: 0.03, metalness: 0.6 }), 0.21, 0.02, 0, 0, 1.105, 24, false); gl.rotation.x = Math.PI / 2; mk(sphG(0.06, 10), stdM(0xff1744, { emissive: 0xff1744, emissiveIntensity: 1 }), 0.25, 0.52, 0.32, c, false); pB(c, blk, 0.4, 0.3, 0.3, -0.35, 0.45, -0.5);
    for (const s of [-1, 1]) { const p = pFace(c, pTxt('tvk9', 192, 128, '#d6336c', '#ffffff', [['K9 TV', 58, 0.52]]), 0.7, 0.46, s * 0.381, -0.02, -0.15); p.rotation.y = s * Math.PI / 2; }
    return { g, hx: 0.92, hz: 0.98, rotatable: true };
  },
  // ---------- rooftop ----------
  skylight: () => {
    const g = new THREE.Group(), fr = M.metal('skyl', '#546e7a'), gl = new THREE.MeshStandardMaterial({ color: 0xffd88a, emissive: 0xffa93a, emissiveIntensity: 0.35, roughness: 0.08, transparent: true, opacity: 0.88 });
    pB(g, M.stone(), 3.4, 0.5, 2.2, 0, 0.25, 0); pB(g, fr, 3.5, 0.1, 2.3, 0, 0.54, 0); const a = 0.62, L = 1.32; for (const s of [-1, 1]) { const p = grp(g, 0, 0.58 + Math.sin(a) * L / 2, s * Math.cos(a) * L / 2); p.rotation.x = s * a; pB(p, gl, 3.2, 0.05, L, 0, 0, 0, false); for (let i = 0; i < 5; i++) pB(p, fr, 0.09, 0.11, L + 0.04, -1.6 + i * 0.8, 0, 0); pB(p, fr, 3.29, 0.1, 0.09, 0, 0, 0); }
    pBar(g, fr, 0.08, [-1.68, 1.36, 0], [1.68, 1.36, 0]); for (const s of [-1, 1]) { const t = mk(cachedGeo('skygab', () => { const q = new THREE.Shape(); q.moveTo(-1.05, 0); q.lineTo(1.05, 0); q.lineTo(0, 0.74); q.closePath(); return new THREE.ShapeGeometry(q); }), stdM(0x4d646f, { side: THREE.DoubleSide, roughness: 0.6 }), s * 1.6, 0.58, 0, g); t.rotation.y = s * Math.PI / 2; }
    return { g, hx: 1.75, hz: 1.15, rotatable: true };
  },
  pigeonloft: () => {
    const g = new THREE.Group(), w = M.plank('loft', '#9a7b5a'), rf = M.plank('loftr', '#54616b'), dk = DARK();
    for (const x of [-0.95, 0.95]) for (const z of [-0.5, 0.5]) pB(g, w, 0.14, 0.8, 0.14, x, 0.4, z); pB(g, w, 2.3, 1.5, 1.3, 0, 1.55, 0); const r = pB(g, rf, 2.7, 0.12, 1.75, 0, 2.42, 0); r.rotation.x = 0.14; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -0.7 + i * 0.7, y = 1.25 + j * 0.62; const h = pC(g, dk, 0.17, 0.03, x, y, 0.655, 18, false); h.rotation.x = Math.PI / 2; pB(g, dk, 0.34, 0.17, 0.03, x, y - 0.085, 0.655, false); pB(g, w, 0.5, 0.05, 0.22, x, y - 0.19, 0.75); }
    const bird = (x, y, z, ry) => { const b = grp(g, x, y, z, ry), gy = stdM(0x8d99a6, { roughness: 0.8 }); mk(sphG(0.15, 14), gy, 0, 0.13, 0, b).scale.set(0.85, 0.85, 1.3); mk(sphG(0.09, 12), stdM(0x5d7a7a, { roughness: 0.4 }), 0, 0.29, 0.13, b); mk(coneG(0.03, 0.09, 6), stdM(0xf6b73c), 0, 0.28, 0.24, b, false).rotation.x = Math.PI / 2; const t = pB(b, gy, 0.14, 0.03, 0.22, 0, 0.13, -0.24, false); t.rotation.x = 0.2; for (const s of [-1, 1]) mk(sphG(0.015, 6), DARK(), s * 0.07, 0.31, 0.17, b, false); }; bird(-0.7, 1.71, 0.78, 0.2); bird(0.7, 1.09, 0.78, -0.4); bird(0.35, 2.5, -0.1, 0.9); bird(-0.6, 2.47, 0.15, -0.6);
    return { g, hx: 1.36, hz: 0.98, rotatable: true };
  },
  roofgarden: () => {
    const g = new THREE.Group(), w = M.plank('rgard', '#a1754f'), soil = stdM(0x4d3220, { roughness: 1 }), lf = M.leaf('veg', '#4f9d41');
    pB(g, soil, 3.2, 0.6, 1.1, 0, 0.38, 0); for (const s of [-1, 1]) { pB(g, w, 3.5, 0.75, 0.1, 0, 0.375, s * 0.6); pB(g, w, 0.1, 0.75, 1.12, s * 1.7, 0.375, 0); } for (let i = 0; i < 3; i++) { const x = -1.2 + i * 0.5; pBar(g, stdM(0xc9a36a), 0.025, [x, 0.65, -0.25], [x, 2.1, -0.25], 6); for (let k = 0; k < 4; k++) mk(sphG(0.2, 10), lf, x + Math.sin(k * 2 + i) * 0.1, 0.9 + k * 0.3, -0.22, g).scale.set(1.1, 0.8, 0.9); for (let k = 0; k < 3; k++) mk(sphG(0.09, 10), stdM(0xe5392b, { roughness: 0.3 }), x + 0.12 * (k % 2 ? 1 : -1), 0.95 + k * 0.35, -0.02, g, false); }
    for (let i = 0; i < 3; i++) { const x = 0.35 + i * 0.5; mk(sphG(0.24, 14), stdM(0x9ccc65, { roughness: 0.9 }), x, 0.78, 0.05, g).scale.y = 0.8; for (let k = 0; k < 5; k++) { const l = mk(sphG(0.17, 10), lf, x + Math.cos(k * 1.257) * 0.22, 0.74, 0.05 + Math.sin(k * 1.257) * 0.22, g); l.scale.set(1, 0.45, 1); } }
    for (const [x, z] of [[-1.0, 0.3], [-0.4, 0.32]]) for (let k = 0; k < 3; k++) { const l = mk(coneG(0.05, 0.4, 6), lf, x + (k - 1) * 0.08, 0.86, z, g, false); l.rotation.z = (1 - k) * 0.35; } mk(cylG(0.17, 0.15, 0.32, 14), M.metal('wcan', '#5fa8a0'), 1.4, 0.93, -0.35, g); pBar(g, M.metal('wcan', '#5fa8a0'), 0.035, [1.25, 0.9, -0.35], [0.98, 1.12, -0.35], 8);
    return { g, hx: 1.78, hz: 0.68, rotatable: true };
  },
  stairhut: () => {
    const g = new THREE.Group(), br = matCacheGet('hutbrick', () => { const t = brickTex('hut', '#9b5a43', '#7c4433'); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: 0.9 }); }), fl = M.metal('hutfl', '#7d8a92');
    pB(g, br, 2.7, 2.6, 2.5, 0, 1.3, 0); const r = pB(g, fl, 3.0, 0.14, 2.95, 0, 2.72, 0.05); r.rotation.x = 0.06; pB(g, stdM(0x3f5560, { roughness: 0.6 }), 1.4, 2.12, 0.08, 0, 1.06, 1.26); pB(g, M.metal('hutdoor', '#c0563f', 0.05), 1.2, 1.98, 0.08, 0, 1.0, 1.3); pB(g, stdM(0x9fdcf5, { roughness: 0.1 }), 0.42, 0.42, 0.03, 0, 1.5, 1.35, false); pB(g, STEEL2(), 0.5, 0.07, 0.07, -0.2, 0.95, 1.38, false); pB(g, stdM(0x2b3136), 0.32, 0.2, 0.22, 0, 2.33, 1.35); mk(sphG(0.1, 12), stdM(0xffe7a8, { emissive: 0xffc46b, emissiveIntensity: 1 }), 0, 2.2, 1.38, g, false);
    pFace(g, pTxt('hut', 192, 64, '#f6b73c', '#23272d', [['ROOF ACCESS', 28, 0.52]]), 0.8, 0.26, 0, 1.12, 1.345); pBar(g, fl, 0.05, [1.05, 2.7, -0.8], [1.05, 4.0, -0.8]); for (const [y, l] of [[3.85, 0.9], [3.6, 0.7]]) pBar(g, fl, 0.03, [1.05 - l / 2, y, -0.8], [1.05 + l / 2, y, -0.8], 6);
    return { g, hx: 1.4, hz: 1.35, rotatable: true };
  },
});
function matCacheGet(k, f) { k = 'p2_' + k; if (!matCache.has(k)) matCache.set(k, withDice(k, f)); return matCache.get(k); }
Object.entries({
  park: ['swings', 'seesaw', 'log', 'noticeboard'], yard: ['shed', 'washline', 'wheelbarrow', 'gnome'], snow: ['skirack', 'campfire', 'snowmobile', 'hotcocoa'], beach: ['lifeguard', 'loungers', 'rowboat', 'icecream'],
  night: ['washers', 'roadblock', 'cablereel', 'gaspump'], vet: ['reception', 'xray', 'cages', 'washtub', 'medcart', 'skeleton'], kitchen: ['sink', 'kibblesacks', 'pantry', 'cakecart', 'mixer'], show: ['aframe', 'winnersteps', 'groomtable', 'tvcamera'], rooftop: ['skylight', 'pigeonloft', 'roofgarden', 'stairhut'],
}).forEach(([k, v]) => THEMES[k].cover.push(...v));
// things that didn't belong: oil drums on a beach or a back lawn, and the hydrant goes out to the park
for (const [k, bad] of [['beach', 'barrel'], ['yard', 'barrel'], ['yard', 'hydrant']]) THEMES[k].cover = THEMES[k].cover.filter(t => t !== bad);
THEMES.park.cover.push('hydrant');
Object.assign(COVER_HP, { noticeboard: 80, washline: 60, wheelbarrow: 80, gnome: 90, skirack: 80, hotcocoa: 120, icecream: 110, loungers: 90, medcart: 80, kibblesacks: 100, cakecart: 80, pantry: 120, groomtable: 90, tvcamera: 90, pigeonloft: 100, roofgarden: 120, reception: 160, cages: 150 });

// ================= WHERE THINGS GO: every piece keeps real gaps from its neighbours, and faces the sensible way =================
