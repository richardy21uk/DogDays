
// =====================================================================
// BARK BLASTER: every dog's starting weapon. A loudhailer that belongs to a dog: pricked ears, a leather collar with
// a bone tag, and a lead for a wrist strap. It has no face on purpose, so it can't be mistaken for anybody else's toy.
// =====================================================================
const BBL = { createBlaster() {
  const root = new THREE.Group(); root.name = 'BarkBlaster'; const { m, S, on, rb, side, lz, tube, bolts } = WS, Y = 0.32, HP = Math.PI / 2;
  const teal = m('enamel', '#17706f'), cream = m('poly', '#f3e6c8'), brass = S.brass(), coral = m('poly', '#f0684a'), hide = m('leather', '#a8352c'), black = S.black();
  // the drum at the back, with a speaker grille and brass bands
  on(root, lz('bkdrum', [[0, -0.6], [0.13, -0.6], [0.175, -0.575], [0.19, -0.53], [0.19, -0.12], [0.17, -0.07], [0.1, -0.03]], 32), teal, 0, Y, 0);
  for (const z of [-0.5, -0.15]) on(root, cachedGeo('bkband', () => new THREE.TorusGeometry(0.192, 0.016, 8, 32)), brass, 0, Y, z);
  on(root, cachedGeo('bkgr', () => new THREE.CylinderGeometry(0.115, 0.115, 0.02, 24).rotateX(HP)), S.ink(), 0, Y, -0.6); for (const y of [-0.06, 0, 0.06]) on(root, rb(0.17 - Math.abs(y) * 0.9, 0.02, 0.02, 0.006), S.steel(), 0, Y + y, -0.615);
  // loudness dial on one side, name plate on the other
  on(root, cachedGeo('bkdial', () => new THREE.CylinderGeometry(0.075, 0.085, 0.05, 20).rotateZ(HP)), brass, 0.2, Y, -0.33); on(root, rb(0.014, 0.05, 0.016, 0.004), coral, 0.232, Y + 0.025, -0.33);
  on(root, rb(0.03, 0.11, 0.24, 0.01), cream, -0.185, Y, -0.33);
  // three lamps on top that light up with the bark
  on(root, rb(0.075, 0.035, 0.24, 0.012), S.gun(), 0, Y + 0.195, -0.24); const lampM = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xff9a2a, emissiveIntensity: 0.7, roughness: 0.3 }), lamps = []; for (let i = 0; i < 3; i++) lamps.push(on(root, rb(0.045, 0.014, 0.05, 0.004), lampM, 0, Y + 0.218, -0.31 + i * 0.07, 0, 0, 0, false));
  // pistol grip, trigger and guard
  on(root, side('bkgrip', [[-0.47, 0.17], [-0.27, 0.17], [-0.3, -0.02], [-0.32, -0.14], [-0.36, -0.31], [-0.52, -0.3], [-0.51, -0.22], [-0.47, -0.06]], 0.13, 0.036), black); on(root, rb(0.14, 0.035, 0.18, 0.012), brass, 0, -0.32, -0.44);
  on(root, side('bktrig', [[-0.2, 0.14], [-0.15, 0.14], [-0.155, 0.06], [-0.125, 0.0], [-0.165, 0.005], [-0.195, 0.05]], 0.036, 0.008), coral); on(root, tube('bkguard', [[0, 0.13, -0.09], [0, 0.0, -0.075], [0, -0.05, -0.15], [0, -0.03, -0.27]], 0.016, 16, 7), brass);
  // the lead, looped through the bottom of the grip
  on(root, tube('bklead', [[0, -0.33, -0.47], [0.05, -0.44, -0.53], [0.02, -0.55, -0.6], [-0.05, -0.5, -0.64], [-0.04, -0.38, -0.57], [0, -0.33, -0.48]], 0.016, 28, 6), hide);
  // the collar round the neck, with a buckle and a bone tag
  on(root, cachedGeo('bkcol', () => new THREE.CylinderGeometry(0.128, 0.128, 0.09, 28, 1, false).rotateX(HP)), hide, 0, Y, 0.02); on(root, rb(0.1, 0.03, 0.11, 0.01), brass, 0, Y + 0.13, 0.02);
  const tag = new THREE.Group(); tag.position.set(0, Y - 0.12, 0.125); root.add(tag); const bone = S.brass(); on(tag, cachedGeo('bkring', () => new THREE.TorusGeometry(0.022, 0.007, 6, 14)), S.steel(), 0, -0.01, 0); on(tag, rb(0.09, 0.034, 0.02, 0.006), bone, 0, -0.055, 0); for (const x of [-0.045, 0.045]) for (const y of [-0.016, 0.016]) on(tag, sphG(0.024, 10), bone, x, -0.055 + y, 0).scale.z = 0.5;
  // the horn: cream outside, coral lip, and a brass plug glowing at the back of it
  const horn = new THREE.Group(); horn.position.set(0, Y, 0.06); root.add(horn);
  on(horn, lz('bkhorn', [[0.09, 0], [0.095, 0.12], [0.115, 0.27], [0.16, 0.44], [0.235, 0.6], [0.3, 0.7]], 36), new THREE.MeshStandardMaterial().copy(cream)).material.side = THREE.DoubleSide;
  on(horn, lz('bkhin', [[0.292, 0.7], [0.225, 0.595], [0.15, 0.44], [0.1, 0.27], [0.0, 0.26]], 36), stdM(0x3a2320, { roughness: 0.6, side: THREE.DoubleSide }));
  on(horn, cachedGeo('bklip', () => new THREE.TorusGeometry(0.3, 0.03, 10, 40)), coral, 0, 0, 0.7);
  for (const [r, z] of [[0.128, 0.3], [0.178, 0.46]]) on(horn, cachedGeo('bkh' + r, () => new THREE.TorusGeometry(r, 0.011, 7, 32)), brass, 0, 0, z);
  const coreM = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa53a, emissiveIntensity: 0.8, roughness: 0.35 }), core = on(horn, lz('bkcore', [[0.06, 0.28], [0.085, 0.4], [0.07, 0.5], [0.035, 0.565], [0, 0.58]], 22), coreM, 0, 0, 0, 0, 0, 0, false);
  // ears: a leaf with a coral inside, hinged at the drum
  const leaf = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w * 1.15, h * 0.55, 0, h); s.quadraticCurveTo(w * 1.15, h * 0.55, w, 0); s.quadraticCurveTo(0, -h * 0.12, -w, 0); return s; }, ext = (key, w, h, d) => cachedGeo(key, () => new THREE.ExtrudeGeometry(leaf(w, h), { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -d / 2)), ears = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.12, Y + 0.14, -0.08); e.userData.s = s; on(e, ext('bkear', 0.085, 0.25, 0.03), teal); on(e, ext('bkearin', 0.05, 0.17, 0.01), coral, 0, 0.022, 0.028); root.add(e); ears.push(e); }
  // a short front handle for the other paw
  on(root, side('bkfore', [[-0.06, 0.2], [0.09, 0.2], [0.075, 0.06], [0.06, 0.0], [-0.03, 0.0], [-0.045, 0.06]], 0.1, 0.03), black); bolts(root, 0.194, [[Y + 0.1, -0.44], [Y - 0.1, -0.44], [Y + 0.1, -0.22], [Y - 0.1, -0.22]]);
  root.position.y = -Y;
  return { object: root,
    /** r: 1 right after a shot, falling to 0. The horn swells, the ears are blown back and the lamps flare. */
    pose(r) { const k = Math.sin(Math.min(1, r) * HP); horn.scale.set(1 + k * 0.13, 1 + k * 0.13, 1 + k * 0.07); horn.position.z = 0.06 - k * 0.03; coreM.emissiveIntensity = 0.8 + k * 2.6; lampM.emissiveIntensity = 0.7 + k * 2.4; tag.rotation.x = k * 0.7; ears.forEach(e => { e.rotation.set(-0.12 - k * 0.75, e.userData.s * 0.12, -e.userData.s * (0.28 + k * 0.25)); }); } };
} };
