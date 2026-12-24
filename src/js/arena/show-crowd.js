// 20h. DOG SHOW CROWD: flat, layered cartoon dogs packed into tiered stands
// =====================================================================
const CROWD_PAL = { purple: '#6f6db5', purpleD: '#4f4d8f', orange: '#ef8a4a', orangeD: '#c96a2e', yellow: '#f6d27a', yellowD: '#e0b552', grey: '#c9c9cf', greyD: '#a2a2ab', white: '#f4f2ee', pink: '#f4a7c0', pinkD: '#e283a3', black: '#26232b', nose: '#2b2333', tongue: '#ff7f9a' };
function crowdAtlas() {
  return canvasTex('crowdAtlas', 1024, 1024, (c, W, H) => {
    const P = CROWD_PAL, S = 256;
    const blob = (x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
    const tri = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
    const happyEyes = (x, y, gap, col = P.black) => { c.strokeStyle = col; c.lineWidth = 6; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * gap, y + 6, 10, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } };
    const dotEyes = (x, y, gap) => { for (const s of [-1, 1]) { blob(x + s * gap, y, 8, 10, P.black); blob(x + s * gap - 2, y - 4, 3, 3, '#fff'); } };
    const nose = (x, y, w = 18) => { c.fillStyle = P.nose; c.beginPath(); c.moveTo(x - w, y - 6); c.quadraticCurveTo(x, y - 14, x + w, y - 6); c.quadraticCurveTo(x, y + 14, x - w, y - 6); c.fill(); };
    const mouth = (x, y, tongue) => { c.strokeStyle = P.black; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y); c.arc(x - 9, y, 9, 0, Math.PI * 0.9); c.moveTo(x, y); c.arc(x + 9, y, 9, Math.PI, Math.PI * 0.1, true); c.stroke(); if (tongue) { blob(x, y + 14, 9, 12, P.tongue); } };
    const shoulders = (cx, col, col2) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx - 110, S); c.quadraticCurveTo(cx - 100, S - 80, cx - 40, S - 92); c.lineTo(cx + 40, S - 92); c.quadraticCurveTo(cx + 100, S - 80, cx + 110, S); c.fill(); if (col2) blob(cx, S - 30, 38, 50, col2); };
    const dogs = [
      // 0 hound: purple, white blaze, orange cheeks, floppy ears
      (cx, cy, v) => { const m = v ? P.orange : P.purple, d = v ? P.orangeD : P.purpleD; shoulders(cx, m, P.white); blob(cx - 62, cy + 10, 26, 58, d, 0.2); blob(cx + 62, cy + 10, 26, 58, d, -0.2); blob(cx, cy, 64, 70, m); blob(cx, cy + 14, 22, 62, P.white); blob(cx - 30, cy + 34, 20, 16, P.orange); blob(cx + 30, cy + 34, 20, 16, P.orange); blob(cx, cy + 42, 34, 26, P.white); nose(cx, cy + 32); happyEyes(cx, cy - 8, 28); mouth(cx, cy + 48, true); },
      // 1 dalmatian
      (cx, cy, v) => { shoulders(cx, P.white, null); for (let i = 0; i < 9; i++) blob(cx + rand(-90, 90), S - rand(10, 80), 7, 6, P.black); blob(cx - 56, cy + 14, 22, 50, P.black, 0.25); blob(cx + 56, cy + 14, 22, 50, P.black, -0.25); blob(cx, cy, 58, 70, P.white); for (const [x, y] of [[-30, -40], [24, -30], [-40, 10], [36, 20], [-10, -56], [10, 52], [-26, 40]]) blob(cx + x, cy + y, 5, 5, P.black); nose(cx, cy + 34); v ? dotEyes(cx, cy - 6, 24) : happyEyes(cx, cy - 6, 24); mouth(cx, cy + 50, v); },
      // 2 poodle: pink with fluffy puffs
      (cx, cy, v) => { const m = v ? P.white : P.pink, d = v ? '#e6e3dc' : P.pinkD; shoulders(cx, m, null); for (let i = 0; i < 7; i++) blob(cx - 90 + i * 30, S - 70, 22, 22, d); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) blob(cx + s * 60, cy + 6 + i * 20, 20, 18, d); for (let i = 0; i < 5; i++) blob(cx - 40 + i * 20, cy - 58, 22, 20, d); blob(cx, cy + 6, 44, 64, m); nose(cx, cy + 42, 14); happyEyes(cx, cy, 20); },
      // 3 pug: tan, dark mask, wrinkles
      (cx, cy, v) => { const m = v ? P.grey : P.yellow, d = v ? P.greyD : P.yellowD; shoulders(cx, m, null); blob(cx - 60, cy - 30, 20, 16, P.black, 0.5); blob(cx + 60, cy - 30, 20, 16, P.black, -0.5); blob(cx, cy, 66, 64, m); blob(cx, cy + 26, 40, 32, P.purpleD); c.strokeStyle = d; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx, cy - 26 + i * 10, 26 - i * 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } dotEyes(cx, cy - 4, 30); nose(cx, cy + 22, 14); mouth(cx, cy + 40, true); },
      // 4 golden: yellow, floppy ears
      (cx, cy, v) => { const m = v ? '#f3e2b5' : P.yellow, d = v ? '#ddc58c' : P.yellowD; shoulders(cx, m, null); blob(cx - 60, cy + 16, 26, 52, d, 0.15); blob(cx + 60, cy + 16, 26, 52, d, -0.15); blob(cx, cy, 60, 68, m); blob(cx, cy + 36, 30, 24, '#fff1cc'); happyEyes(cx, cy - 4, 26); nose(cx, cy + 30); mouth(cx, cy + 46, v); },
      // 5 chihuahua: tiny head, huge ears
      (cx, cy, v) => { const m = v ? P.orange : P.purple; shoulders(cx, m, P.white); tri([cx - 30, cy - 20, cx - 86, cy - 92, cx - 64, cy + 6], m); tri([cx + 30, cy - 20, cx + 86, cy - 92, cx + 64, cy + 6], m); tri([cx - 38, cy - 22, cx - 74, cy - 70, cx - 60, cy - 6], P.pink); tri([cx + 38, cy - 22, cx + 74, cy - 70, cx + 60, cy - 6], P.pink); blob(cx, cy + 4, 46, 50, m); blob(cx, cy + 26, 24, 20, P.orange); dotEyes(cx, cy, 20); nose(cx, cy + 22, 11); },
      // 6 greyhound: narrow head, folded ears
      (cx, cy, v) => { const m = v ? P.grey : '#b9b9c4', d = v ? P.greyD : '#8f8f9c'; shoulders(cx, m, P.white); tri([cx - 30, cy - 50, cx - 70, cy - 40, cx - 40, cy - 20], d); tri([cx + 30, cy - 50, cx + 70, cy - 40, cx + 40, cy - 20], d); blob(cx, cy, 40, 76, m); blob(cx, cy + 20, 16, 50, P.white); happyEyes(cx, cy - 18, 18); nose(cx, cy + 56, 12); },
      // 7 shepherd: orange with purple mask, pointy ears
      (cx, cy, v) => { const m = v ? P.yellow : P.orange, d = v ? P.yellowD : P.orangeD; shoulders(cx, m, null); tri([cx - 24, cy - 40, cx - 72, cy - 110, cx - 70, cy - 10], m); tri([cx + 24, cy - 40, cx + 72, cy - 110, cx + 70, cy - 10], m); tri([cx - 34, cy - 40, cx - 64, cy - 90, cx - 62, cy - 20], d); tri([cx + 34, cy - 40, cx + 64, cy - 90, cx + 62, cy - 20], d); blob(cx, cy, 58, 70, m); blob(cx, cy + 22, 40, 50, P.purple); happyEyes(cx, cy - 10, 26, '#fff'); nose(cx, cy + 40); mouth(cx, cy + 56, true); },
    ];
    for (let i = 0; i < 16; i++) {
      const col = i % 4, row = Math.floor(i / 4), ox = col * S, oy = row * S;
      c.save(); c.beginPath(); c.rect(ox, oy, S, S); c.clip(); c.translate(ox, oy);
      dogs[i % 8](S / 2, 108, i >= 8);
      c.restore();
    }
  });
}
BD.crowdStand = function (p, x, z, ry, len, rows) {
  const st = grp(p, x, 0, z, ry);
  const step = stdM(0x56586a, { roughness: 0.9 }), stepD = stdM(0x45475a, { roughness: 0.9 }), seat = stdM(0x8c8fa3, { roughness: 0.6 }), rail = stdM(0xd32f2f, { roughness: 0.4, metalness: 0.3 });
  const atlas = crowdAtlas(); atlas.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshBasicMaterial({ map: atlas, color: 0xe8e8e8, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
  const geos = [];
  for (let i = 0; i < 16; i++) { const g = new THREE.PlaneGeometry(1.25, 1.25); const u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 4, uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / 4); g.translate(0, 0.62, 0); geos.push(g); }
  const per = Array.from({ length: 16 }, () => []);
  const spacing = 0.78;
  for (let r = 0; r < rows; r++) {
    const y = 0.55 + r * 0.62, zz = -r * 1.05;
    mk(boxG(len, 0.62, 1.05), r % 2 ? step : stepD, 0, y - 0.31, zz, st, false);
    mk(boxG(len, 0.45, 0.12), seat, 0, y + 0.22, zz - 0.42, st, false);
    for (let k = -len / 2 + 0.5; k < len / 2 - 0.3; k += spacing) {
      if (dice() < 0.06) continue;
      per[(dice() * 16) | 0].push({ x: k + rand(-0.12, 0.12), y: y + rand(-0.04, 0.06), z: zz - 0.05, s: rand(0.92, 1.12), ph: rand(0, 6.28), sway: rand(-0.06, 0.06) });
    }
    if (r % 2 === 0) { mk(boxG(len, 0.06, 0.06), rail, 0, y + 0.85, zz + 0.5, st, false); for (let k = -len / 2; k <= len / 2; k += 2.4) mk(boxG(0.06, 0.85, 0.06), rail, k, y + 0.42, zz + 0.5, st, false); }
  }
  const meshes = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  per.forEach((list, i) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geos[i], mat, list.length); im.castShadow = false; im.receiveShadow = true;
    list.forEach((d, k) => { e.set(-0.38, 0, d.sway); q.setFromEuler(e); pv.set(d.x, d.y, d.z); sv.setScalar(d.s); m4.compose(pv, q, sv); im.setMatrixAt(k, m4); });
    st.add(im); meshes.push({ im, list });
  });
  let frameN = 0;
  backdropAnim.push(t => {
    if ((frameN++ & 1) === 1) return;
    const cheer = cheerT > 0;
    for (const { im, list } of meshes) {
      list.forEach((d, k) => { const hop = cheer ? Math.max(0, Math.sin(t * 0.012 + d.ph)) * 0.35 : Math.max(0, Math.sin(t * 0.003 + d.ph)) * 0.05; e.set(-0.38, 0, d.sway + (cheer ? Math.sin(t * 0.01 + d.ph) * 0.12 : 0)); q.setFromEuler(e); pv.set(d.x, d.y + hop, d.z); sv.setScalar(d.s); m4.compose(pv, q, sv); im.setMatrixAt(k, m4); });
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return st;
};


// =====================================================================
