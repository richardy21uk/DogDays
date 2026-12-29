// =====================================================================
// CAT WAVES 11. GIBS AND GORE: a switch of its own, just for this mode. Everything that dies comes apart into pieces of itself, sliced out of its own model;
//     hits bleed, bosses lose bits as they go down, and dogs leave a leg behind when they're knocked over (it grows back when they're rescued).
//     It's only what this screen shows: nothing about the match changes, so friends can each have it on or off.
// =====================================================================
let cwGore = load('cwgore', gore === 'full' ? 'on' : 'off') === 'on';
const CWGIB = (() => {
  // what runs out of them. Anything not listed bleeds
  const RED = { inks: [0x7a0808, 0x660505, 0x880c0c, 0x700707], wet: 1 }, OIL = { inks: [0x14100c, 0x1e1812, 0x0c0a0a], wet: 1, dry: 1 }, DRY = { inks: [0x6b5a44, 0x8a7a66], wet: 0, dry: 1 };
  const FOE_INK = { hoover: OIL, mouse: OIL, trojan: DRY, door: DRY }, BOSS_INK = { mech: OIL, dustup: DRY }, inkOf = f => (f === cwBoss ? BOSS_INK[f.k] : FOE_INK[f.k]) || RED;
  const GY = 0.2, G = 0.0165, lite = () => LITE(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
  let P = null, gibs = [], bits = [], drops = [], wet = [], jets = [], seen = [], queue = [], cuts = new Map(), later = [], old = [], spurts = 0, flocksWas = null, blown = null;

  // a torn lump, not a star
  const lumpGeo = () => cachedGeo('cwlump', () => { const g0 = new THREE.IcosahedronGeometry(0.17, 3); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.24 * Math.sin(x * 19 + 1) + 0.2 * Math.sin(y * 25 + z * 17) + 0.1 * Math.sin(z * 47 + x * 31); p.setXYZ(i, x * k * 1.45, y * k * 0.62, z * k * 0.85); } g.computeVertexNormals(); return g; });
  // ---------- the shared pieces: stains on the ground, drops in the air, meat and bone ----------
  function open() {
    if (P) return; goreInit(); const q = lite() ? 0.45 : 1, inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.setColorAt(0, _c.set(0xffffff)); o.setMatrixAt(0, _m.makeScale(0, 0, 0)); o.count = 1; return o; };
    P = { root: new THREE.Group(), floor: new THREE.Group(), st: {}, ch: {}, N: Math.round(620 * q) }; P.root.name = 'cwTrack'; P.root.add(P.floor);
    for (const [k, n] of [['a', 90], ['b', 90], ['c', 150], ['smear', 70], ['pool', 40], ['paw', 70]]) { const S = BL.st[k], c = Math.round(n * q), m = inst(S.m.geometry, S.m.material, c); m.renderOrder = 1; m.receiveShadow = true; P.floor.add(m); P.st[k] = { m, n: c, i: 0, grow: [] }; }
    for (const k in BL.ch) { const C = BL.ch[k], n = Math.max(8, Math.round({ meat: 130, bone: 40, rib: 26, gut: 26, eye: 16 }[k] * q)), m = inst(k === 'meat' ? lumpGeo() : C.m.geometry, C.m.material, n); m.castShadow = !lite(); P.root.add(m); P.ch[k] = { m, n, r: C.r }; }
    P.d = inst(BL.d.geometry, BL.d.material, P.N); P.root.add(P.d);
    P.cap = inst(cachedGeo('cwcap', () => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.14 * Math.sin(p.getX(i) * 9) * Math.cos(p.getZ(i) * 8); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.4, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), matCacheGet('cwcap', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })), 130); P.root.add(P.cap);
    P.nub = inst(cachedGeo('cwnub', () => mergeGeometries([new THREE.CylinderGeometry(0.26, 0.28, 1.0, 8), new THREE.SphereGeometry(0.33, 8, 6).translate(0.13, 0.5, 0), new THREE.SphereGeometry(0.33, 8, 6).translate(-0.13, 0.5, 0)])), BL.ch.bone.m.material, 130); P.root.add(P.nub);
    scene.add(P.root);
  }
  function close() {
    for (const p of players) mend(p); for (const g of gibs) if (g.o) dropObj(g); gibs = []; bits = []; drops = []; wet = []; jets = []; queue = []; later = []; seen = []; flocksWas = null; blown = null;
    for (const L of cuts.values()) for (const c of L) freeCut(c); cuts.clear(); for (const O of old) O.f(); old = [];
    if (!P) return; scene.remove(P.root); for (const S of [...Object.values(P.st), ...Object.values(P.ch), { m: P.d }, { m: P.cap }, { m: P.nub }]) S.m.dispose(); P = null;
  }
  const freeCut = c => { if (P) P.root.remove(c.m); c.m.geometry.dispose(); c.m.dispose(); };

  // ---------- slicing a model up. The pieces share its points and only have their own list of triangles ----------
  function slice(geo) {
    const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, at = i => (ix ? ix.getX(i) : i); if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z, long = d > h * 1.05;
    // on four legs: head, two sides of the ribs, and the back end. Standing up: head, two sides of the chest, two legs
    const part = (x, y, z) => { const u = (z - b.min.z) / d + Math.sin(x * 7 + y * 5) * 0.02, v = (y - b.min.y) / h + Math.sin(x * 6 + z * 5) * 0.02, s = x + Math.sin(y * 6 + z * 4) * 0.05 > (b.min.x + b.max.x) / 2 ? 1 : 0; return long ? (u > 0.64 && v > 0.36 ? 0 : u > 0.38 ? 1 + s : 3) : v > 0.6 ? 0 : v > 0.3 ? 1 + s : 3 + s; };
    const L = [[], [], [], [], []], mid = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0]); for (let i = 0; i < n; i += 3) { const a = at(i), q = at(i + 1), c = at(i + 2), x = (p.getX(a) + p.getX(q) + p.getX(c)) / 3, y = (p.getY(a) + p.getY(q) + p.getY(c)) / 3, z = (p.getZ(a) + p.getZ(q) + p.getZ(c)) / 3, k = part(x, y, z), M = mid[k]; L[k].push(a, q, c); M[0] += x; M[1] += y; M[2] += z; M[3]++; }
    // red round the edges of the cut
    const col = geo.attributes.color.clone(), e = Math.max(0.05, Math.min(w, h, d) * 0.05), wetV = new Uint8Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = part(x, y, z); if (part(x + e, y, z) !== k || part(x - e, y, z) !== k || part(x, y + e, z) !== k || part(x, y - e, z) !== k || part(x, y, z + e) !== k || part(x, y, z - e) !== k) wetV[i] = 1; }
    const all = new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y + h * 0.5, (b.min.z + b.max.z) / 2), out = [];
    L.forEach((I, k) => {
      if (I.length < 60) return; const M = mid[k], c = new THREE.Vector3(M[0], M[1], M[2]).divideScalar(M[3]), g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, a === 'color' ? col : geo.attributes[a]); g.setIndex(I);
      const to = all.clone().sub(c), l = to.length() || 1; to.divideScalar(l); let r = 0, low = 0; for (let i = 0; i < I.length; i += 9) { _v.set(p.getX(I[i]), p.getY(I[i]), p.getZ(I[i])).sub(c); r = Math.max(r, _v.length()); low = Math.max(low, _v.dot(to)); }
      out.push({ g, c, to, deep: Math.min(low * 0.62, l * 0.75), r, head: k === 0, cap: Math.min(w, h) * (k === 0 ? 0.2 : 0.17) }); });
    return { out, col, wetV };
  }
  function cutOf(k, v) {
    const key = k + v; if (cuts.has(key)) return cuts.get(key); const F = CWR.flocks && CWR.flocks[k] && CWR.flocks[k][v], f0 = F && F[0]; if (!f0) return null; const ink = FOE_INK[k] || RED, { out, col, wetV } = slice(f0.m.geometry); _c.set(ink.inks[0]); if (ink !== DRY) for (let i = 0; i < wetV.length; i++) if (wetV[i]) col.setXYZ(i, _c.r * 1.5, _c.g, _c.b);
    const n = lite() ? 5 : 9, L = out.map(o => { const m = new THREE.InstancedMesh(o.g, f0.m.material, n); m.frustumCulled = false; m.castShadow = !lite(); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.count = 0; m.visible = false; P.root.add(m); return { ...o, m, max: n, n: 0 }; }); cuts.set(key, L); return L;
  }

  // ---------- making a mess ----------
  function stainAt(k, x, z, r, ink, rot = dice() * 6.283, stretch = 1, grow = 7) { if (!P || !ink.wet || Math.abs(x) > CWF.x + 6 || z > CWF.bot + 8) return; const S = P.st[k], i = S.i++ % S.n, o = { i, x, y: GY + (S.i % 50) * 0.0006, z: z - P.floor.position.z, r, rot, stretch, t: 0, grow }; S.m.count = Math.max(S.m.count, i + 1); S.grow = S.grow.filter(g => g.i !== i); S.grow.push(o); lay(S, o, 0.25); S.m.setColorAt(i, _c.set(pick(ink.inks)).multiplyScalar(k === 'pool' ? 0.8 : rand(0.75, 1.15))); S.m.instanceColor.needsUpdate = true; }
  function lay(S, o, k) { _q.setFromEuler(_e.set(-Math.PI / 2, 0, o.rot, 'XYZ')); S.m.setMatrixAt(o.i, _m.compose(_v.set(o.x, o.y, o.z), _q, _s.set(o.r * o.stretch * k, o.r * k, 1))); S.m.instanceMatrix.needsUpdate = true; }
  function spray(x, y, z, dx, dy, dz, n, v, wide, ink = RED, size = 0.09) { if (!P) return; n = Math.ceil(n * (lite() ? 0.45 : 1)); for (let i = 0; i < n && drops.length < P.N; i++) { const k = v * rand(0.35, 1.25), a = dice() * 6.283, b = dice() * wide; drops.push({ x: x + rand(-0.15, 0.15), y: y + rand(-0.15, 0.15), z: z + rand(-0.15, 0.15), vx: dx * k + Math.cos(a) * b, vy: dy * k + rand(-0.2, 1) * b, vz: dz * k + Math.sin(a) * b, s: size * (0.3 + dice() ** 3 * 1.1), t: 0, c: pick(ink.inks), ink }); } }
  function meat(k, x, y, z, v, s = 1) { const C = P.ch[k]; let n = 0; for (const b of bits) if (b.k === k) n++; if (n >= C.n) { const i = bits.findIndex(b => b.k === k); bits.splice(i, 1); } const a = dice() * 6.283, w = v * rand(0.35, 1); bits.push({ k, x: x + Math.cos(a) * 0.3, y: y + rand(-0.3, 0.4), z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * w, vy: v * rand(0.8, 1.8), vz: Math.sin(a) * w, s: s * rand(0.75, 1.35), r: C.r, q: new THREE.Quaternion().setFromEuler(_e.set(rand(0, 6), rand(0, 6), rand(0, 6))), wx: rand(-0.35, 0.35), wy: rand(-0.3, 0.3), wz: rand(-0.35, 0.35), t: 0, hits: 0, rest: 0, c: k === 'meat' ? pick([0x7a1616, 0x5e0d0d, 0x94322c, 0x6e1512]) : k === 'gut' ? pick([0xd98a8a, 0xc97076]) : 0xffffff }); }
  const burst = (x, y, z, v, set, s) => { for (const k in set) for (let i = 0; i < Math.ceil(set[k] * (lite() ? 0.5 : 1)); i++) meat(k, x, y, z, v, s); };
  const pool = (x, z, r) => { stainAt('pool', x, z, r, RED, undefined, rand(0.9, 1.25), 90); wet.push({ x, z, r: r * 0.7 }); if (wet.length > 24) wet.shift(); };
  const squish = (x, z) => { sfx.squelch(x, z); };
  function room() { const top = lite() ? 14 : 34; while (gibs.length > top) { const i = Math.max(0, gibs.findIndex(g => !g.o)); const g = gibs.splice(i, 1)[0]; if (g.o) dropObj(g); } }
  const fling = (g, v, bx = 0, bz = 0) => { const a = dice() * 6.283, w = v * rand(0.5, 1); return Object.assign(g, { vx: Math.cos(a) * w + bx, vy: v * rand(1.1, 1.9), vz: Math.sin(a) * w + bz, wx: rand(-0.24, 0.24), wy: rand(-0.14, 0.14), wz: rand(-0.24, 0.24), t: 0, hits: 0, rest: 0 }); };

  // ---------- a foe comes apart ----------
  function foeDies(x, z, t, v) {
    if (!P) return; const k = FOE_KEYS[t], F = FOES[k]; if (!F) return; const real = k === 'stack' ? 'kit' : k, ink = FOE_INK[k] || RED, S = seen.filter(s => s.k === k).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], near = S && Math.hypot(S.x - x, S.z - z) < 2.5, s = near ? S.s : 1, y0 = GY + (near ? S.y : 0), big = F.hp > 100 || s > 1.4, L = cutOf(real, v % 3);
    if (L) { const spare = lite() ? 1 : big ? 5 : 2, order = L.map((c, i) => i).sort((a, b) => (L[b].head ? 1 : 0) - (L[a].head ? 1 : 0) || dice() - 0.5).slice(0, spare); for (const i of order) { const c = L[i], g = fling({ cut: c, x: x + c.c.x * s, y: y0 + c.c.y * s, z: z + c.c.z * s, q: new THREE.Quaternion(), s, r: Math.min(0.62, c.r * 0.5) * s, ink }, (big ? 0.17 : 0.15) * rand(0.8, 1.15), 0, -0.03); _v.copy(c.c).normalize(); g.vx += _v.x * 0.07; gibs.push(g); } room(); }
    if (ink === RED) { spray(x, y0 + 1.1, z, 0, 0.9, -0.3, big ? 60 : 30, 0.2, 0.17); burst(x, y0 + 1, z, big ? 0.2 : 0.16, big ? { meat: 8, bone: 2, rib: 1.2, gut: 2, eye: dice() < 0.4 ? 1 : 0 } : { meat: 3, bone: dice() < 0.5 ? 1 : 0, rib: dice() < 0.25 ? 1 : 0, gut: dice() < 0.4 ? 1 : 0, eye: dice() < 0.15 ? 1 : 0 }, big ? 1.5 : 1.25); stainAt(pick(['a', 'b']), x, z, (big ? 2.5 : 1.7) * s ** 0.5, RED); if (big || dice() < 0.35) pool(x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), big ? 1.9 : 1.2); VX.put(VX.PUFF, x, y0 + 1.2, z, { s: 0.9 * s, e: 2.6 * s, life: 20, c: 0x7a0a0a, a: 0.4, vy: 0.03 }); squish(x, z); if (big) sfx.crack(x, z); }
    else { if (ink.wet) { spray(x, y0 + 1, z, 0, 0.8, 0, 26, 0.18, 0.15, ink); stainAt('a', x, z, 1.9 * s, ink); } vBits(VX.CHIP, 10, x, 1.4, z, { v0: 0.06, v1: 0.2, u0: 0.1, u1: 0.24, g: 0.01, c: ink === DRY ? [0xa8804c, 0x8a6236, 0xd2b07a] : [0x9aa3ad, 0x5a626e, 0xd8dde2], s: 0.34, life: 50, vr: 0.4 }); }
  }
  // a shot lands: a spurt out of the far side
  function hitSpurt(b, f, x, z) { if (!P || spurts > 3) return; const boss = f === cwBoss, ink = inkOf(f); if (ink === DRY || dice() > (b.k === 'flea' || b.k === 'hose' ? 0.12 : boss ? 0.4 : 0.7)) return; spurts++; const l = Math.hypot(b.vx, b.vz) || 1, dx = b.vx / l, dz = b.vz / l; spray(x, boss ? 2.4 : 1.4, z, dx, 0.5, dz, boss ? 6 : 7, 0.17, 0.06, ink, boss ? 0.1 : 0.08); if (dice() < 0.35) spray(x, boss ? 2.4 : 1.4, z, -dx, 0.6, -dz, 3, 0.1, 0.05, ink, 0.07); if (dice() < 0.4) stainAt('c', x + dx * rand(0.6, 1.6), z + dz * rand(0.6, 1.6), rand(0.4, 0.8), ink); if (ink === RED && dice() < 0.06) meat('meat', x, 1.6, z, 0.1, 1); }

  // ---------- real parts of a live model: a copy flies off and the original hides ----------
  function tear(o, v, bx = 0, bz = 0, ink = RED, up = 0) {
    if (!o || !o.isObject3D || !o.visible || !P) return false; o.updateWorldMatrix(true, true); const c = o.clone(true); const box = new THREE.Box3().setFromObject(o); if (box.isEmpty()) return false; const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), root = new THREE.Group(); root.position.copy(mid); c.matrix.copy(o.matrixWorld); c.matrix.decompose(c.position, c.quaternion, c.scale); c.position.sub(mid); root.add(c); c.traverse(q => { q.frustumCulled = false; if (lite()) q.castShadow = false; }); P.root.add(root); o.visible = false;
    const r = Math.min(size.x, size.y, size.z) * 0.42, away = at.clone().sub(mid), g = fling({ o: root, x: mid.x, y: mid.y, z: mid.z, q: new THREE.Quaternion(), s: 1, r: clamp(r, 0.12, 1.5), ink, joint: away, capR: clamp(r * 0.62, 0.1, 0.75) }, v, bx, bz); g.vy += up; gibs.push(g); room(); if (ink === RED) { spray(at.x, at.y, at.z, 0, 0.8, 0, 26, 0.18, 0.13); sfx.crack(at.x, at.z); squish(at.x, at.z); } return true;
  }
  function dropObj(g) { if (g.o.parent) g.o.parent.remove(g.o); if (g.fin) g.fin(); }

  // dogs. Down: one leg and one arm come off. Out: everything does, and the ghost goes up in one piece
  function dogDown(id) {
    const p = players[id]; if (!P || !p || !p.model) return; const c = dogOf(p), m = p.model, A = m.parts, F = c.fall || { x: 0, z: 1 }; mend(p); spray(p.x, 1.7, p.z, F.x, 0.8, F.z, 70, 0.21, 0.13); burst(p.x, 1.6, p.z, 0.15, { meat: 5, bone: 1, gut: 1 }, 1.2); stainAt('a', p.x, p.z, 2, RED); VX.put(VX.PUFF, p.x, 1.8, p.z, { s: 1, e: 3, life: 22, c: 0x7a0a0a, a: 0.45, vy: 0.03 });
    const leg = dice() < 0.5 ? 0 : 1; c.cut = { m, off: [], pool: 0 }; for (const o of [A.arms[1], A.legs && A.legs[leg]]) { const par = o && o.parent; if (tear(o, 0.15, F.x * 0.05, F.z * 0.05)) { c.cut.off.push(o); stump(c.cut, par, o.position, o === A.arms[1] ? 0.17 : 0.2); } }
  }
  function stump(C, par, at, r) { const g = new THREE.Group(); g.position.copy(at); const a = new THREE.Mesh(P.cap.geometry, matCacheGet('cwstump', () => new THREE.MeshStandardMaterial({ color: 0x8e1414, roughness: 0.18 }))), b = new THREE.Mesh(P.nub.geometry, P.nub.material); a.scale.setScalar(r); b.scale.setScalar(r * 0.7); b.position.y = -r * 0.4; g.add(a, b); par.add(g); (C.st = C.st || []).push(g); jets.push({ o: g, t: 170, C }); }
  function mend(p) { const c = dogOf(p), C = c && c.cut; if (!C) return; for (const o of C.off) o.visible = true; for (const g of C.st || []) if (g.parent) g.parent.remove(g); c.cut = null; }
  function dogOut(id) {
    const p = players[id]; if (!P || !p || !p.model) return; const c = dogOf(p), A = p.model.parts, C = c.cut; const all = [A.head, ...A.arms, ...(A.legs || []), A.torso]; for (const g of (C && C.st) || []) if (g.parent) g.parent.remove(g); const hid = []; for (const o of all) if (tear(o, 0.19)) hid.push(o); for (const o of hid) o.visible = true; if (C) { C.st = null; mend(p); }
    spray(p.x, 1.2, p.z, 0, 1, 0, 130, 0.26, 0.24, RED, 0.1); burst(p.x, 1.2, p.z, 0.22, { meat: 16, bone: 4, rib: 3, gut: 4, eye: 2 }, 1.35); for (let i = 0; i < 3; i++) pool(p.x + rand(-1, 1), p.z + rand(-1, 1), 1.9); for (let i = 0; i < 6; i++) { const a = i + rand(-0.3, 0.3), d = rand(1.4, 2.6); stainAt('smear', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rand(0.7, 1.2), RED, -a, 1.5); }
  }
  function dogHit(id, dx, dz, big) { const p = players[id]; if (!P || !p) return; spray(p.x, 1.8, p.z, dx, 0.6, dz, big ? 26 : 12, 0.17, 0.08); stainAt(big ? 'b' : 'c', p.x + dx * rand(0.8, 1.8), p.z + dz * rand(0.8, 1.8), big ? 1.1 : 0.6, RED); if (big) squish(p.x, p.z); }

  // ---------- bosses: bits come off as it goes, then the rest goes everywhere ----------
  // its skin is thrown away with it, so that has to wait until the last piece of it has gone
  function keepSkin(m) { if (m.kept) return; m.kept = 1; const real = [m.own, m.furM].filter(Boolean).map(q => { const d = q.dispose.bind(q); q.dispose = () => {}; return d; }); old.push({ m, f: () => real.forEach(d => d()) }); }
  function tidyOld() { for (let i = old.length - 1; i >= 0; i--) { const O = old[i]; if (O.m !== CWR.boss && !gibs.some(g => g.boss === O.m)) { O.f(); old.splice(i, 1); } } }
  function bossTear(m, L, v, ink, up) { keepSkin(m); for (const o of L) { const n = gibs.length; if (tear(o, v, 0, 0, ink, up)) { const g = gibs[gibs.length - 1]; g.boss = m; g.fin = () => cwFree(g.o); } } }
  const bossY = m => new THREE.Box3().setFromObject(m.g).getCenter(new THREE.Vector3()).y;
  function bossHurt(x, z) { const b = cwBoss, m = CWR.boss; if (!P || !b || !m) return; const ink = BOSS_INK[b.k] || RED; if (ink === DRY) return; const y = clamp(bossY(m), 1.5, 5); spray(x, y, z + 1, 0, 0.7, 0.4, 90, 0.26, 0.2, ink, 0.12); if (ink === RED) { burst(x, y, z + 1, 0.2, { meat: 10, bone: 2, gut: 1 }, 1.6); pool(x, z + 3, 2.4); squish(x, z); } if (m.hats && m.hats[0]) bossTear(m, [m.hats[0]], 0.14, DRY, 0.1); }
  function bossDies(x, z, end) {
    const b = cwBoss, m = CWR.boss; if (!P || !b || !m || end === 2) { if (P) bossHurt(x, z); return; } const ink = BOSS_INK[b.k] || RED, y = clamp(bossY(m), 1.5, 5); blown = { m, ink, done: 0 }; bossTear(m, (m.arms || []).slice(0, 1), 0.22, ink, 0.08); if (ink === DRY) return; spray(x, y, z, 0, 1, 0.2, 150, 0.32, 0.26, ink, 0.13); if (ink === RED) { burst(x, y, z, 0.25, { meat: 14, bone: 4, rib: 2, gut: 3 }, 1.8); squish(x, z); }
  }
  function bossBlow(b) {      // called while it's on its way down
    const B = blown, m = B.m, x = b.x, z = b.z, ink = B.ink; if (B.done === 0 && b.mt > 34) { B.done = 1; bossTear(m, [...(m.arms || []).slice(1), ...(m.tails || []).slice(0, 1).map(q => q && q.isObject3D ? q : null)], 0.22, ink, 0.08); if (ink !== DRY) spray(x, 3, z, 0, 1, 0.3, 90, 0.3, 0.22, ink, 0.12); }
    if (B.done === 1 && b.mt > 78) { B.done = 2; bossTear(m, [...(m.hats || []).slice(0, 1), m.head, ...(m.wheels || []).slice(0, 4).map(w => (w && w.isObject3D ? w : null))], 0.24, ink, 0.12); m.g.traverse(q => { q.visible = false; }); boomFX(x, z, 3.4); addShake(0.8); vBits(VX.CHIP, 16, x, 2.5, z, { v0: 0.1, v1: 0.3, u0: 0.12, u1: 0.34, g: 0.01, c: [0x9aa3ad, 0xc8935c, 0xe0e0e0], s: 0.5, life: 60, vr: 0.4 });
      if (ink !== DRY) { spray(x, 2.5, z, 0, 1, 0.15, 260, 0.36, 0.34, ink, 0.14); for (let i = 0; i < 9; i++) { const a = i * 0.7 + rand(-0.2, 0.2), d = rand(2.6, 5); stainAt('smear', x + Math.cos(a) * d, z + Math.sin(a) * d, rand(1, 1.9), ink, -a, 1.7); } stainAt('a', x, z, 4.4, ink); }
      if (ink === RED) { burst(x, 2.4, z, 0.3, { meat: 34, bone: 9, rib: 7, gut: 8, eye: 2 }, 2); for (let i = 0; i < 4; i++) pool(x + rand(-2.4, 2.4), z + rand(-1.6, 2.4), 2.8); squish(x, z); sfx.crack(x, z); } }
  }

  // ---------- every frame ----------
  const spin = (o, dt) => { _q.setFromEuler(_e.set(o.wx * dt, o.wy * dt, o.wz * dt)); o.q.premultiply(_q); };
  function fall(o, dt, v, soft) {      // the same rules for a chunk and a leg. The ground's moving, so anything lying on it is carried away
    o.t += dt; if (o.rest) { o.z += v; return; } o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt + (o.hits ? v : v * 0.4); const L = CWF.x + 1.5; if (Math.abs(o.x) > L) { o.x = Math.sign(o.x) * L; o.vx *= -0.4; } spin(o, dt); const r = GY + o.r * (o.cut || o.o ? 1 : o.s);
    if (o.y < r) { o.y = r; const hard = -o.vy; o.hits++; o.vy = hard > 0.07 ? hard * soft : 0; const f = Math.pow(0.78, dt); o.vx *= f; o.vz *= f; o.wx = o.vz / Math.max(0.2, o.r) * 0.5; o.wz = -o.vx / Math.max(0.2, o.r) * 0.5; o.wy *= 0.6; if (hard > 0.09 && o.hits < 4) { const ink = o.ink || RED; if (o.k !== 'eye') stainAt(pick(['b', 'c']), o.x, o.z, rand(0.35, 0.6) * (o.k ? o.s : 1.5), ink); if (!o.k && ink === RED) { spray(o.x, GY + 0.1, o.z, 0, 0.6, 0, 5, 0.12, 0.09, ink, 0.07); squish(o.x, o.z); } } if (Math.hypot(o.vx, o.vz) < 0.008 && o.vy < 0.01) o.rest = 1; }
  }
  const OLD = 1500;
  function tick(dt, t) {
    if (!cwGore || !inAir() || !CWV.on) { if (P) close(); return; } open(); spurts = 0; const v = (cw.v || 0) * dt; P.floor.position.z += v;
    // get the pieces ready a kind at a time, so the first of each to die doesn't make the game hitch
    if (CWR.flocks !== flocksWas) { for (const L of cuts.values()) for (const c of L) freeCut(c); cuts.clear(); gibs = gibs.filter(g => !g.cut); flocksWas = CWR.flocks; queue = []; if (flocksWas) for (const k in flocksWas) if (k[0] !== '~') [0, 1, 2].forEach(i => { if (flocksWas[k][i]) queue.push([k, i]); }); P.wait = 0; } if (queue.length && (P.wait = (P.wait || 0) + dt) > 4) { P.wait = 0; cutOf(...queue.shift()); }
    if (blown) { if (cwBoss && cwBoss.gone && CWR.boss === blown.m) bossBlow(cwBoss); else blown = null; } tidyOld();
    for (const w of wet) w.z += v; wet = wet.filter(w => w.z < CWF.bot + 4);
    for (const k in P.st) { const S = P.st[k]; for (let i = S.grow.length - 1; i >= 0; i--) { const o = S.grow[i]; o.t += dt; const u = Math.min(1, o.t / o.grow); lay(S, o, 1 - (1 - u) * (1 - u)); if (u >= 1) S.grow.splice(i, 1); } }
    // drops
    let ns = 0; for (let i = drops.length - 1; i >= 0; i--) { const p = drops[i]; p.vy -= 0.016 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt + v * 0.4; p.t += dt; if (p.y > GY && p.t < 240) continue; if (ns < 14 && dice() < 0.14 + p.s * 3) { ns++; const sp = Math.hypot(p.vx, p.vz); stainAt(p.s > 0.075 ? pick(['a', 'b']) : 'c', p.x, p.z, clamp(p.s * rand(5, 10), 0.16, 0.85), p.ink, sp > 0.09 ? -Math.atan2(p.vz, p.vx) : undefined, 1 + Math.min(1.4, sp * 5)); } drops[i] = drops[drops.length - 1]; drops.pop(); }
    { const D = P.d; D.count = Math.max(1, drops.length); for (let i = 0; i < drops.length; i++) { const p = drops[i]; _v.set(p.vx, p.vy, p.vz); const l = _v.length(); if (l > 1e-4) _q.setFromUnitVectors(UP, _v.multiplyScalar(1 / l)); else _q.identity(); const st = 1 + Math.min(0.9, l * 2.2); D.setMatrixAt(i, _m.compose(_v.set(p.x, p.y, p.z), _q, _s.set(p.s / Math.sqrt(st), p.s * st, p.s / Math.sqrt(st)))); D.setColorAt(i, _c.set(p.c)); } if (!drops.length) D.setMatrixAt(0, _m.makeScale(0, 0, 0)); if (drops.length || P.had) { D.instanceMatrix.needsUpdate = true; D.instanceColor.needsUpdate = true; } P.had = drops.length; }
    // dogs kick whatever's lying about, and tread it everywhere
    const live = cwLive().map(c => c.p); for (const L of [bits, gibs]) for (const o of L) if (o.rest && !o.boss) for (const p of live) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 0.8 + o.r * 0.5) { o.rest = 0; o.hits = 2; const w = o.k ? 0.12 : 0.09; o.vx = dx / (d || 1) * w; o.vz = dz / (d || 1) * w; o.vy = 0.08; o.wx = rand(-0.2, 0.2); o.wz = rand(-0.2, 0.2); break; } }
    for (const p of live) { if (wet.some(w => Math.hypot(w.x - p.x, w.z - p.z) < w.r)) p._cwet = 10; if (!(p._cwet > 0)) continue; const l = p._cwp || (p._cwp = { x: p.x, z: p.z, s: 1 }); l.z += v; if (Math.hypot(p.x - l.x, p.z - l.z) > 0.95) { const a = Math.atan2(p.x - l.x, p.z - l.z); l.x = p.x; l.z = p.z; l.s = -l.s; stainAt('paw', p.x + Math.cos(a) * 0.3 * l.s, p.z - Math.sin(a) * 0.3 * l.s, 0.15 + 0.016 * p._cwet, RED, a + Math.PI, 1, 2); p._cwet--; } }
    // meat and bone
    for (let i = bits.length - 1; i >= 0; i--) { const o = bits[i]; fall(o, dt, v, o.k === 'eye' ? 0.6 : 0.3); if (o.z > CWF.bot + 9 || o.t > OLD + 60) bits.splice(i, 1); else if (o.t < 60 && !o.rest && o.k !== 'eye' && dice() < 0.12 * dt) spray(o.x, o.y, o.z, 0, 0, 0, 1, 0, 0.01, RED, 0.06); }
    const cnt = {}; for (const k in P.ch) cnt[k] = 0; for (const o of bits) { const C = P.ch[o.k], i = cnt[o.k]++, s = o.s * (o.t > OLD ? Math.max(0.01, 1 - (o.t - OLD) / 60) : 1); C.m.setMatrixAt(i, _m.compose(_v.set(o.x, o.y, o.z), o.q, _s.setScalar(s))); C.m.setColorAt(i, _c.set(o.c).multiplyScalar(o.rest ? 0.7 : 1)); } for (const k in P.ch) { const m = P.ch[k].m; if (!cnt[k]) m.setMatrixAt(0, _m.makeScale(0, 0, 0)); m.count = Math.max(1, cnt[k]); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    // the big pieces, each with a raw end
    for (const L of cuts.values()) for (const c of L) c.n = 0; let nc = 0; const raw = (x, y, z, r) => { if (nc >= 130) return; P.cap.setMatrixAt(nc, _m.compose(_v.set(x, y, z), _q, _s.setScalar(r))); P.cap.setColorAt(nc, _c.set(0x8e1414)); P.nub.setMatrixAt(nc, _m.compose(_v, _q, _s.setScalar(r * 0.72))); nc++; };
    for (let i = gibs.length - 1; i >= 0; i--) {
      const g = gibs[i]; fall(g, dt, v, 0.26); if (g.z > CWF.bot + 10 || g.t > OLD + 60) { if (g.o) dropObj(g); gibs.splice(i, 1); continue; } const s = g.s * (g.t > OLD ? Math.max(0.01, 1 - (g.t - OLD) / 60) : 1), red = g.ink === RED; if (red && g.t < 80 && !g.rest && dice() < 0.4 * dt) spray(g.x, g.y, g.z, 0, 0, 0, 1, 0, 0.03, RED, 0.08);
      if (g.o) { g.o.position.set(g.x, g.y, g.z); g.o.quaternion.copy(g.q); g.o.scale.setScalar(s); if (red) { const J = g.joint; _s.copy(J).multiplyScalar(s).applyQuaternion(g.q); const x = g.x + _s.x, y = g.y + _s.y, z = g.z + _s.z; _q.setFromUnitVectors(UP, _s.lengthSq() > 1e-5 ? _s.normalize() : UP); raw(x, y, z, g.capR * s); } continue; }
      const c = g.cut; if (g.rest || g.hits > 2) g.dull = Math.min(1, (g.dull || 0) + dt / 40); if (c.n < c.max) { { const a = c.m.instanceColor.array, j = c.n * 3, q = 1 - 0.55 * (g.dull || 0); a[j] = q; a[j + 1] = a[j + 2] = q * 0.92; } _m.compose(_v.set(g.x, g.y, g.z), g.q, _s.setScalar(s)); _n.makeTranslation(-c.c.x, -c.c.y, -c.c.z); c.m.setMatrixAt(c.n++, _m.multiply(_n)); } if (red) { _s.copy(c.to).applyQuaternion(g.q); _q.setFromUnitVectors(UP, _s); raw(g.x + _s.x * c.deep * s, g.y + _s.y * c.deep * s, g.z + _s.z * c.deep * s, c.cap * s); }
    }
    for (const L of cuts.values()) for (const c of L) { c.m.count = c.n; c.m.visible = c.n > 0; if (c.n) { c.m.instanceMatrix.needsUpdate = true; c.m.instanceColor.needsUpdate = true; } } for (const m of [P.cap, P.nub]) { if (!nc) m.setMatrixAt(0, _m.makeScale(0, 0, 0)); m.count = Math.max(1, nc); m.instanceMatrix.needsUpdate = true; } P.cap.instanceColor.needsUpdate = true;
    // stumps pump, then slow down
    for (let i = jets.length - 1; i >= 0; i--) { const J = jets[i]; J.t -= dt; if (J.t <= 0 || !J.o.parent) { jets.splice(i, 1); continue; } if (dice() < Math.max(0, Math.sin(J.t * 0.3)) * Math.min(1, J.t / 70) * 0.9 * dt) { J.o.getWorldPosition(_v); spray(_v.x, _v.y, _v.z, rand(-0.5, 0.5), 1, rand(-0.3, 0.5), 2, 0.12, 0.03, RED, 0.08); } }
    for (const p of players) { const c = dogOf(p), m = p.model; if (!c || !m) continue; if (c.cut) { if (c.cut.m !== m) c.cut = null; else if (!(c.down > 0) && !c.ghost && !c.fall) { mend(p); vBits(VX.STAR, 6, p.x, 1.8, p.z, { v0: 0.04, v1: 0.1, u0: 0.03, u1: 0.1, g: 0, c: [0x9dffa8, 0xffffff], s: 0.5, life: 26, vr: 0.1 }); } else if (c.fall && c.fall.t > 40 && !c.cut.pool) { c.cut.pool = 1; pool(p.x, p.z, 2.1); } } if (m.mats && m.mats[0]) { const k = c.out ? 0 : clamp(1 - c.hp / (c.max || 100), 0, 1); m.mats[0].color.setRGB(1, 1 - k * 0.42, 1 - k * 0.47); } }
    // where everybody was last seen, because by the time we hear that something's died it has gone
    seen = foes.map(f => ({ k: f.k, x: f.x, z: f.z, s: f.s || (f.cap ? 1.75 : 1), y: (f.en ? wayY(f.en, f.z) : TRK.hop(f)) || 0 }));
  }
  function clean() { for (const p of players) { const m = p.model; if (m && m.mats && m.mats[0]) m.mats[0].color.setRGB(1, 1, 1); } close(); }
  return { tick, close: clean, foeDies, hitSpurt, dogDown, dogOut, dogHit, bossHurt, bossDies, get on() { return !!P; }, get count() { return { gibs: gibs.length, bits: bits.length, drops: drops.length, cuts: cuts.size, queue: queue.length, old: old.length }; } };
})();
onFrame(function (dt, t) { const d = paused ? 0 : Math.min(dt, 6); if (d > 0 || !cwGore || !inAir()) CWGIB.tick(d, t); });
{ const wrap = (k, f) => { const b = CWE[k]; CWE[k] = function (...a) { f(...a); b.apply(this, a); }; }, after = (k, f) => { const b = CWE[k]; CWE[k] = function (...a) { b.apply(this, a); f(...a); }; };
  wrap('die', (x, z, t, v) => CWGIB.foeDies(x, z, t, v | 0)); wrap('bossDown', (x, z, e) => CWGIB.bossDies(x, z, e)); after('phase', (x, z) => CWGIB.bossHurt(x, z)); after('down', id => CWGIB.dogDown(id)); wrap('out', id => CWGIB.dogOut(id)); after('ouch', (id, x, z, big) => CWGIB.dogHit(id, x, z, big));
  const h = hitWith; hitWith = function (b, f, x, z, H) { CWGIB.hitSpurt(b, f, x, z); return h(b, f, x, z, H); }; }

