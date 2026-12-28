// 20e. RICHER SURROUNDINGS, MOWER LAWN AND ROAD HAZARDS, AIM OPTIONS
// =====================================================================
// ---------- detailed surroundings per arena ----------
function ring(n, minD, maxD) { return outsideSpots(n, minD, maxD); }
function spot1(minD, maxD) { return outsideSpots(4, minD, maxD)[Math.floor(dice() * 4)]; }   // one spot on any of the four sides
function grp(parent, x, y, z, ry = 0, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g); return g; }
function faceIn(x, z) { return Math.atan2(-x, -z); }
const BD = {
  tree(p, x, z, s, col) {
    const t = grp(p, x, 0, z, rand(0, 6), s);
    const tr = mk(cylG(0.28, 0.4, 2.4, 14), M.bark(), 0, 1.2, 0, t, false); tr.rotation.z = rand(-0.06, 0.06);
    const leaf = M.leaf('bd' + col, '#' + new THREE.Color(col).getHexString());
    for (let i = 0; i < 5; i++) mk(sphG(rand(0.9, 1.4), 20), leaf, rand(-0.8, 0.8), rand(2.6, 3.8), rand(-0.8, 0.8), t, false);
    return t;
  },
  pine(p, x, z, s, snow) {
    const t = grp(p, x, 0, z, rand(0, 6), s);
    mk(cylG(0.22, 0.32, 1.6, 12), M.bark(), 0, 0.8, 0, t, false);
    const g = M.leaf('pine', '#2e6b3a');
    for (let i = 0; i < 4; i++) { mk(coneG(1.7 - i * 0.35, 1.7, 18), g, 0, 1.8 + i * 1.0, 0, t, false); if (snow) mk(coneG(1.15 - i * 0.3, 0.7, 18), stdM(0xffffff, { roughness: 0.8 }), 0, 2.25 + i * 1.0, 0, t, false); }
    return t;
  },
  bush(p, x, z, s, col) { const b = grp(p, x, 0, z, rand(0, 6), s); const m = M.leaf('bush' + col, col); for (let i = 0; i < 4; i++) mk(sphG(rand(0.5, 0.8), 16), m, rand(-0.6, 0.6), rand(0.4, 0.7), rand(-0.6, 0.6), b, false); if (dice() < 0.5) for (let i = 0; i < 5; i++) mk(sphG(0.09, 8), stdM(pick([0xff4081, 0xffeb3b, 0xffffff, 0xba68c8])), rand(-0.7, 0.7), rand(0.7, 1.1), rand(-0.7, 0.7), b, false); return b; },
  lamp(p, x, z, lit) { const l = grp(p, x, 0, z); const m = M.metal('lamp', '#37474f'); mk(cylG(0.09, 0.14, 4.2, 12), m, 0, 2.1, 0, l, false); mk(cylG(0.3, 0.3, 0.12, 16), m, 0, 0.06, 0, l, false); mk(sphG(0.32, 16), lit ? basicM(0xfff3c4) : stdM(0xfffde7, { emissive: 0xfff3c4, emissiveIntensity: 0.4 }), 0, 4.35, 0, l, false); mk(coneG(0.4, 0.3, 16), m, 0, 4.7, 0, l, false); return l; },
  bench(p, x, z, ry) { const b = grp(p, x, 0, z, ry); const w = M.plank('bench', '#a1754f'), m = M.metal('benchleg', '#424242'); for (let i = 0; i < 3; i++) mk(boxG(2.4, 0.08, 0.22), w, 0, 0.75, -0.25 + i * 0.25, b, false); for (let i = 0; i < 2; i++) mk(boxG(2.4, 0.2, 0.06), w, 0, 1.1 + i * 0.25, -0.42, b, false); for (const sx of [-1, 1]) { mk(boxG(0.08, 0.75, 0.6), m, sx * 1.05, 0.37, 0, b, false); mk(boxG(0.08, 0.6, 0.08), m, sx * 1.05, 1.1, -0.42, b, false); } return b; },
  house(p, x, z, ry) {
    const h = grp(p, x, 0, z, ry), wall = stdM(pick([0xfff3e0, 0xe3f2fd, 0xfce4ec, 0xf1f8e9, 0xfffde7]), { roughness: 0.9 }), roofM = M.plank('roof' + (dice() * 3 | 0), pick(['#8d3b2b', '#5d4037', '#455a64']));
    mk(boxG(9, 5, 7), wall, 0, 2.5, 0, h, false);
    const roof = new THREE.Group(); roof.position.y = 5; h.add(roof);
    for (const s of [-1, 1]) { const r = mk(boxG(9.6, 0.25, 4.6), roofM, 0, 1.45, s * 1.75, roof, false); r.rotation.x = s * 0.62; }
    const gable = new THREE.Shape(); gable.moveTo(-3.5, 0); gable.lineTo(3.5, 0); gable.lineTo(0, 2.6); gable.closePath();
    for (const s of [-1, 1]) { const gm = mk(new THREE.ShapeGeometry(gable), wall, s * 4.5, 0, 0, roof, false); gm.rotation.y = s * Math.PI / 2; }
    mk(boxG(0.8, 2.2, 0.8), stdM(0x8d6e63), 2.6, 2.2, -1, roof, false);
    mk(boxG(1.5, 2.6, 0.15), stdM(pick([0xc62828, 0x1565c0, 0x2e7d32, 0x6d4c41])), 0, 1.3, 3.55, h, false);
    mk(sphG(0.08, 8), GOLD(), 0.5, 1.3, 3.65, h, false);
    for (const sx of [-2.9, 2.9]) for (const y of [1.6, 3.6]) { mk(boxG(1.6, 1.2, 0.1), stdM(0xb3e5fc, { emissive: 0xfff3c4, emissiveIntensity: 0.25, roughness: 0.1 }), sx, y, 3.55, h, false); mk(boxG(1.8, 0.12, 0.2), stdM(0xffffff), sx, y - 0.66, 3.6, h, false); mk(boxG(0.08, 1.2, 0.12), stdM(0xffffff), sx, y, 3.62, h, false); }
    mk(boxG(3, 0.2, 1.6), M.stone(), 0, 0.1, 4.3, h, false);
    return h;
  },
  picket(p, len, d) {
    // white picket fence on all four sides, set back from the wall
    const w = stdM(0xfafafa, { roughness: 0.7 });
    for (const [ax, sgn] of [['z', -1], ['z', 1], ['x', -1], ['x', 1]]) {
      for (let t = -len; t <= len; t += 0.9) {
        const x = ax === 'z' ? t : sgn * d, z = ax === 'z' ? sgn * d : t;
        const pk = mk(boxG(0.22, 1.4, 0.08), w, x, 0.7, z, p, false); if (ax === 'x') pk.rotation.y = Math.PI / 2;
        const tip = mk(coneG(0.16, 0.3, 4), w, x, 1.55, z, p, false); tip.rotation.y = Math.PI / 4 + (ax === 'x' ? Math.PI / 2 : 0);
      }
      for (const y of [0.45, 1.05]) { const rail = mk(boxG(ax === 'z' ? len * 2 : 0.08, 0.1, ax === 'z' ? 0.08 : len * 2), w, ax === 'z' ? 0 : sgn * (d + 0.08), y, ax === 'z' ? sgn * (d + 0.08) : 0, p, false); }
    }
  },
  palm(p, x, z, s) {
    const t = grp(p, x, 0, z, rand(0, 6), s);
    let px = 0, py = 0;
    for (let i = 0; i < 7; i++) { const seg = mk(cylG(0.26 - i * 0.015, 0.3 - i * 0.015, 1.0, 12), M.bark(), px, py + 0.5, 0, t, false); seg.rotation.z = -0.08 * i; px += 0.08 * i; py += 0.95; }
    const lm = M.leaf('palm', '#3a8f3a');
    for (let i = 0; i < 8; i++) { const f = grp(t, px, py, 0, i * 0.785); const leaf = mk(boxG(3.2, 0.06, 0.8), lm, 1.5, -0.3, 0, f, false); leaf.rotation.z = -0.38; const tip = mk(boxG(1.4, 0.05, 0.5), lm, 3.2, -1.0, 0, f, false); tip.rotation.z = -0.75; }
    for (let i = 0; i < 3; i++) mk(sphG(0.22, 12), stdM(0x6d4c41), px + rand(-0.3, 0.3), py - 0.35, rand(-0.3, 0.3), t, false);
    return t;
  },
  umbrella(p, x, z) {
    const u = grp(p, x, 0, z, rand(0, 6)); const col = pick([0xe53935, 0x1e88e5, 0xfdd835, 0x43a047]);
    mk(cylG(0.06, 0.06, 3, 8), stdM(0xffffff), 0, 1.5, 0, u, false);
    const top = mk(coneG(1.8, 0.8, 16), stdM(col, { side: THREE.DoubleSide }), 0, 3.1, 0, u, false);
    const towel = mk(boxG(1.2, 0.03, 2.2), stdM(pick([0xffffff, 0xff8a80, 0x80deea])), 1.4, 0.03, 0.3, u, false); towel.rotation.y = 0.3;
    return u;
  },
  crowdStand(p, x, z, ry, len, rows) {
    const st = grp(p, x, 0, z, ry), seatM = stdM(0x3b2b55), stepM = stdM(0x2d2145);
    const fanCols = [0xef5350, 0x42a5f5, 0xffee58, 0x66bb6a, 0xab47bc, 0xffa726, 0xffffff, 0xf48fb1];
    const crowds = [];
    for (let r = 0; r < rows; r++) {
      mk(boxG(len, 1, 2.2), r % 2 ? seatM : stepM, 0, 0.5 + r * 1.1, -r * 2.2, st, false);
      const row = grp(st, 0, 1.2 + r * 1.1, -r * 2.2);
      for (let k = -len / 2 + 0.8; k < len / 2; k += 1.25) {
        if (dice() < 0.12) continue;
        const f = grp(row, k + rand(-0.2, 0.2), 0, 0);
        const col = pick(fanCols);
        mk(capG(0.28, 0.4, 6, 12), stdM(col), 0, 0.35, 0, f, false);
        mk(sphG(0.24, 14), stdM(pick([0xffcc80, 0x8d6e63, 0xffe0b2, 0x5d4037])), 0, 0.95, 0, f, false);
        if (dice() < 0.25) mk(boxG(0.6, 0.4, 0.05), stdM(pick([0xffffff, 0xffeb3b, 0xff4081])), 0, 1.5, 0.1, f, false);
        f.userData.ph = rand(0, 6.28); crowds.push(f);
      }
    }
    backdropAnim.push(t => { for (const f of crowds) f.position.y = Math.max(0, Math.sin(t * 0.006 + f.userData.ph)) * (cheerT > 0 ? 0.55 : 0.1); });
    return st;
  },
  car(p, x, z, ry, col, wreck) {
    const c = grp(p, x, 0, z, ry), body = stdM(col, { roughness: wreck ? 0.9 : 0.35, metalness: wreck ? 0.1 : 0.4 });
    mk(boxG(4.2, 0.9, 1.9), body, 0, 0.75, 0, c, false);
    mk(boxG(2.3, 0.75, 1.75), body, -0.2, 1.55, 0, c, false);
    mk(boxG(2.1, 0.6, 1.8), stdM(0x263238, { roughness: 0.1 }), -0.2, 1.55, 0, c, false);
    for (const sx of [-1.35, 1.35]) for (const sz of [-0.95, 0.95]) { const w = mk(cylG(0.42, 0.42, 0.3, 18), M.rubber(), sx, 0.42, sz, c, false); w.rotation.x = Math.PI / 2; }
    if (wreck) c.rotation.z = rand(-0.2, 0.2);
    return c;
  },
  tower(p, x, z, w, h, d, wt) {
    const m = new THREE.MeshStandardMaterial({ color: pick([0x37474f, 0x455a64, 0x4e342e, 0x263238, 0x3e4a61]), emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.6, roughness: 0.7 });
    const b = mk(boxG(w, h, d), m, x, h / 2 - rand(4, 10), z, p, false);
    const top = b.position.y + h / 2;
    if (dice() < 0.5) mk(boxG(w * 0.6, 1.5, d * 0.6), stdM(0x37474f), x, top + 0.75, z, p, false);
    if (dice() < 0.4) { mk(cylG(0.08, 0.08, 6, 6), stdM(0x90a4ae), x, top + 3, z, p, false); mk(sphG(0.25, 8), basicM(0xff1744), x, top + 6.1, z, p, false); }
    return b;
  },
};
buildBackdrop = function (key) {
  backdropAnim.length = 0;
  const bd = new THREE.Group(); arenaGroup.add(bd);
  const q = settings.quality === 'low' || window.__autoLow ? 0.5 : 1;
  const D = HALF;
  if (key === 'park' || key === 'yard') {
    // grassy ground with paths

    if (key === 'park') {
      dressPark(bd, D, q);
    } else {
      dressGarden(bd, D, q);
    }
  } else if (key === 'snow') {
    dressSnow(bd, D, q);
  } else if (key === 'beach') {
    const seaM = new THREE.MeshStandardMaterial({ color: 0x1e88e5, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.93 });
    const sea = mk(new THREE.PlaneGeometry(400, 160, 80, 30), seaM, 0, 0.02, -D - 84, bd, false); sea.rotation.x = -Math.PI / 2;
    const pos = sea.geometry.attributes.position, base = Float32Array.from(pos.array);
    const foam = mk(new THREE.PlaneGeometry(400, 1.8), basicM(0xffffff, { transparent: true, opacity: 0.75 }), 0, 0.06, -D - 4.5, bd, false); foam.rotation.x = -Math.PI / 2;
    const boat = grp(bd, -20, 0, -D - 40); mk(boxG(6, 1.2, 2.2), stdM(0xffffff), 0, 0.6, 0, boat, false); mk(cylG(0.08, 0.08, 6, 6), stdM(0x8d6e63), 0, 3.6, 0, boat, false); const sail = mk(coneG(1.6, 4.6, 3), stdM(0xfff8e1, { side: THREE.DoubleSide }), 0.9, 3.6, 0, boat, false); sail.scale.z = 0.1;
    let frameN = 0;
    backdropAnim.push(t => {
      if ((frameN++ & 1) === 0) { for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pos.array[i * 3 + 2] = Math.sin(x * 0.15 + t * 0.0016) * 0.25 + Math.cos(y * 0.2 + t * 0.0012) * 0.2; } pos.needsUpdate = true; }
      foam.position.z = -D - 4.5 + Math.sin(t * 0.0012) * 0.8; foam.material.opacity = 0.55 + Math.sin(t * 0.0024) * 0.25;
      boat.position.x = -20 + Math.sin(t * 0.00015) * 30; boat.rotation.z = Math.sin(t * 0.002) * 0.06; boat.position.y = Math.sin(t * 0.0016) * 0.2;
    });
    ring(26 * q, 4, 16).filter(([x, z]) => z > -D - 2).forEach(([x, z]) => BD.palm(bd, x, z, rand(0.8, 1.2)));
    ring(14 * q, 3, 10).filter(([x, z]) => z > -D - 2).forEach(([x, z]) => BD.umbrella(bd, x, z));
    const lg = grp(bd, D + 7, 0, -D - 2, -Math.PI / 4), lw = M.plank('lifeg', '#eeeeee');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(boxG(0.18, 3.6, 0.18), lw, sx, 1.8, sz, lg, false);
    mk(boxG(2.6, 0.2, 2.6), lw, 0, 3.6, 0, lg, false); mk(boxG(2.4, 1.6, 2.4), stdM(0xe53935), 0, 4.5, 0, lg, false); mk(boxG(3, 0.2, 3), stdM(0xffffff), 0, 5.4, 0, lg, false);
    for (let i = 0; i < 6; i++) { const [x, z] = spot1(2, 8); if (z < -D) continue; const sc = grp(bd, x, 0, z, rand(0, 6)); const sand = stdM(0xe2c98c, { roughness: 1 }); mk(cylG(0.8, 1, 0.8, 16), sand, 0, 0.4, 0, sc, false); mk(cylG(0.5, 0.6, 0.6, 16), sand, 0, 1.1, 0, sc, false); for (let k = 0; k < 4; k++) mk(boxG(0.3, 0.4, 0.3), sand, Math.cos(k * 1.57) * 0.8, 1, Math.sin(k * 1.57) * 0.8, sc, false); mk(cylG(0.02, 0.02, 0.8, 4), DARK(), 0, 1.8, 0, sc, false); mk(boxG(0.4, 0.25, 0.02), stdM(0xe53935), 0.2, 2.05, 0, sc, false); }
  } else if (key === 'night') {
    const wt = windowsTex();
    dressYard(bd, D, q);
    for (let i = 0; i < 24 * q; i++) { const a = rand(0, 6.28), d = D + rand(45, 70); BD.tower(bd, Math.cos(a) * d, Math.sin(a) * d, rand(6, 12), rand(14, 40), rand(6, 12), wt); }
  } else if (key === 'vet' || key === 'kitchen') {
    const wallM = stdM(key === 'vet' ? 0xd7ecef : 0xf3e5c8, { roughness: 0.9 }), skirt = stdM(key === 'vet' ? 0x4db6ac : 0x8d6e63);
    const floorOut = mk(new THREE.PlaneGeometry(ARENA + 24, ARENA + 24), stdM(key === 'vet' ? 0xb0c4c8 : 0x7a6a5a, { roughness: 0.6 }), 0, -0.02, 0, bd, false); floorOut.rotation.x = -Math.PI / 2;
    [[0, -D - 10, 0], [0, D + 10, Math.PI], [-D - 10, 0, Math.PI / 2], [D + 10, 0, -Math.PI / 2]].forEach(([x, z, ry], side) => {
      const w = grp(bd, x, 0, z, ry);
      mk(boxG(ARENA + 24, 10, 1), wallM, 0, 5, -0.5, w, false); mk(boxG(ARENA + 24, 0.6, 0.2), skirt, 0, 0.3, 0.05, w, false);
      if (key === 'kitchen') {
        for (let i = -3; i <= 3; i++) {
          mk(boxG(5.6, 3.4, 3), M.plank('kcab', '#a1754f'), i * 6, 1.7, 1.5, w, false); mk(boxG(5.8, 0.25, 3.2), M.stone(), i * 6, 3.5, 1.5, w, false);
          for (const dx of [-1.4, 1.4]) { mk(boxG(2.6, 3, 0.08), M.plank('kdoor', '#b88a5e'), i * 6 + dx, 1.7, 3.02, w, false); mk(boxG(0.5, 0.08, 0.1), M.metal('chrome', '#b0bec5'), i * 6 + dx, 2.9, 3.08, w, false); }
          mk(boxG(5.2, 2.6, 1.4), M.plank('kup', '#c8a27a'), i * 6, 6.6, 0.7, w, false);
          if (side === 0 && i === 0) { mk(boxG(6, 3.5, 0.1), basicM(0xbfe6ff), 0, 6.4, 0.06, w, false); mk(boxG(6.3, 0.2, 0.3), stdM(0xffffff), 0, 4.6, 0.15, w, false); }
          if (dice() < 0.5) { const it = pick([[0xff7043, 'pot'], [0xfdd835, 'jar'], [0x8bc34a, 'jar']]); mk(cylG(0.35, 0.3, 0.6, 16), stdM(it[0]), i * 6 + rand(-2, 2), 3.95, 1.5, w, false); }
        }
        for (let k = -2; k <= 2; k++) { const pan = mk(cylG(0.5, 0.45, 0.1, 20), M.metal('pan', '#607d8b'), k * 2.4, 8.5, 0.3, w, false); pan.rotation.x = Math.PI / 2; }
      } else {
        for (let i = -3; i <= 3; i++) { mk(boxG(4.6, 5.5, 2), M.metal('vcab', '#e0e7ea'), i * 6, 2.75, 1, w, false); mk(boxG(4.4, 2.2, 0.1), stdM(0x9fd3e8, { transparent: true, opacity: 0.6, roughness: 0.05 }), i * 6, 4, 2.05, w, false); for (let k = 0; k < 4; k++) mk(cylG(0.12, 0.12, 0.4, 10), stdM(pick([0xffffff, 0xff8a80, 0x80cbc4, 0xfff59d])), i * 6 - 1.5 + k, 3.4, 1.6, w, false); }
        mk(boxG(4, 1.6, 0.1), basicM(0x4db6ac), 0, 7.6, 0.06, w, false);
        for (const px of [-9, 9]) { mk(boxG(2.2, 3, 0.05), stdM(pick([0xfff59d, 0xb3e5fc, 0xf8bbd0])), px, 7.2, 0.05, w, false); }
        const clock = mk(cylG(0.9, 0.9, 0.1, 32), stdM(0xffffff), -15, 7.8, 0.1, w, false); clock.rotation.x = Math.PI / 2;
        for (let k = 0; k < 4; k++) { const ch = grp(w, 12 + k * 1.3, 0, 4.5); mk(boxG(1.1, 0.15, 1.1), stdM(0x26a69a), 0, 0.9, 0, ch, false); mk(boxG(1.1, 1.1, 0.12), stdM(0x26a69a), 0, 1.45, -0.5, ch, false); }
        BD.bush(w, -18, 4, 1, '#3f8f3f');
      }
    });
  } else if (key === 'show') {
    for (const [x, z, ry] of [[0, -D - 4, 0], [0, D + 4, Math.PI], [-D - 4, 0, Math.PI / 2], [D + 4, 0, -Math.PI / 2]]) BD.crowdStand(bd, x, z, ry, ARENA + 4, q < 1 ? 5 : 8);
    for (const [x, z] of [[-D - 3, -D - 3], [D + 3, -D - 3], [-D - 3, D + 3], [D + 3, D + 3]]) {
      const tw = grp(bd, x, 0, z, 0); mk(boxG(0.8, 14, 0.8), M.metal('truss', '#90a4ae'), 0, 7, 0, tw, false);
      const head = grp(tw, 0, 14, 0); mk(cylG(0.5, 0.7, 1.2, 16), DARK(), 0, 0, 0.4, head, false).rotation.x = 1.1;
      const beam = mk(coneG(4, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: pick([0xfff59d, 0xf8bbd0, 0xb3e5fc]), transparent: true, opacity: 0.035, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, -7, 5, head, false); beam.rotation.x = -0.4;
      const aim = faceIn(x, z); head.rotation.y = aim; backdropAnim.push(t => { head.rotation.y = aim + Math.sin(t * 0.0006 + x) * 0.6; });
    }
    // bunting: one long string per side, tied to the light pole at each corner and sagging in between
    { const tri = new THREE.Shape(); tri.moveTo(-0.42, 0); tri.lineTo(0.42, 0); tri.lineTo(0, -0.95); tri.closePath(); const triG = new THREE.ShapeGeometry(tri);
      const cols = [0xff6472, 0xffd56b, 0x4fd8ea, 0x5cc96f, 0xffffff].map(c => stdM(c, { side: THREE.DoubleSide, roughness: 0.8 })), ropeM = stdM(0xf3ead8, { roughness: 0.9 }), pole = D + 3, half = pole - 0.4, tieY = 9.2, sag = 2.6;
      const yAt = x => tieY - sag * (1 - (x / half) ** 2), n = Math.round(half * 2 / 1.25);
      for (let side = 0; side < 4; side++) {
        const st = grp(bd, 0, 0, 0, side * Math.PI / 2), pts = []; for (let i = 0; i <= 40; i++) { const x = -half + i / 40 * half * 2; pts.push(new THREE.Vector3(x, yAt(x), -pole)); }
        mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 6), ropeM, 0, 0, 0, st, false);
        for (let i = 1; i < n; i++) { const x = -half + i / n * half * 2, f = mk(triG, cols[i % cols.length], x, yAt(x) - 0.02, -pole + 0.05, st, false); f.rotation.z = Math.atan(2 * sag * x / (half * half)); }
        for (const s of [-1, 1]) mk(boxG(0.98, 0.3, 0.98), M.metal('clamp', '#c9a227'), s * pole, tieY, -pole, st, false);      // the bracket it's tied to
      } }
  } else if (key === 'rooftop') {
    const wt = windowsTex();
    const roofDrop = mk(boxG(ARENA + 6, 92, ARENA + 6), new THREE.MeshStandardMaterial({ color: 0x5d4037, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.35 }), 0, -46.4, 0, bd, false);
    roofDrop.material.emissiveMap = wt.clone(); roofDrop.material.emissiveMap.wrapS = roofDrop.material.emissiveMap.wrapT = THREE.RepeatWrapping; roofDrop.material.emissiveMap.repeat.set(6, 9); roofDrop.material.emissiveMap.needsUpdate = true; roofDrop.userData.roofDrop = 1;
    { const w = roofDrop.material, c = stdM(0x9d978f, { roughness: 0.95 }); roofDrop.material = [w, w, c, c, w, w]; }   // windows on the four sides, plain concrete on top
    for (let i = 0; i < 60 * q; i++) {
      const a = rand(0, 6.28), d = D + rand(36, 100), h = rand(10, 60), w = rand(6, 14);
      const b = BD.tower(bd, Math.cos(a) * d, Math.sin(a) * d, w, h, w, wt);
      { const top = b.position.y + h / 2; b.scale.y = (top + 46) / h; b.position.y = (top - 46) / 2; }   // reach down to the street
      b.material.emissiveMap = wt.clone(); b.material.emissiveMap.wrapS = b.material.emissiveMap.wrapT = THREE.RepeatWrapping; b.material.emissiveMap.repeat.set(w / 6, h / 12); b.material.emissiveMap.needsUpdate = true;
    }
    // the arena sits on top of one building: fill the gap with neighbouring roofs at different heights, and a lit street far below
    arenaGroup.children.forEach(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 260) { o.position.y = -46; o.material = stdM(0x1e2028, { roughness: 1 }); } });
    const street = canvasTex('street', 256, 256, (c, w, h) => { c.fillStyle = '#25262d'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8b04a'; for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 4, 124, 18, 6); c.fillStyle = '#3a3c45'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); });
    for (const [x, z, rot] of [[0, -D - 10, 0], [0, D + 10, 0], [-D - 10, 0, Math.PI / 2], [D + 10, 0, Math.PI / 2]]) { const r = mk(new THREE.PlaneGeometry(220, 10), new THREE.MeshStandardMaterial({ map: street, roughness: 0.9 }), x, -45.9, z, bd, false); r.rotation.set(-Math.PI / 2, 0, rot); }
    for (let i = 0; i < 26; i++) { const lamp = mk(sphG(0.4, 8), basicM(0xffd38a), rand(-60, 60), -40, (dice() < 0.5 ? -1 : 1) * (D + rand(5, 15)), bd, false); if (dice() < 0.5) { lamp.position.set(lamp.position.z, -40, lamp.position.x); } }
    const roofCol = [0x4a4d57, 0x55525a, 0x5d5248, 0x474a55, 0x605a55], g2 = new THREE.BoxGeometry(1, 1, 1);
    const cells = [], roofs = [];
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      const cx = gx * 15, cz = gz * 15, edge = Math.max(Math.abs(cx), Math.abs(cz));
      if (edge < D + 9 || edge > D + 70) continue;               // leave a gap (the street) right around our building
      cells.push([cx, cz]);
    }
    for (const [cx, cz] of cells) {
      if (dice() < 0.12) continue;
      const w = rand(9, 13), d2 = rand(9, 13), top = -rand(2, 16) - Math.max(0, Math.hypot(cx, cz) - D - 20) * 0.15;
      const col = pick(roofCol), body = mk(boxG(w, 60, d2), new THREE.MeshStandardMaterial({ color: col, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.4, roughness: 0.8 }), cx, top - 30, cz, bd, false);
      body.material.emissiveMap = wt.clone(); body.material.emissiveMap.wrapS = body.material.emissiveMap.wrapT = THREE.RepeatWrapping; body.material.emissiveMap.repeat.set(w / 6, 5); body.material.emissiveMap.needsUpdate = true;
      mk(boxG(w, 0.2, d2), stdM(0x3c3e45, { roughness: 1 }), cx, top + 0.1, cz, bd, false);                              // roof surface
      for (const [ox, oz, lw, ld] of [[0, d2 / 2, w, 0.3], [0, -d2 / 2, w, 0.3], [w / 2, 0, 0.3, d2], [-w / 2, 0, 0.3, d2]]) mk(boxG(lw, 0.8, ld), stdM(0x8d8a86), cx + ox, top + 0.4, cz + oz, bd, false);   // parapet
      roofs.push([cx, cz, w, d2, top + 0.2]);
    }
    FIN.roofs(bd, roofs, D, q);
    // the billboard stands on its own building behind ours, not on thin air
    { const bw = 22, bdp = 10, top = -0.4; mk(boxG(bw, 60, bdp), new THREE.MeshStandardMaterial({ color: 0x4e4a55, roughness: 0.85 }), 0, top - 30, -D - 5 - bdp / 2 + 2, bd, false); mk(boxG(bw, 0.2, bdp), stdM(0x3c3e45, { roughness: 1 }), 0, top + 0.1, -D - 5 - bdp / 2 + 2, bd, false); }
    buildBillboard(bd, -D - 5);
    for (const [x, z] of [[-D - 1.5, D + 1.5], [D + 1.5, D + 1.5]]) { mk(cylG(0.15, 0.15, 7, 8), M.metal('ant', '#90a4ae'), x, 3.5, z, bd, false); const bl = mk(sphG(0.3, 10), basicM(0xff1744), x, 7.2, z, bd, false); backdropAnim.push(t => { bl.visible = Math.sin(t * 0.004 + x) > 0; }); }
    for (let i = 0; i < 3; i++) { const bird = grp(bd, 0, 18 + i * 2, 0); mk(boxG(1.2, 0.05, 0.3), DARK(), 0, 0, 0, bird, false); backdropAnim.push(t => { const a = t * 0.00025 + i * 2; bird.position.set(Math.cos(a) * (D + 18), 18 + i * 2 + Math.sin(t * 0.002) * 0.5, Math.sin(a) * (D + 18)); bird.rotation.y = -a; bird.scale.y = 1 + Math.sin(t * 0.02 + i) * 3; }); }
  }
};

