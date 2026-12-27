// 17. ROUND / MATCH FLOW
// =====================================================================
function clearTransient() {
  bullets.forEach(b => scene.remove(b.mesh)); bullets = [];
  bombs.forEach(b => scene.remove(b.mesh)); bombs = [];
  rings.forEach(r => scene.remove(r.mesh)); rings = [];
  npcs.forEach(n => scene.remove(n.model.group)); npcs = [];
  clientNpcs.forEach(n => scene.remove(n.model.group)); clientNpcs.clear();
  strikes = []; gas = []; renderStrikes([], 0); renderGas([], 0);
  pools.forEach(p => scene.remove(p.mesh)); pools = [];
  if (objVis) { scene.remove(objVis.group); objVis = null; }
  drawArc([]); if (laser) laser.visible = false;
  particles.forEach(p => scene.remove(p.mesh)); particles = [];
  gibs.forEach(g => scene.remove(g.obj)); gibs = [];
  flashes.forEach(f => scene.remove(f.mesh)); flashes = [];
  clearPickups();
  removePodium();
  $('killfeed').innerHTML = ''; hide('announce'); hide('spectate');
}
const lineup = [];                          // the next arenas, decided ahead of time so they can be got ready
let lobbyTheme = null;                      // the arena behind the menu is the one the first round is played in
function chooseTheme() {
  if (window.__forceTheme && THEME_KEYS.includes(window.__forceTheme)) return (lastTheme = window.__forceTheme);
  if (startingMatch && lobbyTheme) { const t = lobbyTheme; lobbyTheme = null; return (lastTheme = t); }
  while (lineup.length < 4) { const last = lineup.length ? lineup[lineup.length - 1] : lastTheme; lineup.push(pick(THEME_KEYS.filter(k => k !== last && !lineup.includes(k)))); }
  lastTheme = lineup.shift(); if (!startingMatch && state === 'menu') lobbyTheme = lastTheme;
  return lastTheme;
}
function spawnAll() { players.forEach(p => p.spawn(p.cfg.spawn[0], p.cfg.spawn[1])); }
function startMatch() {
  ensureAudio(); musicOn = true;
  WIN_ROUNDS = cfg.rounds; DM_TIME = cfg.minutes * 3600; const pack = players.length;
  KOTH_TARGET = Math.max(8, Math.round((10 + cfg.rounds * 5) * (pack > 4 ? 0.6 : 1)));      // a hill you can actually hold for long enough: about one match in two ends early
  if (mode === 'potato' && pack > 4) WIN_ROUNDS = Math.max(1, cfg.rounds - 1);      // eight dogs, one potato: rounds are long, so fewer of them
  players.forEach(p => {
    p.score = 0; p.frags = 0; p.deaths = 0; p.hillT = 0; p.isBot = isBotSlot[p.id] && !p.remotePeer; p.st = newStats();
    if (p.isBot) p.cos = randomCos();
    if (p.id === hostSlot && !p.remotePeer && !p.isBot) p.cos = myCos;
  });
  teamScore = [0, 0]; roundNum = 0;
  hide('menu'); hide('endScreen');
  startRound();
}
function startRound() {
  roundNum++;
  clearTransient();
  buildArena(chooseTheme(), customLayout()); initHazard(); if (netRole !== 'client') applyWeather(practice ? null : rollWeather(themeKey));   // weather belongs to this arena, so it is rolled every round
  arenaId++; sendArena(); setMusic(themeKey);
  firstBlood = false;
  spawnAll();
  zoneR = ZONE_MAX; zoneCX = zoneCZ = 0; zoneDrift = [0, 0]; roundTime = 0; shiftTimer = 0; pickupTimer = 0;
  initMode();
  if (cfg.pickups) for (let i = 0; i < players.length / 2; i++) spawnPickup();
  state = 'countdown'; stateTimer = 180;
  const md = MODES[mode];
  showCenter('3', md.rounds && roundNum > 1 ? `Round ${roundNum}` : MODE_TIPS[mode] || md.name, 0);
  fx('beep');
}
function checkRoundEnd() {
  if (state !== 'playing') return;
  const alive = players.filter(p => p.alive);
  if (mode === 'waves') { if (!alive.length) endMatch(); return; }
  if (!MODES[mode].rounds) return;
  if (mode === 'lds' || mode === 'potato') {
    if (alive.length <= 1) {
      const w = alive[0];
      if (w) { w.score++; announce(`${w.name}: LAST DOG STANDING!`); }
      endRound(w ? `${w.name} wins round ${roundNum}!` : 'Double KO. Nobody scores!', w && w.score >= WIN_ROUNDS);
    }
  } else if (mode === 'teams') {
    const teams = new Set(alive.map(p => p.team));
    if (teams.size <= 1) {
      const t = [...teams][0];
      if (t !== undefined) teamScore[t]++;
      endRound(t !== undefined ? `Team ${TEAM_NAMES[t]} takes round ${roundNum}!` : 'Everyone went down!', t !== undefined && teamScore[t] >= WIN_ROUNDS);
    }
  }
}
function endRound(msg, matchOver) {
  state = 'roundEnd'; stateTimer = 170;
  players.forEach(p => { if (p.alive && p.st) p.st.surviveLow = Math.min(p.st.surviveLow, Math.ceil(p.hp)); });
  showCenter(matchOver ? '🏆' : '🐾', msg, 170);
  roundEnd_matchOver = matchOver;
}
let roundEnd_matchOver = false;
function endMatch() {
  state = 'matchEnd';
  let winners, title, sub;
  const byScore = (f) => players.slice().sort((a, b) => f(b) - f(a));
  if (mode === 'teams' || mode === 'fetch') {
    const t = teamScore[0] >= teamScore[1] ? 0 : 1;
    winners = players.filter(p => p.team === t);
    title = teamScore[0] === teamScore[1] ? '🤝 It\'s a draw!' : `🏆 Team ${TEAM_NAMES[t]} wins!`;
    sub = `${winners.map(p => p.name).join(' & ')}: ${teamScore[t]} to ${teamScore[1 - t]}`;
  } else if (mode === 'dm') {
    const top = Math.max(...players.map(p => p.frags));
    winners = players.filter(p => p.frags === top);
    title = winners.length > 1 ? `🤝 Tie at ${top} knockouts!` : `🏆 ${winners[0].name} wins!`;
    sub = byScore(p => p.frags).map(p => `${p.name} ${p.frags}`).join(' • ');
  } else if (mode === 'koth') {
    const top = Math.max(...players.map(p => p.score));
    winners = players.filter(p => p.score === top);
    title = winners.length > 1 ? `🤝 Shared crown at ${top}s!` : `👑 ${winners[0].name} is King of the Hill!`;
    sub = byScore(p => p.score).map(p => `${p.name} ${p.score}s`).join(' • ');
  } else if (mode === 'waves') {
    winners = byScore(p => dogOf(p).score).slice(0, 2);
    title = !cw.won ? `🐱 The cats won on wave ${cwNo(cw.wave)}${cwCounted() ? ` of ${cwOf()}` : ''}` : cwType() !== 'full' ? `🏆 ${RUN_TYPES[cwType()][0]} finished!` : cw.day ? '📅 Today’s run finished!' : cwOnRoad() ? '🏆 Wave cleared!' : '🏆 All nine waves cleared!';
    sub = `${Math.round(cw.score).toLocaleString('en-GB')} points and ${players.reduce((n, p) => n + dogOf(p).kills, 0)} cats between you. ${byScore(p => dogOf(p).score).slice(0, 4).map(p => `${p.netName || p.name} ${dogOf(p).kills}`).join(' • ')}`;
  } else {
    winners = [players.reduce((a, b) => (b.score > a.score ? b : a))];
    title = `🏆 ${winners[0].name} wins the match!`; sub = players.map(p => `${p.name} ${p.score}`).join(' • ');
  }
  const awards = computeAwards();
  bullets.forEach(b => scene.remove(b.mesh)); bullets = [];
  bombs.forEach(b => scene.remove(b.mesh)); bombs = []; drawArc([]);
  npcs.slice().forEach(n => { scene.remove(n.model.group); }); npcs = []; strikes = []; gas = [];
  obj = null; hz = null;
  setMusic('victory');
  clearPickups();
  players.forEach(p => { if (p.alive) { p.alive = false; puff(p.x, p.z, 10); } p.removeModel(); });
  obstacles.forEach(o => { o.targetY = -3; o.active = false; });
  buildPodium(winners);
  fx('fanfare'); voxEnd(title);
  $('endTitle').textContent = title;
  $('endSub').textContent = sub;
  showAwards(awards);
  hideCenter();
  const me = players.find(p => localHuman(p));
  if (me) recordLifetime(me.st.kills, me.st.deaths, winners.includes(me)); else $('unlocks').textContent = '';
  if (netRole === 'host') netEvents.push(['e', winners.map(w => w.id), title, sub, awards, players.map(p => [p.st.kills, p.st.deaths])]);
  show('endScreen');
}
function respawnPlayer(p) {
  let spots = [[-16, -16], [16, -16], [-16, 16], [16, 16], [0, -18], [0, 18], [-18, 0], [18, 0]];
  if (isTeam()) spots = spots.filter(s => (p.team === 0 ? s[0] <= 0 : s[0] >= 0));
  let best = spots[0], bs = -1;
  for (const s of spots) {
    if (isBlocked(s[0], s[1], 1.2) || (MODES[mode].zone && zoneOut(s[0], s[1], 2))) continue;
    const m = Math.min(...enemiesOf(p).map(e => Math.hypot(e.x - s[0], e.z - s[1])), 99);
    if (m > bs) { bs = m; best = s; }
  }
  p.spawn(best[0], best[1], 90);
  puff(p.x, p.z, 12);
}
function goMenu() {
  state = 'menu'; paused = false; migrating = false;
  hide('pause'); hide('endScreen'); show('menu');
  clearTransient(); hideCenter();
  obj = null; waveState = null; hz = null; hzStatic = null;
  buildArena(chooseTheme()); arenaId++; sendArena(); setMusic('menu');
  players.forEach(p => { p.isBot = isBotSlot[p.id] && !p.remotePeer; p.score = p.frags = 0; });
  spawnAll();
}

