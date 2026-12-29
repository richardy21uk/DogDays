wireExtras();
{ const D = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || /[?&]debug\b/.test(location.search); if (!D) delete window.__dbgX; }
// Keep the host's game running if its tab is in the background
setInterval(() => {
  if (!document.hidden || netRole !== 'host') return;
  const now = performance.now();
  let left = Math.min(240, (now - lastT) / (1000 / 60));
  lastT = now;
  if (paused || loader.on) { netTick(left); return; }
  while (left > 0) { const step = Math.min(2, left); update(step, now); left -= step; }
}, 50);

buildArena(chooseTheme());
spawnAll();
hideCenter();
wireScreens();
requestAnimationFrame(frame);
{ const c = parseCode(location.hash), p = party.load(); if (p && (!c || partyBase(c) === partyBase(p.code))) resumeParty(); else if (c) { party.clear(); openJoinPanel(c); } }

// Exposed for automated testing
window.__bark = { hurt: (i, a, dx = 1, dz = 0, c = 'blaster') => damage(players[i], a, players[0], dx, dz, c), get roundTime() { return roundTime; }, set roundTime(v) { roundTime = v; }, get zone() { return [zoneR, zoneCX, zoneCZ]; }, applyCos: (m, c) => applyCosmetics(m, c), get COS() { return COS; }, players, get state() { return state; }, get bullets() { return bullets; }, setTheme: k => { buildArena(k); }, startMatch, get gibs() { return gibs; }, get obstacles() { return obstacles; }, get mode() { return mode; }, get bombsN() { return bombs.length; }, dbg: () => ({ state, mode, netRole, mySlot, wave: waveInfo, npcs: npcs.length, cnpcs: clientNpcs.size, snapAge: Math.round(performance.now() - lastSnapAt), chat: document.getElementById('chatLog').textContent }), set timeScale(v) { timeScale = v; }, dbg2: () => ({ arena: ARENA, half: HALF, zone: ZONE_MAX, n: players.length, spawn7: DOGS[7].spawn, role: netRole, walls: obstacles.length }), ext: { hz: () => hz, hzGo: () => { if (hz && hz.ph === 0) hz.t = 1; }, setPlayerCount, cfg, setCustom: a => { customArena = validArena(a); useCustom = !!customArena; }, get killcam() { return killcam; }, get practice() { return practice; }, get hostSlot() { return hostSlot; }, startPractice, get fxN() { return fxSprites.length; } }, rags, goreN: () => BL.on ? [BL.drops.length, Object.values(BL.ch).reduce((a, c) => a + c.a.length, 0), Object.values(BL.st).reduce((a, c) => a + c.m.count, 0)] : 0, ko: (i, cause, dx = 1, dz = 0) => { players[i].invuln = 0; kill(players[i], players[(i + 1) % players.length], cause, dx, dz); }, get bev() { return bev; }, bevGo: () => { if (bev && bev.ph === 0) bev.t = 1; }, bevStep: d => bevUpdate(d), PROPS: () => PROPS, THEMES: () => THEMES, PROP_SCALE: () => PROP_SCALE, PLACE: () => PLACE, get podium() { return podium; }, podiumFor: (a, cos) => { removePodium(); buildPodium(a.map(i => ({ cfg: DOGS[i], cos: Object.assign({}, players[0].cos, cos), team: 0 }))); return podium; }, dogName: i => DOGS[i].name, podStep: (d, t) => updatePodium(d, t), headPoints, WIN_BONE, get AR() { return { HALF, AS, layout: currentLayout, hz: hzStatic, spawns: layoutSpawns(), band: cfg.hazards ? HZ_BAND[themeKey] || 0 : 0 }; }, setSize: v => setArenaSize(v), lookU, GFX, sceneRT, buildHeli: () => buildHeli(), colaTex: () => colaTex(), beachSpots: () => beachSpots, get weather() { return weather; }, startRound: () => startRound(), get flock() { return flock; }, tickFlock: t => tickFlock(t), pigeonGo: (i, s) => pigeonGo(flock[i], s), untangle: k => untangle(k), untangleInfo: () => untangle(themeKey), applyWeather: w => { applySky(themeKey); applyWeather(w); }, perf, autoQuality: n => autoQuality(n), applyQuality: () => applyQuality(), settings, makeLayout: k => makeLayout(k), propBox: (t, r, s) => propBox(t, r, s), sprStep: n => { for (let i = 0; i < n; i++) { update(1, 0); bevUpdate(1); sprinklerLook(0, 1); } }, HZB: () => HZ_BAND, decorAt: () => decorAt.l, cfg: () => cfg, antiFlicker, endNow: () => endMatch(), step: (n, d = 1) => { for (let i = 0; i < n; i++) update(d, performance.now()); }, set tough(v) { TOUGH = v; }, get replayUi() { return paused; }, setGore: g => { gore = g; }, camOverride: null };

// test hooks are only kept when running locally or with ?debug in the address
{ const DEBUG = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || /[?&]debug\b/.test(location.search);
  if (!DEBUG) { delete window.__bark; delete window.__b3; delete window.__THREE; window.__forceTheme = undefined; } }

{ const t = setInterval(() => { if (loader.on) return; clearInterval(t); requestAnimationFrame(() => { try { loader.shown = performance.now(); window.__bootDone && window.__bootDone(); } catch (e) {} }); }, 40); }
