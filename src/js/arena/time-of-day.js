// 68. THE TIME OF DAY: morning, noon, sunset and night on every outdoor map. One table works out where the sun or moon stands and how
//     strong and what colour every light is; lamps, windows, city lights, sea, haze and wildlife all follow it
// =====================================================================
const TOD_NAME = { morning: '🌅 Morning', noon: '☀️ Noon', sunset: '🌇 Sunset', night: '🌙 Night' }, TOD_I = { morning: 0, noon: 1, sunset: 2, night: 3 };
const OUTDOOR = ['park', 'yard', 'snow', 'beach', 'night', 'rooftop'], isOut = k => OUTDOOR.includes(k);
const todPick = () => TODS.includes(cfg.time) ? cfg.time : pick(TODS);
const TODX = (() => {
  const keep = k => ({ sky: { ...SKIES[k] }, look: { ...LOOK[k] }, th: { sun: THEMES[k].sun, hemiSky: THEMES[k].hemiSky, hemiGround: THEMES[k].hemiGround } }), own = {}; for (const k of Object.keys(LOOK)) own[k] = keep(k);
  // the junkyard was made for the night and the rooftop for the sunset, so those two need a daytime of their own
  const DAY = { ...own,
    night: { sky: { top: 0x4484cc, hor: 0xd3dfe8, bot: 0x6a6a66, clouds: 0.5 }, look: { ...own.night.look, sun: 4.0, hemi: 0.62, fill: 0.28, env: 0.9, fog: [65, 220], cloud: 0.25, sat: 1.03, con: 1.06 }, th: { sun: 0xfff2d6, hemiSky: 0xd5e4f2, hemiGround: 0x5a554c } },
    rooftop: { sky: { top: 0x3b82d8, hor: 0xcfe3f2, bot: 0x7a7a80, clouds: 0.45 }, look: { ...own.rooftop.look, sun: 4.3, hemi: 0.72, fill: 0.3, env: 0.95, cloud: 0.2 }, th: { sun: 0xfff2d6, hemiSky: 0xd6e6f6, hemiGround: 0x6a6058 } } };
  const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(), grade = { morning: [[0.95, 0.99, 1.07], [1.08, 1.01, 0.92]], sunset: [[0.95, 0.94, 1.12], [1.09, 1.0, 0.88]], night: [[0.84, 0.95, 1.2], [1.09, 1.02, 0.88]] };
  // how much moonlight each place needs: snow and sand throw it back, dark tar swallows it
  const MOONLIT = { park: [2.5, 1.5], yard: [2.5, 1.5], snow: [1.2, 0.8], beach: [2.0, 1.15], rooftop: [3.4, 2.3] };
  const MOON = [-22, 20, -27], GAIN = { night: 1.5, rooftop: 1.3 };
  const calc = (key, t) => {
    const d = DAY[key], s = d.sky, l = d.look, G = GAIN[key] || 1; if (t === 'night' && key === 'night') return { ...own.night, at: MOON }; if (t === 'sunset' && key === 'rooftop') return { ...own.rooftop, at: own.rooftop.look.at };
    if (t === 'morning') return { sky: { ...s, top: mix(s.top, 0x4f78bd, 0.55), hor: mix(s.hor, 0xffd2a6, 0.72), clouds: s.clouds * 0.9, cloudCol: 0xffeadb, glow: 2.3, stars: 0 }, look: { ...l, sun: l.sun * 0.95 * G, hemi: l.hemi * G, fill: l.fill + 0.32, env: l.env * 0.9, fog: [l.fog[0] * 0.75, l.fog[1] * 0.95], lo: grade.morning[0], hi: grade.morning[1] }, th: { sun: 0xffcf98, hemiSky: mix(d.th.hemiSky, 0xf0d8e0, 0.5), hemiGround: d.th.hemiGround }, at: [30, 17, -14] };
    if (t === 'noon') return { ...d, look: { ...l, sun: l.sun * 1.04 }, at: [17, 42, 13] };
    if (t === 'sunset') return { sky: { ...s, top: 0x33407f, hor: 0xff9d5e, bot: mix(s.bot, 0x5a3a48, 0.5), clouds: Math.max(0.45, s.clouds), cloudCol: 0xffb0a0, glow: 3, stars: 0 }, look: { ...l, sun: l.sun * 1.2 * G, hemi: l.hemi * 1.2 * G, fill: 0.75, env: l.env * 1.05, cloud: 0.1, lo: grade.sunset[0], hi: grade.sunset[1] }, th: { sun: 0xffa05a, hemiSky: 0xe8c0c4, hemiGround: mix(d.th.hemiGround, 0x6a5058, 0.5) }, at: [-28, 16, -24] };
    const [ms, mh] = MOONLIT[key]; return { sky: { ...own.night.sky, clouds: 0.28, bot: mix(s.bot, 0x04060c, 0.88) }, look: { ...own.night.look, sat: 0.9, sun: ms, hemi: mh, fill: ms * 0.18, env: 0.001, fog: [l.fog[0] * 0.8, l.fog[1] * 0.85], lo: grade.night[0], hi: grade.night[1] }, th: { sun: 0xb4c4f2, hemiSky: 0x8793b4, hemiGround: mix(d.th.hemiGround, 0x10131c, 0.72) }, at: MOON };
  };
  // indoors the clock only shows at the windows and in the light that comes through them
  const ROOM = { morning: [0xffdfb8, 0.95, 0xffe3cc], noon: [0, 1, 0xf4f4f4], sunset: [0xffb478, 0.95, 0xffa56c], night: [0xbfcdf5, 0.72, 0x26335c] };
  let room = 0xf4f4f4;
  // writes the tables every other part of the game reads
  const tables = key => {
    if (isOut(key)) { const c = calc(key, tod); Object.assign(SKIES[key], { glow: 1, stars: 0, moon: 0, cloudCol: 0xffffff }, c.sky, { sun: c.at }); Object.assign(LOOK[key], c.look, { at: c.at }); Object.assign(THEMES[key], c.th, { sunI: c.look.sun, hemiI: c.look.hemi }); }
    else if (key === 'vet' || key === 'kitchen') { const R = ROOM[tod], o = own[key]; THEMES[key].sun = R[0] || o.th.sun; THEMES[key].sunI = LOOK[key].sun = o.look.sun * R[1]; room = R[2]; }
  };
  return { tables, room: () => room };
})();
// ---------- everything that answers to the clock carries a note of what it does: [morning, noon, sunset, night] ----------
function todTag(m, o) { if (!m.userData.tod) { m.userData.tod = { ...o, e0: m.emissiveIntensity, o0: m.opacity, c0: m.color ? m.color.getHex() : 0 }; m.userData.fold = null; } return m; }
const LIT = [0.12, 0, 0.75, 1];         // things that are switched on when it gets dark
const wxDark = () => ({ rain: 0.45, storm: 0.8, fog: 0.4, blizzard: 0.35 }[weather] || 0), lampK = () => isOut(themeKey) ? Math.max([0.1, 0, 0.6, 1][TOD_I[tod]], wxDark()) : 1;
const dayWin = () => canvasTex('windowsday', 128, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 14) { const v = 70 + ((x * 7 + y * 13) % 5) * 13; c.fillStyle = `rgb(${v},${v + 22},${v + 42})`; c.fillRect(x, y, 8, 10); } });
function todFind(root) {
  const seen = new Set(), wi = isOut(themeKey) ? windowsTex().image : null, skins = new Map();
  root.traverse(o => { for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m); if (m.userData.tod) continue; const e = m.emissiveMap;
    if (e && wi && e.image === wi) { const id = e.repeat.x + ',' + e.repeat.y; if (!skins.has(id)) { const t = dayWin().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(e.repeat); t.needsUpdate = true; skins.set(id, t); } m.map = skins.get(id); m.needsUpdate = true; todTag(m, { e: LIT, c: [1.9, 2.3, 1, 1] }); }        // towers: glass by day, lights by night
    else if (m.emissive && m.emissive.getHex() === 0xffdf9a) todTag(m, { e: [0.6, 0.3, 2.6, 3.8], lamp: 1 }); } });      // the glass of the street lamps
}
function todPaint(root) {
  const i = TOD_I[tod], out = isOut(themeKey), k = lampK(), done = new Set();
  root.traverse(o => { for (const m of [].concat(o.material || [])) { const T = m.userData.tod; if (!T || done.has(m)) continue; done.add(m); const at = a => out ? a[i] + (a[3] - a[i]) * (i < 3 ? wxDark() : 0) : a[1];
    if (T.e) m.emissiveIntensity = T.e0 * at(T.e); if (T.a) m.emissiveIntensity = at(T.a); if (T.o) { m.opacity = T.o0 !== undefined ? T.o0 * at(T.o) : m.opacity * at(T.o); o.visible = m.opacity > 0.01; } if (T.c) m.color.setHex(T.c0).multiplyScalar(T.c[out ? i : 1]); if (T.room) m.color.setHex(TODX.room()); } });
  if (out) lampLights.forEach(l => { l.intensity = 62 * (k > 0.3 ? k : 0); });
}
// ---------- wall lamps for the maps that never had any: iron lanterns, or bamboo torches on the beach ----------
let torches = [];
function todLamps(key) {
  torches = []; if (!isOut(key) || key === 'night') return; const g = new THREE.Group(); g.name = 'walllamps'; arenaGroup.add(g); const e = HALF + 1.5, glass = todTag(matCacheGet('wlglass', () => new THREE.MeshStandardMaterial({ color: 0x3a3020, emissive: 0xffc56a, emissiveIntensity: 1, roughness: 0.6 })), { a: [0.75, 0.5, 1.5, 1.7] });
  const mk2 = (geo, m, x, y, z, p, s) => mk(geo, m, x, y, z, p, s);
  [[-e, 0, 0], [e, 0, Math.PI], [0, -e, -Math.PI / 2], [0, e, Math.PI / 2]].forEach(([x, z, r], i) => { const p = grp(g, x, 0, z, r), l = lampLights[i]; let ly = 6.0, lx = 1.5;
    if (key === 'beach') { const bam = M.plank('todbam', '#b08a4e'); mk2(cylG(0.1, 0.13, 5.4, 9), bam, 0, 2.7, 0, p); for (const y of [1.2, 2.5, 3.8]) mk2(cylG(0.135, 0.135, 0.07, 9), bam, 0, y, 0, p, false); mk2(cylG(0.32, 0.16, 0.62, 10), M.plank('todbas', '#6d4c2a'), 0, 5.6, 0, p); const f = mk2(sphG(0.22, 12), glass, 0, 6.02, 0, p, false); f.scale.set(1, 1.7, 1); torches.push(f); lx = 0.4; ly = 6.3; }
    else { const m = stdM(0x24282c, { roughness: 0.45, metalness: 0.5 }); mk2(cylG(0.2, 0.28, 0.4, 12), m, 0, 0.2, 0, p); mk2(cylG(0.085, 0.12, 6.0, 12), m, 0, 3.1, 0, p); mk2(cachedGeo('todarm', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 6.0, 0), new THREE.Vector3(0.1, 6.75, 0), new THREE.Vector3(1.3, 6.62, 0)), 16, 0.06, 7)), m, 0, 0, 0, p); mk2(cachedGeo('todcurl', () => new THREE.TorusGeometry(0.26, 0.035, 6, 20)), m, 0.34, 6.12, 0, p, false); mk2(coneG(0.4, 0.3, 6), m, 1.3, 6.5, 0, p); mk2(cylG(0.27, 0.17, 0.52, 6), glass, 1.3, 6.08, 0, p, false); mk2(cylG(0.19, 0.12, 0.09, 6), m, 1.3, 5.78, 0, p, false); if (key === 'snow') { const c = mk2(sphG(0.3, 12), SW.snow(), 1.3, 6.68, 0, p, false); c.scale.y = 0.4; } }
    if (l) l.position.set(x + Math.cos(r) * (lx + 1.5), ly - 0.6, z - Math.sin(r) * (lx + 1.5)); });
}
// ---------- the lights themselves ----------
const LB = { sun: 1, hemi: 1, fill: 0.3 }, skyC = new THREE.Color(), envLRU = [];
const WXL = {      // cover: how much cloud hides the sky; col: its colour at noon; sun/hemi: what gets through; fog: near, far
  rain: { over: 0.93, col: 0x8a96a2, sun: 0.36, hemi: 1.15, fog: [45, 165] }, storm: { over: 1, col: 0x59626e, sun: 0.2, hemi: 0.95, fog: [38, 140] }, fog: { over: 1, flat: 1, col: 0xbcc5cb, sun: 0.5, hemi: 1.1, fog: [30, 128] },
  sandstorm: { over: 1, flat: 0.85, col: 0xd9a865, sun: 0.72, hemi: 1.0, fog: [30, 135] }, blizzard: { over: 1, flat: 0.8, col: 0xb7c5d4, sun: 0.55, hemi: 1.05, fog: [32, 130] } };
