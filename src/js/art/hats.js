// The head and neck are measured by firing rays at the real model, then every item is built to that shape.
const HATFIT = {}, NECKFIT = {};
const skinOf = grpO => grpO.children.find(c => c.isMesh && c.geometry && c.geometry.attributes.position && c.geometry.attributes.position.count > 200);
// fire a ray given in `space`'s own coordinates; answer in the same coordinates
// where a line meets the skin, both given in the space of some part of the dog. It only looks at the outside of the shape, and every
// triangle's a hair bigger than drawn, so nothing slips down the seam between two of them
const _ca = new THREE.Vector3(), _cb = new THREE.Vector3(), _cm = new THREE.Matrix4();
function castIn(space, skin, o, d) {
  space.updateWorldMatrix(true, false); skin.updateWorldMatrix(false, false); _cm.copy(skin.matrixWorld).invert().multiply(space.matrixWorld); _ca.copy(o).applyMatrix4(_cm); _cb.copy(o).add(d).applyMatrix4(_cm).sub(_ca); const g = skin.geometry, P = g.attributes.position.array, I = g.index.array, ox = _ca.x, oy = _ca.y, oz = _ca.z, dx = _cb.x, dy = _cb.y, dz = _cb.z, E = 1e-4; let best = Infinity;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (det < 1e-12) continue;
    const tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det; if (u < -E || u > 1 + E) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < -E || u + v > 1 + E) continue; const t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0 && t < best) best = t;
  }
  return best < Infinity ? o.clone().addScaledVector(d, best) : null;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// how far down the forehead each hat is worn (1 = just above the eyes)
