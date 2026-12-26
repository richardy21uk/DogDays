// =====================================================================
// CAT WAVES 3. THE WORLD: the run. Scenery made from each map's own trees, houses and props rolls past on both sides of a clear track.
//     Pieces repeat for as long as they're needed, then the dogs run into the real arena for the end boss.
// =====================================================================
// give back everything a piece of scenery was using. Shared shapes are simply sent to the graphics card again when next needed
function cwFree(root) {
  const shared = new Set(); for (const c of [matCache, texMatCache]) for (const m of c.values()) if (m && m.isMaterial) texOf(m).forEach(t => shared.add(t)); for (const v of texCache.values()) if (v) (v.isTexture ? [v] : [v.map, v.normalMap]).forEach(t => shared.add(t));
  root.traverse(o => { if (o.geometry && o.geometry !== EMPTY_G) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) for (const t of texOf(m)) if (!shared.has(t)) t.dispose(); if (o.isInstancedMesh) o.dispose(); });
}
const CWV = (() => {
  const L = CWF.chunk; let root = null, sky = null, parts = [], key = '', arena = null, seed = 1, busy = 0;
  const floorM = () => { const f = arenaGroup.children.find(o => o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === ARENA && o.material && o.material.map); return f && f.material; };
  const flatM = (hex, r = 0.95) => matCacheGet('cwflat' + hex + r, () => new THREE.MeshStandardMaterial({ color: hex, roughness: r }));
  const plane = (g, m, w, l, x, y, z, uv = 0, ry = 0) => { const p = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2); if (uv) { const a = p.attributes.uv, q = p.attributes.position; for (let i = 0; i < a.count; i++) a.setXY(i, q.getX(i) / uv, -q.getZ(i) / uv); } const o = new THREE.Mesh(p, m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; o.userData.cwOwn = true; g.add(o); return o; };
  const set = (g, build, spots) => { if (spots.length) YD.plant(g, build, spots); };
  const prop = type => o => { const p = PROPS[type]; if (p) o.add(p().g); };
  // places down each side that don't sit on top of each other
  // unless they're flat on the ground, they start beyond the edge of the track
  const EDGE = CWF.x + 1.9;
  function sides(r, n, lo, hi, rad, used, flat) { if (!flat) { lo = Math.max(lo, EDGE + rad); hi = Math.max(hi, lo + 3); } const out = []; for (let i = 0, t = 0; i < n && t < n * 40; t++) { const s = r() < 0.5 ? -1 : 1, x = s * lerp(lo, hi, r()), z = (r() - 0.5) * (L - rad * 2); if (used.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad)) continue; used.push([x, z, rad]); out.push([x, z, r() * 6.28, 0.9 + r() * 0.35]); i++; } return out; }
  const split = (l, n) => Array.from({ length: n }, (_, k) => l.filter((_, i) => i % n === k));
  const row = (list, r) => list[Math.floor(r() * list.length)];
  function props(g, r, types, n, lo, hi, rad, used, s = 1.15) { for (let i = 0; i < n; i++) { const [p] = sides(r, 1, lo, hi, rad, used); if (p) set(g, prop(row(types, r)), [[p[0], p[1], Math.floor(r() * 4) * 1.571, s]]); } }
  const ground = (g, y = 0) => { const m = arenaGroup.children.find(o => o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 260); plane(g, m && m.material || flatM(0x557744), 190, L + 0.05, 0, y, 0, 260); };
  const q = () => (settings.quality === 'low' || window.__autoLow ? 0.5 : touchMode ? 0.65 : 1);

  // ---------- one builder per map. i: which piece (they alternate), r: its own dice ----------
  // the crowd: dogs who've paid to get in
  const fanHead = () => CWM.cachedKeep('cwfan', () => { const k = CWM.kit(1), G = CWM.G; k.as('belly', () => { k.add(G.ball(10), '#ffffff', 0, 0, 0, [0.62, 0.6, 0.58]).add(G.ball(8), '#fff4e4', 0, -0.16, 0.5, [0.3, 0.24, 0.32]); for (const s of [-1, 1]) k.add(G.ball(8), '#b8a89a', s * 0.58, 0.02, -0.02, [0.14, 0.42, 0.26], 0, 0, s * 0.3); }); k.as('gloss', () => { k.add(G.ball(6), '#101014', 0, -0.06, 0.8, [0.12, 0.09, 0.08]); for (const s of [-1, 1]) k.add(G.ball(6), '#101014', s * 0.23, 0.12, 0.5, 0.085); }); return k.geo(); });
  const fanBody = () => CWM.cachedKeep('cwfanb', () => { const g = new THREE.CylinderGeometry(0.34, 0.6, 1.1, 10, 1).toNonIndexed(); return g; });
  const LAND = {
    park(g, i, r, Q) {
      ground(g); const u = []; PK.ribbon(g, [[0, -L / 2 - 0.3], [0, -L / 2 + 2], [i % 2 ? 6 : -6, -L / 4], [0, 0], [i % 2 ? -5 : 5, L / 4], [0, L / 2 - 2], [0, L / 2 + 0.3]], 2.6); for (let z = -20; z <= 20; z += 8) u.push([(i % 2 ? 1 : -1) * 6 * Math.sin((z + 24) / 48 * 6.28), z, 4]);
      if (i % 3 === 0) { const w = PK.blob(9.5, 11, 1.2 + i), x = i % 2 ? -32 : 32; PK.flat(g, PK.blob(10.1, 11.6, 1.2 + i), 0.02, PK.cope(), 0.1).position.set(x, 0.02, 2); PK.flat(g, w, 0.14, PK.water()).position.set(x, 0.14, 2); u.push([x, 2, 12]); set(g, PK.willow, [[x + (i % 2 ? 11 : -11), -9, 0, 1.1]]); }
      else if (i % 3 === 1) { set(g, PK.bandstand, [[-26, -6, 0, 1.15]]); u.push([-26, -6, 7]); set(g, PK.roses, [[25, 9, 0.3]]); u.push([25, 9, 6]); } else { set(g, PK.cafe, [[27, -8, -1.571, 1.3]]); u.push([27, -8, 6]); set(g, PK.slideTower, [[-23, 6, 0.8, 1.2]]); set(g, PK.swings, [[-31, 8, 1.571]]); u.push([-26, 7, 9]); for (const k of [0, 1, 2]) set(g, o => PK.parasol(o, k), [[21 + k * 3, 2 + (k % 2) * 4, k, 1.25]]); u.push([24, 3, 5]); }
      for (const p of sides(r, Math.round(14 * Q), 4, 24, 1, u, 1)) set(g, o => o.add(DECOR[row(['flowers', 'flowers', 'flowers', 'leaves', 'puddle', 'leaves'], r)]()), [[p[0], p[1], p[2], 1.3]]); props(g, r, ['bench', 'flowerbed', 'statue', 'log', 'fountain', 'birdbath', 'stump', 'balloons', 'seesaw', 'hydrant', 'ballcart'], Math.round(6 * Q), 8, 22, 2.4, u); split(sides(r, Math.round(16 * Q), 15, 56, 3.6, u), 3).forEach((l, k) => set(g, o => GH.tree(o, k), l.map(p => [p[0], p[1], p[2], p[3] * 1.5])));
    },
    yard(g, i, r, Q) {
      ground(g); plane(g, GH.road(), 9, L + 0.05, 0, 0.03, 0, 3.2); for (const s of [-1, 1]) plane(g, GH.flag(), 1.8, L + 0.05, s * 5.4, 0.06, 0, 3.2); for (let k = 0; k < 10; k++) plane(g, flatM(0xe9e4d4), 0.16, 1.8, 0, 0.05, -L / 2 + 2.4 + k * 4.8);
      const u = []; for (const s of [-1, 1]) for (const z of [-14, 10]) { const h = (i * 2 + (s > 0 ? 1 : 0) + (z > 0 ? 3 : 0)) % 6; set(g, o => GH.HOUSE[h](o), [[s * 28.5, z, -s * 1.571, 1.3]]); u.push([s * 28.5, z, 9]); set(g, o => GH.HOUSE[(h + 2) % 6](o), [[s * 53, z + 2, s * 1.571, 1.3]]); u.push([s * 53, z + 2, 8.5]); }
      const c = [['sedan', '#3f7fb8'], ['sedan', '#d8b13c'], ['van', '#e4e0d2'], ['sedan', '#b8453a']]; for (let k = 0; k < 3; k++) { const [t, col] = c[(i + k) % 4]; set(g, o => GH.car(o, t, col), [[(k % 2 ? 1 : -1) * 21.5, k === 2 ? 21.6 : -2.2, k % 2 ? 3.14 : 0, 1.3]]); u.push([(k % 2 ? 1 : -1) * 21.5, k === 2 ? 21.6 : -2.2, 3.6]); }
      set(g, GH.lamp, [[-17.6, -20, 0, 1.3], [17.6, 2, 3.14, 1.3], [-17.6, 17, 0, 1.3]]); props(g, r, ['bbq', 'trampoline', 'washline', 'gnome', 'shed', 'greenhouse', 'picnic', 'swingseat', 'doghouse', 'birdbath', 'woodpile', 'wheelbarrow'], Math.round(8 * Q), 18, 38, 2.4, u);
      set(g, o => o.add(DECOR.pool()), [[40 * (i % 2 ? 1 : -1), 3, 0, 1.2]]); split(sides(r, Math.round(9 * Q), 10, 58, 2.8, u), 4).forEach((l, k) => set(g, o => GH.tree(o, k), l.map(p => [p[0], p[1], p[2], p[3] * 1.35]))); split(sides(r, Math.round(12 * Q), 8, 40, 1.4, u), 3).forEach((l, k) => set(g, o => GH.bush(o, k), l));
    },
    beach(g, i, r, Q) {
      ground(g); const sea = matCacheGet('cwsea', () => new THREE.MeshStandardMaterial({ map: canvasTex('cwsea', 256, 256, (c, w) => { c.fillStyle = '#2fb4cf'; c.fillRect(0, 0, w, w); const d = mkRng(5); for (let k = 0; k < 120; k++) { c.strokeStyle = `rgba(${d() < 0.5 ? '255,255,255' : '10,120,160'},${0.08 + d() * 0.16})`; c.lineWidth = 1 + d() * 3; const x = d() * w, y = d() * w, l = 12 + d() * 36; for (const o of [0, -w, w]) { c.beginPath(); c.moveTo(x, y + o); c.quadraticCurveTo(x + 5, y + o + l / 2, x, y + o + l); c.stroke(); } } }), roughness: 0.18, metalness: 0.1 })); sea.map.wrapS = sea.map.wrapT = THREE.RepeatWrapping;
      const foam = matCacheGet('cwfoam', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, transparent: true, opacity: 0.85 })), wet = flatM(0xc9a972, 0.5), S = -20.5; for (const [m, off, y] of [[wet, 2.2, 0.02], [foam, 0.9, 0.04], [sea, 0, 0.06]]) { const s = new THREE.Shape(); s.moveTo(-95, -L / 2 - 0.03); const n = 24; for (let k = 0; k <= n; k++) { const v = k / n; s.lineTo(S + off + Math.sin(v * 12.566) * 1.3 + Math.sin(v * 6.283) * 0.8, -L / 2 - 0.03 + v * (L + 0.06)); } s.lineTo(-95, L / 2 + 0.03); s.closePath(); const G = new THREE.ShapeGeometry(s); if (m === sea) { const a = G.attributes.uv, p = G.attributes.position; for (let k = 0; k < a.count; k++) a.setXY(k, p.getX(k) / 16, p.getY(k) / 16); } G.rotateX(-Math.PI / 2); const o = new THREE.Mesh(G, m); o.position.y = y; o.receiveShadow = true; o.userData.cwOwn = true; g.add(o); }
      const u = [], only = (n, lo, hi, rad, flat) => sides(r, n * 3, lo, hi, rad, u, flat).filter(p => p[0] > 0).slice(0, n); set(g, prop('rowboat'), [[-28 - r() * 6, -8, r() * 6, 1.4]]); if (i % 2) set(g, prop('jetski'), [[-30, 12, r() * 6, 1.4]]); FIN.boulder(g, -34, 4, 1.6); FIN.boulder(g, -23.5, 16, 1.1); u.push([-28, -8, 4]);
      for (const p of only(Math.round(7 * Q), 4, 40, 2.6)) { set(g, prop(row(['parasol', 'loungers', 'loungers', 'tikihut', 'surfrack', 'sandcastle', 'cooler', 'lifeguard', 'icecream', 'volley'], r)), [[p[0], p[1], p[2], 1.15]]); }
      for (const p of only(Math.round(7 * Q), 14, 56, 3)) SC.palm(g, p[0], p[1], 0.9 + r() * 0.5); for (const p of only(6, 2, 30, 1.2, 1)) set(g, o => o.add(DECOR[row(['towel', 'starfish', 'shell', 'starfish'], r)]()), [[p[0] - 12, p[1], p[2], 1.2]]);
      plane(g, GH.flag(), 7, L + 0.05, 46, 0.08, 0, 3.2);
    },
    snow(g, i, r, Q) {
      ground(g); const u = [], ice = matCacheGet('cwice', () => new THREE.MeshStandardMaterial({ color: 0xa9d4ee, roughness: 0.12, metalness: 0.15 }));
      { const s = new THREE.Shape(), W = v => [Math.sin(v * 6.283) * 5 * (i % 2 ? 1 : -1), 4.2 + Math.sin(v * 12.566) * 0.9]; const n = 20; for (let k = 0; k <= n; k++) { const v = k / n, [c, w] = W(v); s[k ? 'lineTo' : 'moveTo'](c + w, -L / 2 - 0.03 + v * (L + 0.06)); } for (let k = n; k >= 0; k--) { const v = k / n, [c, w] = W(v); s.lineTo(c - w, -L / 2 - 0.03 + v * (L + 0.06)); } s.closePath(); const o = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), ice); o.position.y = 0.03; o.receiveShadow = true; o.userData.cwOwn = true; g.add(o); for (let k = 0; k <= 10; k++) u.push([-W(1 - k / 10)[0] * -1, L / 2 - k * L / 10, 5.6]); }
      if (i % 2 === 0) { set(g, o => SW.lodge(o, i % 4 ? 1 : 0), [[(i % 4 ? -1 : 1) * 30, -3, (i % 4 ? 1 : -1) * 1.2, 1.3]]); u.push([(i % 4 ? -1 : 1) * 30, -3, 9]); }
      props(g, r, ['snowman', 'igloo', 'xmastree', 'sled', 'campfire', 'snowfort', 'snowmobile', 'skirack', 'lantern', 'icedog', 'hotcocoa'], Math.round(6 * Q), 10, 24, 2.4, u); for (const p of sides(r, Math.round(20 * Q), 12, 58, 2.6, u)) SW.pine(g, p[0], p[1], 1.2 + r() * 0.9); split(sides(r, Math.round(8 * Q), 9, 40, 1.4, u), 3).forEach((l, k) => set(g, o => SW.bush(o, k + 1), l)); set(g, o => SW.bare(o, 1), sides(r, 3, 14, 34, 2, u));
    },
    night(g, i, r, Q) {
      ground(g); plane(g, GH.road(), 10, L + 0.05, 0, 0.03, 0, 3.2); for (let k = 0; k < 8; k++) plane(g, flatM(0xc9a23c), 0.2, 2.4, 0, 0.05, -L / 2 + 3 + k * 6); const u = [];
      const C = [['BONE-TAINER', '#2f6d8c'], ['WOOF FREIGHT', '#a8462c'], ['FETCH LINES', '#4f7a4b']]; for (const s of [-1, 1]) { const [n, c] = C[(i + (s > 0 ? 1 : 0)) % 3], z = s * 9 + (i % 2) * 5, x = s * 21.5; set(g, o => YD.boxCar(o, c, n), [[x, z, 1.571 + s * 0.05, 1.4]]); u.push([x, z, 5.4]); }
      if (i % 3 === 1) { set(g, YD.office, [[-33, -10, 1.2, 1.3]]); u.push([-33, -10, 7]); } split(sides(r, Math.round(7 * Q), 14, 52, 4.2, u), 3).forEach((l, k) => set(g, o => YD.heap(o, k + 1), l)); split(sides(r, Math.round(6 * Q), 13, 46, 3.6, u), 2).forEach((l, k) => set(g, o => { for (let j = 0; j < 4 - k; j++) YD.pancake(o, YD.COLS[(j * 2 + k) % 5], 0.34 + j * 0.64, (j % 2 ? 1 : -1) * 0.08, j + k * 4); }, l.map(p => [p[0], p[1], p[2], 1.35])));
      [['sedan', '#2f6fa8'], ['pickup', '#a23a2b'], ['van', '#c9c2ac']].forEach(([k, c]) => set(g, o => YD.wreck(o, k, c, { hood: 1 }), sides(r, 2, 9, 40, 3.6, u).map(p => [p[0], p[1], p[2], 1.35]))); props(g, r, ['floodlight', 'tires', 'barrel', 'dumpster', 'forklift', 'cablereel', 'gaspump', 'roadblock', 'washers', 'sofa', 'hoist'], Math.round(6 * Q), 7, 26, 2.4, u);
    },
    vet(g, i, r, Q) { room(g, i, r, Q, 'vet', ['cabinet', 'reception', 'cages', 'fishtank', 'medfridge', 'xray', 'washtub', 'cabinet'], ['exam', 'gurney', 'scales', 'medcart', 'carriers', 'plantpot', 'waitchairs', 'skeleton', 'toybox', 'cattower', 'seatisland'], 0xdfeff2, 0x7fc4cb); },
    kitchen(g, i, r, Q) { room(g, i, r, Q, 'kitchen', ['counter', 'stove', 'fridge', 'sink', 'counter', 'pantry', 'pizzaoven', 'winerack', 'dishtower'], ['table', 'cakecart', 'vegcrates', 'bin', 'island', 'butcher', 'kibblesacks', 'rack', 'bakerack', 'mixer'], 0xf0e0c4, 0xb9804a); },
    show(g, i, r, Q) {
      room(g, i, r, Q, 'show', ['trophycase', 'ribbons', 'banners', 'planter', 'popcorn', 'scoreboard'], ['hoop', 'hurdle', 'agtunnel', 'weave', 'aframe', 'tyrejump', 'judges', 'winnersteps', 'groomtable', 'tvcamera', 'commentary'], 0x33265c, 0xd2a23c);
      const seat = [0x7a3fbf, 0x4f5fd0, 0xc83f6a], coat = [0xf08a2c, 0xe2553f, 0xd8b07e, 0xf2c14e, 0x8fa6c1, 0xf2a7c3, 0xf3ece0], d = new THREE.Object3D(), c = new THREE.Color(); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(CWM.G.box(), flatM(0x241a44)); b.scale.set(3.2, 1.4 + k * 1.6, L); b.position.set(s * (29 + k * 3.2), (1.4 + k * 1.6) / 2, 0); g.add(b); const n = Math.round(22 * Q), im = new THREE.InstancedMesh(fanHead(), CWM.skin(), n), bd = new THREE.InstancedMesh(fanBody(), flatM(0xffffff, 0.85), n); bd.userData.cwOwn = true; bd.frustumCulled = false; g.add(bd); im.userData.cwOwn = true; im.frustumCulled = false; for (let j = 0; j < n; j++) { const z = -L / 2 + (j + 0.5) * L / n, x = s * (29 + k * 3.2), y = 1.4 + k * 1.6; const tall = 0.9 + r() * 0.25; d.rotation.set(0, -s * 1.571 + (r() - 0.5) * 0.7, 0); d.position.set(x, y + 0.45, z); d.scale.set(0.95, tall, 0.95); d.updateMatrix(); bd.setMatrixAt(j, d.matrix); bd.setColorAt(j, c.setHex(seat[Math.floor(r() * 3)])); d.position.set(x - s * 0.05, y + 0.62 + tall * 0.75, z); d.scale.setScalar(0.62); d.updateMatrix(); im.setMatrixAt(j, d.matrix); im.setColorAt(j, c.setHex(coat[Math.floor(r() * 7)])); } g.add(im); }
    },
    rooftop(g, i, r, Q) {
      ground(g, -46); const road = GH.road(); plane(g, road, 11, L + 0.05, 0, -45.9, 0, 3.2); for (const x of [-32, 32]) plane(g, road, 9, L + 0.05, x, -45.9, 0, 3.2); plane(g, road, 190, 9, 0, -45.88, 0, 3.2); for (let k = 0; k < 9; k++) if (k !== 4) plane(g, flatM(0xe0b23f), 0.3, 2.6, 0, -45.8, -L / 2 + 2.6 + k * 5.33);
      const wall = matCacheGet('cwwin', () => { const e = canvasTex('cwwin', 128, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const d = mkRng(8); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { c.fillStyle = d() < 0.45 ? row(['#ffd98a', '#ffc766', '#ffe9b8'], d) : '#0d1020'; c.fillRect(x * 16 + 4, y * 16 + 3, 8, 9); } }); e.wrapS = e.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ color: 0x5a5262, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0.75, roughness: 0.85 }); }), cap = flatM(0x4b4d56), rim = flatM(0x8d8a86);
      { const G = new THREE.BoxGeometry(48, 45.9, L), a = G.attributes.uv; for (let k = 0; k < 8; k++) a.setXY(k, a.getX(k) * 6, a.getY(k) * 2); for (let k = 8; k < 24; k++) a.setXY(k, 0.01, 0.01); const b = new THREE.Mesh(G, wall); b.position.y = -23; b.userData.cwOwn = true; g.add(b); const f = floorM(); plane(g, f || cap, 48, L + 0.05, 0, 0, 0, ARENA); for (const s of [-1, 1]) { const e = new THREE.Mesh(CWM.G.box(), rim); e.scale.set(0.6, 1.1, L); e.position.set(s * 24, 0.55, 0); g.add(e); }
        const u = []; for (const p of sides(r, Math.round(8 * Q), 19.6, 22, 1.7, u)) set(g, prop(row(['acunit', 'tank', 'vent', 'solar', 'dish', 'skylight', 'pigeonloft', 'roofgarden', 'chimney', 'generator', 'beehives'], r)), [[p[0], p[1], Math.floor(r() * 4) * 1.571, 1.1]]); for (let k = 0; k < 4; k++) plane(g, flatM(0xe0b23f), 0.3, 3, 0, 0.03, -L / 2 + 6 + k * 12); }
      for (const cx of [-58, -33, 33, 58]) for (const cz of [-13.5, 13.5]) { const w = 13 + r() * 4, d = 13 + r() * 3, top = -3 - r() * 12 - 1, G = new THREE.BoxGeometry(w, 46 + top, d), a = G.attributes.uv; for (let k = 0; k < 16; k++) a.setXY(k, a.getX(k) * 2, a.getY(k) * 2); for (let k = 8; k < 16; k++) a.setXY(k, 0.01, 0.01); const b = new THREE.Mesh(G, wall); b.position.set(cx, (top - 46) / 2, cz); b.userData.cwOwn = true; g.add(b); const t = new THREE.Mesh(CWM.G.box(), cap); t.scale.set(w, 0.3, d); t.position.set(cx, top + 0.1, cz); t.receiveShadow = true; g.add(t); for (const [ox, oz, lw, ld] of [[0, d / 2, w, 0.4], [0, -d / 2, w, 0.4], [w / 2, 0, 0.4, d], [-w / 2, 0, 0.4, d]]) { const e = new THREE.Mesh(CWM.G.box(), rim); e.scale.set(lw, 1, ld); e.position.set(cx + ox, top + 0.5, cz + oz); g.add(e); }
        const n = Q < 1 ? 1 : 2; for (let k = 0; k < n; k++) { const p = new THREE.Group(); g.add(p); p.position.set(cx + (k ? 1 : -1) * w * 0.22, top + 0.25, cz + (r() - 0.5) * d * 0.45); set(p, prop(row(['acunit', 'tank', 'vent', 'solar', 'dish', 'skylight', 'pigeonloft', 'roofgarden', 'stairhut', 'chimney', 'generator', 'beehives', 'pingpong'], r)), [[0, 0, Math.floor(r() * 4) * 1.571, 1.25]]); } }
    },
  };
  // indoors: a long room, the map's own floor down the middle and its furniture along both walls
  function room(g, i, r, Q, k, wallP, midP, wallCol, trim) {
    ground(g, -0.02); const u = []; plane(g, floorM() || flatM(0xd8c8b0), 46, L + 0.05, 0, 0.03, 0, ARENA); for (const s of [-1, 1]) { plane(g, flatM(trim, 0.6), 0.6, L + 0.05, s * 23.2, 0.06, 0); const w = new THREE.Mesh(CWM.G.box(), flatM(wallCol, 0.9)); w.scale.set(1.2, k === 'show' ? 1 : 5, L); w.position.set(s * (k === 'show' ? 26.8 : 29), k === 'show' ? 0.5 : 2.5, 0); w.receiveShadow = true; g.add(w); const t = new THREE.Mesh(CWM.G.box(), flatM(trim, 0.6)); t.scale.set(1.5, 0.4, L); t.position.set(w.position.x, k === 'show' ? 1.1 : 5.1, 0); g.add(t); if (k !== 'show') { plane(g, flatM(wallCol, 0.9), 66, L + 0.05, s * 62.6, 5.0, 0); } }
    const step = 6; for (const s of [-1, 1]) for (let z = -L / 2 + 3, n = 0; z < L / 2; z += step, n++) set(g, prop(wallP[(i * 3 + n + (s > 0 ? 4 : 0)) % wallP.length]), [[s * 26.2 + (k === 'show' ? -s * 2.0 : 0), z, -s * 1.571, 1.3]]);
    if (k === 'show') { plane(g, flatM(0xa51f33, 0.9), 9, L + 0.05, 0, 0.06, 0); for (const s of [-1, 1]) plane(g, flatM(0xd2a23c, 0.5), 0.35, L + 0.05, s * 4.6, 0.08, 0); }
    for (const p of sides(r, Math.round(9 * Q), 19.4, 21.4, 1.5, u)) set(g, prop(row(midP, r)), [[p[0], p[1], Math.floor(r() * 4) * 1.571, 1.1]]); for (const p of sides(r, 6, 2, 15, 1.2, u, 1)) set(g, o => o.add(DECOR[row(theme.decor.filter(d => d !== 'toys' && d !== 'pool' && d !== 'snowpile'), r)]()), [[p[0], p[1], p[2], 1.2]]);
  }

  // ---------- the edge of the track, so you can see how far you can go: a different one on every map ----------
  function edge(g, k) {
    const q = CWM.kit(1), G = CWM.G, X = CWF.x + 1.1, n = Math.round(L / 2); for (const s of [-1, 1]) for (let j = 0; j < n; j++) { const z = -L / 2 + (j + 0.5) * L / n, w = L / n, x = s * X;
      if (k === 'park') { q.add(G.box(), '#8d8a80', x, 0.2, z, [0.7, 0.4, w]).add(G.ball(8), j % 2 ? '#3f7d34' : '#4c8f3d', x, 0.62, z, [0.5, 0.42, w * 0.62]); if (j % 6 === 0) q.add(G.box(), '#a5a196', x, 0.6, z, [0.95, 1.2, 0.95]).add(G.ball(8), '#d2a23c', x, 1.36, z, 0.22); }
      else if (k === 'yard') { for (const o of [-0.5, 0, 0.5]) q.add(G.box(), '#f3efe6', x, 0.5, z + o * w * 0.66, [0.1, 1.0, 0.34]).add(G.cone(4), '#f3efe6', x, 1.12, z + o * w * 0.66, [0.07, 0.24, 0.24]); for (const y of [0.35, 0.8]) q.add(G.box(), '#e2dccd', x + s * 0.1, y, z, [0.08, 0.12, w]); }
      else if (k === 'beach') { if (j % 2 === 0) q.add(G.cyl(), '#8f7556', x, 0.5, z, [0.16, 1.1, 0.16], 0, 0.05).add(G.ball(6), '#d9c4a0', x, 1.08, z, 0.18); q.add(G.cyl(), '#e8d8b4', x, j % 2 ? 0.72 : 0.8, z, [0.06, w * 1.02, 0.06], 0, 1.571 + (j % 2 ? 0.07 : -0.07)); }
      else if (k === 'snow') q.add(G.ball(10), j % 2 ? '#e6edf5' : '#d6e1ec', x + s * 0.3, 0.12, z, [0.95, 0.62, w * 0.75]);
      else if (k === 'night') { for (const y of [0.22, 0.62]) q.add(G.tor(0.36, 12), y > 0.4 && j % 3 === 0 ? '#c9a23c' : '#26282e', x, y, z, [0.62, 0.62, 0.55], 0, 1.571); }
      else if (k === 'show') { if (j % 2 === 0) q.add(G.cyl(), '#d2a23c', x, 0.6, z, [0.1, 1.2, 0.1]).add(G.ball(8), '#ffd76b', x, 1.26, z, 0.18).add(G.cyl(), '#d2a23c', x, 0.05, z, [0.4, 0.1, 0.4]); q.add(G.cyl(), '#a51f33', x, 0.9, z, [0.09, w * 1.03, 0.09], 0, 1.571 + (j % 2 ? 0.12 : -0.12)); }
      else if (k === 'rooftop') { q.add(G.box(), j % 2 ? '#e0b23f' : '#2b2d33', x, 0.16, z, [0.45, 0.32, w]); }
      else { const c = k === 'vet' ? ['#7fc4cb', '#ffffff'] : ['#b9804a', '#e8d2ac']; q.add(G.box(), c[j % 2], x, 0.13, z, [0.5, 0.26, w]); } }
    q.mesh(g);
  }
  // blades of grass, where the map has any
  function grass(g, k, r, Q) { const C = GRASS[k]; if (!C || !C[1].length || k === 'beach' || LITE()) return; const n = Math.round(1500 * Q), im = new THREE.InstancedMesh(clumpGeo, clumpMat, n), d = new THREE.Object3D(), c = new THREE.Color(); im.frustumCulled = false; im.receiveShadow = true; let i = 0; for (let t = 0; t < n; t++) { const x = (r() - 0.5) * 76, z = (r() - 0.5) * L; if (Math.abs(x) < (k === 'yard' ? 7 : 5 + Math.abs(Math.sin(z * 0.13)) * 4)) continue; const s = 0.8 + r() * 0.5; d.position.set(x, 0, z); d.rotation.y = r() * 6.28; d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i++, c.set(C[1][Math.floor(r() * C[1].length)]).multiplyScalar(0.85 + r() * 0.3)); } im.count = i; im.userData.shared = 1; g.add(im); }

  // ---------- build and take down ----------
  const dockZ = () => CWF.top - 3.4 + HALF;      // where the middle of the arena goes, so its far wall stands just behind the boss
  function build(k, sd) {
    clear(); key = k; seed = sd; arena = arenaGroup; root = new THREE.Group(); root.name = 'cwWorld'; scene.add(root); const was = texStream; texStream = true; const n = q() < 0.6 ? 3 : 5;
    try { for (let i = 0; i < n; i++) { const g = new THREE.Group(); withDice('cw' + k + i, () => { try { LAND[k](g, i, mkRng(977 * (i + 1) + 13), q()); edge(g, k); grass(g, k, mkRng(31 + i), q()); } catch (e) { console.warn('scenery', k, i, e); } }); g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; if (!o.isInstancedMesh && o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } }); root.add(g); parts.push(g); } } finally { texStream = was; }
    sweep(); arena.visible = false; for (const l of lampLights) l.intensity = 0; tick(0, 0);
  }
  // paddling pools, posts and the like would be in everybody's way, so they're put out of sight until the run is over
  let away = []; const bx = new THREE.Box3(), bs = new THREE.Vector3();
  function sweep() { const z0 = CWF.top - dockZ() - 1, z1 = CWF.bot - dockZ() + 1; arena.updateMatrixWorld(true); for (const o of arena.children) { if (!o.visible || o.isInstancedMesh || o.isLight) continue; bx.setFromObject(o); if (bx.isEmpty()) continue; bx.getSize(bs); if (bs.x < 9 && bs.z < 9 && bx.max.y > 0.55 && bx.min.y < 3 && bx.max.x > -CWF.x && bx.min.x < CWF.x && bx.max.z > z0 && bx.min.z < z1) { o.visible = false; away.push(o); } } }
  function clear() { if (root) { scene.remove(root); cwFree(root); root = null; } parts = []; if (arena) { arena.position.set(0, 0, 0); arena.visible = true; arena = null; } away.forEach(o => { o.visible = true; }); away = []; key = ''; }
  // S: how far we've run. dock: we're in the arena now
  function tick(S, dock) {
    if (!root) return; root.visible = !dock; arena.visible = !!dock; if (dock) { arena.position.z = dockZ(); return; } const n = parts.length, first = Math.floor((S - 37) / L); for (const p of parts) p.visible = false;
    for (let j = 0; j < Math.min(n, 5); j++) { const at = first + j, z = S - at * L - L / 2; if (z < -150) continue; const p = parts[((at + seed) % n + n) % n]; p.position.z = z; p.visible = true; }
  }
  return { build, clear, tick, dockZ, get on() { return !!root; }, get key() { return key; }, get arena() { return arena; }, LAND };
})();

