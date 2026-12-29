// 7. ARENA PROPS & LAYOUT
// =====================================================================
const M = {
  stone: () => texMat('stone', stoneTex(), { m: { roughness: 0.9 } }),
  crate: () => texMat('crate', crateTex(), { m: { roughness: 0.8 } }),
  bark: () => texMat('bark', barkTex(), { m: { roughness: 0.95 } }),
  leaf: (k = 'g', c = '#4caf50') => texMat('leaf' + k, leafTex(k, c), { m: { roughness: 0.9 }, ns: 0.8 }),
  plank: (k, c, tint = 0xffffff) => texMat('plank' + k + tint, plankTex(k, c), { m: { color: tint, roughness: 0.85 } }),
  metal: (k, c, rust = 0) => texMat('metal' + k, metalTex(k, c, rust), { m: { metalness: 0.55, roughness: 0.5 }, ns: 0.5 }),
  rubber: () => texMat('rubber', rubberTex(), { m: { roughness: 0.95 } }),
  sand: () => texMat('sand', sandTex(), { m: { roughness: 1 } }),
  snow: () => texMat('snow', snowTex(), { m: { roughness: 0.95 } }),
};
const PROPS = {
  crate: () => {
    const g = new THREE.Group(); mk(boxG(2.4, 2.4, 2.4), M.crate(), 0, 1.2, 0, g);
    const iron = M.metal('iron', '#5d6d7e');
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) mk(boxG(0.3, 2.46, 0.3), iron, x, 1.2, z, g);
    return { g, hx: 1.2, hz: 1.2 };
  },
  tree: () => { const g = new THREE.Group(); TREE.arena(g, Math.floor(dice() * TREE.KIND.length)); return { g, hx: 0.95, hz: 0.95 }; },
  pine: () => { const g = new THREE.Group(); if (themeKey === 'snow') SW.pine(g, 0, 0, 0.86); else TREE.fir(g, 0, 0, 0.92, true); return { g, hx: 0.95, hz: 0.95 }; },
  rock: () => FIN.rock(),
  doghouse: () => {
    const g = new THREE.Group(), c = pick([0xe57373, 0x64b5f6, 0xffb74d, 0x81c784]);
    mk(boxG(2.6, 1.7, 2.3), M.plank('house', '#d8c8b0', c), 0, 0.85, 0, g);
    for (const sx of [-1, 1]) { const r = mk(boxG(1.65, 0.12, 2.6), M.plank('roof', '#8d4a2b'), sx * 0.66, 2.15, 0, g); r.rotation.z = -sx * 0.6; }
    mk(boxG(0.15, 0.15, 2.65), stdM(0x5d3a1a), 0, 2.62, 0, g);
    mk(cylG(0.5, 0.5, 0.06, 18, false), DARK(), 0, 0.95, 1.16, g).rotation.x = Math.PI / 2;
    mk(boxG(1.0, 0.95, 0.06), DARK(), 0, 0.48, 1.16, g);
    const sign = mk(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: signTex(pick(['REX', 'MAX', 'BUDDY', 'LUNA', 'BIXBY']), '#fff3d6', '#5d3a1a') }), 0, 1.55, 1.17, g, false);
    const bowl = mk(cylG(0.32, 0.22, 0.18, 16, true), stdM(0x0984e3, { side: THREE.DoubleSide }), 0.6, 0.09, 1.65, g);
    const bn = buildBone(0.6); bn.position.set(-0.6, 0.12, 1.6); bn.rotation.y = 0.7; g.add(bn);
    return { g, hx: 1.3, hz: 1.25 };
  },
  fence: () => {
    const g = new THREE.Group(), w = M.plank('fence', '#f4f1ea');
    for (let x = -1.8; x <= 1.81; x += 0.45) { mk(boxG(0.3, 1.5, 0.1), w, x, 0.75, 0, g); const tp = mk(coneG(0.21, 0.28, 4), w, x, 1.64, 0, g); tp.rotation.y = Math.PI / 4; tp.scale.z = 0.35; }
    mk(boxG(4.0, 0.15, 0.08), w, 0, 0.45, -0.1, g); mk(boxG(4.0, 0.15, 0.08), w, 0, 1.15, -0.1, g);
    return { g, hx: 2.0, hz: 0.3, rotatable: true };
  },
  snowman: () => {
    const g = new THREE.Group(), s = M.snow();
    mk(sphG(0.9, 22), s, 0, 0.8, 0, g); mk(sphG(0.65, 22), s, 0, 1.9, 0, g); mk(sphG(0.45, 20), s, 0, 2.7, 0, g);
    const n = mk(coneG(0.1, 0.5, 10), stdM(0xff7043), 0, 2.68, 0.62, g); n.rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) { mk(sphG(0.06, 8), DARK(), sx * 0.15, 2.82, 0.4, g); const arm = mk(cylG(0.04, 0.03, 1.0, 6), M.bark(), sx * 0.95, 2.1, 0, g); arm.rotation.z = sx * 1.1; }
    for (let i = 0; i < 3; i++) mk(sphG(0.07, 8), DARK(), 0, 1.7 + i * 0.22, 0.62 - i * 0.03, g);
    const sc = mk(torG(0.44, 0.1, 18), stdM(0xd63031, { roughness: 0.9 }), 0, 2.35, 0, g); sc.rotation.x = Math.PI / 2;
    mk(boxG(0.22, 0.6, 0.06), stdM(0xd63031, { roughness: 0.9 }), 0.25, 2.05, 0.4, g);
    mk(cylG(0.32, 0.32, 0.45, 16), DARK(), 0, 3.25, 0, g); mk(cylG(0.5, 0.5, 0.06, 16), DARK(), 0, 3.03, 0, g);
    return { g, hx: 0.95, hz: 0.95 };
  },
  sandcastle: () => {
    const g = new THREE.Group(), s = M.sand();
    mk(boxG(2.4, 1.0, 2.4), s, 0, 0.5, 0, g);
    for (let x = -1; x <= 1; x += 0.5) for (const z of [-1.15, 1.15]) mk(boxG(0.22, 0.22, 0.2), s, x, 1.1, z, g);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { mk(cylG(0.4, 0.45, 1.6, 14), s, x, 0.8, z, g); mk(coneG(0.45, 0.5, 14), s, x, 1.85, z, g); }
    mk(cylG(0.5, 0.55, 2.2, 14), s, 0, 1.1, 0, g); mk(coneG(0.55, 0.6, 14), s, 0, 2.5, 0, g);
    mk(cylG(0.02, 0.02, 0.6, 4), DARK(), 0, 3.0, 0, g); mk(boxG(0.02, 0.22, 0.32), stdM(0xd63031), 0, 3.15, 0.16, g);
    const dk = stdM(0x9a7a4a, { roughness: 1 }), sh = stdM(0xfbe6dc, { roughness: 0.5 }), rd = stdM(0xe8442f, { roughness: 0.35 }), yl = stdM(0xf7c62f, { roughness: 0.35 });
    for (const [x, z, r] of [[0, 1.215, 0], [1.215, 0, Math.PI / 2], [0, -1.215, Math.PI], [-1.215, 0, -Math.PI / 2]]) { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); mk(boxG(0.42, 0.46, 0.03), dk, 0, 0.27, 0, q, false); const a = mk(cylG(0.21, 0.21, 0.03, 18), dk, 0, 0.5, 0, q, false); a.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { mk(boxG(0.13, 0.26, 0.03), dk, s * 0.42, 0.62, 0, q, false); } for (let i = 0; i < 7; i++) { const c = i / 6 * Math.PI, o = mk(sphG(0.05, 8), sh, Math.cos(c) * 0.28, 0.5 + Math.sin(c) * 0.28, 0.02, q, false); o.scale.z = 0.5; } }
    for (const x of [-1.15, 1.15]) for (let z = -0.5; z <= 0.5; z += 0.5) mk(boxG(0.2, 0.22, 0.22), s, x, 1.1, z, g);
    for (const [x, z, r, y] of [[-1, -1, 0.44, 1.56], [1, -1, 0.44, 1.56], [-1, 1, 0.44, 1.56], [1, 1, 0.44, 1.56], [0, 0, 0.54, 2.16]]) { mk(cylG(r + 0.05, r + 0.02, 0.12, 18), s, x, y, z, g); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; mk(boxG(0.13, 0.14, 0.13), s, x + Math.cos(a) * r, y + 0.11, z + Math.sin(a) * r, g).rotation.y = -a; } for (let i = 0; i < 3; i++) { const a = 0.4 + i * 2.1, o = mk(boxG(0.1, 0.24, 0.05), dk, x + Math.sin(a) * (r - 0.03), y - 0.45, z + Math.cos(a) * (r - 0.03), g, false); o.rotation.y = a; } }
    { const b = mk(cylG(0.24, 0.18, 0.36, 18), rd, 1.62, 0.2, 1.35, g); b.rotation.z = -0.25; const h = mk(torG(0.22, 0.02, 20), yl, 1.68, 0.4, 1.35, g, false); h.rotation.set(0.3, 0.2, 0); const k = mk(cylG(0.03, 0.03, 0.7, 8), yl, -1.55, 0.38, 1.42, g); k.rotation.z = 0.3; const p = mk(boxG(0.2, 0.3, 0.04), rd, -1.44, 0.03, 1.42, g); p.rotation.z = 0.3; const st = mk(cachedGeo('scstar', () => { const q = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = i % 2 ? 0.09 : 0.22; i ? q.lineTo(Math.cos(a) * r, Math.sin(a) * r) : q.moveTo(r, 0); } return new THREE.ExtrudeGeometry(q, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); }), stdM(0xff8a5c, { roughness: 0.8 }), -0.4, 0.09, 1.72, g); st.rotation.x = -Math.PI / 2; }
    const moat = mk(torG(1.9, 0.18, 32), stdM(0x4fc3f7, { roughness: 0.05, metalness: 0.2 }), 0, 0.02, 0, g, false); moat.rotation.x = Math.PI / 2; moat.scale.z = 0.2;
    return { g, hx: 1.45, hz: 1.45 };
  },
  palm: () => { const g = new THREE.Group(), v = Math.floor(dice() * 3); TREE.palm(g, -0.12, 0, 0.72, v, 5.4); g.rotation.y = 0; TREE.dune(g); return { g, hx: 0.42, hz: 0.42 }; },
  car: () => {
    const g = new THREE.Group(), body = M.metal('car' + Math.floor(rand(0, 3)), pick(['#8d4a2b', '#5e6b73', '#7b5e3b']), 0.45);
    mk(boxG(3.6, 0.9, 1.9), body, 0, 0.8, 0, g); mk(boxG(2.0, 0.75, 1.75), body, -0.3, 1.62, 0, g);
    mk(boxG(1.9, 0.55, 1.77), stdM(0x223344, { roughness: 0.1, metalness: 0.6 }), -0.3, 1.64, 0, g);
    for (const x of [-1.2, 1.2]) for (const z of [-0.95, 0.95]) { mk(cylG(0.42, 0.42, 0.3, 16), M.rubber(), x, 0.42, z, g).rotation.x = Math.PI / 2; mk(cylG(0.2, 0.2, 0.32, 12), M.metal('hub', '#bdbdbd'), x, 0.42, z, g).rotation.x = Math.PI / 2; }
    for (const z of [-0.6, 0.6]) mk(sphG(0.14, 10), basicM(themeKey === 'night' ? 0xfff2b0 : 0xdddddd), 1.81, 0.95, z, g, false);
    mk(boxG(0.15, 0.25, 1.95), M.metal('bumper', '#9e9e9e'), 1.85, 0.55, 0, g);
    return { g, hx: 1.85, hz: 1.0, rotatable: true };
  },
  tires: () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const t = mk(torG(0.62, 0.3, 22), M.rubber(), rand(-0.1, 0.1), 0.3 + i * 0.56, rand(-0.1, 0.1), g); t.rotation.x = Math.PI / 2; }
    mk(cylG(0.35, 0.35, 1.6, 12, true), DARK(), 0, 0.9, 0, g);
    return { g, hx: 1.0, hz: 1.0 };
  },
  dumpster: () => {
    const g = new THREE.Group(), gr = M.metal('dump', '#2e7d32', 0.35);
    mk(boxG(3.2, 1.6, 1.8), gr, 0, 0.9, 0, g);
    const lid = mk(boxG(3.3, 0.1, 1.0), M.metal('dumplid', '#1b5e20', 0.3), 0, 1.78, -0.4, g); lid.rotation.x = -0.25;
    for (const x of [-1.3, 1.3]) for (const z of [-0.7, 0.7]) mk(cylG(0.12, 0.12, 0.12, 10), M.rubber(), x, 0.06, z, g).rotation.x = Math.PI / 2;
    const bag = mk(sphG(0.45, 12), stdM(0x212121, { roughness: 0.4 }), 1.9, 0.4, 0.3, g); bag.scale.y = 0.8;
    return { g, hx: 1.65, hz: 0.95, rotatable: true };
  },
  bench: () => {
    const g = new THREE.Group(), wd = M.plank('bench', '#a0703f'), ir = M.metal('benchiron', '#2d3436');
    for (let i = 0; i < 3; i++) mk(boxG(3.0, 0.08, 0.22), wd, 0, 0.75, -0.25 + i * 0.25, g);
    for (let i = 0; i < 2; i++) mk(boxG(3.0, 0.22, 0.08), wd, 0, 1.1 + i * 0.3, -0.42, g);
    for (const x of [-1.3, 1.3]) { mk(boxG(0.1, 0.75, 0.7), ir, x, 0.38, 0, g); mk(boxG(0.1, 0.8, 0.1), ir, x, 1.15, -0.42, g); }
    return { g, hx: 1.55, hz: 0.55, rotatable: true };
  },
  picnic: () => {
    const g = new THREE.Group(), wd = M.plank('picnic', '#b07a45');
    mk(boxG(3.0, 0.1, 1.4), wd, 0, 1.0, 0, g);
    mk(boxG(3.02, 0.02, 1.42), new THREE.MeshStandardMaterial({ map: canvasTex('gingham', 64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(220,40,50,0.6)'; c.fillRect(0, 0, 32, 64); c.fillRect(0, 0, 64, 32); }, [6, 3]) }), 0, 1.06, 0, g, false);
    for (const z of [-1, 1]) mk(boxG(3.0, 0.08, 0.4), wd, 0, 0.55, z, g);
    for (const x of [-1.2, 1.2]) { const l = mk(boxG(0.1, 1.2, 0.12), wd, x, 0.55, 0, g); l.rotation.x = 0.0; mk(boxG(0.1, 0.1, 2.3), wd, x, 0.4, 0, g); }
    const b = buildBone(0.7); b.position.set(0.5, 1.15, 0.1); g.add(b);
    mk(cylG(0.25, 0.25, 0.08, 16), stdM(0xffffff), -0.6, 1.1, 0, g);
    return { g, hx: 1.55, hz: 1.2, rotatable: true };
  },
};
const DECOR = {
  flowers: () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = pick([0xff6b9a, 0xffd54f, 0xffffff, 0xba68c8]); const st = mk(cylG(0.03, 0.03, 0.4, 4), stdM(0x2e7d32), rand(-0.5, 0.5), 0.2, rand(-0.5, 0.5), g, false); st.add(mk(sphG(0.12, 8), stdM(c), 0, 0.22, 0, null, false)); } return g; },
  puddle: () => { const m = mk(new THREE.CircleGeometry(rand(0.8, 1.5), 24), stdM(0x7fa9bd, { roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.02, 0, null, false); m.rotation.x = -Math.PI / 2; m.scale.y = rand(0.6, 1); return m; },
  puddleIce: () => { const m = mk(new THREE.CircleGeometry(rand(1, 1.8), 24), stdM(0xbfe6ff, { roughness: 0.05, metalness: 0.2 }), 0, 0.02, 0, null, false); m.rotation.x = -Math.PI / 2; return m; },
  oil: () => { const m = mk(new THREE.CircleGeometry(rand(0.7, 1.4), 20), stdM(0x2a2a36, { roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.6 }), 0, 0.02, 0, null, false); m.rotation.x = -Math.PI / 2; return m; },
  pool: () => { const g = new THREE.Group(); mk(cylG(1.4, 1.4, 0.5, 28), stdM(0x42a5f5), 0, 0.25, 0, g); mk(torG(1.4, 0.12, 28), stdM(0x90caf9), 0, 0.5, 0, g).rotation.x = Math.PI / 2; mk(cylG(1.28, 1.28, 0.05, 28), stdM(0x81d4fa, { roughness: 0.03 }), 0, 0.45, 0, g, false); const d = buildDuck(0.8); d.position.set(0.4, 0.55, 0.2); g.add(d); return g; },
  snowpile: () => { const m = mk(sphG(rand(0.6, 1.1), 14), M.snow(), 0, 0, 0, null, false); m.scale.y = 0.45; return m; },
  towel: () => { const m = mk(boxG(1.2, 0.03, 2.2), new THREE.MeshStandardMaterial({ map: canvasTex('towel' + Math.floor(rand(0, 3)), 64, 64, (c) => { const cols = pick([['#ef5350', '#fff'], ['#42a5f5', '#fff176'], ['#ab47bc', '#fff']]); for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 2]; c.fillRect(0, i * 8, 64, 8); } }) }), 0, 0.02, 0, null, false); m.rotation.y = rand(0, 3); return m; },
  starfish: () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = mk(capG(0.06, 0.3, 3, 6), stdM(0xff7043), 0, 0.04, 0, g, false); a.rotation.set(Math.PI / 2, 0, i / 5 * Math.PI * 2); a.translateY(0.18); } return g; },
  shell: () => { const m = mk(sphG(0.2, 10), stdM(0xfff3e0, { roughness: 0.3 }), 0, 0.05, 0, null, false); m.scale.set(1, 0.4, 1.2); return m; },
  bolts: () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) mk(cylG(0.08, 0.08, 0.1, 6), M.metal('bolt', '#9e9e9e'), rand(-0.6, 0.6), 0.05, rand(-0.6, 0.6), g, false); return g; },
  toys: () => { const g = new THREE.Group(); const r = dice(); if (r < 0.33) { mk(sphG(0.22, 14), new THREE.MeshStandardMaterial({ map: tennisTex().map }), 0, 0.22, 0, g); } else if (r < 0.66) { const b = buildBone(0.6); b.position.y = 0.1; b.rotation.y = rand(0, 3); g.add(b); } else { const f = mk(cylG(0.4, 0.42, 0.06, 20), stdM(pick([0xff5252, 0x40c4ff, 0xffd740]), { roughness: 0.4 }), 0, 0.04, 0, g, false); } return g; },
  leaves: () => { const g = new THREE.Group(); for (let i = 0; i < 10; i++) { const l = mk(new THREE.CircleGeometry(0.12, 5), stdM(pick([0xd35400, 0xe67e22, 0xc0392b, 0xf1c40f]), { side: THREE.DoubleSide }), rand(-0.6, 0.6), 0.03, rand(-0.6, 0.6), g, false); l.rotation.x = -Math.PI / 2; } return g; },
};

