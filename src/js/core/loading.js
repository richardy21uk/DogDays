// 52. LOADING: arenas are painted in small slices, so nothing freezes, and nobody starts before they can see
// =====================================================================
// a few pictures are on the go at once, because each has to wait for its helpers now and then
const pumpTex = ms => {
  const t = performance.now(); let i = 0, moved = false; texCrew.now = ms >= 1000 || !texCrew.L.length;
  try { while (texQ.length && performance.now() - t < ms) { if (i >= Math.min(6, texQ.length)) { if (!moved && !texLend()) break; i = 0; moved = false; } const r = texQ[i].next(); if (r.done) { texQ.splice(i, 1); moved = true; } else if (r.value === TEX_WAIT) i++; else moved = true; } } finally { texCrew.now = false; }
  if (texLate && !texQ.length) lateDone();
};
// letting go: once an arena is up, anything only used by arenas older than the last few is dropped. It gets painted again if that arena comes back
const lastBuilt = new Map();
const texOf = m => { const r = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) r.push(v); } return r; };
function letGo() {
  const keep = touchMode || settings.quality === 'low' ? 3 : 4, L = [...lastBuilt]; if (L.length <= keep || texQ.length) return 0; const cut = L[L.length - keep][1], old = c => [...c.keys()].filter(k => c.at.get(k) < cut), used = new Set();
  const mark = m => texOf(m).forEach(t => used.add(t.source)); scene.traverse(o => { if (o.material) [].concat(o.material).forEach(mark); }); if (scene.environment) used.add(scene.environment.source);
  for (const c of [matCache, texMatCache]) for (const [k, m] of c) if (m && m.isMaterial && !(c.at.get(k) < cut)) mark(m);
  let n = 0; for (const c of [matCache, texMatCache]) for (const k of old(c)) { const m = Map.prototype.get.call(c, k); if (m && m.isMaterial) { const T = texOf(m); if (T.length && !T.some(t => used.has(t.source))) { c.delete(k); T.forEach(t => t.dispose()); } } }
  for (const k of old(texCache)) { const v = Map.prototype.get.call(texCache, k), T = v && v.isTexture ? [v] : [v && v.map, v && v.normalMap].filter(Boolean); if (T.length && !T.some(t => used.has(t.source))) { texCache.delete(k); T.forEach(t => t.dispose()); n++; } }
  for (const [k, at] of L) if (at < cut) { warm.delete(k); lastBuilt.delete(k); } return n;
}
const loader = { on: false, quiet: false, phase: '', total: 0, t0: 0, first: true };
{ const st = document.createElement('style'); st.textContent = '#loadBox{position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);z-index:46;min-width:240px;padding:10px 18px 12px;border-radius:16px;background:rgba(18,15,44,.9);color:#fff;font-weight:700;text-align:center;pointer-events:none}#loadBox u{display:block;height:7px;margin-top:8px;border-radius:9px;background:rgba(255,255,255,.14);overflow:hidden}#loadBox i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#4fd8ea,#ffe08a)}'; document.head.appendChild(st); const d = document.createElement('div'); d.id = 'loadBox'; d.className = 'hidden'; d.setAttribute('role', 'status'); d.innerHTML = '<span></span><u><i></i></u>'; document.body.appendChild(d); }
{ const b = buildArena; buildArena = function (key, layout) { texStream = useClock.build = true; lastBuilt.delete(key); lastBuilt.set(key, ++useClock.n); try { return b(key, layout); } finally { texStream = useClock.build = false; if (!loader.quiet) Object.assign(loader, { on: true, early: false, phase: 'paint', total: Math.max(1, texQ.length), t0: performance.now() }); } }; }
// get the shaders ready off to one side while the old picture stays up
// compile() only knows about what's in the scene. The shadows, the bloom and the look are drawn with materials of their own, so there's a stand-in for each of those here
const prepScene = new THREE.Scene(), prepPosts = new THREE.Scene(), prepDepth = new Map(), prepQuad = new THREE.PlaneGeometry(2, 2); let prepPost = false;
function prepExtras() {
  prepScene.clear(); prepPosts.clear(); const flip = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
  if (renderer.shadowMap.enabled) scene.traverse(o => { if (!o.isMesh || !o.castShadow || o.customDepthMaterial) return; for (const m of [].concat(o.material)) { if (!m || !m.isMaterial) continue; const side = m.shadowSide ?? flip[m.side], k = [side, !!m.map, m.map && m.map.channel, !!m.alphaMap, m.alphaTest > 0, !!o.isInstancedMesh, !!(o.isInstancedMesh && o.instanceColor)].join(); if (prepDepth.has(k)) continue;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest }), q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, d, 1) : new THREE.Mesh(o.geometry, d); if (o.isInstancedMesh && o.instanceColor) q.instanceColor = o.instanceColor; prepDepth.set(k, d); prepScene.add(q); } });
  if (bloomOn && !prepPost) { prepPost = true; const seen = new Set(), take = v => { if (!v || typeof v !== 'object') return; if (v.isMaterial) seen.add(v); else if (v.isMesh) take(v.material); else if (Array.isArray(v)) v.forEach(take); else if (v._mesh) take(v._mesh); }; for (const p of composer.passes) for (const k in p) take(p[k]); seen.add(aoMat); for (const m of seen) prepPosts.add(new THREE.Mesh(prepQuad, m)); }
}
function compileScene() { const old = renderer.getRenderTarget(); renderer.setRenderTarget(bloomOn ? sceneRT : null); try { if (!loader.quiet) { if (ambKey !== themeKey) setupAmbient(); if (loader.first) { updateCamera(1, performance.now()); dogFurTick(); } } renderer.compile(scene, camera); prepExtras(); if (prepScene.children.length) { const fog = scene.fog; scene.fog = null; try { renderer.compile(prepScene, camera, scene); } finally { scene.fog = fog; } }      // shadows don't know about fog
    if (prepPosts.children.length) { renderer.compile(prepPosts, camera); const last = composer.passes[composer.passes.length - 1]; prepPosts.children.slice().forEach(o => { if (o.material !== last.material && !(last.fsQuad && last.fsQuad.material === o.material)) prepPosts.remove(o); }); renderer.setRenderTarget(null); renderer.compile(prepPosts, camera); prepPosts.clear(); } prepScene.clear(); } catch (e) { console.warn('shaders', e); } finally { renderer.setRenderTarget(old); } }