// Podium + confetti
const confettiGeo = new THREE.PlaneGeometry(0.35, 0.2);
const confettiMats = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff, 0xe040fb, 0xffffff].map(c => basicM(c, { side: THREE.DoubleSide }));
var buildTrophy;      // set up further down
function buildPodium(winners) {
  const g = new THREE.Group();
  const w = winners.length > 1 ? 4.6 : 2.6;
  mk(boxG(w * 2, 1.4, 3.6), M.stone(), 0, 0.7, 0, g);
  mk(boxG(w * 2 + 0.05, 0.25, 3.65), GOLD(), 0, 1.2, 0, g);
  mk(boxG(w * 2 + 0.4, 0.2, 4.0), stdM(0xffe082, { metalness: 0.5, roughness: 0.3 }), 0, 1.45, 0, g);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex('🏆 CHAMPION', '#ffc107'), transparent: true, depthWrite: false }));
  spr.scale.set(5, 0.95, 1); spr.position.set(0, 6.7, -0.6); g.add(spr);
  const dogs = winners.map((p, i) => {
    const d = buildDog(p.cfg, isTeam() ? teamColor(p.team) : 0x2980b9); applyCosmetics(d, p.cos);
    d.ring.visible = false; d.ptr.visible = false;
    d.group.position.set(winners.length > 1 ? (i ? 2 : -2) : 0, 1.55, 0);
    d.parts.holder.add(buildTrophy());
    d.parts.holder.position.set(0, d.hipY + 2.3, 0.45);
    poseArms(d, 1.75);
    g.add(d.group);
    return d;
  });
  scene.add(g);
  podium = { group: g, dogs };
  for (let i = 0; i < 180; i++) {
    const m = new THREE.Mesh(confettiGeo, pick(confettiMats));
    m.position.set(rand(-12, 12), rand(5, 22), rand(-8, 8));
    scene.add(m);
    confetti.push({ mesh: m, vy: rand(0.03, 0.08), sway: rand(0, 6), spin: rand(0.05, 0.2) });
  }
}
function removePodium() {
  if (podium) { scene.remove(podium.group); podium = null; }
  confetti.forEach(c => scene.remove(c.mesh)); confetti = [];
}
function updatePodium(dt, t) {
  if (!podium) return;
  podium.dogs.forEach((d, i) => {
    d.group.rotation.y = Math.sin(t * 0.0012 + i) * 0.6;
    d.group.position.y = 1.55 + Math.abs(Math.sin(t * 0.006 + i)) * 0.5;
    d.parts.tail.rotation.y = Math.sin(t * 0.014) * 0.6;
    d.parts.holder.position.y = d.hipY + 2.3 + Math.sin(t * 0.008 + i) * 0.12;
    d.parts.holder.rotation.z = Math.sin(t * 0.004 + i) * 0.15;
    poseArms(d, 1.75);
    if (dice() < 0.25 * dt) sparks(d.group.position.x + rand(-1.2, 1.2), 4.4 + rand(-0.4, 0.5), rand(-0.4, 0.6), 0xffe58a, 1, 0.04);
  });
  for (const c of confetti) {
    c.mesh.position.y -= c.vy * dt; c.sway += 0.05 * dt;
    c.mesh.position.x += Math.sin(c.sway) * 0.03 * dt;
    c.mesh.rotation.x += c.spin * dt; c.mesh.rotation.z += c.spin * 0.7 * dt;
    if (c.mesh.position.y < 0.05) c.mesh.position.y = rand(15, 22);
  }
}

// =====================================================================