const HAT_DEPTH = { party: 0.3, beanie: 0.95, cowboy: 0.66, tophat: 0.55, propeller: 0.8, crown: 0.42, chef: 0.6, viking: 0.88, flowers: 0.72, santa: 0.82, cap: 0.88, wizard: 0.68, laurel: 0.52 };
const HAT_TILT = -0.12;
// how far each coat stands out from the skin. Anything worn on the body sits on top of it
const COAT = { Golden: 0.07, Husky: 0.055, Poodle: 0.06, Corgi: 0.045, Shiba: 0.05, Pug: 0.012, Bulldog: 0.012, Dachshund: 0.008 }, coatOf = m => COAT[m.breed] || 0;
// the fur lies flat under these (see dog-fur.js), and pointy ears or not, nothing pokes through
const FLATTENS = new Set(['beanie', 'cowboy', 'tophat', 'propeller', 'chef', 'viking', 'santa', 'cap', 'wizard', 'pirate', 'jester', 'octopus', 'cone', 'crown', 'party']);
function hatFit(m, hat) {
  const id = m.breed + hat; if (HATFIT[id]) return HATFIT[id];
  const head = m.parts.head, skin = skinOf(head); if (!skin) return null; head.updateWorldMatrix(true, false); skin.updateWorldMatrix(true, false);
  let cz = 0, top = castIn(head, skin, V3(0, 4, 0), V3(0, -1, 0)); if (!top) return null;
  for (let i = 0; i < 2; i++) { const y = top.y - 0.22, f = castIn(head, skin, V3(0, y, 4), V3(0, 0, -1)), b = castIn(head, skin, V3(0, y, -4), V3(0, 0, 1)); if (f && b) cz = (f.z + b.z) / 2; top = castIn(head, skin, V3(0, 4, cz), V3(0, -1, 0)) || top; }
  const room = m.breed === 'Poodle' ? 0.36 : clamp(top.y - (m.eyeY + 0.19), 0.2, 0.6), D = room * (HAT_DEPTH[hat] ?? 0.5), q = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), HAT_TILT), up = V3(0, 1, 0).applyQuaternion(q), c = V3(0, top.y, cz).addScaledVector(up, -D);
  const reach = a => { const d = V3(Math.sin(a), 0, Math.cos(a)).applyQuaternion(q), h = castIn(head, skin, c.clone().addScaledVector(d, 4), d.clone().negate()); return h ? h.sub(c).dot(d) : 0; };
  const r = Array.from({ length: 24 }, (_, i) => reach(i / 24 * Math.PI * 2)), rz = (r[0] + r[12]) / 2, shift = (r[0] - r[12]) / 2, rx = (r[6] + r[18]) / 2;
  // grow the oval until nothing on the head sticks out of it
  let k = 1; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = Math.sin(a) * r[i] / rx, z = (Math.cos(a) * r[i] - shift) / rz; k = Math.max(k, Math.min(1.12, Math.hypot(x, z))); }
  c.add(V3(0, 0, shift).applyQuaternion(q)); const s = (rx + rz) / 2 * k;
  return (HATFIT[id] = { pos: c, rx: rx * k, rz: rz * k, s, dn: D / s, top, cz });
}
// ---------- shape makers: rim radius is 1, y = 0 is the rim ----------
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), seg);
const domePts = (r, h, n = 10, y0 = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [r * Math.cos(a), y0 + h * Math.sin(a)]; });
const bandPts = (r, t, y0, y1) => { const m = (y0 + y1) / 2, h = (y1 - y0) / 2, o = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI, s = Math.sin(a), c = Math.cos(a); o.push([r + t * Math.pow(Math.abs(c), 0.5), m + h * Math.sign(s) * Math.pow(Math.abs(s), 0.6)]); } o.push([r, y0]); return o; };
// rings strung along a bendy spine: [x, y, z, radius]
function bentHat(spine, seg = 32) {
  const pos = [], uv = [], idx = [], n = spine.length, P0 = spine.map(p => V3(p[0], p[1], p[2])), t = V3(), q = new THREE.Quaternion(), v = V3();
  for (let i = 0; i < n; i++) { t.copy(P0[Math.min(n - 1, i + 1)]).sub(P0[Math.max(0, i - 1)]).normalize(); if (i === 0) t.set(0, 1, 0); q.setFromUnitVectors(V3(0, 1, 0), t);
    for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; v.set(Math.sin(a) * spine[i][3], 0, Math.cos(a) * spine[i][3]).applyQuaternion(q).add(P0[i]); pos.push(v.x, v.y, v.z); uv.push(j / seg, i / (n - 1)); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a brim whose edge can curl: height(angle, t) with t from 0 at the crown to 1 at the edge
function brimGeo(r0, r1, height, thick = 0.035, seg = 56, rings = 8) {
  const pos = [], idx = [], N = rings * 2 + 2;
  for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; for (let k = 0; k < N; k++) { const under = k > rings, i = under ? N - 1 - k : k, t = i / rings, r = r0 + ((typeof r1 === 'function' ? r1(a) : r1) - r0) * t; pos.push(Math.sin(a) * r, height(a, t) + (under ? -thick : 0), Math.cos(a) * r); } }
  for (let j = 0; j < seg; j++) for (let k = 0; k < N - 1; k++) { const a = j * N + k, b = a + N; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const hatMats = new Map();
const HM = (col, rough = 0.85, metal = 0, map = null) => { const k = col + '|' + rough + '|' + metal + '|' + (map ? map.uuid : ''); if (!hatMats.has(k)) hatMats.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, map, side: THREE.DoubleSide })); return hatMats.get(k); };
const knitTex = () => canvasTex('knit3', 128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.34)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.34)'); c.fillStyle = g; c.fillRect(x, 0, 16, h); } }, [7, 1]);
function hatModel(hat, dn0, h, P) {
  const dn = Math.ceil(dn0 * 10) / 10, G = (n, make) => cachedGeo('hat3' + hat + n + dn, make), put = (n, make, mat, x = 0, y = 0, z = 0) => mk(G(n, make), mat, x, y, z, h, false), DH = dn + 0.12;
  if (hat === 'laurel') {
    const gd = HM(0xf2c14e, 0.34, 0.55); put('r', () => lathe(bandPts(1.03, 0.05, -0.05, 0.05)), gd); put('l', () => { const L = [], leaf = (a, t, up) => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(0.09, 0.2, 0.035); g.rotateZ(t); g.rotateY(0.25); g.translate(0, up, 1.1); g.rotateY(a); return g; }; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = s * (Math.PI - 0.12 - i * 0.255); L.push(leaf(a, s * 0.95, 0.1 + i * 0.008), leaf(a + s * 0.1, s * 1.35, -0.06)); } return mergeGeometries(L); }, gd);
  } else if (hat === 'party') {
    const tex = canvasTex('party3', 256, 128, (c, w, hh) => { c.fillStyle = '#ff4f8b'; c.fillRect(0, 0, w, hh); c.fillStyle = '#ffd95a'; for (let i = -4; i < 12; i++) { c.beginPath(); c.moveTo(i * 32, hh); c.lineTo(i * 32 + 16, hh); c.lineTo(i * 32 + 80, 0); c.lineTo(i * 32 + 64, 0); c.fill(); } });
    put('c', () => bentHat([[0, -0.06, 0, 1.06], [0, 0.35, 0, 0.92], [0.02, 1, 0, 0.62], [0.05, 1.7, 0, 0.31], [0.08, 2.35, 0, 0.02]]), HM(0xffffff, 0.6, 0, tex)); put('r', () => lathe(bandPts(1.0, 0.16, -0.12, 0.12)), HM(0x39c0e8, 0.6)); put('p', () => new THREE.IcosahedronGeometry(0.34, 2), HM(0xffffff, 1), 0.09, 2.45, 0);
  } else if (hat === 'beanie') {
    const kn = knitTex(); put('d', () => lathe([[1.05, -0.02], ...domePts(1.05, DH + 0.12, 14, 0.1)]), HM(0x2f7fd6, 1, 0, kn)); put('b', () => lathe(bandPts(1.03, 0.14, -0.14, 0.26)), HM(0x1c5aa8, 1, 0, kn)); put('p', () => new THREE.IcosahedronGeometry(0.27, 2), HM(0xffffff, 1), 0, DH + 0.42, 0);
  } else if (hat === 'cap') {
    put('d', () => lathe([[1.05, -0.06], ...domePts(1.05, DH + 0.04, 14)]), HM(0x2a7de0, 0.8)); put('band', () => lathe(bandPts(1.045, 0.02, -0.08, 0.1)), HM(0x1a5fb4, 0.8)); put('btn', () => new THREE.SphereGeometry(0.08, 12, 8), HM(0xffffff, 0.7), 0, DH + 0.05, 0);
    const pk = put('peak', () => { const na = 24, nr = 6, A = 1.02, pos = [], idx = [], N = nr * 2 + 2; for (let i = 0; i <= na; i++) { const a = (i / na * 2 - 1) * A, len = 0.82 * Math.pow(Math.max(0, Math.cos(a / A * Math.PI / 2)), 0.55); for (let k = 0; k < N; k++) { const under = k > nr, t = (under ? N - 1 - k : k) / nr, x = Math.sin(a) * 1.02, z = Math.cos(a) * 1.02 + len * t; pos.push(x, 0.02 - t * 0.1 - 0.2 * x * x * t - (under ? 0.045 : 0), z); } } for (let i = 0; i < na; i++) for (let k = 0; k < N - 1; k++) { const a = i * N + k, b = a + N; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, HM(0x1a5fb4, 0.8)); pk.castShadow = false;
    const badge = canvasTex('capbadge', 128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#ff6472'; c.beginPath(); c.ellipse(64, 80, 26, 20, 0, 0, 7); c.fill(); for (const [x, y] of [[32, 54], [52, 36], [76, 36], [96, 54]]) { c.beginPath(); c.ellipse(x, y, 10, 13, 0, 0, 7); c.fill(); } });
    const bm = cachedGeo('capbadgeG' + dn, () => { const g = new THREE.PlaneGeometry(0.62, 0.5, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = 0.36 * DH / 0.8 + p.getY(i) * DH, k = Math.sqrt(Math.max(0.05, 1 - (y / (DH + 0.04)) ** 2)) * 1.07; p.setXYZ(i, x, y, Math.sqrt(Math.max(0, k * k - x * x))); } g.computeVertexNormals(); return g; });
    if (!hatMats.has('badge')) hatMats.set('badge', new THREE.MeshStandardMaterial({ map: badge, transparent: true, alphaTest: 0.4, roughness: 0.8 })); mk(bm, hatMats.get('badge'), 0, 0, 0, h, false);
  } else if (hat === 'propeller') {
    const cols = [0xff5a5f, 0xffd23f, 0x3fa7ff, 0x4cc26b];
    for (let i = 0; i < 8; i++) put('s' + i, () => { const pts = [[1.05, -0.08], ...domePts(1.05, DH + 0.04, 12)].map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])); return new THREE.LatheGeometry(pts, 6, i * Math.PI / 4, Math.PI / 4); }, HM(cols[i % 4], 0.7));
    put('r', () => lathe(bandPts(1.03, 0.05, -0.12, 0.06)), HM(0x274690, 0.8));
    const prop = new THREE.Group(); prop.position.y = DH + 0.04; h.add(prop); mk(cylG(0.05, 0.05, 0.36, 10), HM(0x555b66, 0.4, 0.6), 0, 0.14, 0, prop, false); mk(sphG(0.1, 12), HM(0xffd23f, 0.5), 0, 0.34, 0, prop, false);
    for (const s of [-1, 1]) { const b = mk(sphG(0.4, 14), HM(s > 0 ? 0xff5a5f : 0x3fa7ff, 0.5), s * 0.42, 0.32, 0, prop, false); b.scale.set(1, 0.06, 0.34); b.rotation.x = s * 0.35; } P.cos.userData.prop = prop;
  } else if (hat === 'cowboy') {
    const H = dn + 0.62, lea = HM(0xa0672f, 0.75);
    put('b', () => brimGeo(0.96, a => 1.72 + 0.12 * Math.cos(a) ** 2, (a, t) => { const s = Math.abs(Math.sin(a)); return Math.pow(t, 1.8) * (0.62 * s ** 3 - 0.16 * (1 - s)); }), lea);
    put('c', () => { const g = lathe([[1.02, -0.02], [1.02, 0.2], [0.97, H * 0.55], [0.88, H * 0.85], [0.76, H * 0.97], [0.5, H], [0, H]], 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = clamp((y - H * 0.6) / (H * 0.4), 0, 1); p.setY(i, y - t * 0.3 * Math.exp(-((x / 0.22) ** 2)) * (0.75 + 0.25 * z)); p.setX(i, x * (1 - t * 0.26 * clamp(z + 0.45, 0, 1))); } g.computeVertexNormals(); return g; }, lea);
    put('band', () => lathe(bandPts(1.02, 0.04, 0.04, 0.26)), HM(0x4a2a14, 0.6)); const st = put('star', () => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.08 : 0.18; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); }, HM(0xffd257, 0.3, 0.8), 0, 0.17, 1.05); st.castShadow = false;
  } else if (hat === 'tophat') {
    const H = 1.75, silk = HM(0x1c1b22, 0.35);
    put('b', () => brimGeo(0.96, 1.5, (a, t) => t * t * 0.2 * Math.abs(Math.sin(a)), 0.05), silk); put('c', () => lathe([[1.02, -0.02], [0.98, 0.5], [1.0, 1.1], [1.1, H - 0.06], [1.07, H], [0, H]], 44), silk); put('band', () => lathe(bandPts(1.015, 0.035, 0.05, 0.42)), HM(0xd63447, 0.5));
  } else if (hat === 'crown') {
    const gold = HM(0xffc53a, 0.32, 0.4), H = 0.62;
    put('c', () => { const seg = 80, pos = [], idx = []; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, u = (j / seg * 8) % 1, pk = 1 - Math.abs(u - 0.5) * 2, top = H * 0.62 + pk * 0.52, r2 = 1.12 + pk * 0.06; for (const [r, y] of [[1.04, -0.06], [1.07, H * 0.4], [r2, top], [r2 - 0.07, top], [1.0, H * 0.4], [0.98, -0.06]]) pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } for (let j = 0; j < seg; j++) for (let k = 0; k < 5; k++) { const a = j * 6 + k, b = a + 6; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, gold);
    put('v', () => lathe(domePts(0.98, dn + 0.3, 10)), HM(0xb3193d, 0.95)); put('r', () => lathe(bandPts(1.0, 0.13, -0.14, 0.1)), HM(0xffffff, 1));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; put('b', () => new THREE.SphereGeometry(0.075, 12, 8), gold, Math.sin(a) * 1.15, H * 0.62 + 0.57, Math.cos(a) * 1.15); const j = put('j', () => new THREE.SphereGeometry(0.1, 12, 8), HM([0x2bb0ff, 0xff3b5c, 0x3bd16f][i % 3], 0.12, 0.1), Math.sin(a) * 1.08, 0.24, Math.cos(a) * 1.08); j.scale.setScalar(0.9); }
  } else if (hat === 'chef') {
    const wh = HM(0xffffff, 0.9); put('b', () => lathe([[1.03, -0.08], [1.03, 0.75], [0.95, 0.8]], 40), wh);
    put('p', () => { const g = lathe([[0.96, 0.7], [1.2, 0.85], [1.42, 1.12], [1.44, 1.42], [1.2, 1.7], [0.7, 1.84], [0, 1.86]], 72), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.075 * Math.cos(a * 9) * clamp((y - 0.7) * 2.5, 0, 1); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; }, wh);
  } else if (hat === 'viking') {
    const steel = HM(0xaeb6c0, 0.35, 0.75), brass = HM(0xd9a441, 0.4, 0.45), horn = HM(0xf3e3c3, 0.5), tip = HM(0x4a3626, 0.5);
    put('d', () => lathe([[1.05, -0.04], ...domePts(1.05, DH + 0.1, 14)]), steel); put('b', () => lathe(bandPts(1.04, 0.07, -0.12, 0.2)), brass);
    for (const r of [0, Math.PI / 2]) { const rib = put('rib', () => new THREE.TorusGeometry(1.06, 0.05, 6, 32, Math.PI), brass); rib.scale.y = (DH + 0.1) / 1.05; rib.rotation.y = r; }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; put('n', () => new THREE.SphereGeometry(0.045, 8, 6), steel, Math.sin(a) * 1.11, 0.04, Math.cos(a) * 1.11); }
    for (const s of [-1, 1]) { put('h' + s, () => bentHat([[s * 0.86, 0.3, 0, 0.26], [s * 1.2, 0.4, 0, 0.24], [s * 1.5, 0.62, 0, 0.19], [s * 1.68, 0.95, 0, 0.13], [s * 1.7, 1.2, 0, 0.09]], 14), horn); put('t' + s, () => bentHat([[s * 1.7, 1.18, 0, 0.095], [s * 1.68, 1.34, 0, 0.05], [s * 1.64, 1.48, 0, 0.004]], 12), tip); put('c' + s, () => bentHat([[s * 0.95, 0.32, 0, 0.31], [s * 1.12, 0.37, 0, 0.29]], 14), brass); }
  } else if (hat === 'flowers') {
    const leaf = HM(0x4c9a45, 0.9), cols = [0xff86b3, 0xffffff, 0xffd84d, 0xb98cf0]; put('vine', () => new THREE.TorusGeometry(1.03, 0.06, 8, 48).rotateX(Math.PI / 2), leaf);
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.sin(a) * 1.07, 0.04, Math.cos(a) * 1.07); f.rotation.set(0, a, 0); h.add(f); const inr = new THREE.Group(); inr.rotation.x = -0.35; f.add(inr); const big = i % 2 ? 0.8 : 1;
      for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2, p = mk(G('petal', () => new THREE.SphereGeometry(0.12, 10, 8)), HM(cols[i % 4], 0.8), Math.cos(b) * 0.14 * big, Math.sin(b) * 0.14 * big, 0.06, inr, false); p.scale.set(big, big, 0.4); } mk(G('mid', () => new THREE.SphereGeometry(0.085, 10, 8)), HM(i % 4 === 2 ? 0xff9f43 : 0xffb52e, 0.8), 0, 0, 0.11, inr, false);
      for (const s of [-1, 1]) { const l = mk(G('leaf', () => new THREE.SphereGeometry(0.13, 8, 6)), leaf, s * 0.24, -0.04, 0, inr, false); l.scale.set(1, 0.5, 0.2); l.rotation.z = s * 0.5; } }
  } else if (hat === 'santa') {
    const red = HM(0xd4282f, 0.95), fur = HM(0xffffff, 1);
    put('c', () => WACKY.kit.limb([[0, -0.02, 0, 1.05], [0, dn * 0.6, 0, 1.0], [0.04, dn + 0.22, -0.03, 0.82], [0.2, dn + 0.62, -0.1, 0.62], [0.52, dn + 0.92, -0.18, 0.46], [0.94, dn + 0.94, -0.24, 0.33], [1.28, dn + 0.64, -0.28, 0.21], [1.42, dn + 0.3, -0.3, 0.09]], 32), red);
    put('f', () => { const g = lathe(bandPts(1.0, 0.24, -0.16, 0.26), 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.025 * Math.sin(a * 16) + 0.018 * Math.sin(a * 16 + y * 22); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; }, fur); put('p', () => new THREE.IcosahedronGeometry(0.29, 3), fur, 1.46, dn + 0.12, -0.3);
  } else if (hat === 'wizard') {
    const tex = canvasTex('wiz3', 512, 256, (c, w, hh) => { c.fillStyle = '#4a2fa8'; c.fillRect(0, 0, w, hh); c.fillStyle = '#ffd95a'; const R = mkRng(12); for (let i = 0; i < 17; i++) { const x0 = i ? 40 + R() * (w - 80) : 0, y = i ? 20 + R() * (hh - 40) : hh * 0.52, r = i ? 17 + R() * 13 : 34; for (const x of i ? [x0] : [0, w]) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.sin(a) * q * 0.7, y - Math.cos(a) * q); } c.fill(); } } });
    const cl = HM(0xffffff, 0.9, 0, tex); put('b', () => brimGeo(0.96, a => 1.85 + 0.07 * Math.sin(a * 3), (a, t) => t * t * (0.1 * Math.sin(a * 3 + 1) - 0.1), 0.05), HM(0x4a2fa8, 0.9));
    put('c', () => bentHat([[0, -0.02, 0, 1.04], [0, dn * 0.6, 0, 1.0], [0, dn + 0.2, 0, 0.84], [0.02, dn + 0.75, -0.02, 0.62], [0.06, dn + 0.82, -0.04, 0.55], [0.12, dn + 1.3, -0.12, 0.39], [0.2, dn + 1.37, -0.17, 0.33], [0.44, dn + 1.8, -0.36, 0.17], [0.72, dn + 1.98, -0.5, 0.02]], 36), cl); put('band', () => lathe(bandPts(1.02, 0.04, 0.04, 0.3)), HM(0xffc93c, 0.4, 0.5)); const bk = put('bk', () => new THREE.TorusGeometry(0.16, 0.045, 6, 4).rotateZ(Math.PI / 4), HM(0xfff1b8, 0.3, 0.7), 0, 0.17, 1.08); bk.castShadow = false;
  }
}
function seatHat(m, hat) {
  const h = m.parts.hat, P = m.parts; if (!m.meshDog || !hat || hat === 'none') return;
  while (h.children.length) h.remove(h.children[0]); h.scale.set(1, 1, 1); h.rotation.set(0, 0, 0); h.position.set(0, 0, 0);
  const head = P.head, skin = skinOf(head);
  if (HAT_DEPTH[hat] !== undefined) { const f = hatFit(m, hat); if (!f) return; h.position.copy(f.pos); h.rotation.x = HAT_TILT; { const pom = m.breed === 'Poodle' && FLATTENS.has(hat) && !['party', 'crown', 'chef', 'tophat'].includes(hat); const k = hat === 'cone' || pom ? 1.07 : 1;      // a topknot bulges out over the rim
    h.scale.set(f.rx * k, f.s * k, f.rz * k); } hatModel(hat, f.dn, h, P); return; }
  const f = hatFit(m, 'crown'), top = f.top;
  if (hat === 'halo') { const ears = P.ears && P.ears.length && (BAD.BREEDS[BD_KEY[m.breed]] || {}).ears === 'pointy'; h.position.set(0, top.y + (ears ? 0.42 : 0.24), f.cz); const hl = mk(cachedGeo('halo3', () => new THREE.TorusGeometry(0.36, 0.045, 12, 40).rotateX(Math.PI / 2)), new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffc107, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.25 }), 0, 0, 0, h, false); hl.rotation.x = -0.12; }
  else if (hat === 'bow') {
    const a = m.breed === 'Poodle' ? 0.35 : 0.62, d = V3(Math.sin(a), Math.cos(a), 0.18).normalize(), c = V3(0, top.y - 0.45, f.cz), hit = castIn(head, skin, c.clone().addScaledVector(d, 3), d.clone().negate()) || top; h.position.copy(hit).addScaledVector(d, 0.05); h.quaternion.setFromUnitVectors(V3(0, 1, 0), d); h.rotateX(0.25);
    const pk = HM(0xff4f8b, 0.55), dk = HM(0xd8326c, 0.6); for (const s of [-1, 1]) { const l = mk(cachedGeo('bowloop' + s, () => WACKY.kit.limb([[s * 0.02, 0, 0, 0.05], [s * 0.1, 0.01, 0, 0.12], [s * 0.22, 0.03, 0, 0.17], [s * 0.32, 0.04, 0, 0.15], [s * 0.37, 0.04, 0, 0.02]], 18)), pk, 0, 0.04, 0, h, false); l.scale.z = 0.75; const t = mk(cachedGeo('bowtail', () => new THREE.BoxGeometry(0.1, 0.02, 0.26)), dk, s * 0.09, -0.02, 0.17, h, false); t.rotation.set(0.35, s * 0.45, 0); } mk(sphG(0.085, 14), dk, 0, 0.05, 0, h, false).scale.set(0.9, 1, 1.1);
  } else if (hat === 'headphones') {
    const y = m.eyeY + 0.02, z = f.cz - 0.04, side = castIn(head, skin, V3(4, y, z), V3(-1, 0, 0)), floppy = P.ears && (BAD.BREEDS[BD_KEY[m.breed]] || {}).ears !== 'pointy' && !['Pug', 'Bulldog'].includes(m.breed), rx = (side ? side.x : 0.62) + (floppy ? 0.09 : 0), crown = m.breed === 'Poodle' ? castIn(head, skin, V3(0, 4, z - 0.34), V3(0, -1, 0)) : castIn(head, skin, V3(0, 4, z), V3(0, -1, 0)), ry = (crown ? crown.y : top.y) - y + 0.05, bz = m.breed === 'Poodle' ? -0.3 : 0;
    h.position.set(0, y, z); const dk = HM(0x23242e, 0.4), cy = HM(0x39c0e8, 0.45); const band = mk(cachedGeo('hpband' + rx.toFixed(2) + ry.toFixed(2) + bz, () => { const pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI; pts.push(V3(Math.cos(a) * (rx + 0.05), Math.sin(a) * ry, bz * Math.sin(a))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8); }), dk, 0, 0, 0, h, false); band.scale.z = 1;
    for (const s of [-1, 1]) { const c = grp(h, s * (rx + 0.03), 0, 0); c.rotation.z = -s * 0.06; mk(cylG(0.19, 0.17, 0.1, 26), dk, 0, 0, 0, c, false).rotation.z = s * Math.PI / 2; mk(cylG(0.2, 0.2, 0.09, 26), cy, s * 0.08, 0, 0, c, false).rotation.z = Math.PI / 2; mk(cylG(0.11, 0.11, 0.1, 20), HM(0xffffff, 0.5), s * 0.085, 0, 0, c, false).rotation.z = Math.PI / 2; }
  }
}
// ---------- neckwear: follows the real outline of the neck, just under the chin ----------
function neckFit(m) {
  if (NECKFIT[m.breed]) return NECKFIT[m.breed];
  const T = m.parts.torso, skin = skinOf(T); if (!skin) return null; T.updateWorldMatrix(true, false); skin.updateWorldMatrix(true, false);
  const y0 = m.parts.arms[0].position.y + 0.12 - m.hipY, hit = (a, y) => castIn(T, skin, V3(Math.sin(a) * 4, y, Math.cos(a) * 4), V3(-Math.sin(a), 0, -Math.cos(a)));
  return (NECKFIT[m.breed] = { y0, hit, loops: new Map() });
}
// the front hangs a touch lower than the back, like a real collar
const neckDrop = a => -0.045 * Math.cos(a);
function neckLoop(m, prof, dy = 0, seg = 48) {
  const F = neckFit(m), key = m.breed + dy, T = m.parts.torso, skin = skinOf(T); let L = F.loops.get(key);
  if (!L) { T.updateWorldMatrix(true, false); skin.updateWorldMatrix(true, false); L = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, y = F.y0 + dy + neckDrop(a), p = castIn(T, skin, V3(Math.sin(a) * 4, y, Math.cos(a) * 4), V3(-Math.sin(a), 0, -Math.cos(a))); L.push([a, y, p ? Math.hypot(p.x, p.z) : 0.27]); } F.loops.set(key, L); }
  const pos = [], idx = [], N = prof.length; for (const [a, y, r] of L) for (const [o, u] of prof) pos.push(Math.sin(a) * (r + o + coatOf(m) * 0.8), y + u, Math.cos(a) * (r + o + coatOf(m) * 0.8));
  for (let i = 0; i < L.length; i++) for (let k = 0; k < N; k++) { const a = i * N + k, a2 = i * N + (k + 1) % N, b = ((i + 1) % L.length) * N + k, b2 = ((i + 1) % L.length) * N + (k + 1) % N; idx.push(a, b, a2, b, b2, a2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const tubeProf = (out, up, c = 0.4) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [out * c + Math.cos(a) * out, Math.sin(a) * up]; });