// ---------- the camera. It never turns left or right, so up the track is always up the screen ----------
//   pitch: how far it looks down. Fixed views pull back until the whole track fits. follow: stays with your dog instead, `dist` away, looking `ahead` of it
const CW_VIEWS = {
  classic: { name: 'Classic', say: 'The whole track', pitch: 0.94 }, top: { name: 'From above', say: 'Almost straight down, for reading the shots', pitch: 1.3 }, low: { name: 'Low', say: 'Down with the pack, looking up the track', pitch: 0.68 },
  close: { name: 'Close up', say: 'Follows your dog', pitch: 0.88, follow: 1, dist: 29, ahead: 6, boss: 1.5 }, behind: { name: 'Behind my dog', say: 'Over your dog’s shoulder', pitch: 0.53, follow: 1, dist: 25, ahead: 7.5, boss: 1.45 },
};
const CWC = { pitch: 0.94, dist: 40, top: -30, w: 0, h: 0, v: '', sway: 0, near: 0, kick: 0, fov: 40, dz: 0, focus: null, fo: 0, fx: 0, fz: 0, fk: 1, z: 0, bz: 0, seen: 60 };
const cwAlone = () => netRole === 'client' || players.filter(p => localHuman(p)).length <= 1, cwView = () => { const k = own(CW_VIEWS, settings.cwCam) ? settings.cwCam : 'classic'; return CW_VIEWS[k].follow && !cwAlone() ? 'low' : k; };
const HFOV = CWC.fov / 2 * Math.PI / 180, cwTop = (z, d, p) => z + Math.cos(p) * d - Math.sin(p) * d / Math.tan(Math.max(0.02, p - HFOV)), CW_SEE = -75;      // the furthest bit of ground on screen, and the furthest anybody's allowed to see: everything sets off from beyond that
const FOLLOW_Z = [-11, 4.5];
function cwFit() {
  const v = cwView(); if (CWC.w === innerWidth && CWC.h === innerHeight && CWC.v === v) return; const V = CW_VIEWS[v]; if (CWC.v !== v) CWC.jump = 1; CWC.w = innerWidth; CWC.h = innerHeight; CWC.v = v; CWC.follow = !!V.follow; CWC.dz = touchMode && innerWidth < innerHeight ? 7 : 0; const c = camera.clone(), q = new THREE.Vector3(), short = innerHeight < 520; c.fov = CWC.fov; c.aspect = innerWidth / innerHeight; let p = V.pitch, d = 40, top = 0;
  for (let n = 0; n < 40; n++) {
    CWC.pitch = p; if (V.follow) d = Math.max(V.dist, 11.5 / (Math.tan(HFOV) * c.aspect)); else { let lo = 20, hi = 160; for (let i = 0; i < 18; i++) { d = (lo + hi) / 2; cwPose(c, d, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); let ok = true; for (const [x, z] of [[-CWF.x - 1.4, CWF.top], [CWF.x + 1.4, CWF.top], [-CWF.x - 1.4, CWF.bot], [CWF.x + 1.4, CWF.bot]]) { q.set(x, 0.5, z).project(c); if (Math.abs(q.x) > 0.98 || q.y > 0.77 || q.y < (short ? -0.9 : -0.8)) ok = false; } if (ok) hi = d; else lo = d; } d = hi; }
    top = cwTop((V.follow ? FOLLOW_Z[0] : CWF.mid + 1) + CWC.dz, d * (V.boss || 1), p); if (top > CW_SEE || p > 1.3) break; p += 0.02;      // too much of the distance showing: look down a bit more
  }
  CWC.dist = d; CWC.top = top; CWC.seen = Math.sin(p) * d / Math.sin(p - HFOV); CWM.faceCam(Math.cos(p), -Math.sin(p));
}
const cwPose = (c, d, x, z = CWF.mid + 1 + CWC.dz) => { c.position.set(x, Math.sin(CWC.pitch) * d, z + Math.cos(CWC.pitch) * d); c.up.set(0, 1, 0); c.lookAt(x, 0, z); }; CWM.faceCam(Math.cos(CWC.pitch), -Math.sin(CWC.pitch));
function cwCamera(dt, t) {
  cwFit(); const me = localDog(), V = CW_VIEWS[CWC.v], F1 = CWC.follow && me && !cwBusy(), base = CWF.mid + 1 + CWC.dz, want = F1 ? clamp(me.x * 0.82, -CWF.x + 5, CWF.x - 5) : me && !cw.calm ? me.x * 0.12 : 0, wz = F1 ? clamp(me.z - V.ahead, ...FOLLOW_Z) + CWC.dz : CWC.follow ? clamp(3, ...FOLLOW_Z) + CWC.dz : base; CWC.sway += (want - CWC.sway) * (CWC.jump ? 1 : Math.min(1, (CWC.follow ? 0.085 : 0.05) * dt)); CWC.z += (wz - CWC.z) * (CWC.jump ? 1 : Math.min(1, 0.075 * dt)); CWC.jump = 0; CWC.bz += ((V.boss && cwBoss && !cwBoss.gone ? 1 : 0) - CWC.bz) * Math.min(1, 0.035 * dt); if (Math.abs(camera.fov - CWC.fov) > 0.01) { camera.fov = CWC.fov; camera.updateProjectionMatrix(); } CWC.near += ((cw.phase === 'intro' ? 1 : 0) - CWC.near) * Math.min(1, 0.03 * dt); { const F = CWC.focus; if (F && (F.t -= dt) <= 0) CWC.focus = null; const on = CWC.focus && !document.body.classList.contains('calm') ? 1 : 0; CWC.fo += (on - CWC.fo) * Math.min(1, (on ? 0.09 : 0.05) * dt); if (on) { CWC.fx = F.x; CWC.fz = F.z; CWC.fk = F.k; } } cwPose(camera, CWC.dist * lerp(1, V.boss || 1, CWC.bz) * (1 - 0.22 * CWC.near) * lerp(1, CWC.follow ? Math.max(0.85, CWC.fk) : CWC.fk, CWC.fo), CWC.sway + (CWC.fx - CWC.sway) * 0.5 * CWC.fo, CWC.z); if (CWC.fo > 0.002) { const q = (CWC.fz - CWC.z) * 0.5 * CWC.fo; camera.position.z += CWC.follow ? Math.max(0, q) : q; }
  if (shake > 0.004) { cm.q += dt; const q = cm.q, a = Math.min(0.8, shake) * 0.9; camera.position.x += (Math.sin(q * 0.83) * 0.55 + Math.sin(q * 1.51) * 0.45) * a; camera.position.z += (Math.sin(q * 0.83 + 4) * 0.55 + Math.sin(q * 1.51 + 9) * 0.45) * a; shake *= Math.pow(0.87, dt); } else shake = 0;
  if (Math.abs(tw.roll) > 0.002 && !document.body.classList.contains('calm')) camera.rotateZ(Math.sin(t * 0.0011) * tw.roll); camPos.copy(camera.position); camLook.set(CWC.sway, 0, CWF.mid); camera.updateMatrixWorld(); aimCam.position.copy(camera.position); aimCam.quaternion.copy(camera.quaternion); aimCam.fov = CWC.fov; aimCam.aspect = camera.aspect; aimCam.updateProjectionMatrix(); aimCam.updateMatrixWorld(); cm.view = 'air'; if (!$('spectate').classList.contains('hidden')) hide('spectate'); raycaster.setFromCamera(mouseNDC, aimCam); raycaster.ray.intersectPlane(aimPlane, mouseWorld);
  scene.fog.near = Math.max(CWC.dist + 28, CWC.seen * 0.8); scene.fog.far = scene.fog.near + 92; cwClearView();
}


// ---------- in the arena, whatever stands between a low camera and the near end of the ring is put out of sight ----------
let cwCut = { sig: '', L: [] };
function cwClearView() {
  const sig = cw.dock && CWC.pitch < 0.9 && CWV.arena ? CWV.key + arenaId : ''; if (sig === cwCut.sig) return; for (const o of cwCut.L) o.visible = true; cwCut = { sig, L: [] }; if (!sig) return; const bx = new THREE.Box3(), A = CWV.arena; A.updateMatrixWorld(true);
  const look = (o, deep) => { if (!o.visible || o.isLight) return; bx.setFromObject(o); if (bx.isEmpty() || bx.max.z < CWF.bot + 2 || bx.max.y < 1.2 || bx.min.x > 24 || bx.max.x < -24) return; if (bx.min.z > CWF.bot + 0.5) { o.visible = false; cwCut.L.push(o); } else if (deep && !o.isMesh) o.children.forEach(q => look(q, deep - 1)); }; A.children.forEach(o => look(o, 3));
}
