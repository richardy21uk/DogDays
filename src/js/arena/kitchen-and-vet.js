WALL_STYLE.kitchen = { face: 'beadboard', a: '#b9743c', b: '#9c5c2c', cap: 0xd2bf9c, top: 'none' };
WALL_STYLE.vet = { face: 'mosaic', a: '#7cc7bd', b: '#5fb3a8', cap: 0xc9c4ba, top: 'none' };
THEMES.kitchen.sun = 0xffe2b8; THEMES.kitchen.hemiSky = 0xfff0d8; THEMES.kitchen.hemiGround = 0x9a7a55; THEMES.kitchen.sunI = 1.45; THEMES.kitchen.hemiI = 0.82;
THEMES.vet.sun = 0xffedd6; THEMES.vet.hemiSky = 0xfdf6ec; THEMES.vet.hemiGround = 0xb09a80; THEMES.vet.sunI = 1.4; THEMES.vet.hemiI = 0.84;
FLOOR_DIM.vet = 0.9; FLOOR_DIM.kitchen = 0.8;
// parquet for the clinic: blocks of four oak slats, turned a quarter each time
FLOOR_EXTRA.vet = (x, y, s, c, big, fine, fine2) => {
  const t = s / 12, bx = Math.floor(x / t), by = Math.floor(y / t), gx = x % t, gy = y % t, turn = (bx + by) % 2, u = turn ? gy : gx, slat = Math.floor(u / (t / 4)), us = u % (t / 4);
  const h = Math.abs(Math.sin(bx * 12.9898 + by * 78.233 + slat * 37.719) * 43758.5453) % 1, along = turn ? gx : gy;
  let col = mixC([204, 152, 100], [176, 120, 72], h * 0.85);
  const grain = Math.sin(us * 1.7 + Math.sin(along * 0.12 + h * 20) * 1.6 + h * 40) * 0.5 + 0.5;
  col = mixC(col, [col[0] * 0.84, col[1] * 0.8, col[2] * 0.74], grain * 0.4 + fine * 0.18);
  const edge = Math.min(gx, gy, t - gx, t - gy), se = Math.min(us, t / 4 - us);
  if (edge < 1.3) return [[104, 66, 38], 0]; if (se < 0.8) return [mixC(col, [112, 72, 42], 0.75), 0.25];
  if (edge < 2.8) col = mixC(col, [255, 226, 180], 0.22);
  return [col, 0.7 + grain * 0.1];
};
// warmer cream and brown checks for the kitchen, with a soft bevel on each tile
FLOOR_EXTRA.kitchen = (x, y, s, c, big, fine, fine2) => {
  const t = s / 8, tile = (Math.floor(x / t) + Math.floor(y / t)) % 2, gx = x % t, gy = y % t, e = Math.min(gx, gy, t - gx, t - gy);
  let col = tile ? mixC([226, 208, 178], [204, 184, 152], big) : mixC([118, 84, 62], [94, 66, 50], big);
  col = mixC(col, [col[0] * 0.88, col[1] * 0.86, col[2] * 0.84], fine * 0.35);
  if (e < 2) return [[128, 108, 86], 0]; if (e < 5) col = mixC(col, [255, 240, 214], 0.16);
  return [col, 0.7 + fine * 0.08];
};
let kitWall = null;      // the restaurant kitchen, set up further down
const RT = {   // painted textures shared by the two rooms
  wood: () => canvasTex('rt_wood', 256, 256, (c, w, h) => { c.fillStyle = '#b06a34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const y = rand(0, h); c.strokeStyle = `rgba(${pick(['92,48,18', '205,136,78', '70,34,12'])},${rand(0.06, 0.24)})`; c.lineWidth = rand(0.6, 2.4); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rand(-9, 9), w * 0.6, y + rand(-9, 9), w, y + rand(-5, 5)); c.stroke(); } }),
  bead: () => canvasTex('rt_bead', 256, 256, (c, w, h) => {   // a door: framed panel of thin vertical boards
    c.fillStyle = '#b46c35'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(80,40,14,${rand(0.05, 0.18)})`; const x = rand(0, w); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rand(-6, 6), h * 0.3, x + rand(-6, 6), h * 0.6, x + rand(-4, 4), h); c.stroke(); }
    const m = 30; c.fillStyle = 'rgba(70,32,10,0.28)'; c.fillRect(m, m, w - m * 2, h - m * 2);
    const n = 7, bw = (w - m * 2 - 8) / n; for (let i = 0; i < n; i++) { const x = m + 4 + i * bw, g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, '#8a4c20'); g.addColorStop(0.2, '#c17a40'); g.addColorStop(0.8, '#b36b34'); g.addColorStop(1, '#7c421a'); c.fillStyle = g; c.fillRect(x, m + 5, bw - 1.5, h - m * 2 - 10); }
    c.strokeStyle = 'rgba(255,205,150,0.45)'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6); c.strokeStyle = 'rgba(60,28,8,0.55)'; c.lineWidth = 3; c.strokeRect(m, m, w - m * 2, h - m * 2);
  }),
  slab: () => canvasTex('rt_slab', 512, 256, (c, w, h) => {   // grey stone worktop laid like brick
    c.fillStyle = '#5b5c60'; c.fillRect(0, 0, w, h); const rh = h / 4, bw = w / 4;
    for (let r = 0; r < 4; r++) for (let i = -1; i < 5; i++) { const x = i * bw + (r % 2) * bw / 2, y = r * rh, k = rand(128, 168); c.fillStyle = `rgb(${k},${k + 2},${k + 6})`; c.beginPath(); c.roundRect(x + 3, y + 3, bw - 6, rh - 6, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x + 8, y + 5, bw - 16, 3); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 8, y + rh - 9, bw - 16, 4); }
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${pick(['255,255,255', '30,30,40'])},${rand(0.03, 0.12)})`; c.beginPath(); c.arc(rand(0, w), rand(0, h), rand(0.5, 3), 0, 7); c.fill(); }
  }),
  floorTile: (key, base, line) => canvasTex('rt_ftile_' + key, 512, 512, (c, w, h) => {
    const n = 4, t = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = rand(-7, 7); c.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k})`; c.fillRect(i * t, j * t, t, t); const g = c.createLinearGradient(i * t, j * t, i * t + t, j * t + t); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(90,60,30,0.07)'); c.fillStyle = g; c.fillRect(i * t, j * t, t, t); }
    c.strokeStyle = line; c.lineWidth = 4; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * t, 0); c.lineTo(i * t, h); c.moveTo(0, i * t); c.lineTo(w, i * t); c.stroke(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(110,80,50,${rand(0.02, 0.07)})`; c.beginPath(); c.arc(rand(0, w), rand(0, h), rand(1, 5), 0, 7); c.fill(); }
  }, [1, 1]),
  steelGlass: () => canvasTex('rt_sglass', 256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fdcea'); g.addColorStop(1, '#5fb6cb'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.28)'; for (const [x, ww] of [[40, 34], [92, 14], [176, 46]]) { c.beginPath(); c.moveTo(x + 40, 0); c.lineTo(x + 40 + ww, 0); c.lineTo(x + ww - 10, h); c.lineTo(x - 10, h); c.fill(); } c.strokeStyle = 'rgba(20,60,80,0.4)'; c.lineWidth = 8; c.strokeRect(0, 0, w, h); }),
  shelfGlass: () => canvasTex('rt_shelf', 256, 256, (c, w, h) => {   // what you see through a glass medicine cabinet
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#77807c'); g.addColorStop(1, '#b9b8ac'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const y of [82, 166, 250]) { let x = 12; while (x < w - 26) { const bw = rand(12, 24), bh = rand(22, 50), col = pick(['#f4f1ea', '#7fd0c6', '#f0a56b', '#e8d06a', '#c8e2ef', '#e58b8b']); c.fillStyle = col; c.beginPath(); c.roundRect(x, y - bh, bw, bh, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,0.65)'; c.fillRect(x + 2, y - bh * 0.62, bw - 4, bh * 0.28); c.fillStyle = '#5a6b6a'; c.fillRect(x + bw * 0.25, y - bh - 5, bw * 0.5, 6); x += bw + rand(3, 16); } c.fillStyle = '#e9e6dc'; c.fillRect(0, y, w, 7); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, y + 7, w, 5); }
    c.fillStyle = 'rgba(235,250,250,0.20)'; for (const x of [-40, 90]) { c.beginPath(); c.moveTo(x + 90, 0); c.lineTo(x + 150, 0); c.lineTo(x + 60, h); c.lineTo(x, h); c.fill(); }
  }),
  crate: () => canvasTex('rt_crate', 256, 192, (c, w, h) => { for (let i = 0; i < 6; i++) { const y = i * h / 6; c.fillStyle = pick(['#a8652f', '#b8743a', '#9c5a28']); c.fillRect(0, y, w, h / 6); c.fillStyle = 'rgba(50,22,6,0.55)'; c.fillRect(0, y, w, 3); } for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(70,34,12,${rand(0.08, 0.22)})`; const y = rand(0, h); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + rand(-4, 4)); c.stroke(); } }),
};
const texM = (tex, o = {}) => { const k = 'rtm' + tex.uuid + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, ...o })); return matCache.get(k); };
function planter(p, x, z, ry) {   // half-round stone planter with a clipped bush and ferns
  const g = grp(p, x, 0, z, ry), stone = stdM(0xc9b79c, { roughness: 0.9 }), lip = stdM(0xdccdb4, { roughness: 0.85 });
  const half = (r, h, m, y) => { const o = mk(cachedGeo(`hd${r},${h}`, () => new THREE.CylinderGeometry(r, r, h, 24, 1, false, -Math.PI / 2, Math.PI)), m, 0, y, 0, g, false); return o; };
  half(2.3, 0.6, stone, 0.3); half(2.45, 0.16, lip, 0.64); half(2.45, 0.12, lip, 0.06); half(2.1, 0.05, stdM(0x5a3d25), 0.73); mk(boxG(4.9, 0.72, 0.18), stone, 0, 0.36, -0.05, g, false);
  for (const [x, z, k, q] of [[0, 0.8, 0, 1.25], [-1.35, 0.6, 2, 0.75], [1.4, 0.62, 1, 0.8]]) { const b = grp(g, x, 0.66, z, k); TREE.shrub(b, k, q); }
  return g;
}
{
  const baseBackdrop5 = buildBackdrop;
  buildBackdrop = function (key) {
    if (key !== 'vet' && key !== 'kitchen') return baseBackdrop5(key);
    backdropAnim.length = 0;
    const bd = new THREE.Group(); arenaGroup.add(bd);
    const D = HALF, kit = key === 'kitchen', span = ARENA + 24, n = Math.floor((D + 2) / 6);
    const ft = RT.floorTile(key, kit ? [222, 196, 158] : [226, 209, 190], kit ? 'rgba(170,132,92,0.45)' : 'rgba(178,146,116,0.5)'); ft.repeat.set(span / 8, span / 8);
    const fl = mk(new THREE.PlaneGeometry(span, span), texM(ft, { roughness: 0.7, color: kit ? 0xd0bfa6 : 0xcdbfb0 }), 0, -0.02, 0, bd, false); fl.rotation.x = -Math.PI / 2;
    const aoM = new THREE.MeshBasicMaterial({ map: canvasTex('rt_ao', 8, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(70,40,18,0.42)'); g.addColorStop(0.45, 'rgba(70,40,18,0.13)'); g.addColorStop(1, 'rgba(70,40,18,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false });
    const wallM = stdM(kit ? 0xeedcbc : 0xe9ddcd, { roughness: 0.95 }), teal = stdM(0x4fb5a9, { roughness: 0.6 });
    [[0, -D - 10, 0], [0, D + 10, Math.PI], [-D - 10, 0, Math.PI / 2], [D + 10, 0, -Math.PI / 2]].forEach(([x, z, ry], side) => {
      const w = grp(bd, x, 0, z, ry);
      mk(boxG(span, 10, 1), wallM, 0, 5, -0.5, w, false);
      // soft contact shadows: in front of the units, and at the foot of the arena wall
      const sh1 = mk(new THREE.PlaneGeometry(n * 12 + 5, 2.6), aoM, 0, 0.006, kit ? 4.1 : 3.9, w, false); sh1.rotation.x = -Math.PI / 2;
      const sh2 = mk(new THREE.PlaneGeometry(ARENA + 2, 2.0), aoM, 0, 0.007, 7.75, w, false); sh2.rotation.set(-Math.PI / 2, 0, Math.PI);
      const sh3 = mk(new THREE.PlaneGeometry(span, 3.2), aoM, 0, 0, 0.02, w, false); sh3.position.set(0, 8.4, 0.02); sh3.rotation.x = 0;
      if (kit) {
        if (kitWall) kitWall(w, side, span, n);
      } else {
        mk(boxG(span, 0.55, 0.22), teal, 0, 0.55, 0.08, w, false); mk(boxG(span, 0.5, 0.22), teal, 0, 7.6, 0.08, w, false); mk(boxG(span, 1.3, 0.08), stdM(0xcdbba6, { roughness: 0.9 }), 0, 1.5, 0.03, w, false);
        for (let i = -n; i <= n; i++) { const k = FIN.vet.at(side, i, n); if (k !== 'med' && k !== 'unit') FIN.vet.bay(w, k, i * 6, i + n + side * 2); }
        {      // steel recovery units
          const st = stdM(0x8593a6, { roughness: 0.42, metalness: 0.35 }), top = stdM(0xa3b0c0, { roughness: 0.4, metalness: 0.35 }), rim = stdM(0xb9b4ac, { roughness: 0.35, metalness: 0.5 }), dk = stdM(0x5a6472, { roughness: 0.6, metalness: 0.3 }), gl = texM(RT.steelGlass(), { roughness: 0.12 }), rv = sphG(0.07, 6);
          for (let i = -n; i <= n; i++) {
            const cx = i * 6; if (FIN.vet.at(side, i, n) !== 'unit') continue; mk(boxG(4.6, 5.5, 2.6), st, cx, 2.95, 1.4, w, false); mk(boxG(4.8, 0.3, 2.8), dk, cx, 0.15, 1.45, w, false); mk(boxG(4.85, 0.45, 2.85), top, cx, 5.75, 1.42, w, false); mk(boxG(4.9, 0.12, 2.9), rim, cx, 5.48, 1.42, w, false);
            mk(boxG(4.1, 2.35, 0.14), rim, cx, 4.0, 2.72, w, false); mk(boxG(3.75, 2.0, 0.08), gl, cx, 4.0, 2.79, w, false);
            mk(boxG(1.45, 1.75, 0.12), rim, cx - 1.1, 1.6, 2.74, w, false); mk(boxG(1.0, 1.7, 0.12), rim, cx + 1.35, 1.6, 2.74, w, false);
            for (const y of [1.15, 2.05]) mk(boxG(0.22, 0.24, 0.14), dk, cx - 1.85, y, 2.8, w, false); mk(boxG(0.12, 0.5, 0.14), dk, cx - 0.55, 1.6, 2.86, w, false);
            for (const [rx, ry2] of [[0.98, 0.9], [1.72, 0.9], [0.98, 2.3], [1.72, 2.3]]) mk(rv, dk, cx + rx, ry2, 2.82, w, false);
            for (const sx of [-1, 1]) for (const sz of [0.35, 2.5]) mk(rv, dk, cx + sx * 2.15, 6.0, sz, w, false);
          }
        }
        {             // white medicine cabinets with teal glass doors
          const wh = stdM(0xeeeae1, { roughness: 0.6 }), sh = stdM(0xd9d3c6, { roughness: 0.7 }), tf = stdM(0x62bdb3, { roughness: 0.5 }), gl = texM(RT.shelfGlass(), { roughness: 0.18 }), hd = stdM(0x9aa3a3, { roughness: 0.3, metalness: 0.7 }), dk = stdM(0x8d8980), tile = texM(wallFaceTex('vet', WALL_STYLE.vet), { roughness: 0.4 });
          for (let i = -n; i <= n; i++) {
            const cx = i * 6; if (FIN.vet.at(side, i, n) !== 'med') continue; mk(boxG(4.7, 5.9, 1.9), wh, cx, 3.2, 1.0, w, false); mk(boxG(4.85, 0.22, 2.05), sh, cx, 6.2, 1.02, w, false); mk(boxG(4.7, 2.0, 1.0), wh, cx, 1.25, 2.35, w, false); mk(boxG(4.85, 0.18, 1.15), sh, cx, 2.3, 2.36, w, false); mk(boxG(4.75, 0.26, 2.95), dk, cx, 0.13, 1.45, w, false);
            mk(boxG(4.1, 3.3, 0.06), gl, cx, 4.3, 1.97, w, false); for (const s of [-1, 0, 1]) mk(boxG(0.24, 3.5, 0.16), tf, cx + s * 2.0, 4.3, 2.02, w, false); for (const y of [2.65, 4.3, 5.95]) mk(boxG(4.24, 0.24, 0.16), tf, cx, y, 2.02, w, false);
            for (const s of [-1, 1]) { mk(boxG(2.1, 1.65, 0.08), sh, cx + s * 1.12, 1.3, 2.87, w, false); mk(boxG(1.8, 1.35, 0.08), wh, cx + s * 1.12, 1.3, 2.91, w, false); const h = mk(cachedGeo('vhand', () => new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI)), hd, cx + s * 0.38, 1.6, 2.97, w, false); h.rotation.set(0, Math.PI / 2, Math.PI / 2, 'ZYX'); }
          }
          if (side > 1) mk(boxG(span * 0.7, 0.03, 0.4), teal, 0, 0.0, 3.35, w, false);
          // teal arrows painted on the floor, showing the way round
          const chev = cachedGeo('chev', () => { const s = new THREE.Shape(); s.moveTo(-0.95, 0.75); s.lineTo(0, 0.2); s.lineTo(0.95, 0.75); s.lineTo(0.95, -0.25); s.lineTo(0, -0.85); s.lineTo(-0.95, -0.25); s.closePath(); return new THREE.ShapeGeometry(s); });
          if (side > 1) for (const c0 of [-13, 5]) for (let k = 0; k < 4; k++) { const c = mk(chev, stdM(0x2fa394, { roughness: 0.55 }), c0 + k * 1.75, 0.015, 6.2, w, false); c.rotation.set(-Math.PI / 2, 0, side === 2 ? Math.PI / 2 : -Math.PI / 2); }
        }
        planter(w, -(D + 10) + 2.05, 2.05, Math.PI / 4); /*vet*/ if (side < 2) { planter(w, D * 0.5 + 1, 3.6, 0); }
      }
    });
  };
}
{ const bWF = wallFaceTex; wallFaceTex = function (key, st) {
  if (st.face !== 'beadboard' && st.face !== 'mosaic') return bWF(key, st);
  return canvasTex('wallface3_' + key, 512, 128, (c, w, h) => {
    if (st.face === 'beadboard') {
      const n = 32, bw = w / n; for (let i = 0; i < n; i++) { const x = i * bw, g = c.createLinearGradient(x, 0, x + bw, 0), k = rand(-10, 10); g.addColorStop(0, '#7d4319'); g.addColorStop(0.18, `rgb(${196 + k},${124 + k},${66 + k})`); g.addColorStop(0.85, `rgb(${178 + k},${106 + k},${52 + k})`); g.addColorStop(1, '#74401a'); c.fillStyle = g; c.fillRect(x, 0, bw, h); }
      const rail = (y, hh) => { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#d08a50'); g.addColorStop(1, '#8a4d22'); c.fillStyle = g; c.fillRect(0, y, w, hh); c.fillStyle = 'rgba(50,22,6,0.5)'; c.fillRect(0, y + hh, w, 3); }; rail(0, 13); rail(h - 18, 18);
    } else {
      const t = 16; c.fillStyle = '#d8e4dc'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) { const k = rand(-14, 14); c.fillStyle = `rgb(${104 + k},${186 + k},${174 + k})`; c.fillRect(x + 1, y + 1, t - 2, t - 2); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x + 2, y + 2, t - 6, 2); }
      c.fillStyle = '#ece4d6'; c.fillRect(0, 0, w, 20); c.fillStyle = 'rgba(60,50,40,0.25)'; c.fillRect(0, 20, w, 3);
    }
  }, [8, 1]);
}; }
// the free-standing kitchen counters match the fitted ones
PROPS.counter = () => {
  const g = new THREE.Group(), wood = texM(RT.wood()), door = texM(RT.bead()), brass = stdM(0xb08d4a, { roughness: 0.35, metalness: 0.75 }), W = 1.85, Z = 0.8;
  mk(boxG(W * 2 - 0.2, 1.35, Z * 2 - 0.25), wood, 0, 0.8, 0, g); mk(boxG(W * 2 - 0.1, 0.2, Z * 2 - 0.15), stdM(0x7a4520, { roughness: 0.8 }), 0, 0.1, 0, g); mk(boxG(W * 2, 0.2, Z * 2), texM(RT.slab(), { roughness: 0.6 }), 0, 1.57, 0, g);
  for (const f of [-1, 1]) for (const s of [-1, 1]) { mk(boxG(W - 0.2, 1.15, 0.08), door, s * (W / 2 - 0.03), 0.82, f * (Z - 0.11), g); mk(boxG(0.06, 0.3, 0.08), brass, s * 0.16, 0.95, f * (Z - 0.05), g); }
  mk(cylG(0.32, 0.28, 0.26, 20), M.metal('pan', '#607d8b'), -W * 0.45, 1.8, 0, g); mk(sphG(0.2, 14), stdM(pick([0xe5533d, 0xf08a3c, 0x9ccc4f])), W * 0.4, 1.84, 0.1, g); mk(boxG(0.7, 0.06, 0.45), stdM(0xe0b27a), W * 0.4, 1.7, 0, g);
  return { g, hx: W, hz: Z, rotatable: true };
};
// little things on the floor that belong in the room (no more blue puddles)
Object.assign(DECOR, {
  bowl: () => { const g = new THREE.Group(), c = pick([0xef5350, 0x42a5f5, 0x4fb5a9, 0xffca28]); mk(cylG(0.34, 0.46, 0.26, 20), stdM(c, { roughness: 0.4 }), 0, 0.13, 0, g); const wet = dice() < 0.4; mk(cylG(0.29, 0.29, 0.04, 18), wet ? stdM(0x7cc8e8, { roughness: 0.05 }) : stdM(0x8d5a2b), 0, 0.25, 0, g, false); if (!wet) for (let i = 0; i < 6; i++) mk(sphG(0.07, 6), stdM(0xa06a35), Math.cos(i) * 0.15, 0.3, Math.sin(i * 1.7) * 0.15, g, false); return g; },
  papers: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const p = mk(boxG(0.5, 0.012, 0.7), stdM(pick([0xfdfbf4, 0xf4efe2, 0xe3f3f0])), rand(-0.4, 0.4), 0.02 + i * 0.013, rand(-0.4, 0.4), g, false); p.rotation.y = rand(0, 6); } return g; },
  veg: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const x = rand(-0.6, 0.6), z = rand(-0.6, 0.6); if (dice() < 0.5) { const c = mk(coneG(0.12, 0.55, 10), stdM(0xf08a3c), x, 0.12, z, g, false); c.rotation.set(Math.PI / 2, 0, rand(0, 6)); } else mk(sphG(0.2, 12), stdM(pick([0xe5533d, 0x9ccc4f])), x, 0.18, z, g, false); } return g; },
  flour: () => { const m = mk(new THREE.CircleGeometry(rand(0.5, 0.9), 16), stdM(0xf7f0e2, { transparent: true, opacity: 0.75, roughness: 1 }), 0, 0.02, 0, null, false); m.rotation.x = -Math.PI / 2; m.scale.y = rand(0.5, 1); return m; },
});
THEMES.vet.decor = ['bowl', 'toys', 'papers', 'toys']; THEMES.kitchen.decor = ['bowl', 'veg', 'flour', 'toys', 'veg'];

// ================= PERFORMANCE =================
