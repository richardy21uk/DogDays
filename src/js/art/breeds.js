// 20j. BREED PROPORTIONS, JOINTED LIMBS, WARDROBE REFIT, WEAPON FX,
//      TEXTURE DETAIL
// =====================================================================
// ---------- breed shapes and sizes ----------
// leg = leg length, scale = overall size, torso = [width, height, length], head = head size
const BODY = {
  Corgi:     { leg: 0.42, scale: 0.92, torso: [1.06, 0.95, 1.3], head: 1.0 },
  Shiba:     { leg: 0.72, scale: 0.98, torso: [0.96, 1.0, 1.05], head: 0.97 },
  Pug:       { leg: 0.44, scale: 0.86, torso: [1.16, 0.92, 1.0], head: 1.12 },
  Golden:    { leg: 0.95, scale: 1.12, torso: [1.08, 1.05, 1.15], head: 1.0 },
  Dachshund: { leg: 0.32, scale: 0.9, torso: [0.92, 0.9, 1.65], head: 0.95 },
  Husky:     { leg: 0.9, scale: 1.12, torso: [1.1, 1.05, 1.1], head: 1.0 },
  Bulldog:   { leg: 0.4, scale: 0.98, torso: [1.3, 0.9, 1.05], head: 1.12 },
  Poodle:    { leg: 1.05, scale: 1.02, torso: [0.86, 1.05, 0.95], head: 0.92 },
};
DOGS.forEach(d => { const b = BODY[d.name]; if (b) { d.leg = b.leg; d.scale = b.scale; } });
{
  const baseBD = buildDog;
  buildDog = function (cfg, collar) {
    const d = baseBD(cfg, collar), P = d.parts, b = BODY[cfg.name];
    if (!b) return d;
    const [sx, sy, sz] = b.torso;
    P.torso.scale.set(sx, sy, sz); P.torso.position.z = 0;
    if (!P.neck) { P.neck = mk(sphG(0.36, 32), d.mats[0], 0, 1.02, 0.02, P.torso); P.neck.scale.set(1, 0.75, 0.95); }
    P.head.scale.setScalar(b.head);
    P.tail.position.z = -0.46 * sz;
    P.neckCos.position.y = d.hipY + 1.06 * sy; P.neckCos.scale.set(sx, 1, sz);
    d.holdZ = Math.max(0.52, 0.62 * sz);
    d.headY = 1.74 + (sy - 1) * 1.0 + (b.head - 1) * 0.3;
    P.arms.forEach((a, i) => { a.position.x = (i ? 1 : -1) * 0.58 * Math.max(1, sx * 0.98); });
    return d;
  };
}

// ---------- knees and elbows move with the walk ----------
{
  const baseAnim2 = animateDog;
  animateDog = function (p, dt) {
    baseAnim2(p, dt);
    const m = p.model; if (!m) return;
    const mv = Math.min(1, p.speedAmt || 0), ph = p.walk * 1.6;
    m.parts.legs.forEach((l, i) => {
      const k = l.userData.knee; if (!k) return;
      const s = Math.sin(ph + (i ? Math.PI : 0) + Math.PI / 2);
      k.rotation.x = p.lowT > 0 ? 0.2 : Math.max(0, s) * 1.0 * mv + 0.08;
    });
    m.parts.arms.forEach((a, i) => { const e = a.userData.elbow; if (e && !a.userData.ik) e.rotation.x = -0.28 - Math.max(0, Math.sin(ph + (i ? 0 : Math.PI))) * 0.25 * mv; });
    if (m.holdZ) m.parts.holder.position.z += m.holdZ - 0.5;
    { const w = m.parts.holder.children[0]; if (w && (w.userData.barker || w.userData.anim)) (w.userData.barker || w.userData.anim).pose(p.recoil || 0); }
    if (m.headY) m.parts.head.position.y += m.headY - 1.72;
  };
}