const shadersReady = () => renderer.info.programs.every(p => !p.isReady || p.isReady());
// The first time in, what the menu's camera can see is painted first, and that's all anybody waits for. The rest is finished off in the first second or two
const _lf = new THREE.Frustum(), _lm = new THREE.Matrix4(); let texLate = null;
function seenFirst() {
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true); _lf.setFromProjectionMatrix(_lm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const S = new Set();
  scene.traverseVisible(o => { if (!o.material || (o.isMesh && !o.isInstancedMesh && o.frustumCulled && !_lf.intersectsObject(o))) return; for (const m of [].concat(o.material)) for (const t of texOf(m)) S.add(t.source); });
  const see = j => !j.set || S.has(j.set.map.source) || S.has(j.set.normalMap.source), A = texQ.filter(see), B = texQ.filter(j => !see(j)); texQ.length = 0; texQ.push(...A, ...B); loader.rest = B.length; loader.total = Math.max(1, A.length);
}
// copies of a picture (the same one laid out at another size) have to be told when it's been finished
function lateDone() { const L = texLate; texLate = null; const S = new Set(L.flatMap(s => [s.map.source, s.normalMap.source])), own2 = new Set(L.flatMap(s => [s.map, s.normalMap])), done = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const t of texOf(m)) if (S.has(t.source) && !own2.has(t) && !done.has(t)) { done.add(t); t.needsUpdate = true; } }); }
function stepLoad() {
  // the shaders don't need the pictures, so the graphics card can start on them while those are still being painted
  if (loader.phase === 'paint') { if (!loader.early) { loader.early = true; loader.rest = 0; compileScene(); if (loader.first && !loader.quiet) seenFirst(); } pumpTex(document.hidden ? 150 : loader.first ? 60 : 24); const q = 1 - (texQ.length - loader.rest) / loader.total; if (loader.first) window.__bootStep && window.__bootStep(70 + q * 26, 'Painting the arena…'); else if (performance.now() - loader.t0 > 140) { show('loadBox'); $('loadBox').firstChild.textContent = `Loading ${theme.name}`; $('loadBox').querySelector('i').style.width = `${Math.round(q * 100)}%`; } if (texQ.length <= loader.rest) { if (texQ.length) { texLate = texQ.map(j => j.set); texQ.forEach(j => j.quick()); } loader.phase = 'compile'; compileScene(); } }
  if (loader.phase === 'compile' && (shadersReady() || performance.now() - loader.t0 > 12000)) { loader.on = loader.first = false; warm.add(themeKey); setTimeout(letGo, 300); hide('loadBox'); perf.n = perf.ms = 0; if (netRole === 'client' && groom) groom.presence({ ok: arenaId }); }
  return loader.on;
}
setInterval(() => { if (document.hidden && loader.on) stepLoad(); }, 120);
// ---------- what's coming up: decided early, so everybody can get it ready while they wait in the lobby ----------
const warm = new Set(), warmKit = [...PKEYS]; let nextUp = [], kitDone = 0;
function prewarm() {
  if (loader.on || texQ.length || state !== 'menu' || document.hidden || practice || !$('editor').classList.contains('hidden')) return;
  const k = (netRole === 'client' ? nextUp : fixedMap() ? [] : lineup).slice(0, 2).find(t => own(THEMES, t) && !warm.has(t));
  if (k) { const key = themeKey, layout = currentLayout; warm.add(k); loader.quiet = true; try { buildArena(k); compileScene(); } catch (e) { console.warn('prewarm', e); } finally { try { buildArena(key, layout); } finally { loader.quiet = false; } } return; }
  if (kitDone < warmKit.length) { texStream = true; try { buildPickupModel(warmKit[kitDone]); if (own(WEAPONS, warmKit[kitDone])) buildProjectile(warmKit[kitDone]); } catch (e) {} finally { texStream = false; kitDone++; } }
}
setInterval(prewarm, 900);
{ const b = refreshTextures; refreshTextures = function () { texQ.length = 0; warm.clear(); kitDone = 0; b(); }; }
{ const b = applySnap; applySnap = function (s) { if (Array.isArray(s && s.nx)) nextUp = s.nx.slice(0, 2); b(s); }; }

testHook({ loader, gate, warm: () => [...warm], lineup: () => lineup, room: () => groom, seats: () => players.map(p => [p.netName, p.remotePeer ? 1 : 0, p.remoteCid ? 1 : 0, p.isBot ? 1 : 0]), stopHosting, kickFriend: i => kickFriend(players[i]), code: () => roomCode, role: () => netRole, dropLine: () => groom._cut() });

// =====================================================================
