// 52. LOADING: arenas are painted in small slices, so nothing freezes, and nobody starts before they can see
// =====================================================================
const pumpTex = ms => { const t = performance.now(); while (texQ.length && performance.now() - t < ms) if (texQ[0].next().done) texQ.shift(); };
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
{ const b = buildArena; buildArena = function (key, layout) { texStream = useClock.build = true; lastBuilt.delete(key); lastBuilt.set(key, ++useClock.n); try { return b(key, layout); } finally { texStream = useClock.build = false; if (!loader.quiet) Object.assign(loader, { on: true, phase: 'paint', total: Math.max(1, texQ.length), t0: performance.now() }); } }; }
// get the shaders ready off to one side while the old picture stays up
function compileScene() { const old = renderer.getRenderTarget(); renderer.setRenderTarget(bloomOn ? sceneRT : null); try { renderer.compile(scene, camera); } catch (e) { console.warn('shaders', e); } finally { renderer.setRenderTarget(old); } }
const shadersReady = () => renderer.info.programs.every(p => !p.isReady || p.isReady());
function stepLoad() {
  if (loader.phase === 'paint') { pumpTex(document.hidden ? 150 : 24); const q = 1 - texQ.length / loader.total; if (loader.first) window.__bootStep && window.__bootStep(70 + q * 26, 'Painting the arena…'); else if (performance.now() - loader.t0 > 140) { show('loadBox'); $('loadBox').firstChild.textContent = `Loading ${theme.name}`; $('loadBox').querySelector('i').style.width = `${Math.round(q * 100)}%`; } if (!texQ.length) { loader.phase = 'compile'; compileScene(); } }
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

Object.assign(window.__dbgX, { loader, gate, warm: () => [...warm], lineup: () => lineup, party, room: () => groom, seats: () => players.map(p => [p.netName, p.remotePeer ? 1 : 0, p.remoteCid ? 1 : 0, p.isBot ? 1 : 0]), stopHosting, leaveGame, kickFriend: i => kickFriend(players[i]), code: () => roomCode, role: () => netRole, dropLine: () => groom._cut() });


// =====================================================================