// ---------- obstacle size sanity ----------
const PROP_SCALE = { car: 1.35, tires: 1.1, dumpster: 1.2, fridge: 1.25, counter: 1.1, stove: 1.1, palm: 1.25, tree: 1.25, pine: 1.25, xmastree: 1.15, tikihut: 1.15, forklift: 1.25, fountain: 1.1,  bench: 0.95, hydrant: 1.05, cooler: 0.95, bin: 1.1, plantpot: 0.95, snowman: 1.1, tank: 1.1, acunit: 1.0 };
{
  const baseAdd2 = addObstacle;
  addObstacle = function (type, x, z, rot, sc = 1) {
    baseAdd2(type, x, z, rot);
    const o = obstacles[obstacles.length - 1], k = (PROP_SCALE[type] || 1) * (sc || 1);
    if (o && k !== 1) { o.mesh.scale.setScalar(k); o.hx *= k; o.hz *= k; }
    if (o) o.sc = sc || 1;
  };
}

// ---------- wardrobe: refit every item to each breed's head, plus new items ----------
const HAT_FIT = {
  Corgi: { y: 0.5, s: 0.82 }, Shiba: { y: 0.5, s: 0.84 }, Pug: { y: 0.5, s: 1.0 }, Golden: { y: 0.6, s: 1.0 },
  Dachshund: { y: 0.52, s: 0.95 }, Husky: { y: 0.5, s: 0.86 }, Bulldog: { y: 0.5, s: 1.04 }, Poodle: { y: 0.86, s: 0.9 },
};
COS.hat.push(
  { id: 'chef', name: 'Chef hat', need: ['matches', 10] }, { id: 'viking', name: 'Viking helmet', need: ['kills', 150] },
  { id: 'flowers', name: 'Flower crown' }, { id: 'bow', name: 'Big bow' }, { id: 'headphones', name: 'Headphones', need: ['matches', 8] },
  { id: 'santa', name: 'Santa hat', need: ['wins', 5] }, { id: 'cap', name: 'Baseball cap' }, { id: 'wizard', name: 'Wizard hat', need: ['wins', 20] },
);
COS.glasses.push({ id: 'heart', name: 'Heart glasses' }, { id: 'goggles', name: 'Ski goggles', need: ['matches', 15] }, { id: 'threed', name: '3D glasses', need: ['kills', 75] });
COS.band.push({ id: 'bowtie', name: 'Bow tie' }, { id: 'scarf', name: 'Scarf', need: ['matches', 6] }, { id: 'spiked', name: 'Spiked collar', need: ['kills', 40] }, { id: 'bell', name: 'Bell collar' }, { id: 'cape', name: 'Superhero cape', need: ['wins', 8] });
COS.band.push({ id: 'rosette', name: 'Champion rosette', need: ['shows', 1], only: true });      // can't be bought
COS.band.push({ id: 'tag1', name: 'Bronze tag', need: ['dogTop', 3], only: true }, { id: 'tag2', name: 'Silver tag', need: ['dogTop', 6], only: true }, { id: 'tag3', name: 'Gold tag', need: ['dogTop', 10], only: true }, { id: 'medal', name: 'Daily medal', need: ['runs', 5], only: true });
COS.hat.push({ id: 'laurel', name: 'Laurel wreath', need: ['dogs5', 4], only: true });
applyCosmetics = function (m, cos) {
  if (!m || !cos) return;
  const P = m.parts, head = P.head, n = P.neckCos;
  // hats ride on the crown of the skull, glasses sit on the eyes, neckwear sits on the collar
  if (!P.hat) { P.hat = new THREE.Group(); head.add(P.hat); P.face = new THREE.Group(); head.add(P.face); }
  for (const gp of [P.cos, P.hat, P.face, n]) while (gp.children.length) gp.remove(gp.children[0]);
  P.cos.userData.prop = null;
  const breed = (m.breed) || '', fit = HAT_FIT[breed] || { y: 0.52, s: 0.95 };
  P.hat.position.set(0, fit.y, -0.02); P.hat.scale.setScalar(fit.s); P.hat.rotation.x = -0.12;
  P.face.position.set(0, 0.02, 0);
  const h = P.hat, f = P.face, hat = m.meshDog ? null : cos.hat, gl = cos.glasses, bd = m.meshDog ? null : cos.band;   // the current dogs get tailored hats and neckwear further down
  const half = (r, col, segs = 32) => mk(new THREE.SphereGeometry(r, segs, 16, 0, Math.PI * 2, 0, Math.PI / 2), col, 0, 0, 0, h, false);
  if (hat === 'party') { const tex = canvasTex('partyhat2', 128, 128, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ff4081' : '#ffeb3b'; c.fillRect(i * 8, 0, 8, 128); } for (let i = 0; i < 30; i++) { c.fillStyle = pick(['#29b6f6', '#66bb6a', '#fff']); c.beginPath(); c.arc(rand(0, 128), rand(0, 128), 3, 0, 7); c.fill(); } }); const c = mk(coneG(0.26, 0.62, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 0.06, 0.3, 0, h, false); c.rotation.z = -0.18; mk(sphG(0.08, 16), stdM(0xffffff), 0.12, 0.63, 0, h, false); mk(torG(0.26, 0.035, 32), stdM(0x29b6f6), 0.0, 0.02, 0, h, false).rotation.x = Math.PI / 2; }
  else if (hat === 'beanie') { const b = half(0.5, stdM(0x1e88e5, { roughness: 0.95 })); b.scale.set(1.02, 0.85, 1.02); b.position.y = -0.05; mk(torG(0.49, 0.08, 40), stdM(0x1565c0, { roughness: 0.95 }), 0, -0.02, 0, h, false).rotation.x = Math.PI / 2; mk(sphG(0.12, 16), stdM(0xffffff, { roughness: 1 }), 0, 0.42, 0, h, false); }
  else if (hat === 'cowboy') { const br = mk(cylG(0.72, 0.72, 0.05, 40), stdM(0x8d5524, { roughness: 0.8 }), 0, 0.02, 0, h, false); br.scale.z = 0.85; const top = mk(cylG(0.3, 0.36, 0.38, 32), stdM(0x8d5524, { roughness: 0.8 }), 0, 0.22, 0, h, false); mk(boxG(0.2, 0.06, 0.62), stdM(0x6d4320), 0, 0.42, 0, h, false); mk(torG(0.355, 0.035, 32), stdM(0x3e2723), 0, 0.08, 0, h, false).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const r = mk(torG(0.2, 0.05, 16, ), stdM(0x8d5524), s * 0.6, 0.12, 0, h, false); r.rotation.y = Math.PI / 2; r.scale.set(1, 0.6, 0.5); } }
  else if (hat === 'tophat') { const br = mk(cylG(0.46, 0.46, 0.04, 40), DARK(), 0, 0.13, 0, h, false); br.scale.y = 1; mk(cylG(0.3, 0.32, 0.66, 32), DARK(), 0, 0.42, 0, h, false); mk(cylG(0.325, 0.325, 0.09, 32), stdM(0xd32f2f), 0, 0.2, 0, h, false); mk(cylG(0.32, 0.32, 0.14, 32), DARK(), 0, 0.06, 0, h, false); }
  else if (hat === 'propeller') { const cap = half(0.46, stdM(0xffeb3b)); cap.scale.y = 0.75; for (let i = 0; i < 4; i++) { const seg = mk(new THREE.SphereGeometry(0.465, 8, 8, i * Math.PI / 2, Math.PI / 4, 0, Math.PI / 2), stdM(pick([0xe53935, 0x1e88e5])), 0, 0, 0, h, false); seg.scale.y = 0.75; } const prop = new THREE.Group(); prop.position.y = 0.42; h.add(prop); mk(cylG(0.025, 0.025, 0.14, 8), DARK(), 0, -0.05, 0, prop, false); for (const s of [-1, 1]) { const bl = mk(boxG(0.42, 0.02, 0.1), stdM(s > 0 ? 0xe53935 : 0x1e88e5), s * 0.22, 0.03, 0, prop, false); bl.rotation.x = s * 0.25; } P.cos.userData.prop = prop; }
  else if (hat === 'crown') { mk(cylG(0.32, 0.34, 0.22, 10, true), GOLD(), 0, 0.1, 0, h, false); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mk(coneG(0.07, 0.2, 8), GOLD(), Math.cos(a) * 0.32, 0.3, Math.sin(a) * 0.32, h, false); mk(sphG(0.05, 10), stdM(pick([0xe91e63, 0x1e88e5, 0x43a047]), { roughness: 0.1 }), Math.cos(a) * 0.335, 0.12, Math.sin(a) * 0.335, h, false); } }
  else if (hat === 'halo') { const hl = mk(torG(0.32, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffc107, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.2 }), 0, 0.3, 0, h, false); hl.rotation.x = Math.PI / 2; }
  else if (hat === 'chef') { mk(cylG(0.34, 0.32, 0.3, 32), stdM(0xffffff, { roughness: 0.9 }), 0, 0.15, 0, h, false); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mk(sphG(0.2, 16), stdM(0xffffff, { roughness: 0.9 }), Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, h, false); } mk(sphG(0.24, 16), stdM(0xffffff, { roughness: 0.9 }), 0, 0.48, 0, h, false); }
  else if (hat === 'viking') { const v = half(0.48, M.metal('viking', '#9e9e9e')); v.scale.y = 0.8; v.position.y = -0.04; mk(torG(0.47, 0.05, 40), stdM(0x6d4c41), 0, -0.02, 0, h, false).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const horn = mk(coneG(0.09, 0.5, 16), stdM(0xfff3e0, { roughness: 0.4 }), s * 0.5, 0.22, 0, h, false); horn.rotation.z = -s * 0.9; } }
  else if (hat === 'flowers') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, x = Math.cos(a) * 0.38, z = Math.sin(a) * 0.38; mk(sphG(0.07, 10), stdM(0x43a047), x, 0.02, z, h, false); for (let k = 0; k < 5; k++) { const b = k / 5 * 6.28; mk(sphG(0.045, 8), stdM(pick([0xff80ab, 0xffffff, 0xffeb3b, 0xba68c8])), x + Math.cos(b) * 0.06, 0.06, z + Math.sin(b) * 0.06, h, false); } mk(sphG(0.035, 8), stdM(0xffc107), x, 0.08, z, h, false); } }
  else if (hat === 'bow') { const red = stdM(0xff4081, { roughness: 0.5 }); mk(sphG(0.09, 14), red, 0.2, 0.24, 0.12, h, false); for (const s of [-1, 1]) { const l = mk(sphG(0.16, 18), red, 0.2 + s * 0.17, 0.24, 0.12, h, false); l.scale.set(1.2, 0.8, 0.45); } }
  else if (hat === 'headphones') { const band = mk(new THREE.TorusGeometry(0.52, 0.045, 12, 40, Math.PI), DARK(), 0, -0.2, 0, h, false); band.rotation.z = 0; for (const s of [-1, 1]) { const cup = mk(cylG(0.17, 0.17, 0.12, 24), stdM(0x29b6f6), s * 0.53, -0.25, 0, h, false); cup.rotation.z = Math.PI / 2; mk(cylG(0.13, 0.13, 0.13, 24), DARK(), s * 0.56, -0.25, 0, h, false).rotation.z = Math.PI / 2; } }
  else if (hat === 'santa') { const c = mk(coneG(0.36, 0.7, 32), stdM(0xd32f2f, { roughness: 0.9 }), 0.08, 0.32, -0.02, h, false); c.rotation.z = -0.5; mk(torG(0.37, 0.08, 40), stdM(0xffffff, { roughness: 1 }), 0, 0.0, 0, h, false).rotation.x = Math.PI / 2; mk(sphG(0.1, 16), stdM(0xffffff, { roughness: 1 }), 0.4, 0.5, -0.02, h, false); }
  else if (hat === 'cap') { const cp = half(0.47, stdM(0x1e88e5)); cp.scale.y = 0.7; cp.position.y = -0.04; const peak = mk(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 32, 1, false, -Math.PI / 2, Math.PI), stdM(0x1565c0), 0, -0.02, 0.32, h, false); peak.scale.z = 1.4; mk(sphG(0.05, 10), stdM(0xffffff), 0, 0.3, 0, h, false); }
  else if (hat === 'wizard') { const tex = canvasTex('wizhat', 128, 128, c => { c.fillStyle = '#4527a0'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 14; i++) { c.fillStyle = '#ffd54f'; c.font = `${rand(10, 18)}px serif`; c.fillText('★', rand(0, 120), rand(10, 128)); } }); const c = mk(coneG(0.36, 0.95, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), 0.06, 0.45, 0, h, false); c.rotation.z = -0.22; const br = mk(cylG(0.62, 0.62, 0.04, 40), stdM(0x4527a0), 0, 0.0, 0, h, false); }
  if (gl && gl !== 'none') {
    const ex = 0.23, ey = 0.02, ez = 0.58;
    const lens = (col, r = 0.15, mat) => { for (const s of [-1, 1]) { const l = mk(cylG(r, r, 0.03, 32), mat || stdM(col, { roughness: 0.05, metalness: 0.4 }), s * ex, ey, ez, f, false); l.rotation.x = Math.PI / 2; l.rotation.z = 0; l.rotation.y = s * 0.3; } };
    const bridge = (col) => mk(boxG(0.16, 0.03, 0.03), stdM(col), 0, ey + 0.04, ez + 0.03, f, false);
    const arms = col => { for (const s of [-1, 1]) mk(cachedGeo('specarm' + s, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.37, 0.05, 0.57], [0.5, 0.06, 0.47], [0.63, 0.07, 0.3], [0.7, 0.05, 0.06], [0.7, -0.02, -0.08]].map(v => new THREE.Vector3(v[0] * s, v[1], v[2]))), 24, 0.018, 6)), stdM(col, { roughness: 0.5 }), 0, 0, 0, f, false); };
    if (gl === 'shades') { lens(0x111111); bridge(0x222222); arms(0x222222); }
    else if (gl === 'monocle') { const r = mk(torG(0.165, 0.02, 30), GOLD(), ex, ey, ez + 0.015, f, false); r.rotation.y = 0.32; const gls = mk(cachedGeo('monoglass', () => new THREE.CircleGeometry(0.16, 28)), stdM(0xdff4ff, { transparent: true, opacity: 0.16, roughness: 0.05 }), ex, ey, ez + 0.02, f, false); gls.rotation.y = 0.32;
      mk(cachedGeo('monochain', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.39, -0.03, 0.52], [0.45, -0.16, 0.47], [0.49, -0.3, 0.36], [0.47, -0.42, 0.2], [0.4, -0.5, 0.05]].map(v => new THREE.Vector3(...v))), 24, 0.008, 5)), GOLD(), 0, 0, 0, f, false); }
    else if (gl === 'nerd') { for (const s of [-1, 1]) { const r = mk(torG(0.15, 0.025, 24), DARK(), s * ex, ey, ez, f, false); r.rotation.y = s * 0.3; } bridge(0x111111); arms(0x111111); }
    else if (gl === 'stars') {
      // star-shaped frames with see-through tinted lenses, so the eyes still show
      const star = (ro, ri) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return sh; };
      const outer = star(0.2, 0.09), hole = star(0.165, 0.072); outer.holes.push(hole);
      const frameG = new THREE.ExtrudeGeometry(outer, { depth: 0.025, bevelEnabled: false }), lensG = new THREE.ShapeGeometry(star(0.17, 0.075));
      const frameM = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0xff8f00, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.35 });
      const lensM = new THREE.MeshPhysicalMaterial({ color: 0xff80ab, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false });
      for (const s of [-1, 1]) { mk(frameG, frameM, s * ex, ey, ez + 0.035, f, false); mk(lensG, lensM, s * ex, ey, ez + 0.045, f, false); }
      mk(boxG(Math.max(0.05, ex * 2 - 0.34), 0.025, 0.025), frameM, 0, ey + 0.03, ez + 0.05, f, false);
    }
    else if (gl === 'heart') { const hs = new THREE.Shape(); hs.moveTo(0, -0.12); hs.bezierCurveTo(-0.2, 0.02, -0.12, 0.16, 0, 0.06); hs.bezierCurveTo(0.12, 0.16, 0.2, 0.02, 0, -0.12); for (const s of [-1, 1]) { const hm = mk(new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: false }), stdM(0xff1744, { roughness: 0.2 }), s * ex, ey, ez, f, false); hm.rotation.y = s * 0.3; } bridge(0xff4081); arms(0xff4081); }
    else if (gl === 'goggles') { const strap = mk(new THREE.TorusGeometry(0.58, 0.04, 10, 48), stdM(0xff7043), 0, ey, 0, f, false); strap.rotation.x = Math.PI / 2; strap.name = 'strap'; const fr = mk(boxG(0.66, 0.24, 0.1), stdM(0x37474f), 0, ey, ez, f, false); mk(boxG(0.6, 0.18, 0.04), new THREE.MeshStandardMaterial({ color: 0xff9100, metalness: 0.9, roughness: 0.05 }), 0, ey, ez + 0.05, f, false); }
    else if (gl === 'threed') { const fr = cachedGeo('spec3d', () => { const sh = new THREE.Shape(); sh.moveTo(-0.44, -0.12); sh.lineTo(-0.09, -0.14); sh.lineTo(0, -0.05); sh.lineTo(0.09, -0.14); sh.lineTo(0.44, -0.12); sh.lineTo(0.44, 0.17); sh.lineTo(-0.44, 0.17); for (const s of [-1, 1]) { const h = new THREE.Path(); h.moveTo(s * 0.23 - 0.145, -0.075); h.lineTo(s * 0.23 + 0.145, -0.075); h.lineTo(s * 0.23 + 0.145, 0.12); h.lineTo(s * 0.23 - 0.145, 0.12); sh.holes.push(h); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false, curveSegments: 4 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - 0.42 * x * x); } g.computeVertexNormals(); return g; });
      mk(fr, stdM(0xffffff, { roughness: 0.7 }), 0, 0, ez + 0.045, f, false); for (const s of [-1, 1]) { const l = mk(boxG(0.3, 0.2, 0.008), stdM(s < 0 ? 0xff2a3d : 0x18c8f5, { transparent: true, opacity: 0.62, roughness: 0.08 }), s * 0.23, 0.022, ez + 0.034, f, false); l.rotation.y = s * 0.19; } arms(0xffffff); }
  }
  if (bd && bd !== 'none') {
    const neckR = 0.41;
    if (['red', 'blue', 'camo', 'gold'].includes(bd)) {
      const col = { red: 0xe53935, blue: 0x1e88e5, camo: 0x556b2f, gold: 0xffc93c }[bd], mat = bd === 'gold' ? GOLD() : stdM(col, { roughness: 0.9 });
      mk(torG(neckR + 0.02, 0.06, 40), mat, 0, 0, 0, n, false).rotation.x = Math.PI / 2;
      const tri = mk(coneG(0.34, 0.5, 3), mat, 0, -0.2, neckR + 0.16, n, false); tri.rotation.set(Math.PI - 0.35, 0, 0); tri.scale.z = 0.35;
      mk(sphG(0.06, 10), mat, 0, 0, neckR + 0.04, n, false);
      if (bd === 'camo') for (let i = 0; i < 5; i++) mk(sphG(0.05, 8), stdM(0x3b2f1e), rand(-0.12, 0.12), rand(-0.3, -0.05), neckR + 0.02, n, false);
    } else if (bd === 'rainbow') [0xff1744, 0xff9100, 0xffea00, 0x00e676, 0x2979ff, 0xd500f9].forEach((c, i) => mk(torG(neckR + 0.03, 0.025, 40), stdM(c), 0, 0.06 - i * 0.04, 0, n, false).rotation.x = Math.PI / 2);
    else if (bd === 'bowtie') { const bt = stdM(0xd32f2f, { roughness: 0.4 }); mk(sphG(0.06, 12), bt, 0, 0, neckR + 0.05, n, false); for (const s of [-1, 1]) { const w = mk(coneG(0.12, 0.2, 4), bt, s * 0.12, 0, neckR + 0.04, n, false); w.rotation.z = s * Math.PI / 2; w.scale.z = 0.5; } }
    else if (bd === 'scarf') { const sc = stdM(0x26a69a, { roughness: 0.95 }); mk(torG(neckR + 0.05, 0.1, 40), sc, 0, 0, 0, n, false).rotation.x = Math.PI / 2; for (let i = 0; i < 2; i++) { const t = mk(boxG(0.16, 0.5, 0.06), sc, 0.15 + i * 0.08, -0.25, neckR + 0.06, n, false); t.rotation.z = 0.15 + i * 0.1; } }
    else if (bd === 'spiked') { mk(torG(neckR + 0.03, 0.06, 40), DARK(), 0, 0, 0, n, false).rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, sp = mk(coneG(0.04, 0.14, 8), M.metal('spike', '#cfd8dc'), Math.cos(a) * (neckR + 0.1), 0, Math.sin(a) * (neckR + 0.1), n, false); sp.rotation.set(0, 0, 0); sp.lookAt(Math.cos(a) * 5, 0, Math.sin(a) * 5); sp.rotateX(Math.PI / 2); } }
    else if (bd === 'bell') { mk(torG(neckR + 0.02, 0.05, 40), stdM(0xe53935), 0, 0, 0, n, false).rotation.x = Math.PI / 2; mk(sphG(0.11, 20), GOLD(), 0, -0.1, neckR + 0.08, n, false); mk(cylG(0.02, 0.02, 0.03, 8), DARK(), 0, -0.18, neckR + 0.15, n, false); }
    else if (bd === 'cape') {       // hangs clear of the back and stops above the tail
      const len = m.meshDog && m.parts.tail && m.parts.arms ? clamp(m.parts.arms[0].position.y + 0.1 - m.parts.tail.position.y - 0.24, 0.42, 0.9) : 1.1;
      const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, len, 10, 10), stdM(0xd32f2f, { side: THREE.DoubleSide, roughness: 0.7 })), pp = cp.geometry.attributes.position;
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), t = Math.max(0, 0.5 - pp.getY(i) / len); pp.setX(i, x * (0.72 + 0.34 * t)); pp.setZ(i, 0.4 * x * x * (1 - t * 0.5) - 0.3 * Math.sqrt(t) - 0.04 * Math.cos(x * 11) * t); pp.setY(i, -t * len + 0.05 * Math.cos(x * 11) * t); }
      cp.geometry.computeVertexNormals(); cp.position.set(0, 0, -neckR - 0.06); n.add(cp); cp.userData.mergedGeo = true; mk(torG(neckR + 0.02, 0.04, 40), GOLD(), 0, 0, 0, n, false).rotation.x = Math.PI / 2; }
  }
};
{
  // tag each model with its breed so the wardrobe can fit it
  const baseBD2 = buildDog;
  buildDog = function (cfg, collar) { const d = baseBD2(cfg, collar); d.breed = cfg.name; return d; };
}

