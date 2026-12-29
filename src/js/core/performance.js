// Merge everything that never moves. What moves is found by running the animations and watching which parts change.
const _im = new THREE.Matrix4(), foldMats = new Map();
function foldOf(m) {
  let f = m.userData.fold; if (f !== undefined) return f; const plain = m.type === 'MeshStandardMaterial' && !m.map && !m.bumpMap && !m.normalMap && !m.roughnessMap && !m.emissiveMap && !m.alphaMap && !m.transparent && !m.vertexColors && !m.flatShading && m.side === THREE.FrontSide && m.emissive.getHex() === 0 && m.envMapIntensity === 1 && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
  if (plain && [...matCache.values()].includes(m)) { const r = Math.round(m.roughness * 8) / 8, k = Math.round(m.metalness * 6) / 6, id = r + '/' + k; if (!foldMats.has(id)) foldMats.set(id, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, metalness: k, vertexColors: true })); f = foldMats.get(id); } else f = null;
  return (m.userData.fold = f);
}
function mergeRigid(root, sample, opt = {}) {
  const nodes = []; root.traverse(o => { if (o !== root) nodes.push(o); });
  const sig = o => `${o.position.x},${o.position.y},${o.position.z},${o.rotation.x},${o.rotation.y},${o.rotation.z},${o.scale.x},${o.scale.y},${o.scale.z},${o.visible}`;
  const moving = new Set(), s0 = nodes.map(sig);
  if (sample) for (let k = 0; k < 6; k++) { sample(k); nodes.forEach((o, i) => { if (!moving.has(o) && sig(o) !== s0[i]) moving.add(o); }); }
  root.updateMatrixWorld(true);
  const buckets = new Map(), skip = opt.skip || (() => false), inner = HALF + 2, v = new THREE.Vector3();
  const visit = (o, owner) => {
    if (o !== root && (skip(o) || !o.visible)) return;
    const own2 = moving.has(o) ? o : owner;
    if (o.isMesh && !moving.has(o) && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.userData.keep && o.renderOrder === 0 && o.geometry && o.geometry.attributes.position && !(o.material.transparent && opt.solidOnly) && o.matrixWorld.determinant() > 0) {
      let sec = ''; if (opt.sectors) { v.setFromMatrixPosition(o.matrixWorld); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius; sec = r > HALF ? 'all' : Math.max(Math.abs(v.x), Math.abs(v.z)) < inner ? 'in' : Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 'e' : 'w') : (v.z > 0 ? 's' : 'n'); }
      const g = o.geometry, F = opt.cache || g.attributes.color ? null : foldOf(o.material), key = own2.uuid + (F ? F.uuid : o.material.uuid + Object.keys(g.attributes).sort().map(a => a + g.attributes[a].itemSize).join()) + (g.index ? 'i' : 'n') + o.castShadow + o.receiveShadow + sec;
      let b = buckets.get(key); if (!b) buckets.set(key, b = { owner: own2, list: [], F }); b.list.push(o);
    }
    for (const c of o.children) visit(c, own2);
  };
  visit(root, root);
  let ci = 0;
  for (const { owner, list, F } of buckets.values()) {
    if (list.length < 2) continue;
    const slot = ci++; let mg = opt.cache && opt.cache[slot];
    if (!mg) {
    _im.copy(owner.matrixWorld).invert();
    const geos = list.map(o => { const g = new THREE.BufferGeometry(); for (const a in o.geometry.attributes) if (!F || a === 'position' || a === 'normal') g.setAttribute(a, o.geometry.attributes[a].clone()); if (F) { const c = o.material.color, n = g.attributes.position.count, q = new Uint16Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = c.r * 65535; q[i * 3 + 1] = c.g * 65535; q[i * 3 + 2] = c.b * 65535; } g.setAttribute('color', new THREE.BufferAttribute(q, 3, true)); } if (o.geometry.index) g.setIndex(o.geometry.index.clone()); return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(_im, o.matrixWorld)); });
    mg = mergeGeometries(geos, false); if (!mg) continue; if (opt.cache) opt.cache[slot] = mg; }
    const m = new THREE.Mesh(mg, F || list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.userData.mergedGeo = !opt.cache; owner.add(m);
    for (const o of list) { if (!o.parent) continue; if (o.children.length) { o.geometry = EMPTY_G; } else o.parent.remove(o); }
  }
}
const EMPTY_G = new THREE.BufferGeometry(); EMPTY_G.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
{ let oldKeys = null;
  const bBA5 = buildArena; buildArena = function (key, layout) {
    // free the last arena's memory; anything still shared is simply uploaded again when next used
    const old = arenaGroup, before = new Set(geoCache.keys());
    const shared = new Set(); for (const c of [matCache, texMatCache]) for (const m of c.values()) if (m && m.isMaterial) texOf(m).forEach(t => shared.add(t)); for (const v of texCache.values()) if (v) (v.isTexture ? [v] : [v.map, v.normalMap]).forEach(t => shared.add(t));
    if (old) old.traverse(o => { if (o.geometry && o.geometry !== EMPTY_G) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) for (const t of texOf(m)) if (!shared.has(t)) t.dispose(); /* one-off copies, like each tower's windows */ if (o.isInstancedMesh) o.dispose(); if (o.material && o.material.map && o.material.map.userData && o.material.map.userData.tmp) { o.material.map.dispose(); o.material.dispose(); } });
    if (oldKeys) { for (const k of oldKeys) geoCache.delete(k); before.clear(); for (const k of geoCache.keys()) before.add(k); }
    const r = bBA5(key, layout);
    oldKeys = [...geoCache.keys()].filter(k => !before.has(k));
    try {
      const own3 = new Set(obstacles.map(o => o.mesh)); own3.add(zoneMesh); own3.add(zoneRing);
      const big = o => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters && o.geometry.parameters.width >= ARENA - 0.01;
      const anims = backdropAnim.slice(), fanA = fans.map(f => f.rotation.y);
      mergeRigid(arenaGroup, k => { for (const f of anims) { try { f(k * 1371 + 113); } catch (e) {} } }, { skip: o => own3.has(o) || big(o), sectors: true });
      for (const o of obstacles) mergeRigid(o.mesh, k => { for (const f of fans) f.rotation.y += 0.7; LIFE.sample(o, k); });
      fans.forEach((f, i) => { f.rotation.y = fanA[i]; });
      arenaGroup.traverse(o => { if (o.isMesh && o.castShadow && Math.max(Math.abs(o.position.x), Math.abs(o.position.z)) > HALF + 14) o.castShadow = false; });
    } catch (e) { console.warn('merge', e); }
    return r;
  };
}
// hats, glasses and weapons: dozens of little parts become a few
{ const bAC5 = applyCosmetics; applyCosmetics = function (m, cos) {
  if (m && m.parts) for (const g of [m.parts.hat, m.parts.face, m.parts.neckCos, m.parts.cos]) if (g) g.traverse(o => { if (o.userData.mergedGeo) o.geometry.dispose(); });
  bAC5(m, cos); if (!m || !m.parts) return;
  const pr = m.parts.cos && m.parts.cos.userData.prop, spin = () => { if (pr) pr.rotation.y += 0.6; };
  for (const g of [m.parts.hat, m.parts.face, m.parts.neckCos]) if (g && g.children.length) { try { mergeRigid(g, spin); } catch (e) { console.warn('hat merge', e); } }
}; }
const weaponGeo = {};
{ const bRM = Player.prototype.removeModel; Player.prototype.removeModel = function () { if (this.model && this.model.parts) for (const g of [this.model.parts.hat, this.model.parts.face, this.model.parts.neckCos]) if (g) g.traverse(o => { if (o.userData.mergedGeo) o.geometry.dispose(); }); return bRM.call(this); }; }
{ const bBW5 = buildWeaponModel; buildWeaponModel = function (type) {
  const w = bBW5(type), root = w && w.isObject3D ? w : null; if (!root) return w;
  try { const bk = root.userData.barker || root.userData.anim; mergeRigid(root, bk ? k => bk.pose(k / 5) : null, { cache: weaponGeo[type] || (weaponGeo[type] = []) }); if (bk) bk.pose(0); } catch (e) { console.warn('weapon merge', e); }
  return w;
}; }
// the sky is painted last, so only the bits you can actually see get drawn
if (window.__skyDome) window.__skyDome.renderOrder = 900;
// glow is soft anyway, so work it out at half size
{ const bs = bloomPass.setSize.bind(bloomPass); bloomPass.setSize = (w, h) => (settings.quality === 'high' ? bs(w, h) : bs(Math.round(w / 2), Math.round(h / 2))); composer.setSize(innerWidth, innerHeight); }
// shadows refresh every other frame unless graphics are set to High
let shadowTick = 0; renderer.shadowMap.autoUpdate = false;
onFrame(function (dt, t) { if (settings.quality === 'high' || (shadowTick++ & 1) === 0) renderer.shadowMap.needsUpdate = true; });
// automatic quality steps down gently: sharpness first, then shadows and glow, then the light mode
autoQuality = function (now) {
  const d = now - perf.last; perf.last = now;
  if (settings.quality !== 'auto' || (state !== 'playing' && state !== 'air') || document.hidden || d > 250) return;
  perf.n++; perf.ms += d; if (perf.n < 150) return;
  const avg = perf.ms / perf.n; perf.n = 0; perf.ms = 0; if (avg <= 21 || window.__autoLow) return;
  if (!perf.noFur && settings.fur !== 'off' && dogFurPlay()) { perf.noFur = 1; return; }      // the fur goes first: you'd miss the sharpness more
  const pr = v => { renderer.setPixelRatio(v); composer.setPixelRatio(v); composer.setSize(innerWidth, innerHeight); }, cur = renderer.getPixelRatio();
  if (cur > 1.05) return pr(Math.max(1, cur * 0.75));
  if (perf.stage === 0) { perf.stage = 1; sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } return; }
  if (avg <= 25) return;
  if (perf.stage === 1) { perf.stage = 2; bloomOn = false; return; }
  perf.stage = 3; window.__autoLow = true; applyQuality2(); killFeed('⚡ Graphics turned down automatically to keep things smooth (change it in 🔧 Settings)');
};
// replays are recorded from a small copy of the picture instead of the full-size screen
const repCv = document.createElement('canvas'), repCx = repCv.getContext('2d', { alpha: false }); let repLast = 0;
function afterRender(now) {
  if (!replay.ok || !replay.recs.length || now - repLast < 40) return; repLast = now;
  const c = renderer.domElement, h = 540, w = Math.round(h * c.width / c.height / 2) * 2; if (repCv.width !== w || repCv.height !== h) { repCv.width = w; repCv.height = h; }
  try { repCx.drawImage(c, 0, 0, w, h); } catch (e) {}
}


// ================= DOGDAYS: MAIN MENU =================
