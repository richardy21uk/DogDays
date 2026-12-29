// 20g. FIXES + MORE PROPS: hedge texture, decal flicker, hazard lanes
//      kept clear of decor, themed obstacle variety
// =====================================================================
// keep decor (pools, toys) off the lawn the mower cuts and the road the car drives
function hzBandAt(key, z) { return !!(cfg.hazards && HZ_BAND[key] && Math.abs(z) < HZ_BAND[key] * AS + 1.4); }

// hedge: built from round clumps so the leaf texture never stretches
// ---------- themed obstacles ----------
Object.assign(PROPS, {
  // park
  playslide: () => {
    const g = new THREE.Group(), red = stdM(0xe53935, { roughness: 0.4 }), steel = M.metal('play', '#90a4ae');
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.6, 0.6]) mk(cylG(0.08, 0.08, 2.4, 10), steel, 0.9 + sx, 1.2, sz, g);
    mk(boxG(1.4, 0.12, 1.4), M.plank('deck', '#a1754f'), 0.9, 2.2, 0, g); mk(coneG(1.1, 0.8, 4), stdM(0xfdd835), 0.9, 2.95, 0, g).rotation.y = Math.PI / 4;
    const slide = mk(boxG(2.6, 0.1, 0.9), red, -0.9, 1.25, 0, g); slide.rotation.z = 0.68;
    for (const sz of [-0.48, 0.48]) { const s = mk(boxG(2.6, 0.25, 0.08), red, -0.9, 1.38, sz, g); s.rotation.z = 0.68; }
    for (let i = 0; i < 5; i++) mk(cylG(0.04, 0.04, 1.3, 8), steel, 1.65, 0.35 + i * 0.4, 0, g).rotation.x = Math.PI / 2;
    return { g, hx: 1.9, hz: 0.75, rotatable: true };
  },
  // yard
  bbq: () => {
    const g = new THREE.Group(), blk = M.metal('bbq', '#263238');
    mk(sphG(0.7, 28, 0), blk, 0, 1.1, 0, g).scale.set(1.3, 0.55, 0.9);
    for (const [x, z] of [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]]) mk(cylG(0.05, 0.05, 1.0, 8), blk, x, 0.5, z, g);
    mk(boxG(1.9, 0.06, 1.1), M.metal('grate', '#9e9e9e'), 0, 1.25, 0, g, false);
    for (let i = 0; i < 4; i++) { const s = mk(capG(0.08, 0.35, 6, 12), stdM(0x8d3b2b), -0.5 + i * 0.33, 1.32, rand(-0.2, 0.2), g, false); s.rotation.z = Math.PI / 2; }
    mk(boxG(0.7, 0.06, 1.0), M.plank('bbqside', '#a1754f'), 1.25, 1.0, 0, g);
    g.userData.smoke = true;
    return { g, hx: 1.1, hz: 0.6, rotatable: true };
  },
  woodpile: () => {
    const g = new THREE.Group(), bark = M.bark(), end = stdM(0xd7b98a, { roughness: 0.9 });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) { const x = -1.25 + i * 0.5 + row * 0.25, y = 0.25 + row * 0.44; const l = mk(cylG(0.23, 0.23, 1.4, 16), bark, x, y, 0, g); l.rotation.x = Math.PI / 2; mk(cylG(0.2, 0.2, 0.02, 16), end, x, y, 0.71, g, false).rotation.x = Math.PI / 2; }
    return { g, hx: 1.6, hz: 0.75, rotatable: true };
  },
  // snow
  // beach
  surfrack: () => {
    const g = new THREE.Group(), w = M.plank('rack', '#8d6e63');
    for (const sx of [-1.1, 1.1]) mk(boxG(0.15, 1.6, 0.9), w, sx, 0.8, 0, g);
    mk(boxG(2.4, 0.12, 0.9), w, 0, 0.3, 0, g);
    for (let i = 0; i < 4; i++) { const b = mk(sphG(0.5, 24), stdM(pick([0x00acc1, 0xff7043, 0xfdd835, 0xab47bc, 0x43a047]), { roughness: 0.3 }), 0, 0.75 + i * 0.32, -0.3 + i * 0.2, g); b.scale.set(2.6, 0.12, 0.5); b.rotation.z = 0.05; }
    return { g, hx: 1.3, hz: 0.55, rotatable: true };
  },
  // junkyard
  scrapcube: () => {
    const g = new THREE.Group();
    for (let i = 0; i < 2; i++) { const c = mk(boxG(1.5, 1.5, 1.5), M.metal('scrap' + i, pick(['#7b1f1f', '#1e4f7a', '#5d6d3a']), 0.6), 0, 0.75 + i * 1.5, 0, g); c.rotation.y = rand(-0.2, 0.2); for (let k = 0; k < 6; k++) mk(boxG(rand(0.3, 0.9), 0.06, 0.06), stdM(0x9e9e9e), rand(-0.6, 0.6), 0.75 + i * 1.5 + rand(-0.6, 0.6), 0.76, g, false).rotation.z = rand(0, 3); }
    return { g, hx: 0.85, hz: 0.85 };
  },
  forklift: () => {
    const g = new THREE.Group(), y = stdM(0xfbc02d, { roughness: 0.5, metalness: 0.2 }), blk = M.metal('fork', '#37474f');
    mk(boxG(2.2, 1.0, 1.4), y, -0.2, 0.8, 0, g); mk(boxG(0.8, 0.9, 1.3), blk, -0.9, 1.45, 0, g);
    for (const sx of [-0.4, 0.4]) for (const sz of [-0.55, 0.55]) mk(cylG(0.08, 0.08, 1.6, 6), blk, sx - 0.5, 2.4, sz, g, false);
    mk(boxG(1.3, 0.08, 1.4), blk, -0.5, 3.2, 0, g, false);
    for (const sz of [-0.5, 0.5]) mk(boxG(0.12, 2.6, 0.12), blk, 1.0, 1.3, sz, g);
    for (const sz of [-0.35, 0.35]) mk(boxG(1.2, 0.06, 0.15), blk, 1.6, 0.4, sz, g);
    for (const sx of [-0.9, 0.6]) for (const sz of [-0.72, 0.72]) { const w = mk(cylG(0.35, 0.35, 0.25, 18), M.rubber(), sx, 0.35, sz, g); w.rotation.x = Math.PI / 2; }
    return { g, hx: 1.6, hz: 0.75, rotatable: true };
  },
  // vet
  waitchairs: () => {
    const g = new THREE.Group(), seat = stdM(0x26a69a, { roughness: 0.6 }), steel = M.metal('chairs', '#b0bec5');
    mk(boxG(3.4, 0.08, 0.12), steel, 0, 0.45, 0, g);
    for (let i = 0; i < 4; i++) { const x = -1.25 + i * 0.83; mk(boxG(0.75, 0.12, 0.7), seat, x, 0.6, 0, g); mk(boxG(0.75, 0.75, 0.1), seat, x, 1.0, -0.33, g); }
    for (const sx of [-1.5, 1.5]) mk(boxG(0.08, 0.45, 0.6), steel, sx, 0.22, 0, g);
    mk(boxG(0.4, 0.06, 0.3), stdM(0xfff59d), -1.25, 0.7, 0.1, g, false);
    return { g, hx: 1.7, hz: 0.45, rotatable: true };
  },
  plantpot: () => {
    const g = new THREE.Group();
    mk(cylG(0.65, 0.5, 1.0, 24), stdM(0xbf6b3f, { roughness: 0.8 }), 0, 0.5, 0, g); mk(torG(0.65, 0.07, 24), stdM(0xa85a32), 0, 1.0, 0, g).rotation.x = Math.PI / 2;
    const lf = M.leaf('monstera', '#2e7d32');
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, l = grp(g, 0, 1.0, 0, a); const st = mk(cylG(0.03, 0.03, 1.2, 6), stdM(0x33691e), 0, 0.6, 0.25, l, false); st.rotation.x = 0.45; const leaf = mk(sphG(0.42, 18), lf, 0, 1.15, 0.75, l, false); leaf.scale.set(1, 0.12, 1.3); leaf.rotation.x = 0.5; }
    return { g, hx: 0.7, hz: 0.7 };
  },
  // kitchen
  table: () => {
    const g = new THREE.Group(), w = M.plank('table', '#8d6e63');
    mk(boxG(3.0, 0.14, 1.8), w, 0, 1.3, 0, g); for (const [x, z] of [[-1.3, -0.75], [1.3, -0.75], [-1.3, 0.75], [1.3, 0.75]]) mk(cylG(0.08, 0.06, 1.25, 10), w, x, 0.63, z, g);
    mk(boxG(3.1, 0.02, 1.0), stdM(0xe53935), 0, 1.38, 0, g, false);
    for (const sx of [-0.8, 0.8]) for (const sz of [-1.25, 1.25]) { const c = grp(g, sx, 0, sz, sz > 0 ? Math.PI : 0); mk(boxG(0.7, 0.08, 0.7), w, 0, 0.75, 0, c); mk(boxG(0.7, 0.8, 0.08), w, 0, 1.15, -0.32, c); for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) mk(cylG(0.04, 0.04, 0.75, 6), w, x, 0.37, z, c); }
    mk(cylG(0.35, 0.3, 0.12, 20), stdM(0xffffff), -0.6, 1.45, 0, g, false); mk(sphG(0.18, 14), stdM(0xff7043), 0.7, 1.52, 0.1, g, false);
    return { g, hx: 1.55, hz: 1.4, rotatable: true };
  },
  bin: () => {
    const g = new THREE.Group(), m = M.metal('bin', '#9e9e9e');
    mk(cylG(0.55, 0.48, 1.4, 28), m, 0, 0.7, 0, g); const lid = mk(cylG(0.6, 0.6, 0.1, 28), m, 0, 1.45, 0, g); lid.rotation.z = 0.25;
    for (let i = 0; i < 3; i++) mk(torG(0.53, 0.025, 28), stdM(0x757575), 0, 0.3 + i * 0.45, 0, g, false).rotation.x = Math.PI / 2;
    mk(boxG(0.4, 0.05, 0.3), stdM(0xfdd835), 0.6, 0.05, 0.3, g, false);
    return { g, hx: 0.6, hz: 0.6 };
  },
  // show
  weave: () => {
    const g = new THREE.Group(), base = M.metal('weave', '#eeeeee');
    mk(boxG(4.0, 0.12, 0.35), base, 0, 0.06, 0, g);
    for (let i = 0; i < 7; i++) { mk(cylG(0.06, 0.06, 1.8, 10), base, -1.8 + i * 0.6, 0.95, 0, g); for (let k = 0; k < 4; k++) mk(cylG(0.065, 0.065, 0.2, 10), stdM(i % 2 ? 0x1e88e5 : 0xe53935), -1.8 + i * 0.6, 0.35 + k * 0.45, 0, g, false); }
    return { g, hx: 2.0, hz: 0.25, rotatable: true };
  },
  agtunnel: () => {
    const g = new THREE.Group(), fab = stdM(0x7e57c2, { roughness: 0.8, side: THREE.DoubleSide });
    const t = mk(cachedGeo('agtun', () => { const q = new THREE.CylinderGeometry(0.85, 0.85, 3.6, 36, 36, true), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 1.8) / 0.6 % 1, k = 1 - 0.055 * Math.sin(Math.min(1, u) * Math.PI); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); return q; }), fab, 0, 0.87, 0, g); t.rotation.z = Math.PI / 2;      // the cloth sags in between the hoops
    for (let i = 0; i < 7; i++) { const r = mk(torG(0.87, 0.04, 32), stdM(0xffd54f), -1.8 + i * 0.6, 0.87, 0, g); r.rotation.y = Math.PI / 2; }
    for (const sx of [-1.2, 1.2]) for (const s of [-1, 1]) { const b = mk(sphG(0.3, 14), stdM(0x424a55, { roughness: 0.95 }), sx, 0.2, s * 0.78, g); b.scale.set(0.7, 0.62, 0.62); const p = pB(g, stdM(0xffd54f), 0.16, 0.03, 0.3, sx, 0.36, s * 0.84); p.rotation.x = s * 1.1; }      // sandbags either side, not through the floor
    return { g, hx: 1.8, hz: 0.85, rotatable: true };
  },
  // rooftop
  chimney: () => {
    const g = new THREE.Group(), br = texMat('brickC', brickTex('brickC', '#8d4b3a', '#6e3a2c', '#c9b8a6', 32, 16, [1, 1]), { m: { roughness: 0.9 } });
    mk(boxG(1.4, 2.6, 1.4), br, 0, 1.3, 0, g); mk(boxG(1.6, 0.2, 1.6), M.stone(), 0, 2.7, 0, g);
    for (const sx of [-0.35, 0.35]) mk(cylG(0.18, 0.2, 0.6, 14), stdM(0xbf6b3f), sx, 3.1, 0, g);
    g.userData.smoke = true;
    return { g, hx: 0.75, hz: 0.75 };
  },
  solar: () => {
    const g = new THREE.Group(), pan = new THREE.MeshStandardMaterial({ color: 0x1a237e, metalness: 0.6, roughness: 0.2 }), fr = M.metal('solar', '#b0bec5');
    for (let i = 0; i < 2; i++) {
      const x = -0.8 + i * 1.6, panel = grp(g, x, 1.05, 0); panel.rotation.x = -0.75;
      mk(boxG(1.5, 0.08, 1.3), pan, 0, 0, 0, panel); mk(boxG(1.56, 0.1, 0.06), fr, 0, 0, 0.66, panel, false); mk(boxG(1.56, 0.1, 0.06), fr, 0, 0, -0.66, panel, false);
      for (let k = 1; k < 4; k++) mk(boxG(0.02, 0.09, 1.3), stdM(0x9fa8da), -0.75 + k * 0.375, 0, 0, panel, false);
      mk(boxG(0.08, 1.4, 0.08), fr, x, 0.7, 0.45, g); mk(boxG(0.08, 0.56, 0.08), fr, x, 0.28, -0.45, g);   // legs end under the tilted panel
    }
    return { g, hx: 1.6, hz: 0.6, rotatable: true };
  },
  dish: () => {
    const g = new THREE.Group();
    mk(cylG(0.5, 0.6, 0.4, 20), M.metal('dishb', '#78909c'), 0, 0.2, 0, g); mk(cylG(0.08, 0.08, 1.4, 10), M.metal('dishp', '#90a4ae'), 0, 1.0, 0, g);
    const d = mk(new THREE.SphereGeometry(1.1, 32, 12, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xeceff1, side: THREE.DoubleSide, roughness: 0.4 }), 0, 2.2, 0.3, g); d.rotation.x = -1.9;
    mk(cylG(0.03, 0.03, 0.9, 6), DARK(), 0, 2.2, 0.75, g, false).rotation.x = 1.2; mk(sphG(0.1, 10), DARK(), 0, 2.45, 1.15, g, false);
    return { g, hx: 0.7, hz: 0.7 };
  },
});
THEMES.park.cover.push('fountain', 'playslide', 'statue');
THEMES.yard.cover.push('bbq', 'woodpile');
THEMES.snow.cover.push('sled', 'snowfort', 'xmastree');
THEMES.beach.cover.push('surfrack', 'tikihut');
THEMES.night.cover.push('scrapcube', 'forklift');
THEMES.vet.cover.push('waitchairs', 'plantpot');
THEMES.kitchen.cover.push('table', 'bin');
THEMES.show.cover.push('weave', 'agtunnel', 'trophycase');
// keep each arena's cover believable for the place
{ const drop = { vet: ['pillar', 'barrel', 'crate'], kitchen: ['crate', 'barrel'], show: ['pillar', 'crate'], night: ['pillar'] };
  for (const [k, bad] of Object.entries(drop)) THEMES[k].cover = THEMES[k].cover.filter(t => !bad.includes(t));
  THEMES.vet.cover.push('cabinet', 'plantpot'); THEMES.show.cover.push('trophycase'); THEMES.kitchen.cover.push('counter'); }
