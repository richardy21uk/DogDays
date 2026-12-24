const WALL_STYLE = {
  park:    { face: 'stone',   a: '#8d8a80', b: '#6f6b62', cap: 0x7d7a70, top: 'hedge' },
  yard:    { face: 'planks',  a: '#c49a6c', b: '#a77d50', cap: 0xf3efe6, top: 'pickets' },
  snow:    { face: 'stone',   a: '#8d8579', b: '#756f66', cap: 0xd8dee6, top: 'none' },
  beach:   { face: 'driftwood', a: '#b89c78', b: '#8f7556', cap: 0xd9c4a0, top: 'rope' },
  night:   { face: 'corrugated', a: '#7a7f86', b: '#8a5a3c', cap: 0x555b62, top: 'wire' },
  rooftop: { face: 'brick',   a: '#9a5b46', b: '#7d4735', cap: 0xb0b6bd, top: 'flash' },
  show:    { face: 'ads',     a: '#3b2b78', b: '#5a3fa8', cap: 0xd4af37, top: 'gold' },
  vet:     { face: 'tiles',   a: '#e8f3f4', b: '#5fb7b0', cap: 0xd8e6e8, top: 'none' },
  kitchen: { face: 'cabinet', a: '#b88a5e', b: '#8d6440', cap: 0xe8e2d6, top: 'none' },
};
// ================= ADVERTS ROUND THE SHOW RING (all made up) =================
const DOG_ADS = [
  { n: 'WOOF COLA', t: 'The fizz that makes tails wag', a: '#ff6a3d', b: '#e0245e', ink: '#fff', i: 'can' },
  { n: 'CHEWTOPIA', t: 'Bones worth burying', a: '#1f9d8b', b: '#0f6470', ink: '#fff6dc', i: 'bone' },
  { n: 'MUTTRESS', t: 'Turn round three times. Sleep.', a: '#5a4fcf', b: '#3a2f9a', ink: '#fff', i: 'bed' },
  { n: 'SNIFF & CO', t: 'Fine perfumes, by lamp post', a: '#ffd56b', b: '#f2a93b', ink: '#3a2347', i: 'scent' },
  { n: 'PAWPERONI', t: 'Pizza in thirty licks or less', a: '#d9333f', b: '#9c1d33', ink: '#ffe9b8', i: 'pizza' },
  { n: 'SCRUFFLES', t: 'Shampoo. Sorry in advance.', a: '#5fd0ef', b: '#2f8fd6', ink: '#fff', i: 'duck' },
  { n: 'TAILWIND AIR', t: 'Every seat has an open window', a: '#f4f7ff', b: '#c9dcf7', ink: '#26407a', i: 'plane' },
  { n: 'STICK LIBRARY', t: 'Borrow one. Bring it back.', a: '#4f8f3e', b: '#2f6330', ink: '#fdf3d0', i: 'stick' },
];
function drawAdIcon(c, k, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); const E = (a, b, r, r2, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(a, b, r, r2, rot, 0, 7); c.fill(); }, R = (a, b, w, h, col, q = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(a, b, w, h, q); c.fill(); };
  if (k === 'can') { R(-24, -44, 48, 88, '#fff', 9); R(-24, -22, 48, 44, '#e0245e'); E(0, 6, 11, 9, '#fff'); for (const [a, b] of [[-13, -5], [-5, -12], [5, -12], [13, -5]]) E(a, b, 4, 5, '#fff'); R(-18, -50, 36, 7, '#c5ccd6', 3); }
  else if (k === 'bone') { c.rotate(-0.5); R(-34, -10, 68, 20, '#fff6dc'); for (const a of [-36, 36]) for (const b of [-11, 11]) E(a, b, 15, 15, '#fff6dc'); }
  else if (k === 'bed') { E(0, 24, 54, 22, '#ffb3c7'); E(0, 17, 42, 14, '#ff7da0'); E(-4, 4, 32, 19, '#e8b070'); E(24, 0, 16, 14, '#e8b070'); E(33, 6, 5, 4, '#3a2a25'); E(15, 2, 7, 13, '#a86b3a', 0.3); c.strokeStyle = '#3a2a25'; c.lineWidth = 2.5; c.beginPath(); c.arc(26, -3, 4, 0.2, 2.9); c.stroke(); c.fillStyle = '#fff'; c.font = '800 20px sans-serif'; c.fillText('z', 40, -22); c.font = '800 28px sans-serif'; c.fillText('z', 50, -34); }
  else if (k === 'scent') { R(-26, -18, 52, 58, '#a55ee0', 12); R(-20, 4, 40, 30, 'rgba(255,255,255,0.35)', 8); R(-9, -32, 18, 16, '#3a2347', 3); E(0, -40, 13, 9, '#ff6472'); for (const [a, b] of [[34, -40], [46, -28], [44, -50]]) E(a, b, 4, 4, '#3a2347'); }
  else if (k === 'pizza') { c.rotate(0.15); c.fillStyle = '#e8a94e'; c.beginPath(); c.moveTo(-44, -34); c.quadraticCurveTo(0, -56, 44, -34); c.lineTo(0, 50); c.fill(); c.fillStyle = '#ffd96a'; c.beginPath(); c.moveTo(-36, -26); c.quadraticCurveTo(0, -42, 36, -26); c.lineTo(0, 42); c.fill(); for (const [a, b] of [[-14, -16], [13, -14], [0, 8]]) E(a, b, 9, 9, '#c8323c'); }
  else if (k === 'duck') { E(-4, 16, 38, 24, '#ffd93d'); E(22, -12, 20, 19, '#ffd93d'); E(44, -8, 11, 6, '#ff9430'); E(27, -16, 4, 5, '#2a2320'); E(-12, 14, 17, 11, '#f2bd1e', -0.3); for (const [a, b, r] of [[-40, -22, 11], [-22, -36, 8], [-52, -2, 7]]) { E(a, b, r, r, 'rgba(255,255,255,0.85)'); } }
  else if (k === 'plane') { c.rotate(-0.18); E(0, 0, 56, 17, '#4f8fe8'); c.fillStyle = '#2f62b8'; c.beginPath(); c.moveTo(-8, 4); c.lineTo(-30, 40); c.lineTo(-12, 40); c.lineTo(20, 4); c.fill(); c.beginPath(); c.moveTo(-50, -4); c.lineTo(-62, -32); c.lineTo(-46, -32); c.lineTo(-28, -8); c.fill(); for (const a of [-20, 0, 20]) E(a, -4, 6, 6, '#fff'); E(20, -18, 10, 9, '#e8b070'); E(28, -17, 3, 3, '#2a2320'); E(12, -20, 8, 4, '#a86b3a', -0.3); }
  else if (k === 'stick') { c.rotate(-0.55); R(-54, -7, 108, 14, '#a8713c', 6); c.save(); c.translate(14, -6); c.rotate(-0.8); R(0, -5, 32, 10, '#a8713c', 5); c.restore(); E(46, -16, 11, 6, '#9fdc6a', -0.5); E(-54, 0, 5, 7, '#d9a566'); }
  c.restore();
}
function dogAdTex(low) {
  const n = DOG_ADS.length, W = low ? 256 : 512, H = W * 0.36 | 0, k = W / 512;
  return canvasTex('dogads' + low, W * n, H, (c) => {
    DOG_ADS.forEach((d, i) => {
      c.save(); c.translate(i * W, 0); c.scale(k, k); const h = H / k; c.beginPath(); c.rect(0, 0, 512, h); c.clip();
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, d.a); g.addColorStop(1, d.b); c.fillStyle = g; c.fillRect(0, 0, 512, h);
      c.save(); c.globalAlpha = 0.09; c.fillStyle = d.ink; for (let q = -2; q < 9; q++) { c.beginPath(); c.moveTo(q * 80, h); c.lineTo(q * 80 + 34, h); c.lineTo(q * 80 + 104, 0); c.lineTo(q * 80 + 70, 0); c.fill(); } c.restore();
      drawAdIcon(c, d.i, 82, h / 2, 1.15); c.fillStyle = d.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const face = '"Segoe UI", system-ui, sans-serif';
      let fs = 62; do { c.font = `italic 900 ${fs}px ${face}`; fs -= 2; } while (c.measureText(d.n).width > 332 && fs > 20); c.fillText(d.n, 158, h * 0.55); let f2 = 27; do { c.font = `600 ${f2}px ${face}`; f2 -= 1; } while (c.measureText(d.t).width > 332 && f2 > 12); c.fillText(d.t, 160, h * 0.55 + 36);
      c.fillStyle = 'rgba(20,14,44,0.9)'; c.fillRect(0, 0, 5, h); c.fillRect(507, 0, 5, h); c.fillStyle = 'rgba(255,213,107,0.95)'; c.fillRect(5, 0, 502, 5); c.fillRect(5, h - 5, 502, 5); c.restore();
    });
  }, [1, 1]);
}
function wallFaceTex(key, st) {
  if (st.face === 'ads') return dogAdTex(settings.quality === 'low' || window.__autoLow ? 1 : 0);
  return canvasTex('wallface2_' + key, 512, 128, (c, w, h) => {
    const A = st.a, B = st.b;
    c.fillStyle = A; c.fillRect(0, 0, w, h);
    const shade = (x, y, ww, hh, k) => { c.fillStyle = `rgba(0,0,0,${k})`; c.fillRect(x, y, ww, hh); };
    if (st.face === 'stone') { for (let y = 0; y < h; y += 22) for (let x = -rand(0, 30); x < w; x += rand(26, 46)) { const ww = rand(22, 42), hh = rand(16, 22); c.fillStyle = dice() < 0.5 ? A : B; c.beginPath(); c.roundRect(x + 2, y + 2, ww - 3, hh - 2, 6); c.fill(); shade(x + 2, y + hh - 3, ww - 3, 2, 0.25); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 4, y + 3, ww - 8, 2); } c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#4e4a43'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(80,120,60,${rand(0.15, 0.4)})`; c.beginPath(); c.arc(rand(0, w), rand(h * 0.6, h), rand(1, 4), 0, 7); c.fill(); } }
    else if (st.face === 'planks' || st.face === 'driftwood') { const pw = st.face === 'planks' ? 28 : 22; for (let x = 0; x < w; x += pw) { c.fillStyle = dice() < 0.5 ? A : B; c.fillRect(x, 0, pw - 2, h); for (let k = 0; k < 6; k++) { c.strokeStyle = 'rgba(60,35,15,0.18)'; c.beginPath(); const yy = rand(0, h); c.moveTo(x + 2, yy); c.bezierCurveTo(x + pw * 0.3, yy + rand(-6, 6), x + pw * 0.6, yy + rand(-6, 6), x + pw - 3, yy + rand(-4, 4)); c.stroke(); } shade(x + pw - 2, 0, 2, h, 0.45); c.fillStyle = '#555'; c.beginPath(); c.arc(x + pw / 2, 14, 1.6, 0, 7); c.arc(x + pw / 2, h - 14, 1.6, 0, 7); c.fill(); if (st.face === 'driftwood') { shade(x, 0, pw - 2, h, rand(0, 0.12)); } } }
    else if (st.face === 'ice') { for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) { const g = c.createLinearGradient(x, y, x + 48, y + 32); g.addColorStop(0, '#e9f6ff'); g.addColorStop(1, B); c.fillStyle = g; c.fillRect(x + 1, y + 1, 46, 30); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x + 4, y + 4, 20, 3); } }
    else if (st.face === 'corrugated') { for (let x = 0; x < w; x += 8) { const g = c.createLinearGradient(x, 0, x + 8, 0); g.addColorStop(0, '#5f646b'); g.addColorStop(0.5, '#a2a8af'); g.addColorStop(1, '#5f646b'); c.fillStyle = g; c.fillRect(x, 0, 8, h); } for (let i = 0; i < 14; i++) { const x = rand(0, w), y = rand(0, h), r = rand(8, 30); const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(140,70,30,0.75)'); g.addColorStop(1, 'rgba(140,70,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } for (let x = 0; x < w; x += 128) shade(x, 0, 3, h, 0.5); }
    else if (st.face === 'brick') { for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { c.fillStyle = dice() < 0.5 ? A : B; c.fillRect(x + 1, y + 1, 30, 14); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x + 2, y + 2, 28, 2); } c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#c7b9a8'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    else if (st.face === 'padded') { for (let x = 0; x < w; x += 128) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, B); g.addColorStop(1, A); c.fillStyle = g; c.beginPath(); c.roundRect(x + 3, 6, 122, h - 12, 14); c.fill(); c.fillStyle = '#ffd54f'; c.font = '800 30px Segoe UI, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['WOOF!', '🐾 BEST', 'GOOD BOY', 'BARK'][(x / 128) % 4], x + 64, h / 2); } }
    else if (st.face === 'tiles') { for (let y = 0; y < h; y += 21) for (let x = 0; x < w; x += 21) { c.fillStyle = y > h * 0.62 ? B : A; c.fillRect(x + 1, y + 1, 19, 19); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 2, y + 2, 8, 2); } c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#9fb3b6'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    else if (st.face === 'cabinet') { for (let x = 0; x < w; x += 64) { c.fillStyle = A; c.fillRect(x + 2, 4, 60, h - 8); c.strokeStyle = B; c.lineWidth = 4; c.strokeRect(x + 9, 12, 46, h - 24); c.fillStyle = '#cfd8dc'; c.fillRect(x + 28, h / 2 - 12, 8, 24); } }
  }, [8, 1]);
}
function dressWalls(key) {
  const st = WALL_STYLE[key]; if (!st || !arenaGroup) return;
  const face = wallFaceTex(key, st), wallM = new THREE.MeshStandardMaterial({ map: face, roughness: st.face === 'ice' ? 0.25 : st.face === 'corrugated' ? 0.45 : 0.85, metalness: st.face === 'corrugated' ? 0.45 : 0 });
  const capM = new THREE.MeshStandardMaterial({ color: st.cap, roughness: st.top === 'gold' ? 0.3 : 0.7, metalness: st.top === 'gold' ? 0.7 : st.top === 'flash' ? 0.6 : 0 });
  const walls = [];
  arenaGroup.children.forEach(o => {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return;
    const p = o.geometry.parameters, edge = Math.max(Math.abs(o.position.x), Math.abs(o.position.z));
    if (Math.abs(edge - (HALF + 0.6)) > 0.05) return;
    if (Math.abs(p.height - 2.2) < 0.01) { o.material = wallM.clone(); o.material.map = face.clone(); o.material.map.userData = { tmp: 1 }; o.material.map.needsUpdate = true; if (st.face === 'ads') { const L = Math.max(p.width, p.depth), vis = HALF * 2 - 1.1, n = Math.max(1, Math.round(vis / 6.1)), one = vis / n, side = p.width > p.depth ? (o.position.z < 0 ? 0 : 2) : (o.position.x > 0 ? 1 : 3); o.material.map.repeat.set(L / one / DOG_ADS.length, 1); o.material.map.offset.x = (side * n % DOG_ADS.length) / DOG_ADS.length - (L - vis) / 2 / one / DOG_ADS.length; } /* whole adverts between the corner posts */ else o.material.map.repeat.set(Math.max(p.width, p.depth) / 6, 1); walls.push(o); }
    else if (Math.abs(p.height - 0.3) < 0.01) o.material = capM;
    else if (Math.abs(p.height - 3) < 0.01 && (key === 'kitchen' || key === 'vet')) o.material = key === 'kitchen' ? texM(RT.wood()) : capM;
  });
  const g = new THREE.Group(); g.name = 'wallDress'; arenaGroup.add(g);
  const lite = settings.quality === 'low' || window.__autoLow;
  for (const w of walls) {
    const p = w.geometry.parameters, along = p.width > p.depth ? 'x' : 'z', L = Math.max(p.width, p.depth), n = Math.floor(L / (lite ? 3.2 : 2.2));
    const at = u => along === 'x' ? [w.position.x - L / 2 + u, w.position.z] : [w.position.x, w.position.z - L / 2 + u];
    if (st.top === 'hedge') { const hm = stdM(0x4f8a3a, { roughness: 0.95 }); for (let i = 0; i <= n; i++) { const [x, z] = at(i * L / n); const b = mk(sphG(0.55, 10), hm, x, 2.65, z, g, false); b.scale.set(1.2, 0.55, 1.2); } }
    if (st.top === 'pickets') { const pm = stdM(0xfafafa); for (let i = 0; i <= n * 2; i++) { const [x, z] = at(i * L / (n * 2)); mk(boxG(0.14, 0.55, 0.14), pm, x, 2.75, z, g, false); mk(coneG(0.1, 0.16, 4), pm, x, 3.1, z, g, false); } }
    if (st.top === 'snowcap') { const sm = stdM(0xffffff, { roughness: 0.6 }), im = stdM(0xdff3ff, { roughness: 0.1, transparent: true, opacity: 0.85 }); for (let i = 0; i <= n; i++) { const [x, z] = at(i * L / n); const b = mk(sphG(0.7, 10), sm, x, 2.5, z, g, false); b.scale.set(1.3, 0.35, 1.3); if (dice() < 0.6) for (let k = 0; k < 3; k++) { const ic = mk(coneG(0.06, rand(0.3, 0.7), 5), im, x + rand(-0.6, 0.6) * (along === 'x' ? 1 : 0), 2.0, z + rand(-0.6, 0.6) * (along === 'z' ? 1 : 0), g, false); ic.rotation.x = Math.PI; } } }
    if (st.top === 'rope') { const pm = M.plank ? M.plank('bpost', '#8d6e4f') : stdM(0x8d6e4f), rm = stdM(0xd7c49e); let prev = null; for (let i = 0; i <= n; i++) { const [x, z] = at(i * L / n); mk(cylG(0.13, 0.15, 1.0, 8), pm, x, 2.9, z, g, false); if (prev) { const mx = (x + prev[0]) / 2, mz = (z + prev[1]) / 2, len = Math.hypot(x - prev[0], z - prev[1]); const r = mk(cylG(0.04, 0.04, len, 5), rm, mx, 3.15, mz, g, false); r.rotation.z = along === 'x' ? Math.PI / 2 : 0; r.rotation.x = along === 'z' ? Math.PI / 2 : 0; } prev = [x, z]; } }
    if (st.top === 'wire') { const wm2 = M.metal ? M.metal('barb', '#9e9e9e') : stdM(0x9e9e9e); const coil = cachedGeo('razor' + L, () => { const p = [], N = Math.round(L / 0.42); for (let i = 0; i <= N * 10; i++) { const a = i / 10 * Math.PI * 2; p.push(new THREE.Vector3(-L / 2 + i / (N * 10) * L, Math.cos(a) * 0.27, Math.sin(a) * 0.27)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), N * 8, 0.018, 3); }), [ax2, az2] = at(L / 2), c2 = mk(coil, wm2, ax2, 2.84, az2, g, false); c2.rotation.y = along === 'x' ? 0 : Math.PI / 2; }
    if (st.top === 'gold') { const gm = stdM(0xffd54f, { metalness: 0.8, roughness: 0.25 }); for (let i = 0; i <= n; i++) { const [x, z] = at(i * L / n); mk(sphG(0.16, 10), gm, x, 2.62, z, g, false); } }
    if (st.top === 'flash') { const fm = M.metal ? M.metal('flash', '#b0b6bd') : stdM(0xb0b6bd); for (let i = 0; i <= n; i++) { const [x, z] = at(i * L / n); mk(boxG(along === 'x' ? 0.1 : 1.4, 0.12, along === 'z' ? 0.1 : 1.4), fm, x, 2.56, z, g, false); } }
  }
}