// ---------- the switch: when you set up a run, in the settings and on the pause screen ----------
const goreRows = [];
function setCwGore(on) { cwGore = !!on; store('cwgore', on ? 'on' : 'off'); if (!on) CWGIB.close(); goreRows.forEach(f => f()); drawSegs(); }
function goreSwitch(id) { const r = mkEl('div', 'row', '<button data-v="on">On</button><button data-v="off">Off</button>'), mark = () => r.querySelectorAll('button').forEach(b => { const s = (b.dataset.v === 'on') === cwGore; b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); }); r.id = id; r.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCwGore(b.dataset.v === 'on'); }); goreRows.push(mark); mark(); return r; }
function goreLine(id, note) { const d = mkEl('div', 'sLine'), c = mkEl('div', 'sCtl'); c.append(goreSwitch(id)); d.append(mkEl('div', 'sName', '<b>Gibs and gore in Cat Waves</b>' + (note ? `<i>${note}</i>` : '')), c); return d; }
{ const run = document.querySelector('#cwSet .tabPage'), S = segRow('Gibs and gore', [['on', 'On', 'Blood, guts, and pieces of everybody. Only on your screen: friends choose for themselves.'], ['off', 'Off', 'Cats go up in a puff of fur, the way they always have.']], () => (cwGore ? 'on' : 'off'), v => setCwGore(v === 'on')); run.append(S);
  const k = $('goreRow') && document.querySelector('#settings .goreRow'), l = k && k.closest('.sLine'); if (l) l.after(goreLine('setCwGore', 'Only on your screen.'));
  const pr = document.querySelector('#pause .pBtns'), pl = goreLine('pauseCwGore'); pl.classList.add('hidden'); if (pr) pr.after(pl); let was = null; onFrame(() => { const w = inAir(); if (w !== was) { was = w; pl.classList.toggle('hidden', !w); } }); }