const WXB = { morning: 0.86, noon: 1, sunset: 0.62, night: 0.17 };
function skyLight(key) {
  const K = LOOK[key], S = SKIES[key], T = THEMES[key], out = isOut(key), W = out ? WXL[weather] : null, u = skyDome.material.uniforms, night = tod === 'night'; if (!K) return;
  const dir = new THREE.Vector3(...K.at).normalize(); u.sunDir.value.copy(dir); u.moonDir.value.set(...(night ? K.at : tod === 'sunset' ? [26, 13, -20] : [-26, 22, -20])).normalize();
  u.sunK.value = out && !night ? 1 : 0; u.moonK.value = !out ? 0 : night ? 1 : tod === 'noon' ? 0 : 0.2; u.moon.value = night ? 1 : 0; u.over.value = W ? W.over : 0; u.flat_.value = W ? W.flat || 0 : 0;
  if (W) { u.overCol.value.set(W.col).multiplyScalar(WXB[tod]).lerp(skyC.set(S.hor), night ? 0.35 : tod === 'sunset' ? 0.22 : 0.08); scene.fog.color.copy(u.overCol.value).lerp(skyC.set(S.hor), 1 - W.over); [scene.fog.near, scene.fog.far] = W.fog; if (night && weather === 'fog') { scene.fog.near = 34; scene.fog.far = 135; } } else scene.fog.color.set(S.hor);
  if (out) { sun.position.copy(dir).multiplyScalar(60); sun.color.set(T.sun); hemi.color.set(T.hemiSky); hemi.groundColor.set(T.hemiGround); if (W && !night) { sun.color.lerp(skyC.set(0xffffff), 0.5); hemi.color.lerp(u.overCol.value, 0.4); }
    fillLight.position.set(-dir.x * 24, 14, 16 + Math.abs(dir.z) * 6); fillLight.color.set(night ? 0x7f8fd0 : tod === 'sunset' ? 0xc9b4e0 : 0xbfd4ff);
    lookU.sunDir.value.copy(dir); lookU.sunCol.value.set(T.sun); lookU.haze.value = W ? 0 : [0.6, 0.3, 0.75, 0.12][TOD_I[tod]]; if (W) lookU.cloud.value = 0;
    if (key === 'beach') { const q = seaMat.uniforms; q.top.value.set(S.top); q.hor.value.set(S.hor); if (W) { q.top.value.lerp(u.overCol.value, W.over); q.hor.value.lerp(u.overCol.value, W.over); } q.sunDir.value.copy(dir); q.lum.value = [0.8, 1, 0.62, 0.13][TOD_I[tod]] * (W ? 0.75 : 1); q.glit.value.set(T.sun).multiplyScalar(W ? 0.05 : night ? 0.55 : 1); } }
  LB.sun = T.sunI * (W ? night ? 0.3 + W.sun * 0.7 : W.sun : 1); LB.hemi = T.hemiI * (W ? W.hemi * (night ? 1.3 : 1) : 1); LB.fill = K.fill * (W ? 0.7 : 1); sun.intensity = LB.sun; hemi.intensity = LB.hemi; fillLight.intensity = LB.fill;
  try { scene.environment = skyEnv(key); } catch (e) { scene.environment = envTex; }
}
{ const b = applySky; applySky = function (key) { TODX.tables(key); b(key); skyLight(key); }; }
{ const b = buildArena; buildArena = function (key, layout) { tod = todNext || todPick(); todNext = null; TODX.tables(key); const r = b(key, layout); try { todLamps(key); todFind(arenaGroup); todPaint(arenaGroup); } catch (e) { console.warn('time of day', e); } ambKey = null; return r; }; }
// change the time without rebuilding anything
function setTime(t) { tod = t; applySky(themeKey); todPaint(arenaGroup); ambKey = null; wxLabel(); }
// flames flicker, and the wildlife changes shift
onFrame(function (dt, t) { torches.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 0.021 + i) * 0.1, 1.7 + Math.sin(t * 0.017 + i * 2) * 0.28, 1); }); });
const ambFor = k => tod === 'night' && (k === 'park' || k === 'yard') ? AMB.night : k === 'night' && tod !== 'night' ? AMB.yard : k === 'rooftop' && tod === 'noon' ? AMB.yard : AMB[k];

// =====================================================================