const neckAt = (m, a, dy = 0, out = 0) => { if (out > 0) out += coatOf(m); const F = neckFit(m), T = m.parts.torso, skin = skinOf(T), y = F.y0 + dy + neckDrop(a); T.updateWorldMatrix(true, false); skin.updateWorldMatrix(true, false); const p = castIn(T, skin, V3(Math.sin(a) * 4, y, Math.cos(a) * 4), V3(-Math.sin(a), 0, -Math.cos(a))), r = (p ? Math.hypot(p.x, p.z) : 0.27) + out; return V3(Math.sin(a) * r, y, Math.cos(a) * r); };
// cloth laid over the chest: (u, v) goes to an angle round the body and a drop down it
function drape(m, angleOf, dropOf, nu, nv, out) {
  const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, p = neckAt(m, angleOf(u, v), -dropOf(u, v), out(u, v)); pos.push(p.x, p.y, p.z); uv.push(i / nu, 1 - v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function seatNeck(m, bd) {
  const n = m.parts.neckCos, T = m.parts.torso; if (!m.meshDog || !T || !neckFit(m)) return; if (n.parent !== T) T.add(n); n.position.set(0, 0, 0); n.scale.set(1, 1, 1); n.rotation.set(0, 0, 0);
  n.userData.band = bd; while (n.children.length) n.remove(n.children[0]); if (!bd || bd === 'none') return;
  const G = (k, make) => cachedGeo('neck3' + m.breed + bd + k, make), put = (k, make, mat) => mk(G(k, make), mat, 0, 0, 0, n, false), at = (geo, mat, a, dy, out) => { const o = mk(geo, mat, 0, 0, 0, n, false); o.position.copy(neckAt(m, a, dy, out)); o.rotation.y = a; return o; };
  if (['red', 'blue', 'camo', 'gold'].includes(bd)) {
    const tex = canvasTex('band3' + bd, 256, 256, (c, w, h) => { const base = { red: '#e23b3b', blue: '#2b7fe0', camo: '#6b7a45', gold: '#f2bd36' }[bd]; c.fillStyle = base; c.fillRect(0, 0, w, h); const R = mkRng(5); if (bd === 'camo') for (let i = 0; i < 46; i++) { c.fillStyle = ['#44522c', '#8c9660', '#3a3122'][i % 3]; c.beginPath(); c.ellipse(R() * w, R() * h, 14 + R() * 22, 8 + R() * 12, R() * 3, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(255,255,255,0.92)'; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const px = (x + (y % 2) / 2 + 0.25) * 44, py = (y + 0.5) * 44; c.beginPath(); c.ellipse(px, py + 4, 6, 5, 0, 0, 7); c.fill(); for (const [dx, dy] of [[-7, -3], [-2.5, -7], [2.5, -7], [7, -3]]) { c.beginPath(); c.arc(px + dx, py + dy, 2.4, 0, 7); c.fill(); } } } });
    const plain = HM({ red: 0xe23b3b, blue: 0x2b7fe0, camo: 0x6b7a45, gold: 0xf2bd36 }[bd], 0.9), cloth = HM(0xffffff, 0.9, 0, tex);
    put('roll', () => neckLoop(m, tubeProf(0.045, 0.055)), plain); put('tri', () => drape(m, (u, v) => u * 1.15 * (1 - v) + u * 0.02, (u, v) => v * 0.4, 16, 10, (u, v) => 0.035 + 0.012 * Math.cos(u * 9) * (1 - v)), cloth);
    const k = at(sphG(0.075, 12), plain, Math.PI, 0, 0.07); k.scale.set(1, 0.8, 0.8); for (const s of [-1, 1]) { const t = at(cachedGeo('knot3', () => new THREE.ConeGeometry(0.055, 0.2, 8)), plain, Math.PI + s * 0.2, -0.06, 0.09); t.rotation.set(0.5, Math.PI + s * 0.2, s * 0.6); }
  } else if (bd === 'rainbow') [0xff4757, 0xff9f43, 0xffe14d, 0x3bd16f, 0x3f8cff, 0xa55eea].forEach((c, i) => put('r' + i, () => neckLoop(m, tubeProf(0.028, 0.02), 0.05 - i * 0.032), HM(c, 0.7)));
  else if (bd === 'bowtie') {
    put('b', () => neckLoop(m, tubeProf(0.022, 0.035)), HM(0xffffff, 0.8)); const b = grp(n, 0, 0, 0); b.position.copy(neckAt(m, 0, -0.02, 0.07)); const rd = HM(0xd9293a, 0.45), dk = HM(0xa81c2b, 0.5);
    for (const s of [-1, 1]) { const w = mk(cachedGeo('btie' + s, () => WACKY.kit.limb([[s * 0.01, 0, 0, 0.05], [s * 0.08, 0, 0, 0.07], [s * 0.18, 0, 0, 0.115], [s * 0.24, 0, 0, 0.12], [s * 0.255, 0, 0, 0.01]], 14)), rd, 0, 0, 0, b, false); w.scale.z = 0.45; } mk(boxG(0.075, 0.095, 0.09), dk, 0, 0, 0.01, b, false);
  } else if (bd === 'scarf') {
    const wool = HM(0x2fae9e, 1, 0, canvasTex('scarf3', 64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,1)'; for (let y = 0; y < h; y += 8) { c.fillStyle = `rgba(0,0,0,${y % 16 ? 0.12 : 0})`; c.fillRect(0, y, w, 8); } })), st = HM(0xf4efe2, 1), plain = HM(0x2fae9e, 1);
    put('a', () => neckLoop(m, tubeProf(0.085, 0.075), 0.02), plain); put('b', () => neckLoop(m, tubeProf(0.085, 0.065), -0.07), plain); const k = at(sphG(0.1, 14), plain, 0.42, -0.04, 0.13); k.scale.set(0.9, 1.05, 0.75);
    [[0.36, 0.46], [0.6, 0.36]].forEach(([a, len], i) => { put('t' + i, () => drape(m, (u, v) => a + u * 0.17, (u, v) => 0.08 + v * len, 4, 10, () => 0.075 + i * 0.012), wool); put('s' + i, () => drape(m, (u, v) => a + u * 0.175, (u, v) => 0.08 + len * (0.74 + v * 0.12), 4, 2, () => 0.083 + i * 0.012), st); });
  } else if (bd === 'rosette') {      // for winning the Road to Best in Show
    const sat = HM(0x6a2fb0, 0.45), gd = HM(0xffc93c, 0.3, 0.5), cr = HM(0xfff3d6, 0.7); put('c', () => neckLoop(m, tubeProf(0.03, 0.045)), sat); const b = grp(n, 0, 0, 0); b.position.copy(neckAt(m, 0, -0.1, 0.085)); b.rotation.x = -0.12;
    const frill = (r, k, d) => cachedGeo('frill' + r, () => { const g = new THREE.CylinderGeometry(r, r, 0.022, k * 4, 1).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = Math.hypot(x, y); if (q > r * 0.5) { const w = Math.cos(Math.atan2(y, x) * k); p.setXYZ(i, x * (1 + 0.07 * w), y * (1 + 0.07 * w), p.getZ(i) + d * w); } } g.computeVertexNormals(); return g; });
    for (const s of [-1, 1]) { const t = mk(cachedGeo('rostail', () => { const q = new THREE.Shape(); q.moveTo(-0.045, 0); q.lineTo(0.045, 0); q.lineTo(0.05, -0.3); q.lineTo(0, -0.25); q.lineTo(-0.05, -0.3); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false }); }), s < 0 ? sat : gd, s * 0.035, -0.06, -0.012, b, false); t.rotation.z = s * 0.2; }
    mk(frill(0.165, 16, 0.012), sat, 0, 0, 0.005, b, false); mk(frill(0.125, 14, 0.009), cr, 0, 0, 0.024, b, false); mk(cachedGeo('rosmid', () => new THREE.CylinderGeometry(0.08, 0.085, 0.03, 26).rotateX(Math.PI / 2)), gd, 0, 0, 0.04, b, false); mk(sphG(0.026, 10), sat, 0, -0.012, 0.058, b, false).scale.set(1.25, 1, 0.5); for (const [x, y] of [[-0.036, 0.012], [-0.013, 0.032], [0.013, 0.032], [0.036, 0.012]]) mk(sphG(0.0125, 8), sat, x, y, 0.057, b, false).scale.z = 0.5;
  } else if (bd === 'tag1' || bd === 'tag2' || bd === 'tag3') {      // for getting a dog to level 3, 6 and 10
    const [mt, cl] = { tag1: [0xc0793f, 0x7a4a2c], tag2: [0xd5dbe2, 0x2f5f9e], tag3: [0xffc93c, 0x8a1f3a] }[bd], M = HM(mt, 0.28, 0.6), D = HM(0x3a2a22, 0.7), big = bd === 'tag3' ? 1.2 : 1; put('c', () => neckLoop(m, [[0, -0.042], [0.034, -0.042], [0.043, 0], [0.034, 0.042], [0, 0.042]]), HM(cl, 0.75)); const b = grp(n, 0, 0, 0); b.position.copy(neckAt(m, 0, -0.14, 0.075)); b.rotation.x = -0.1; b.scale.setScalar(big);
    mk(torG(0.028, 0.01, 12), M, 0, 0.115, -0.01, b, false); mk(cachedGeo('tagdisc', () => new THREE.CylinderGeometry(0.105, 0.105, 0.022, 30).rotateX(Math.PI / 2)), M, 0, 0, 0, b, false); mk(cachedGeo('tagrim', () => new THREE.TorusGeometry(0.102, 0.013, 8, 30)), M, 0, 0, 0.004, b, false); mk(sphG(0.034, 10), D, 0, -0.018, 0.012, b, false).scale.set(1.2, 1, 0.35); for (const [x, y] of [[-0.047, 0.016], [-0.017, 0.043], [0.017, 0.043], [0.047, 0.016]]) mk(sphG(0.0155, 8), D, x, y, 0.012, b, false).scale.z = 0.4;
  } else if (bd === 'medal') {      // for finishing Today's run on five days
    const gd = HM(0xffc93c, 0.28, 0.6), rb = HM(0x2f7fd6, 0.7), wh = HM(0xf6f3ea, 0.7); put('c', () => neckLoop(m, tubeProf(0.026, 0.04)), rb); put('v', () => drape(m, (u, v) => u * 0.34 * (1 - v * 0.62), (u, v) => v * 0.26, 6, 6, () => 0.05), rb); put('w', () => drape(m, (u, v) => u * 0.1 * (1 - v * 0.62), (u, v) => v * 0.26, 2, 6, () => 0.056), wh); const b = grp(n, 0, 0, 0); b.position.copy(neckAt(m, 0, -0.33, 0.075));
    mk(cachedGeo('meddisc', () => new THREE.CylinderGeometry(0.115, 0.115, 0.026, 32).rotateX(Math.PI / 2)), gd, 0, 0, 0, b, false); mk(cachedGeo('medstar', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.034 : 0.076; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }); }), HM(0xe8982a, 0.35, 0.5), 0, 0, 0.012, b, false);
  } else if (bd === 'spiked') {
    put('c', () => neckLoop(m, [[0, -0.055], [0.04, -0.055], [0.05, 0], [0.04, 0.055], [0, 0.055]]), HM(0x24232a, 0.45)); const sp = cachedGeo('spike3', () => new THREE.ConeGeometry(0.04, 0.12, 10).rotateX(Math.PI / 2)), mt = HM(0xdfe5ea, 0.25, 0.85); for (let i = 0; i < 12; i++) at(sp, mt, i / 12 * Math.PI * 2, 0, 0.1);
  } else if (bd === 'bell') {
    put('c', () => neckLoop(m, [[0, -0.045], [0.035, -0.045], [0.045, 0], [0.035, 0.045], [0, 0.045]]), HM(0xe23b3b, 0.7)); const b = grp(n, 0, 0, 0); b.position.copy(neckAt(m, 0, -0.12, 0.09)); const gd = HM(0xffc53a, 0.3, 0.45), dk = HM(0x3a2a12, 0.6); mk(torG(0.035, 0.012, 12), gd, 0, 0.1, -0.02, b, false); mk(sphG(0.095, 18), gd, 0, 0, 0, b, false); mk(cachedGeo('bellrim', () => new THREE.TorusGeometry(0.095, 0.014, 6, 24).rotateX(Math.PI / 2)), gd, 0, 0, 0, b, false); mk(boxG(0.02, 0.05, 0.02), dk, 0, -0.06, 0.075, b, false); mk(sphG(0.02, 8), dk, 0, -0.03, 0.092, b, false);
  } else if (bd === 'cape') {
    const red = HM(0xd32f3a, 0.75), tail = m.parts.tail, len = clamp(neckFit(m).y0 - (tail.position.y - m.hipY) - 0.18, 0.45, 0.95); put('c', () => neckLoop(m, tubeProf(0.03, 0.04)), HM(0xffc53a, 0.3, 0.45)); const cl = at(cachedGeo('clasp3', () => new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18).rotateX(Math.PI / 2)), HM(0xffc53a, 0.3, 0.45), 0, 0, 0.07); cl.castShadow = false;
    put('k', () => { const nu = 20, nv = 12, pos = [], idx = [], back = neckAt(m, Math.PI), rx = Math.abs(neckAt(m, Math.PI / 2).x) + 0.04 + coatOf(m) * 0.6; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, w = rx + v * 0.24, x = u * w, bow = (1 - u * u), y = back.y - v * len + 0.03 * Math.cos(u * 10) * v, body = castIn(m.parts.torso, skinOf(m.parts.torso), V3(x, y, -4), V3(0, 0, 1)); pos.push(x, y, Math.min(-(Math.abs(back.z) + 0.05) * (0.25 + 0.75 * Math.sqrt(bow + 0.02)) - Math.sqrt(v) * (0.24 + 0.06 * v), body ? body.z - 0.09 - coatOf(m) : 0) - 0.035 * Math.cos(u * 10) * v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, red);
  }
}

// sit the eyes on the skin of the head: find where the face surface really is at eye height and move the face there
const _rc = new THREE.Raycaster();
function seatFace(m) {
  const P = m.parts, head = P.head; if (!head || !P.face) return;
  const skin = head.children.find(c => c.isMesh && c.geometry && c.geometry.attributes.position && c.geometry.attributes.position.count > 200); if (!skin) return;
  if (m._faceZ === undefined) {
    const g = m.group, sv = g.scale.clone(), pv = g.position.clone(), rv = g.rotation.clone(); g.scale.set(1, 1, 1); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const s = m.faceS, y = P.face.position.y + 0.02 * s, hits = [];
    for (const ex of [-0.2 * s, 0.2 * s, -0.12 * s, 0.12 * s]) {
      const o = head.localToWorld(new THREE.Vector3(ex, y, 3)), d = head.localToWorld(new THREE.Vector3(ex, y, -3)).sub(o).normalize();
      _rc.set(o, d); const h = _rc.intersectObject(skin, false)[0]; if (h) hits.push(head.worldToLocal(h.point.clone()).z);
    }
    g.scale.copy(sv); g.position.copy(pv); g.rotation.copy(rv); g.updateMatrixWorld(true);
    m._faceZ = hits.length ? Math.min(...hits.slice(0, 2)) : null;
  }
  if (m._faceZ !== null) P.face.position.z = m._faceZ - 0.58 * m.faceS - 0.008 * m.faceS;   // resting just on the eyes
  const st = P.face.children.find(c => c.name === 'strap'); if (st) { const f = m.faceS; st.position.z = -P.face.position.z / f; st.scale.set(0.7 * m.widthS / f / 0.58, 0.63 / f / 0.58, 1); }   // the goggle strap goes round the head
}

// ===== Bark Arena Dogs (from bark-dogs.js): 8 breeds built from smooth shapes, painted fur, shell fur =====