// ---------- hazards that make sense: a lawn the mower mows, a road the car drives ----------
const HZ_BAND = { yard: 5.2, night: 3.8 };
{
  const baseInit2 = initHazard;
  initHazard = function () {
    baseInit2();
    if (!cfg.hazards) return;
    if (themeKey === 'yard') { hzStatic = { k: 'yard', band: HZ_BAND.yard * AS }; hz = { k: 'yard', ph: 0, t: rand(360, 600), x: -HALF - 6, z: 0, dir: 1, pass: 0 }; }
    else if (themeKey === 'night') { hzStatic = { k: 'night', road: HZ_BAND.night * AS }; hz = { k: 'night', ph: 0, t: rand(300, 500), x: -HALF - 8, z: 0, dir: 1 }; }
  };
  const baseUpd = updateHazard;
  updateHazard = function (dt) {
    if (!hz || (hz.k !== 'yard' && hz.k !== 'night')) return baseUpd(dt);
    if (hz.k === 'yard') {
      const lanes = [-1, 0, 1].map(i => r1(i * HZ_BAND.yard * AS * 0.62));
      if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 100; hz.pass = 0; hz.dir = dice() < 0.5 ? 1 : -1; hz.ord = hz.dir > 0 ? [0, 1, 2] : [2, 1, 0]; hz.z = lanes[hz.ord[0]]; hz.x = -(HALF + 4) * hz.dir; announce('🚜 Lawnmower! Stay off the lawn!', false); } }
      else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
      else {
        hz.x += 0.34 * hz.dir * dt;
        for (const p of players) if (p.alive && Math.abs(p.x - hz.x) < 1.8 && Math.abs(p.z - hz.z) < 1.7 && !(p.mowT > 0)) { p.mowT = 40; damage(p, 55, null, 0.01, (p.z - hz.z) || 1, 'mower'); p.kz += Math.sign(p.z - hz.z || 1) * 0.9; }
        for (const n of npcs.slice()) if (n.alive && Math.abs(n.x - hz.x) < 1.8 && Math.abs(n.z - hz.z) < 1.7) hitNpc(n, 70, null, 0, 1);
        if (dice() < 0.5 * dt) spawnParticle({ geo: projGeo.trail, x: hz.x - hz.dir * 1.2, y: 0.4, z: hz.z + rand(-0.8, 0.8), vx: -hz.dir * rand(0.05, 0.15), vy: rand(0.1, 0.2), vz: rand(-0.08, 0.08), mat: stdM(0x7cb342), size: 0.6, life: 30 });
        if (hz.dir * hz.x > HALF + 4) {
          hz.pass++;
          if (hz.pass >= 3) { hz.ph = 0; hz.t = rand(700, 1000); }
          else { hz.dir = -hz.dir; hz.z = lanes[hz.ord[hz.pass]]; }
        }
      }
    } else {
      // a car drives along the road through the middle
      if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 90; hz.dir = dice() < 0.5 ? 1 : -1; hz.z = r1(hz.dir * -1.7 * AS); hz.x = -(HALF + 8) * hz.dir; hz.col = (dice() * 5) | 0; announce('🚗 Car coming! Off the road!', false); fx('beep'); } }
      else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
      else {
        hz.x += 0.8 * hz.dir * dt;
        for (const p of players) if (p.alive && Math.abs(p.x - hz.x) < 2.5 && Math.abs(p.z - hz.z) < 1.4 && !(p.mowT > 0)) { p.mowT = 40; damage(p, 75, null, hz.dir, (p.z - hz.z) || 0.5, 'car'); p.kx += hz.dir * 1.1; p.kz += Math.sign(p.z - hz.z || 1) * 0.6; }
        for (const n of npcs.slice()) if (n.alive && Math.abs(n.x - hz.x) < 2.5 && Math.abs(n.z - hz.z) < 1.4) hitNpc(n, 90, null, hz.dir, 0);
        if (Math.abs(hz.x) > HALF + 9) { hz.ph = 0; hz.t = rand(420, 700); }
      }
    }
  };
}
Object.assign(VERBS, { car: 'got hit by a car', mower: 'got mowed down' });
let lawnVis = null;
{
  const baseRender = renderHazard;
  renderHazard = function (S, statics, t) {
    if (!statics || (statics.k !== 'yard' && statics.k !== 'night')) { if (lawnVis && lawnVis.arena !== arenaGroup) lawnVis = null; return baseRender(S, statics, t); }
    if (!hzVis || hzVis.arena !== arenaGroup || hzVis.k !== statics.k + '2') {
      const g = new THREE.Group(); arenaGroup.add(g); hzVis = { arena: arenaGroup, k: statics.k + '2', group: g };
      if (statics.k === 'yard') {
        const band = clamp(+statics.band || 5.2, 2, 12);
        // the lawn: a long-grass strip that gets mowed into stripes
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
        const c = cv.getContext('2d'); c.fillStyle = '#3f7d2c'; c.fillRect(0, 0, 1024, 256);
        for (let i = 0; i < 9000; i++) { c.fillStyle = pick(['#4a8f34', '#356b25', '#5aa03f', '#2f5f20']); c.fillRect(dice() * 1024, dice() * 256, 2, rand(3, 7)); }
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const lawn = mk(new THREE.PlaneGeometry(ARENA, band * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0, 0.02, 0, g, false); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.012; lawn.receiveShadow = true;
        for (const s of [-1, 1]) { const edge = mk(boxG(ARENA, 0.12, 0.3), M.stone(), 0, 0.06, s * band, g, false); }
        // tall grass tufts that disappear as the mower passes
        const n = Math.round(700 * (settings.quality === 'low' ? 0.4 : 1)), tg = new THREE.ConeGeometry(0.06, 0.5, 4); tg.translate(0, 0.25, 0);
        const tufts = new THREE.InstancedMesh(tg, stdM(0x4f9a36), n); const mtx = new THREE.Matrix4(), tp = [];
        for (let i = 0; i < n; i++) { const x = rand(-HALF + 0.5, HALF - 0.5), z = rand(-band + 0.3, band - 0.3); tp.push([x, z]); mtx.makeRotationY(rand(0, 6)); mtx.setPosition(x, 0, z); tufts.setMatrixAt(i, mtx); }
        g.add(tufts);
        lawnVis = { arena: arenaGroup, c, tex, band, tufts, tp, cut: new Uint8Array(n), last: null };
        // the mower
        const mw = new THREE.Group(), red = stdM(0xd32f2f, { roughness: 0.35, metalness: 0.3 });
        const deck = mk(cylG(1.1, 1.15, 0.5, 32), red, 0, 0.55, 0, mw); deck.scale.z = 0.8;
        mk(cylG(0.45, 0.5, 0.6, 20), DARK(), 0.1, 1.05, 0, mw);
        mk(cylG(0.32, 0.32, 0.1, 20), M.metal('cap', '#bdbdbd'), 0.1, 1.4, 0, mw);
        mk(cylG(0.06, 0.06, 0.5, 8), M.metal('exh', '#9e9e9e'), 0.45, 1.25, 0.3, mw).rotation.z = 0.4;
        const bag = mk(boxG(1.1, 0.9, 1.0), stdM(0x37474f, { roughness: 0.9 }), -1.45, 0.75, 0, mw); bag.rotation.z = -0.15;
        for (const x of [-0.75, 0.75]) for (const z of [-0.85, 0.85]) { const w = mk(cylG(0.3, 0.3, 0.22, 20), M.rubber(), x, 0.3, z, mw); w.rotation.x = Math.PI / 2; mk(cylG(0.12, 0.12, 0.24, 12), M.metal('hub', '#eeeeee'), x, 0.3, z, mw).rotation.x = Math.PI / 2; }
        for (const s of [-0.45, 0.45]) { const h = mk(cylG(0.05, 0.05, 1.9, 8), DARK(), -1.7, 1.55, s, mw); h.rotation.z = 0.95; }
        mk(cylG(0.06, 0.06, 1.0, 8), stdM(0x212121), -2.45, 2.1, 0, mw).rotation.x = Math.PI / 2;
        g.add(mw); hzVis.mower = mw;
        const lane = new THREE.Mesh(new THREE.PlaneGeometry(ARENA, 3.4), basicM(0xff1744, { transparent: true, opacity: 0.22, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.position.y = 0.07; g.add(lane); hzVis.lane = lane;
      } else {
        const road = clamp(+statics.road || 3.8, 2, 10);
        const tex = canvasTex('road', 1024, 256, (c, w, h) => {
          c.fillStyle = '#2b2d33'; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 14000; i++) { c.fillStyle = pick(['#34363d', '#24262b', '#3d3f46', '#1e2024']); c.fillRect(dice() * w, dice() * h, 2, 2); }
          c.fillStyle = '#a3a29b'; c.fillRect(0, 10, w, 8); c.fillRect(0, h - 18, w, 8);
          c.fillStyle = '#c49a1e'; for (let x = 0; x < w; x += 80) c.fillRect(x, h / 2 - 5, 46, 10); for (let i = 0; i < 1500; i++) { c.fillStyle = pick(['#2b2d33', '#34363d']); c.fillRect(dice() * w, pick([8, h / 2 - 7, h - 20]) + dice() * 13, rand(1, 7), rand(1, 3)); }      // worn paint
          c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(dice() * w, dice() * h, rand(20, 60), rand(8, 20), 0, 0, 7); c.fill(); }
        });
        const rd = mk(new THREE.PlaneGeometry(ARENA, road * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 }), 0, 0.02, 0, g, false); rd.rotation.x = -Math.PI / 2; rd.position.y = 0.012; rd.receiveShadow = true;
        for (const s of [-1, 1]) mk(boxG(ARENA, 0.22, 0.45), stdM(0x7f8084, { roughness: 0.9 }), 0, 0.11, s * (road + 0.22), g, false);
        for (const s of [-1, 1]) for (const ex of [-1, 1]) { const sg = grp(g, ex * (HALF - 1.2), 0, s * (road + 1.2)); mk(cylG(0.07, 0.07, 2.6, 8), M.metal('sign', '#9e9e9e'), 0, 1.3, 0, sg, false); const plate = mk(cylG(0.5, 0.5, 0.06, 24), stdM(0xffd600), 0, 2.6, 0, sg, false); plate.rotation.x = Math.PI / 2; }
        const cols = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff];
        const car = new THREE.Group(), paint = stdM(0xe53935, { roughness: 0.25, metalness: 0.5 });
        const bodyShape = new THREE.Shape(); bodyShape.moveTo(-2.3, 0.3); bodyShape.lineTo(2.3, 0.3); bodyShape.quadraticCurveTo(2.5, 0.35, 2.45, 0.9); bodyShape.lineTo(1.2, 1.0); bodyShape.lineTo(0.7, 1.75); bodyShape.lineTo(-1.2, 1.75); bodyShape.lineTo(-1.8, 1.05); bodyShape.lineTo(-2.4, 1.0); bodyShape.quadraticCurveTo(-2.5, 0.4, -2.3, 0.3);
        const bodyG = new THREE.ExtrudeGeometry(bodyShape, { depth: 1.9, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 4, curveSegments: 16 }); bodyG.translate(0, 0, -0.95);
        const body = mk(bodyG, paint, 0, 0, 0, car);
        const glass = stdM(0x1c2a35, { roughness: 0.05, metalness: 0.3 });
        mk(boxG(1.55, 0.6, 2.0), glass, -0.25, 1.38, 0, car, false);
        for (const sx of [-1.55, 1.55]) for (const sz of [-1.0, 1.0]) { const w = mk(cylG(0.45, 0.45, 0.32, 24), M.rubber(), sx, 0.42, sz, car); w.rotation.x = Math.PI / 2; mk(cylG(0.22, 0.22, 0.34, 16), M.metal('rim', '#cfd8dc'), sx, 0.42, sz, car, false).rotation.x = Math.PI / 2; }
        for (const sz of [-0.65, 0.65]) { mk(sphG(0.18, 14), basicM(0xfffde7), 2.5, 0.75, sz, car, false); mk(boxG(0.08, 0.2, 0.35), basicM(0xff1744), -2.52, 0.8, sz, car, false); }
        mk(boxG(0.1, 0.25, 1.6), M.metal('grille', '#9e9e9e'), 2.55, 0.5, 0, car, false);
        const beams = mk(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), 5.5, 0.05, 0, car, false); beams.rotation.x = -Math.PI / 2;
        g.add(car); hzVis.car = car; hzVis.paint = paint; paint.userData.fold = null; hzVis.cols = cols;
        const lane = new THREE.Mesh(new THREE.PlaneGeometry(ARENA, 2.6), basicM(0xff1744, { transparent: true, opacity: 0.22, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.position.y = 0.07; g.add(lane); hzVis.lane = lane;
      }
    }
    const st = S || {};
    hzVis.group.visible = true;
    if (statics.k === 'yard') {
      const ph = st.ph | 0, x = +st.x || 0, z = +st.z || 0;
      hzVis.mower.visible = ph === 2; hzVis.mower.position.set(x, 0, z); hzVis.mower.rotation.y = (st.dir || 1) > 0 ? 0 : Math.PI;
      hzVis.mower.position.y = ph === 2 ? Math.abs(Math.sin(t * 0.05)) * 0.04 : 0;
      hzVis.lane.visible = ph >= 1; hzVis.lane.position.z = z; hzVis.lane.material.opacity = ph === 1 ? 0.2 + Math.abs(Math.sin(t * 0.012)) * 0.25 : 0.12;
      if (ph === 2 && lawnVis && lawnVis.arena === arenaGroup) {
        // paint the mowed stripe: lighter or darker depending on direction, like a real lawn
        const L = lawnVis, u = v => (v + HALF) / ARENA * 1024, w = vz => (vz + L.band) / (L.band * 2) * 256;
        const prev = L.last && L.last.z === z ? L.last.x : x;
        L.c.fillStyle = (st.dir || 1) > 0 ? '#74b84f' : '#5f9e3d';
        const x0 = Math.min(u(prev), u(x)) - 6, x1 = Math.max(u(prev), u(x)) + 6, zz = w(z - 1.6), zh = w(z + 1.6) - zz;
        L.c.fillRect(x0, zz, x1 - x0, zh);
        L.c.fillStyle = 'rgba(40,80,25,0.35)'; for (let i = 0; i < 6; i++) L.c.fillRect(x0 + dice() * (x1 - x0), zz + dice() * zh, 2, 2);
        L.tex.needsUpdate = true; L.last = { x, z };
        const mtx = new THREE.Matrix4(); let ch = false;
        for (let i = 0; i < L.tp.length; i++) { if (L.cut[i]) continue; const [tx, tz] = L.tp[i]; if (Math.abs(tx - x) < 1.3 && Math.abs(tz - z) < 1.6) { L.cut[i] = 1; mtx.makeScale(1, 0.15, 1); mtx.setPosition(tx, 0, tz); L.tufts.setMatrixAt(i, mtx); ch = true; } }
        if (ch) L.tufts.instanceMatrix.needsUpdate = true;
      } else if (lawnVis) lawnVis.last = null;
    } else {
      const ph = st.ph | 0;
      hzVis.car.visible = ph === 2; hzVis.car.position.set(+st.x || 0, 0, +st.z || 0); hzVis.car.rotation.y = (st.dir || 1) > 0 ? 0 : Math.PI;
      hzVis.paint.color.setHex(hzVis.cols[(st.col | 0) % 5]);
      hzVis.lane.visible = ph >= 1; hzVis.lane.position.z = +st.z || 0; hzVis.lane.material.opacity = ph === 1 ? 0.2 + Math.abs(Math.sin(t * 0.015)) * 0.3 : 0.1;
    }
  };
}
// the new show and rooftop arenas: no hazard that doesn't fit them
delete THEMES.show.hz; delete THEMES.rooftop.hz;
THEMES.show.noHazard = THEMES.rooftop.noHazard = true;
{
  const baseInit3 = initHazard;
  initHazard = function () { if (THEMES[themeKey] && THEMES[themeKey].noHazard) { hz = null; hzStatic = null; return; } baseInit3(); };
}

// ---------- aim marker options ----------
if (settings.xhair === undefined) settings.xhair = true;
if (settings.floorMark === undefined) settings.floorMark = true;
{
  const baseCross = updateCrosshair;
  updateCrosshair = function (dt) {
    baseCross(dt);
    if (!settings.xhair) { $('xhair').style.display = 'none'; }
    if (!settings.floorMark) reticle.visible = false;
    else if (reticle.visible) { const over = $('xhair').classList.contains('on'); reticle.userData.mat.color.set(over ? 0xff3b3b : 0xffd600); }
    if (!settings.xhair && document.body.classList.contains('aiming')) document.body.classList.remove('aiming');
  };
}
function wireAimOptions() {
  const sync = () => {
    document.querySelectorAll('#setXhair button').forEach(b => b.classList.toggle('sel', (b.dataset.v === 'on') === !!settings.xhair));
    document.querySelectorAll('#setFloorMark button').forEach(b => b.classList.toggle('sel', (b.dataset.v === 'on') === !!settings.floorMark));
  };
  $('setXhair').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.xhair = b.dataset.v === 'on'; saveSettings(); sync(); });
  $('setFloorMark').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.floorMark = b.dataset.v === 'on'; saveSettings(); sync(); });
  sync();
}


// =====================================================================