let arenaGroup = null, theme = null, themeKey = null, obstacles = [], zoneMesh = null, zoneRing = null;
var addLamp;      // set up further down
function buildArena(key, layout = null) {
  if (arenaGroup) scene.remove(arenaGroup);
  clearDecals();
  obstacles = [];
  themeKey = key; theme = THEMES[key];
  arenaGroup = new THREE.Group(); scene.add(arenaGroup);

  scene.background = new THREE.Color(theme.sky);
  scene.fog.color.set(theme.sky);
  scene.fog.near = theme.lamps ? 40 : 55; scene.fog.far = theme.lamps ? 95 : 120;
  hemi.color.set(theme.hemiSky); hemi.groundColor.set(theme.hemiGround); hemi.intensity = theme.hemiI;
  sun.color.set(theme.sun); sun.intensity = theme.sunI;
  lampLights.forEach(l => { l.intensity = theme.lamps ? 60 : 0; });

  const outer = mk(new THREE.PlaneGeometry(260, 260), stdM(theme.outer, { roughness: 1 }), 0, -0.05, 0, arenaGroup, false);
  outer.rotation.x = -Math.PI / 2;
  const ftex = floorTex(key);
  const floor = mk(new THREE.PlaneGeometry(ARENA, ARENA), new THREE.MeshStandardMaterial({ map: ftex.map, normalMap: ftex.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), roughness: key === 'snow' ? 0.7 : 0.92 }), 0, 0, 0, arenaGroup, false);
  floor.rotation.x = -Math.PI / 2;

  const wt = brickTex('wall_' + key, theme.wall[0], theme.wall[1]);
  const wm = new THREE.MeshStandardMaterial({ map: wt.map, normalMap: wt.normalMap, roughness: 0.85 });
  const capM = M.stone();
  [[0, -HALF - 0.6, ARENA + 2.4, 1.2], [0, HALF + 0.6, ARENA + 2.4, 1.2], [-HALF - 0.6, 0, 1.2, ARENA], [HALF + 0.6, 0, 1.2, ARENA]].forEach(([x, z, w, d]) => {
    mk(new THREE.BoxGeometry(w, 2.2, d), wm, x, 1.1, z, arenaGroup);
    mk(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), capM, x, 2.35, z, arenaGroup);
  });
  for (const x of [-HALF - 0.6, HALF + 0.6]) for (const z of [-HALF - 0.6, HALF + 0.6]) { if (key === 'snow') mk(slabGeo(1.8, 3.0, 1.8, 3.4), SW.stone(), x, 1.5, z, arenaGroup); else mk(boxG(1.8, 3.0, 1.8), capM, x, 1.5, z, arenaGroup); const b = buildBone(1.2, GOLD()); b.position.set(x, key === 'snow' ? 3.42 : 3.25, z); b.rotation.y = Math.PI / 4; arenaGroup.add(b); }
  if (theme.lamps) [[-21, 0], [21, 0], [0, -21], [0, 21]].forEach(([x, z]) => addLamp(x * 0.92, z * 0.92));

  const tuftCount = Math.round((theme.indoor ? 0 : key === 'night' || key === 'rooftop' ? 300 : key === 'snow' ? 350 : 1500) * AS * AS);
  const tufts = new THREE.InstancedMesh(key === 'night' ? cachedGeo('peb', () => new THREE.DodecahedronGeometry(0.09, 0)) : key === 'snow' ? cachedGeo('snpeb', () => new THREE.IcosahedronGeometry(0.09, 0)) : coneG(0.04, 0.3, 3), stdM(theme.tuft, { roughness: 1 }), tuftCount);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < tuftCount; i++) {
    d.position.set(rand(-HALF + 0.5, HALF - 0.5), 0.1, rand(-HALF + 0.5, HALF - 0.5));
    d.rotation.set(rand(-0.35, 0.35), rand(0, 6), rand(-0.35, 0.35));
    d.scale.setScalar(rand(0.6, 1.5)); if (key === 'snow' || key === 'night') d.scale.y *= 0.4;
    d.updateMatrix(); tufts.setMatrixAt(i, d.matrix);
    col.set(theme.tuft).multiplyScalar(rand(0.75, 1.15)); tufts.setColorAt(i, col);
  }
  arenaGroup.add(tufts);

  let list = layout;
  if (!list) {
    list = makeLayout(key);
  }
  layoutKey = key + list.map(([t, x, z]) => t + (+x).toFixed(1) + (+z).toFixed(1)).join();
  list.forEach(([t, x, z, r, sc]) => addObstacle(t, x, z, (r | 0) & 3, Number.isFinite(+sc) ? clamp(+sc, 0.6, 1.5) : 1));
  currentLayout = list;

  for (let i = 0; i < 30; i++) {
    const x = rand(-HALF + 2, HALF - 2), z = rand(-HALF + 2, HALF - 2);
    if (isBlocked(x, z, 0.6) || hzBandAt(key, z)) continue;
    const o = DECOR[pick(theme.decor)]();
    o.position.x = x; o.position.z = z; if (decorFits(o)) arenaGroup.add(o);
  }

  zoneMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 6, 72, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  zoneMesh.position.y = 3; zoneMesh.visible = false; arenaGroup.add(zoneMesh);
  zoneRing = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128), new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  zoneRing.rotation.x = -Math.PI / 2; zoneRing.position.y = 0.06; zoneRing.visible = false; arenaGroup.add(zoneRing);
}
let layoutKey = '';      // stands for the whole layout, so a centrepiece at 0,0 still changes from match to match
function addObstacle(type, x, z, rot) {
  const p = withDice(layoutKey + type + (+x).toFixed(2) + ',' + (+z).toFixed(2), PROPS[type]);
  let { hx, hz } = p;
  rot = rot === true ? 1 : (rot | 0) & 3;                 // quarter turns
  if (rot) { p.g.rotation.y = rot * Math.PI / 2; if (rot % 2) [hx, hz] = [hz, hx]; }
  p.g.position.set(x, 0, z);
  p.g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  arenaGroup.add(p.g);
  obstacles.push({ type, mesh: p.g, x, z, hx, hz, shifting: type === 'crate', active: true, targetY: 0 });
}

// =====================================================================