// ================= KEEP SCENERY OFF THE PATHS =================
function declutterPaths() {
  if (!arenaGroup) return;
  const paths = [], movers = [];
  arenaGroup.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') { const p = o.geometry.parameters; if (p.height <= 0.06 && Math.max(p.width, p.depth) > 8 && Math.min(p.width, p.depth) < 6) { o.updateMatrixWorld(true); paths.push(new THREE.Box3().setFromObject(o)); } } });
  if (!paths.length) return;
  const bd = arenaGroup.children.filter(c => c.isGroup && c.name !== 'wallDress');
  for (const grp0 of bd) for (const o of grp0.children) {
    if (o.isMesh && o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry')) continue;
    if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height <= 0.06) continue;
    const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) continue;
    const sz = b.getSize(new THREE.Vector3()); if (sz.y < 0.15 || Math.max(sz.x, sz.z) > 40) continue;
    const c = b.getCenter(new THREE.Vector3()); if (Math.max(Math.abs(c.x), Math.abs(c.z)) < HALF + 1.5) continue;
    movers.push([o, b]);
  }
  for (const [o, b0] of movers) {
    for (let pass = 0; pass < 3; pass++) {
      o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o).expandByScalar(0.25);
      const hit = paths.find(p => p.intersectsBox(b)); if (!hit) break;
      const ps = hit.getSize(new THREE.Vector3()), horiz = ps.x > ps.z, c = b.getCenter(new THREE.Vector3()), pc = hit.getCenter(new THREE.Vector3());
      // push away from the path on the side the object already mostly sits, preferring outward from the arena
      if (horiz) { const out = Math.sign(c.z - pc.z || c.z || 1); const need = out > 0 ? hit.max.z - b.min.z : b.max.z - hit.min.z; o.position.z += out * (need + 0.3); }
      else { const out = Math.sign(c.x - pc.x || c.x || 1); const need = out > 0 ? hit.max.x - b.min.x : b.max.x - hit.min.x; o.position.x += out * (need + 0.3); }
    }
  }
}

// ================= REALISTIC SPRINKLER SPRAY (a real particle stream, no glowing bars) =================