THEMES.rooftop.cover.push('chimney', 'solar', 'dish');
THEMES.park.center = ['fountain', 'statue', ...(THEMES.park.center || [])];
Object.assign(COVER_HP, { woodpile: 120, sled: 70, snowfort: 110, surfrack: 80, waitchairs: 90, plantpot: 60, table: 110, bin: 60, weave: 50, trophycase: 100, solar: 90, bbq: 90 });
// little smoke puffs from barbecues and chimneys
{
  const baseBuild5 = buildArena;
  buildArena = function (key, layout = null) {
    const r = baseBuild5(key, layout);
    const smokers = []; for (const o of obstacles) if (o.mesh.userData.smoke) smokers.push(o);
    // about three puffs a second whatever the frame rate, out of the top, and none at all while the thing itself is hidden
    let last = 0; const box = new THREE.Box3();
    backdropAnim.push(t => { const h = clamp((t - last) / 16.67, 0, 4); last = t; for (const o of smokers) {
      if (!o.mesh.visible) { if (o.puffs) { for (const f of fxSprites) if (f.src === o) { f.op = 0; f.t = f.life; } o.puffs = false; } continue; }
      if (o.dead || dice() >= 0.05 * h) continue; if (!o.top) o.top = Math.min(box.setFromObject(o.mesh).max.y, 4.5);
      o.puffs = true; addSprite({ src: o, x: o.x + rand(-0.2, 0.2), y: o.type === 'chimney' ? o.top + 0.1 : 1.6, z: o.z + rand(-0.2, 0.2), vx: 0.005, vy: 0.025, vz: 0.003, color: 0xb0b0b0, size: 0.7, grow: 0.025, life: 90, opacity: 0.45 }); } });
    return r;
  };
}

// =====================================================================