// wardrobe: close-up of your own dog beside the panel, turning slowly so you can see the fit
function wardrobeOv() {
  const w = $('wardrobe'), open = !!w && !w.classList.contains('hidden');
  document.body.classList.toggle('wardrobeOpen', open && state === 'menu');
  if (!open) { if (wardrobeOv.hid) { wardrobeOv.hid.forEach(o => { if (o.mesh) o.mesh.visible = true; }); wardrobeOv.hid = null; } return null; }
  const p = prevDog();
  if (!p || !p.model) return null;
  const show = !!posePrev.id, now = performance.now(), pr = w.querySelector('.panel').getBoundingClientRect(), W = innerWidth, small = pr.left < W * 0.22; if (show !== wardrobeOv.s) { wardrobeOv.s = show; wardrobeOv.at = now; } document.body.classList.toggle('posePeek', show && small && now - wardrobeOv.at < 1e9);
  const free = small ? 1 : pr.left / W, hw = Math.tan(camera.fov * Math.PI / 360) * W / innerHeight, roam = show && posePrev.pod && ['zoomies', 'moonwalk', 'nap'].includes(posePrev.pod.dogs[0].poseId), want = clamp(Math.max(show ? small ? 11 : 8.2 : 5.2, (show ? roam ? 3.3 : 2.5 : 1.45) / (free * hw)), 5, 14); wardrobeOv.d = wardrobeOv.d ? wardrobeOv.d + (want - wardrobeOv.d) * 0.12 : want; wardrobeOv.w = (wardrobeOv.w ?? 1) + ((show ? 0 : 1) - (wardrobeOv.w ?? 1)) * 0.08;
  const d = wardrobeOv.d, a = Math.atan2(-p.x, -p.z) + Math.sin(now * 0.0005) * 0.6 * wardrobeOv.w, side = d * hw * (1 - free), rx = Math.cos(a), rz = -Math.sin(a), cx = p.x + Math.sin(a) * d + rx * side, cz = p.z + Math.cos(a) * d + rz * side;
  // nothing in the arena gets to stand between the camera and your dog
  for (const o of obstacles) if (o.mesh && o.mesh.visible) { const ux = Math.sin(a), uz = Math.cos(a), qx = o.x - p.x, qz = o.z - p.z, f = qx * ux + qz * uz, off = Math.abs(qx * uz - qz * ux); if (f > 0.5 && f < d + 3 && off < 4.5) { o.mesh.visible = false; (wardrobeOv.hid = wardrobeOv.hid || []).push(o); } }
  const dn = show && small ? d * Math.tan(camera.fov * Math.PI / 360) * 0.46 : 0; return [[cx, Math.max(0.5, (show ? 3.3 : 2.9) - dn), cz], [p.x + rx * side, (show ? 2.35 : 2.1) - dn, p.z + rz * side]];
}

// =====================================================================
