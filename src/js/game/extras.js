// 20c. EXTRAS: new breeds, up to 8 dogs, bot personalities, new arenas,
//      hit feedback, kill cam, footsteps and crowd, auto quality, bloom
//      and ambient effects, arena editor, practice, daily challenges,
//      host migration
// =====================================================================
const ARENA_FOR = { 4: 44, 5: 48, 6: 52, 7: 56, 8: 58 };
DOGS.forEach(d => { d.spawn0 = d.spawn.slice(); });
function setArenaSize(size) {
  size = clamp(Math.round(size) || 44, 44, 60);
  ARENA = size; HALF = size / 2; AS = HALF / 22;
  ZONE_MAX = Math.ceil(HALF * 1.42); ZONE_MIN = Math.round(6 * AS);
  DOGS.forEach(d => { d.spawn = [Math.round(d.spawn0[0] * AS * 10) / 10, Math.round(d.spawn0[1] * AS * 10) / 10]; });
  lampLights.forEach((l, i) => { const [x, z] = [[-21, 0], [21, 0], [0, -21], [0, 21]][i]; l.position.set(x * 0.92 * AS, 4.2, z * 0.92 * AS); l.distance = 30 * AS; });
  CAM_BASE.set(0, 42 * (0.35 + 0.65 * AS), 23 * (0.35 + 0.65 * AS));
  sun.shadow.camera.left = sun.shadow.camera.bottom = -HALF - 8; sun.shadow.camera.right = sun.shadow.camera.top = HALF + 8; sun.shadow.camera.updateProjectionMatrix();
}
let hostSlot = 0, hostGen = 0, baseCode = null, practice = null, customArena = null, useCustom = false;
let startingMatch = false, killcam = null, lastKill = null, migrating = false, lastSnapM = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function texMul() { return settings.quality === 'low' ? 1 : 2; }
let builtTexMul = null, texPending = false;
function noteTexMul() { if (builtTexMul === null) builtTexMul = texMul(); }
function refreshTextures() {
  // throw away textures painted at the old detail level; everything repaints on the next build
  for (const [k, v] of [...texCache]) if (v && !v.isTexture && (v.map || v.normalMap)) { v.map && v.map.dispose(); v.normalMap && v.normalMap.dispose(); texCache.delete(k); }
  texMatCache.forEach(m => m.dispose && m.dispose()); texMatCache.clear();
  builtTexMul = texMul(); texPending = false;
}
function texQualityChanged() {
  if (builtTexMul === null || builtTexMul === texMul()) return;
  if (state === 'menu' && netRole !== 'client') {
    refreshTextures();
    buildArena(themeKey, currentLayout);
    players.forEach(p => { if (p.model) p.spawn(p.x, p.z); });
  } else texPending = true;
}

// ---------- who gets the mouse and which keys (the host's own dog always gets mouse + WASD) ----------
function ctlIdx(p) {
  if (p.id === hostSlot) return 0;
  if (p.id === 0) return hostSlot < 4 ? hostSlot : -1;
  return p.id < 4 ? p.id : -1;
}

// ---------- up to 8 dogs ----------
function setPlayerCount(n) {
  n = clamp(n | 0 || 4, 4, 8);
  if (players.length === n) return;
  const old = players.slice();
  players.length = 0; players.push(...ALL_PLAYERS.slice(0, n));
  for (const p of old) if (!players.includes(p)) {
    p.removeModel(); p.alive = false;
    if (p.remotePeer) { p.remotePeer = null; p.remoteCid = null; p.netName = null; p.netInp = null; isBotSlot[p.id] = true; p.isBot = true; }
  }
  for (const p of players) if (!p.st) { p.st = newStats(); p.cos = p.cos || randomCos(); }
  if (state === 'menu' && netRole !== 'client') for (const p of players) if (!p.model) p.spawn(p.cfg.spawn[0], p.cfg.spawn[1]);
  lastCardSig = '';
  if (netRole === 'host') syncRemotePlayers();
}
ALL_PLAYERS.forEach(p => { if (!p.st) p.st = newStats(); if (!p.cos) p.cos = randomCos(); });
{
  const baseSpawn = Player.prototype.spawn;
  Player.prototype.spawn = function (x, z, inv) {
    if (obstacles.length && isBlocked(x, z, 1.3)) {
      outer: for (let r = 1; r < 12; r += 0.7) for (let a = 0; a < 6.28; a += 0.5) {
        const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (Math.abs(nx) < HALF - 1.5 && Math.abs(nz) < HALF - 1.5 && !isBlocked(nx, nz, 1.3)) { x = nx; z = nz; break outer; }
      }
    }
    return baseSpawn.call(this, x, z, inv);
  };
}

// ---------- new breed faces ----------
SPECIALS.push(
  { id: 'tunnel', name: 'Wiener Tunnel', icon: '🕳️', desc: 'burrow underground, then pop up under dogs', cd: 660 },
  { id: 'frenzy', name: 'Howl Frenzy', icon: '🌕', desc: 'howl for a short burst of speed and fire rate', cd: 660 },
  { id: 'bounce', name: 'Belly Flop', icon: '💢', desc: 'body-slam that knocks nearby dogs back', cd: 600 },
  { id: 'twirl', name: 'Fancy Twirl', icon: '🎀', desc: 'spin, shrugging off hits and slapping nearby dogs', cd: 600 },
);
{
  const baseBuildDog = buildDog;
  buildDog = function (cfg, collar) {
    const d = baseBuildDog(cfg, collar), P = d.parts, n = cfg.name, fur = d.mats[0], belly = d.mats[1];
    const recolorEars = m => P.ears.forEach(e => e.traverse(o => { if (o.isMesh) o.material = m; }));
    const setIris = hex => { const m = stdM(hex, { roughness: 0.12 }); P.eyes.forEach(eg => { if (eg.children[1]) eg.children[1].material = m; }); };
    const H = P.head;
    if (n === 'Dachshund') {
      P.torso.scale.z = 1.6; P.torso.position.z = -0.12;
      P.tail.position.z -= 0.45;
      recolorEars(stdM(0x5c2e14, { roughness: 0.9 })); P.ears.forEach(e => e.scale.set(1.05, 1.5, 1));
      setIris(0x3b2010);
      const bridge = mk(capG(0.13, 0.22, 8, 24), fur, 0, -0.1, 0.56, H); bridge.rotation.x = Math.PI / 2;
    } else if (n === 'Husky') {
      setIris(0x4fc3f7);
      const w = stdM(0xf4f7fb, { roughness: 0.9 });
      for (const sx of [-1, 1]) { const m = mk(sphG(0.2, 32), w, sx * 0.24, -0.02, 0.42, H, false); m.scale.set(1.1, 1.1, 0.5); }
      const peak = mk(sphG(0.12, 24), stdM(0x3d4a5c, { roughness: 0.9 }), 0, 0.3, 0.5, H, false); peak.scale.set(0.6, 1.3, 0.4);
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6, t = mk(sphG(0.13, 20), belly, Math.sin(a) * 0.44, 1.08, Math.cos(a) * 0.32, P.torso); t.scale.set(1, 1.2, 0.7); }
      P.tail.rotation.x = -0.9;
    } else if (n === 'Bulldog') {
      setIris(0x3b2614);
      H.scale.set(1.18, 1, 1);
      P.torso.scale.set(1.22, 0.95, 1.05);
      for (const sx of [-1, 1]) { const j = mk(sphG(0.2, 32), belly, sx * 0.17, -0.3, 0.46, H); j.scale.set(1.05, 0.85, 0.8); }
      const w = mk(new THREE.TorusGeometry(0.11, 0.012, 8, 20, Math.PI), stdM(0x9c7a5a), 0, 0.31, 0.5, H, false); w.rotation.x = -0.4;
    } else if (n === 'Poodle') {
      setIris(0x2b1a14);
      const pom = stdM(0xf7c6d9, { normalMap: fur.normalMap, roughness: 1 });
      const top = mk(sphG(0.44, 40), pom, 0, 0.52, -0.06, H); top.scale.set(1.05, 0.8, 1);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mk(sphG(0.15, 24), pom, Math.cos(a) * 0.38, 0.58 + Math.sin(i * 2.3) * 0.05, Math.sin(a) * 0.34 - 0.06, H); }
      recolorEars(pom); P.ears.forEach(e => e.scale.set(1.25, 1.2, 1.25));
      P.legs.forEach(l => { const k = l.userData.knee || l, b = mk(sphG(0.29, 32), pom, 0, -(cfg.leg - cfg.leg * 0.5) + 0.14, 0.02, k); b.scale.y = 0.85; });
      P.arms.forEach(a => mk(sphG(0.23, 28), pom, 0, -0.22, 0, a.userData.elbow || a));
      mk(sphG(0.26, 32), pom, 0, 0.42, -0.42, P.tail);
      const chestPom = mk(sphG(0.47, 40), pom, 0, 0.72, 0.12, P.torso); chestPom.scale.set(1.05, 0.7, 0.8);
    }
    return d;
  };
}
{
  const baseUse = useSpecial;
  useSpecial = function (p) {
    const sp = SPECIALS[bIdx(p)] && SPECIALS[bIdx(p)].id;
    if (!['tunnel', 'frenzy', 'bounce', 'twirl', 'slide'].includes(sp)) return baseUse(p);
    if (p.specCd > 0 || !p.alive || p.stunT > 0 || state !== 'playing') return;
    p.specCd = SPECIALS[bIdx(p)].cd || SPECIAL_CD; if (p.st) p.st.specials++;
    if (sp === 'slide') { const [dx, dz] = moveDir(p); p.dashX = dx; p.dashZ = dz; p.dashT = 30; p.lowT = 34; p.slideT = 30; p.slideHit = new Set(); fx('whoosh'); puff(p.x, p.z, 10); return; }
    if (sp === 'tunnel') { p.tunnelT = 60; p.invuln = Math.max(p.invuln, 62); puff(p.x, p.z, 14); fx('whoosh'); }
    else if (sp === 'frenzy') { p.pw.zoom = Math.max(p.pw.zoom, 200); p.frenzyT = 200; fx('howl', p.id); shockRing(p.x, p.z, 0x90caf9, 2, 9); }
    else if (sp === 'bounce') {
      shockRing(p.x, p.z, 0xffcc80, 2.5, 12); puff(p.x, p.z, 18); fx('boom'); shake = Math.max(shake, 0.5);
      for (const t of enemiesOf(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 4.6) { damage(t, 14, p, dx, dz, 'bounce'); t.kx += dx / (d || 1) * 0.8; t.kz += dz / (d || 1) * 0.8; t.stunT = Math.max(t.stunT, 12); } }
      for (const nn of npcEnemies(p)) { const d = Math.hypot(nn.x - p.x, nn.z - p.z); if (d < 4.6) hitNpc(nn, 22, p, nn.x - p.x, nn.z - p.z); }
    } else if (sp === 'twirl') { p.twirlT = 48; p.invuln = Math.max(p.invuln, 30); p.twirlHit = 0; fx('whoosh'); }
  };
}
Object.assign(VERBS, { slide: 'bowled over', snort: 'snorted at', charge: 'bowled over', bounce: 'belly-flopped', twirl: 'twirled past', tunnel: 'ambushed' });
function updateSpecials2(dt) {
  for (const p of players) {
    if (!p.alive) continue;
    if (p.frenzyT > 0) { p.frenzyT -= dt; if (p.cooldown > 0) p.cooldown -= dt * 0.5; }
    if (p.slideT > 0) {
      p.slideT -= dt;
      for (const t of enemiesOf(p)) {
        if (p.slideHit.has(t) || !t.alive) continue;
        const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
        if (d < p.r + t.r + 0.4) { p.slideHit.add(t); damage(t, 16, p, dx, dz, 'slide'); t.stunT = Math.max(t.stunT, 18); t.kx += p.dashX * 0.7 + dx / (d || 1) * 0.3; t.kz += p.dashZ * 0.7 + dz / (d || 1) * 0.3; puff(t.x, t.z, 8); fx('boing'); }
      }
      for (const n of npcEnemies(p)) { if (p.slideHit.has(n)) continue; if (Math.hypot(n.x - p.x, n.z - p.z) < p.r + n.r + 0.4) { p.slideHit.add(n); hitNpc(n, 24, p, n.x - p.x, n.z - p.z); } }
    }
    if (p.tunnelT > 0) {
      p.tunnelT -= dt;
      if (p.tunnelT <= 0) {
        fx('boom');
        for (const t of enemiesOf(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 3.0) { damage(t, 20, p, dx, dz, 'tunnel'); t.kx += dx / (d || 1) * 0.6; t.kz += dz / (d || 1) * 0.6; } }
      }
    }
    if (p.twirlT > 0) {
      p.twirlT -= dt; p.twirlHit -= dt;
      if (p.twirlHit <= 0) {
        p.twirlHit = 16;
        for (const t of enemiesOf(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 2.6) { damage(t, 6, p, dx, dz, 'twirl'); t.kx += dx / (d || 1) * 0.35; t.kz += dz / (d || 1) * 0.35; } }
      }
    }
  }
}
// what the burrow and twirl look like, drawn the same way for the host and for joiners
function specialVisuals(dt) {
  for (const p of players) {
    const f = netRole === 'client' ? (p.alive ? p.netSf | 0 : 0) : (p.alive ? (p.tunnelT > 0 ? 1 : 0) | (p.twirlT > 0 ? 2 : 0) : 0), prev = p._sf | 0;
    p._sf = f;
    if (!p.model) continue;
    const g = p.model.group;
    if (f & 1) {
      g.visible = false;
      p._dig = (p._dig || 0) + dt;
      if (p._dig > 4) { p._dig = 0; puff(p.x, p.z, 2); addSprite({ x: p.x + rand(-0.4, 0.4), y: 0.25, z: p.z + rand(-0.4, 0.4), vx: rand(-0.02, 0.02), vy: 0.025, vz: rand(-0.02, 0.02), color: pick([0x6d4c41, 0x8d6e63, 0x5d4037]), size: rand(0.5, 0.9), grow: 0.02, life: 30, opacity: 0.8 }); }
    } else if (prev & 1) {
      g.visible = true;
      puff(p.x, p.z, 20); shockRing(p.x, p.z, 0x8d6e63, 1.5, 7);
      for (let i = 0; i < 14 * FX_SCALE(); i++) { const a = rand(0, 6.28), sp = rand(0.06, 0.18); addSprite({ x: p.x, y: 0.5, z: p.z, vx: Math.cos(a) * sp, vy: rand(0.12, 0.25), vz: Math.sin(a) * sp, grav: 0.012, color: pick([0x6d4c41, 0x8d6e63]), size: rand(0.35, 0.6), life: 40 }); }
    }
    if (f & 2) {
      p._spin = (p._spin || 0) + 0.55 * dt;
      g.rotation.y = p.angle + p._spin;
      p._spk = (p._spk || 0) + dt;
      if (p._spk > 10) { p._spk = 0; sparkle(p.x, p.z); }
    } else p._spin = 0;
  }
}
function sparkle(x, z) {
  for (let i = 0; i < 6 * FX_SCALE(); i++) { const a = rand(0, 6.28); addSprite({ x: x + Math.cos(a) * 1.2, y: rand(0.8, 2), z: z + Math.sin(a) * 1.2, vx: Math.cos(a) * 0.05, vy: 0.03, vz: Math.sin(a) * 0.05, color: pick([0xff80ab, 0xffffff, 0xf8bbd0]), size: 0.5, grow: -0.004, life: 30, add: true }); }
}

// ---------- bot personalities ----------
const PERSONAS = {
  balanced: { name: 'All-rounder' }, rusher: { name: 'Rusher' }, camper: { name: 'Camper' },
  bomber: { name: 'Bomber' }, sniper: { name: 'Sharpshooter' },
};
const PERSONA_KEYS = Object.keys(PERSONAS);
{
  const baseBot = botInput;
  botInput = function (p, dt) {
    if (practice) { return { mx: 0, mz: 0, shoot: false, reload: false, dash: false, bite: false, special: false }; }
    const out = baseBot(p, dt), ps = p.persona || 'balanced';
    if (DIFF[difficulty].dumb) {
      const D = DIFF[difficulty]; out.mx *= D.slow; out.mz *= D.slow; out.dash = false; out.special = false; out.throwDist = undefined; if (dice() < 0.6) out.bite = false;
      p.aiNap = (p.aiNap || 0) - dt; if (p.aiNap < -rand(160, 320)) p.aiNap = rand(40, 90);       // stops to sniff around now and then
      if (p.aiNap > 0) { out.mx *= 0.15; out.mz *= 0.15; out.shoot = false; }
      if (dice() < 0.45) out.shoot = false;                                                   // trigger-shy
      return out;
    }
    if (ps === 'balanced') return out;
    let tgt = null, bd = Infinity;
    for (const e of enemiesOf(p)) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; tgt = e; } }
    if (!tgt) return out;
    const dx = tgt.x - p.x, dz = tgt.z - p.z, d = bd || 1;
    if (ps === 'rusher') { if (d > 3) { out.mx = out.mx * 0.4 + dx / d * 0.8; out.mz = out.mz * 0.4 + dz / d * 0.8; } if (d < 2.6) out.bite = true; if (d > 8 && dice() < 0.01 * dt) out.dash = true; }
    else if (ps === 'camper' && p.hp > 40 && d > 6) { out.mx *= 0.3; out.mz *= 0.3; }
    else if (ps === 'bomber') { p.aiBombCd -= dt * 1.4; if (d < 5) { out.mx -= dx / d * 0.5; out.mz -= dz / d * 0.5; } }
    else if (ps === 'sniper' && d < 10) { out.mx = out.mx * 0.5 - dx / d * 0.7; out.mz = out.mz * 0.5 - dz / d * 0.7; }
    const l = Math.hypot(out.mx, out.mz); if (l > 1) { out.mx /= l; out.mz /= l; }
    return out;
  };
  const baseCtrl = ctrlLabel;
  ctrlLabel = (p, i) => {
    let h = baseCtrl(p, i);
    if (state !== 'menu' && p.isBot && !p.remotePeer && PERSONAS[p.persona]) h = h.replace('🤖 Bot', '🤖 ' + PERSONAS[p.persona].name);
    if (state !== 'menu' && practice && p.isBot) h = h.replace(/🤖 [A-Za-z-]+/, '🎯 Dummy');
    return h;
  };
}

// ---------- new arenas ----------
Object.assign(THEMES, {
  vet: { name: '🏥 Vet Clinic', a: '#e8f1f2', b: '#d6e6e8', speck: [], sky: 0xcfe3e6, hemiSky: 0xf2fbff, hemiGround: 0x9fb8bd, sun: 0xffffff, sunI: 1.9, hemiI: 1.2, wall: ['#9ccfd8', '#7fb7c2'], tuft: 0xffffff, outer: 0xb7cfd3, indoor: true, cover: ['cabinet', 'exam', 'crate', 'barrel', 'pillar'], decor: ['puddle', 'toys', 'toys'], center: ['exam'], hz: 'park', music: 'vet' },
  kitchen: { name: '🍳 Kitchen Chaos', a: '#f4f1ea', b: '#2f2f35', speck: [], sky: 0xf3e5c8, hemiSky: 0xfff6e0, hemiGround: 0x8a7a5a, sun: 0xfff1d6, sunI: 2.0, hemiI: 1.15, wall: ['#e6c79c', '#cfa774'], tuft: 0xffffff, outer: 0x8d6e63, indoor: true, cover: ['fridge', 'counter', 'stove', 'crate', 'barrel'], decor: ['puddle', 'toys', 'bolts'], center: ['counter'], hz: 'snow', music: 'kitchen' },
  show: { name: '🏅 Dog Show', a: '#b3263a', b: '#a51f33', stripes: true, speck: [], sky: 0x241b33, hemiSky: 0x7a6aa8, hemiGround: 0x3a1e2a, sun: 0xfff0d8, sunI: 2.2, hemiI: 1.0, wall: ['#3b2b55', '#2d2145'], tuft: 0xffd54f, outer: 0x1a1426, indoor: true, lamps: true, cover: ['hoop', 'planter', 'judges', 'pillar', 'crate'], decor: ['flowers', 'toys', 'toys'], center: ['planter'], hz: 'yard', music: 'show' },
  rooftop: { name: '🌆 Rooftop Sunset', a: '#5b5e66', b: '#53565d', speck: [], sky: 0xf6a96b, hemiSky: 0xffc89a, hemiGround: 0x4a3a3a, sun: 0xffb067, sunI: 2.4, hemiI: 1.0, wall: ['#8d6e63', '#795548'], tuft: 0x9e9e9e, outer: 0x2b2d42, cover: ['acunit', 'vent', 'tank', 'crate', 'barrel'], decor: ['oil', 'bolts', 'leaves'], center: ['tank'], hz: 'night', music: 'rooftop' },
});
THEME_KEYS.push('vet', 'kitchen', 'show', 'rooftop');
const FLOOR_EXTRA = {
  vet: (x, y, s, c, big, fine, fine2) => {
    const t = s / 16, gx = x % t, gy = y % t, grout = gx < s / 512 * 2.5 || gy < s / 512 * 2.5;
    let col = ((Math.floor(x / t) * 7 + Math.floor(y / t) * 3) % 9 === 0) ? [168, 214, 205] : mixC([236, 243, 244], [214, 228, 230], big);
    if (grout) col = [150, 165, 168];
    return [col, grout ? 0 : 0.6 + fine * 0.15];
  },
  kitchen: (x, y, s, c, big, fine, fine2) => {
    const t = s / 8, tile = (Math.floor(x / t) + Math.floor(y / t)) % 2, gx = x % t, gy = y % t, grout = gx < s / 512 * 3 || gy < s / 512 * 3;
    let col = tile ? mixC([206, 196, 178], [186, 176, 160], big) : mixC([92, 84, 80], [76, 70, 66], big);
    col = mixC(col, [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85], fine * 0.3);
    if (grout) col = [120, 116, 108];
    return [col, grout ? 0 : 0.7 + fine * 0.1];
  },
  show: (x, y, s, c, big, fine, fine2) => {
    const pile = fine2 * 0.6 + fine * 0.4, border = (x % (s / 2)) < s / 40;
    let col = mixC([182, 38, 58], [140, 22, 40], pile * 0.6 + big * 0.3);
    if (border) col = mixC([214, 170, 70], [170, 130, 40], fine);
    return [col, pile * 0.5];
  },
  rooftop: (x, y, s, c, big, fine, fine2) => {
    let col = mixC([92, 94, 102], [70, 72, 80], big * 0.6 + fine * 0.4);
    if (fine2 > 0.85) col = mixC(col, [150, 150, 155], 0.6);
    const seam = (y % (s / 4)) < s / 300;
    if (seam) col = [45, 46, 52];
    return [col, fine * 0.5 + fine2 * 0.3 + (seam ? -0.3 : 0)];
  },
};
Object.assign(PROPS, {
  cabinet: () => {
    const g = new THREE.Group(), body = M.metal('cab', '#e0e7ea'), glass = stdM(0xbfe6ff, { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2 });
    mk(boxG(3.0, 2.4, 1.4), body, 0, 1.2, 0, g); mk(boxG(1.3, 1.0, 0.05), glass, -0.7, 1.7, 0.71, g); mk(boxG(1.3, 1.0, 0.05), glass, 0.7, 1.7, 0.71, g);
    for (let i = 0; i < 5; i++) mk(cylG(0.09, 0.09, 0.32, 10), stdM(pick([0xffffff, 0xff8a80, 0x80cbc4, 0xfff59d])), -1.1 + i * 0.5, 1.62, 0.4, g);
    mk(boxG(0.5, 0.5, 0.06), stdM(0xe53935), 0, 0.8, 0.72, g); mk(boxG(0.14, 0.38, 0.07), basicM(0xffffff), 0, 0.8, 0.74, g); mk(boxG(0.38, 0.14, 0.07), basicM(0xffffff), 0, 0.8, 0.74, g);
    return { g, hx: 1.5, hz: 0.7, rotatable: true };
  },
  exam: () => {
    const g = new THREE.Group(), steel = M.metal('steel', '#cfd8dc');
    mk(boxG(3.0, 0.15, 1.6), steel, 0, 1.25, 0, g); mk(cylG(0.18, 0.25, 1.2, 14), steel, 0, 0.6, 0, g); mk(cylG(0.8, 0.9, 0.12, 20), steel, 0, 0.06, 0, g);
    const lamp = new THREE.Group(); lamp.position.set(1.1, 1.3, -0.6); g.add(lamp);
    mk(cylG(0.04, 0.04, 1.4, 8), steel, 0, 0.7, 0, lamp); mk(coneG(0.35, 0.3, 16), stdM(0xfafafa), 0, 1.45, 0.2, lamp).rotation.x = Math.PI;
    mk(sphG(0.15, 10), basicM(0xfffde7), 0, 1.32, 0.2, lamp, false);
    return { g, hx: 1.5, hz: 0.8, rotatable: true };
  },
  fridge: () => {
    const g = new THREE.Group(), body = M.metal('fridge', '#eceff1');
    mk(boxG(1.8, 3.2, 1.6), body, 0, 1.6, 0, g); mk(boxG(1.82, 0.04, 1.62), stdM(0x90a4ae), 0, 2.1, 0, g);
    for (const y of [1.1, 2.6]) mk(boxG(0.08, 0.6, 0.12), M.metal('chrome', '#b0bec5'), 0.7, y, 0.85, g);
    for (let i = 0; i < 4; i++) mk(boxG(0.25, 0.25, 0.04), stdM(pick([0xff5252, 0x40c4ff, 0xffd740, 0x69f0ae])), rand(-0.6, 0.4), rand(1.4, 2.8), 0.81, g, false);
    return { g, hx: 0.9, hz: 0.8 };
  },
  counter: () => {
    const g = new THREE.Group(), wood = M.plank('cab', '#a1754f'), top = M.stone();
    mk(boxG(3.6, 1.5, 1.5), wood, 0, 0.75, 0, g); mk(boxG(3.8, 0.14, 1.65), top, 0, 1.57, 0, g);
    for (const x of [-1.2, 0, 1.2]) mk(boxG(0.4, 0.06, 0.06), M.metal('chrome', '#b0bec5'), x, 1.25, 0.77, g, false);
    mk(cylG(0.35, 0.3, 0.3, 16), M.metal('pot', '#90a4ae'), -1, 1.8, 0, g); mk(sphG(0.22, 12), stdM(0xff7043), 0.9, 1.84, 0.2, g);
    return { g, hx: 1.8, hz: 0.75, rotatable: true };
  },
  stove: () => {
    const g = new THREE.Group(), body = M.metal('stove', '#37474f');
    mk(boxG(2.0, 1.6, 1.6), body, 0, 0.8, 0, g); mk(boxG(1.2, 0.7, 0.05), stdM(0x111111, { roughness: 0.1 }), 0, 0.7, 0.81, g);
    for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) { const r = mk(torG(0.22, 0.04, 16), stdM(0x212121), x, 1.62, z, g, false); r.rotation.x = Math.PI / 2; mk(cylG(0.18, 0.18, 0.02, 14), basicM(0xff5722, { transparent: true, opacity: 0.85 }), x, 1.62, z, g, false); }
    return { g, hx: 1.0, hz: 0.8 };
  },
  hoop: () => {
    const g = new THREE.Group(), pole = M.metal('hoopPole', '#eeeeee');
    for (const x of [-1.2, 1.2]) mk(cylG(0.08, 0.08, 2.6, 10), pole, x, 1.3, 0, g);
    mk(boxG(2.5, 0.12, 0.3), pole, 0, 2.6, 0, g);
    const ring = mk(torG(0.85, 0.09, 24), stdM(0xffd600), 0, 1.4, 0, g);
    for (let i = 0; i < 8; i++) { const s = mk(boxG(0.12, 0.2, 0.2), stdM(i % 2 ? 0xe53935 : 0xffffff), Math.cos(i * 0.785) * 0.85, 1.4 + Math.sin(i * 0.785) * 0.85, 0, g, false); }
    mk(boxG(2.8, 0.25, 0.6), M.plank('base', '#6d4c41'), 0, 0.12, 0, g);
    return { g, hx: 1.4, hz: 0.35, rotatable: true };
  },
  judges: () => {
    const g = new THREE.Group(), cloth = stdM(0x283593, { roughness: 0.9 });
    mk(boxG(3.4, 1.2, 1.2), cloth, 0, 0.6, 0, g); mk(boxG(3.5, 0.08, 1.3), stdM(0xfafafa), 0, 1.24, 0, g);
    for (const x of [-1, 0, 1]) { mk(boxG(0.5, 0.35, 0.05), basicM(0xffffff), x, 1.45, 0.3, g, false); mk(cylG(0.1, 0.1, 0.02, 10), GOLD(), x, 1.5, 0.33, g, false); }
    mk(boxG(1.2, 0.3, 0.05), stdM(0xffd54f), 0, 0.8, 0.62, g, false);
    return { g, hx: 1.7, hz: 0.6, rotatable: true };
  },
  acunit: () => {
    const g = new THREE.Group(), body = M.metal('ac', '#b0bec5', 0.2);
    mk(boxG(2.6, 1.6, 1.8), body, 0, 0.8, 0, g);
    const fan = mk(cylG(0.65, 0.65, 0.06, 20), stdM(0x263238), 0, 1.62, 0, g, false);
    for (let i = 0; i < 6; i++) mk(boxG(2.4, 0.05, 0.05), stdM(0x78909c), 0, 0.3 + i * 0.22, 0.91, g, false);
    g.userData.fan = fan;
    return { g, hx: 1.3, hz: 0.9, rotatable: true };
  },
  tank: () => {
    const g = new THREE.Group(), wood = M.plank('tank', '#8d6e63');
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) mk(boxG(0.25, 1.4, 0.25), M.metal('leg', '#455a64'), x, 0.7, z, g);
    mk(cylG(1.4, 1.4, 1.9, 22), wood, 0, 2.3, 0, g); mk(coneG(1.55, 0.8, 22), M.metal('roof', '#5d4037'), 0, 3.65, 0, g);
    for (const y of [1.6, 2.3, 3.0]) { const r = mk(torG(1.42, 0.05, 22), stdM(0x37474f), 0, y, 0, g, false); r.rotation.x = Math.PI / 2; }
    return { g, hx: 1.3, hz: 1.3 };
  },
});
{
  const baseInitHazard = initHazard;
  initHazard = function () {
    const real = themeKey, th = THEMES[real];
    if (th && th.hz) { themeKey = th.hz; try { baseInitHazard(); } finally { themeKey = real; } }
    else baseInitHazard();
  };
}

// ---------- hit feedback: damage numbers, hit markers, hurt flash ----------
const dmgNums = [];
const camV = new THREE.Vector3();
function project(x, y, z) { camV.set(x, y, z).project(camera); return [(camV.x * 0.5 + 0.5) * innerWidth, (-camV.y * 0.5 + 0.5) * innerHeight, camV.z < 1]; }
function spawnDmgNum(x, z, n, cls) {
  const el = document.createElement('div'); el.className = 'dmg ' + (cls || ''); el.textContent = cls === 'blk' ? '🛡️' : String(n);
  $('dmgNums').appendChild(el);
  dmgNums.push({ el, x: x + rand(-0.4, 0.4), y: 2.6, z, t: 0 });
  if (dmgNums.length > 40) dmgNums.shift().el.remove();
}
let hitMarkT = 0, hurtV = 0;
function hitMarker(x, z, kill) {
  const [sx, sy] = project(x, 1.4, z), el = $('hitMark');
  el.style.left = sx + 'px'; el.style.top = sy + 'px'; el.classList.toggle('kill', !!kill); hitMarkT = kill ? 22 : 12;
  wplay(kill ? 'markK' : 'mark', 1, 1, 0);
}
function hurtFlash(n) { hurtV = Math.min(0.85, hurtV + 0.25 + n / 70); }
function hitFb(x, z, n, srcId, vicId, blocked, killed) {
  if (netRole === 'host') netEvents.push(['dn', r1(x), r1(z), n | 0, srcId, vicId, (blocked ? 1 : 0) | (killed ? 2 : 0)]);
  const me = localDog(), meId = me ? me.id : -9;
  spawnDmgNum(x, z, n, blocked ? 'blk' : vicId === meId ? 'me' : n >= 45 ? 'big' : '');
  if (srcId === meId && srcId >= 0) hitMarker(x, z, killed);
  if (vicId === meId && !blocked) hurtFlash(n);
  if (!blocked && gore === 'full' && n > 0) for (let i = 0; i < Math.min(4, 1 + n / 20) * FX_SCALE(); i++) addSprite({ x: x + rand(-0.3, 0.3), y: rand(1, 1.8), z: z + rand(-0.3, 0.3), vx: rand(-0.04, 0.04), vy: rand(0, 0.03), vz: rand(-0.04, 0.04), color: 0x8e0000, size: rand(0.5, 0.9), grow: 0.02, life: 26, opacity: 0.55 });
}
{
  const baseDamage = damage;
  damage = function (t, amt, attacker, dx, dz, cause) {
    const wasAlive = t.alive, hp0 = t.hp, sh0 = t.shield | 0;
    baseDamage(t, amt, attacker, dx, dz, cause);
    if (!wasAlive) return;
    const dealt = Math.round(hp0 - Math.max(0, t.alive ? t.hp : 0)), blocked = dealt <= 0 && (t.shield | 0) < sh0;
    if (dealt > 0 || blocked) hitFb(t.x, t.z, dealt, players.includes(attacker) ? attacker.id : -1, t.id, blocked, !t.alive);
  };
  const baseHitNpc = hitNpc;
  hitNpc = function (n, amt, src, dx, dz) {
    const hp0 = n.hp, alive0 = n.alive !== false;
    const r = baseHitNpc(n, amt, src, dx, dz);
    const dealt = Math.round(hp0 - Math.max(0, n.hp));
    if (alive0 && dealt > 0) hitFb(n.x, n.z, dealt, players.includes(src) ? src.id : -1, -1, false, n.alive === false || n.hp <= 0);
    return r;
  };
}

// ---------- kills: kill cam, crowd, practice and stats hooks ----------
{
  const baseKill = kill;
  kill = function (t, attacker, cause, dx = 0, dz = 0) {
    if (!t.alive) return;
    baseKill(t, attacker, cause, dx, dz);
    lastKill = { at: performance.now(), x: t.x, z: t.z };
    if (practice && attacker && attacker === localDog()) practice.kills++;
    const boom = ['bomb', 'cluster', 'strike', 'potato', 'crane'].includes(cause);
    if (attacker && players.includes(attacker) && (attacker.streak >= 3 || attacker.multi >= 2 || boom)) crowd(boom ? 1 : Math.min(1.5, 0.6 + (attacker.streak || 0) * 0.12));
  };
}
function startKillcam(x, z) {
  if (netRole === 'host') netEvents.push(['kc', r1(x), r1(z)]);
  killcam = { x, z, t: 0, dur: 150 };
  $('killcamTag').classList.remove('hidden');
  crowd(1.4);
}
function killcamOv(t) {
  if (!killcam) return null;
  const a = killcam.t * 0.012;
  const L = HALF - 1.2;
  return [[clamp(killcam.x + Math.sin(a) * 7, -L, L), 5.5, clamp(killcam.z + Math.cos(a) * 7, -L, L)], [killcam.x, 1.2, killcam.z]];
}

// ---------- sound: footsteps, crowd ----------
const SURF = { park: 'grass', yard: 'grass', snow: 'snow', beach: 'sand', night: 'gravel', vet: 'tile', kitchen: 'tile', show: 'carpet', rooftop: 'gravel' };
let stepBudget = 0;
let stepSnd = () => {};
sfx.crowd = () => {};
SFX_OK.add('crowd');
function crowd(k) { fx('crowd', Math.round(k * 10) / 10); }

// ---------- sprites: soft smoke, embers, sparkles, mist ----------
const softTex = canvasTex('softdot', 64, 64, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
const fxSprites = [];
function addSprite(o) {
  if (fxSprites.length > 260) { const old = fxSprites.shift(); scene.remove(old.s); old.s.material.dispose(); }
  const m = new THREE.SpriteMaterial({ map: softTex, color: o.color, transparent: true, opacity: o.opacity ?? 1, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.position.set(o.x, o.y, o.z); s.scale.setScalar(o.size);
  scene.add(s); fxSprites.push({ s, ...o, t: 0, op: o.opacity ?? 1 });
}
function updateSprites(dt) {
  for (let i = fxSprites.length - 1; i >= 0; i--) {
    const f = fxSprites[i]; f.t += dt;
    f.s.position.x += (f.vx || 0) * dt; f.s.position.y += (f.vy || 0) * dt; f.s.position.z += (f.vz || 0) * dt;
    if (f.grav) f.vy -= f.grav * dt;
    f.size = Math.max(0.02, f.size + (f.grow || 0) * dt); f.s.scale.setScalar(f.size);
    f.s.material.opacity = f.op * Math.max(0, 1 - f.t / f.life);
    if (f.t >= f.life) { scene.remove(f.s); f.s.material.dispose(); fxSprites.splice(i, 1); }
  }
}
// ---------- ambient particles per arena ----------
const AMB = {
  park: { c: [0xfff59d, 0xc5e1a5], n: 60, vy: -0.004, drift: 0.02, size: 0.22, add: true },
  yard: { c: [0xffffff], n: 50, vy: 0.002, drift: 0.025, size: 0.25 },
  snow: { c: [0xffffff], n: 240, vy: -0.04, drift: 0.02, size: 0.22 },
  beach: { c: [0xffffff, 0xb3e5fc], n: 50, vy: 0.003, drift: 0.03, size: 0.18, add: true },
  night: { c: [0xfff176, 0xccff90], n: 50, vy: 0, drift: 0.015, size: 0.3, add: true, blink: true },
  vet: { c: [0xffffff], n: 50, vy: 0.001, drift: 0.008, size: 0.14, add: true },
  kitchen: { c: [0xfff3e0, 0xffffff], n: 60, vy: 0.006, drift: 0.01, size: 0.16, add: true, opacity: 0.6 },
  show: { c: [0xffd54f, 0xffffff, 0xff8a80], n: 90, vy: -0.012, drift: 0.01, size: 0.18, add: true, blink: true },
  rooftop: { c: [0xffcc80, 0xffffff], n: 50, vy: 0.002, drift: 0.05, size: 0.16, add: true },
};
let ambPts = null, ambKey = null, ambData = null;
function setupAmbient() {
  if (ambPts) { scene.remove(ambPts); ambPts.geometry.dispose(); ambPts.material.dispose(); ambPts = null; }
  const a = ambFor(themeKey); ambKey = themeKey; if (!a) return;
  const n = Math.round(a.n * (settings.quality === 'low' ? 0.4 : 1)), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  ambData = [];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-HALF, HALF); pos[i * 3 + 1] = rand(0.3, 12); pos[i * 3 + 2] = rand(-HALF, HALF);
    c.set(pick(a.c)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    ambData.push({ ph: rand(0, 6.28), sp: rand(0.5, 1.5) });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ambPts = new THREE.Points(g, new THREE.PointsMaterial({ size: a.size, map: softTex, vertexColors: true, transparent: true, opacity: a.opacity ?? 0.9, depthWrite: false, blending: a.add ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true }));
  scene.add(ambPts);
}
function updateAmbient(dt, t) {
  if (ambKey !== themeKey) setupAmbient();
  if (!ambPts) return;
  const a = AMB[themeKey], arr = ambPts.geometry.attributes.position.array;
  for (let i = 0; i < ambData.length; i++) {
    const d = ambData[i], k = i * 3;
    arr[k] += Math.sin(t * 0.0006 * d.sp + d.ph) * a.drift * dt + (themeKey === 'rooftop' ? 0.03 * dt : 0);
    arr[k + 1] += (a.vy * d.sp + Math.sin(t * 0.001 + d.ph) * 0.003) * dt;
    arr[k + 2] += Math.cos(t * 0.0005 * d.sp + d.ph) * a.drift * dt;
    if (arr[k + 1] < 0.1) arr[k + 1] = 12; if (arr[k + 1] > 12.5) arr[k + 1] = 0.3;
    if (arr[k] > HALF + 2) arr[k] = -HALF; if (arr[k] < -HALF - 2) arr[k] = HALF;
    if (arr[k + 2] > HALF + 2) arr[k + 2] = -HALF; if (arr[k + 2] < -HALF - 2) arr[k + 2] = HALF;
  }
  ambPts.geometry.attributes.position.needsUpdate = true;
  if (a.blink) ambPts.material.opacity = 0.65 + Math.sin(t * 0.004) * 0.25;
}

// ---------- graphics: bloom, shadows, auto quality ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.4, 1.0);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
window.addEventListener('resize', () => { composer.setSize(innerWidth, innerHeight); });
const BLOOM_TH = { snow: 0.05, vet: 0.12, kitchen: 0.18, yard: 0.22, beach: 0.18, park: 0.24, night: 0.38, show: 0.34, rooftop: 0.3 };
let bloomOn = true;
function applyQuality2() {
  const low = settings.quality === 'low' || window.__autoLow, dprCap = touchMode ? 1.5 : 2;
  renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, dprCap));
  composer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, dprCap)); composer.setSize(innerWidth, innerHeight);
  sun.castShadow = !low;
  const ms = low ? 1024 : 4096;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  bloomOn = !low;
}
applyQuality = function () { applyQuality2(); texQualityChanged(); };
// ---------- HDR: brighter highlights, wide colour on P3 screens ----------
const hdrScreen = !!(window.matchMedia && matchMedia('(dynamic-range: high)').matches), p3Screen = !!(window.matchMedia && matchMedia('(color-gamut: p3)').matches);
function applyHdr() {
  const mode = settings.hdr || 'auto', on = mode === 'on' || (mode === 'auto' && (hdrScreen || p3Screen));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;      // the softer HDR curve washed the colours out
  renderer.toneMappingExposure = on ? 1.0 : 0.95;
  let wide = false;
  try { if (on && p3Screen && THREE.DisplayP3ColorSpace) { renderer.outputColorSpace = THREE.DisplayP3ColorSpace; wide = true; } else renderer.outputColorSpace = THREE.SRGBColorSpace; } catch (e) { renderer.outputColorSpace = THREE.SRGBColorSpace; }
  bloomPass.strength = on ? 0.32 : 0.3;
  const m = document.getElementById('hdrMsg');
  if (m) m.textContent = on ? `On — full-range lighting${wide ? ' + wide P3 colour' : ''}${hdrScreen ? ' (HDR screen detected)' : ''}.` : (hdrScreen || p3Screen ? 'Off. Your screen supports it.' : 'Off. No HDR or wide-colour screen detected — On still gives richer highlights.');
}
applyHdr();
{ const r = document.getElementById('setHdr'); if (r) { const mark = () => r.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === (settings.hdr || 'auto'))); mark();
  r.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.hdr = b.dataset.v; saveSettings(); applyHdr(); mark(); }); } }
applyQuality2();
const perf = { n: 0, ms: 0, last: performance.now(), stage: 0 };
var autoQuality;      // set up further down

// ---------- arena build hook: spinning fans, ambient particles ----------
let fans = [];
{
  const baseBuild = buildArena;
  buildArena = function (key, layout = null) {
    const r = baseBuild(key, layout);
    fans = []; arenaGroup.traverse(o => { if (o.userData && o.userData.fan) fans.push(o.userData.fan); });
    setupAmbient();
    return r;
  };
}
// ---------- background-tab warnings ----------
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && netRole === 'host' && players.some(p => p.remotePeer)) killFeed('⚠️ Keep this tab in front while you host. Browsers slow down background tabs, which makes the game stutter for your friends.');
});

// ---------- the frame loop (replaces the original) ----------
frame = function (now) {
  requestAnimationFrame(frame);
  let dt = Math.min(3, (now - lastT) / (1000 / 60)) * timeScale;
  lastT = now;
  if (loader.on && stepLoad()) { if (netRole === 'host') netTick(dt); return; }
  if (texQ.length) pumpTex(state === 'menu' ? 7 : 3);
  const realDt = dt;
  if (killcam) { killcam.t += realDt; if (netRole !== 'client') dt *= 0.3; if (killcam.t >= killcam.dur) { killcam = null; $('killcamTag').classList.add('hidden'); } }
  if (!paused || netRole === 'client') {
    update(dt, now);
    updateCamera(dt, now);
  } else if (netRole === 'host') netTick(dt);
  renderHUD();
  specialVisuals(realDt); extrasFrame(realDt, now); updateCrosshair(realDt); updateBackdrop(realDt, now);
  updateSprites(realDt); updateAmbient(realDt, now); updateFeedback(realDt); footsteps(realDt);
  for (const f of fans) f.rotation.y += 0.3 * realDt;
  const many = players.length > 4; $('cards').classList.toggle('many', many);
  if (bloomOn) { bloomPass.strength = BLOOM_TH[themeKey] ?? 0.3; composer.render(); } else renderer.render(scene, camera);
  afterRender(now); autoQuality(now);
};
function updateFeedback(dt) {
  for (let i = dmgNums.length - 1; i >= 0; i--) {
    const d = dmgNums[i]; d.t += dt; d.y += 0.03 * dt;
    const [sx, sy, vis] = project(d.x, d.y, d.z);
    d.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${d.t < 6 ? 1.4 - d.t * 0.07 : 1})`;
    d.el.style.opacity = vis ? Math.max(0, 1 - Math.max(0, d.t - 30) / 20) : 0;
    if (d.t > 50) { d.el.remove(); dmgNums.splice(i, 1); }
  }
  if (hitMarkT > 0) { hitMarkT -= dt; $('hitMark').style.opacity = Math.max(0, Math.min(1, hitMarkT / 8)); }
  const me = localDog();
  const low = me && me.alive && state === 'playing' && me.hp < 30 ? 0.18 + Math.abs(Math.sin(performance.now() * 0.005)) * 0.14 : 0;
  hurtV = Math.max(0, hurtV - 0.025 * dt);
  const op = Math.max(hurtV, low).toFixed(3);
  if ($('hurt').style.opacity !== op) $('hurt').style.opacity = op;
}
function footsteps(dt) {
  stepBudget = 6;
  if (state === 'menu' || audioCtx.state !== 'running') return;
  const me = localDog(), cx = ear().x, cz = ear().z;
  for (const p of players) {
    if (!p.alive || p.tunnelT > 0) { p._fx = p.x; p._fz = p.z; continue; }
    if (p._fx === undefined) { p._fx = p.x; p._fz = p.z; p._step = 0; }
    const d = Math.hypot(p.x - p._fx, p.z - p._fz); p._fx = p.x; p._fz = p.z;
    if (d > 2) continue;
    p._step = (p._step || 0) + d;
    if (p._step > 1.5) {
      p._step = 0;
      const vol = p === me ? 1 : Math.max(0, 1 - Math.hypot(p.x - cx, p.z - cz) / 26) * 0.5;
      stepSnd(vol);
      const s = SURF[themeKey];
      if ((s === 'sand' || s === 'snow') && FX_SCALE() === 1) addSprite({ x: p.x, y: 0.2, z: p.z, vx: rand(-0.01, 0.01), vy: 0.01, vz: rand(-0.01, 0.01), color: s === 'snow' ? 0xffffff : 0xe2c98c, size: 0.6, grow: 0.02, life: 25, opacity: 0.5 });
    }
  }
}

// ---------- update hook: specials, kill cam trigger ----------
{
  const baseUpdate = update;
  update = function (dt, t) {
    const prev = state;
    baseUpdate(dt, t);
    if (netRole !== 'client' && state === 'playing') updateSpecials2(dt);
    if (netRole !== 'client' && prev === 'playing' && (state === 'roundEnd' || state === 'matchEnd') && lastKill && performance.now() - lastKill.at < 800 && !practice) startKillcam(lastKill.x, lastKill.z);
    if (practice && state === 'playing') tutTick(dt);
  };
  const baseClientEvent = clientEvent;
  clientEvent = function (e) {
    if (Array.isArray(e) && e[0] === 'dn') { const n = i => (Number.isFinite(+e[i]) ? +e[i] : 0); hitFb(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), clamp(n(3) | 0, 0, 999), n(4) | 0, n(5) | 0, n(6) & 1, n(6) & 2); return; }
    if (Array.isArray(e) && e[0] === 'kc') { startKillcam(clamp(+e[1] || 0, -HALF, HALF), clamp(+e[2] || 0, -HALF, HALF)); return; }
    return baseClientEvent(e);
  };
}

// ---------- match start / end hooks ----------
{
  const baseStart = startMatch;
  startMatch = function () {
    if (netRole !== 'client') { setPlayerCount(practice ? 4 : cfg.players); setArenaSize(ARENA_FOR[players.length] || 44); }
    killcam = null; $('killcamTag').classList.add('hidden');
    if (texPending || (builtTexMul !== null && builtTexMul !== texMul())) refreshTextures();
    startingMatch = true; try { baseStart(); } finally { startingMatch = false; }
    players.forEach(p => { p.persona = pick(PERSONA_KEYS); p.tunnelT = 0; p.twirlT = 0; if (p.model) p.model.group.visible = true; });
    if (practice) { DM_TIME = 1e9; }
    lastCardSig = '';
    perf.n = 0; perf.ms = 0;
  };
  const baseGoMenu = goMenu;
  goMenu = function () {
    if (practice) endPractice(false);
    killcam = null; $('killcamTag').classList.add('hidden');
    baseGoMenu();
    renderDaily(); renderCustomBtn();
  };
  const baseRecord = recordLifetime;
  recordLifetime = function (kills, deaths, won) {
    if (practice) return;
    const r = baseRecord(kills, deaths, won);
    const me = localDog();
    dailyProgress({ won: !!won, kills: kills | 0, st: me && me.st && netRole !== 'client' ? me.st : null, mode });
    return r;
  };
  const baseStop = stopHosting;
  stopHosting = function () {
    baseStop();
    if (hostSlot !== 0) { isBotSlot[hostSlot] = true; isBotSlot[0] = false; hostSlot = 0; players.forEach(p => { p.isBot = isBotSlot[p.id] && !p.remotePeer; }); lastCardSig = ''; }
    hostGen = 0; baseCode = null;
  };
}

// ---------- custom arenas + editor ----------
const SPAWNS = DOGS.map(d => d.spawn0);
const propSize = {};
function propDims(t) { if (!propSize[t]) { const p = PROPS[t](); const k = PROP_SCALE[t] || 1; propSize[t] = [p.hx * k, p.hz * k, !!p.rotatable]; } return propSize[t]; }
function customLayout() { return useCustom && customArena && netRole !== 'client' ? customArena.ob.map(([t, x, z, r]) => [t, Math.round(x * AS * 10) / 10, Math.round(z * AS * 10) / 10, r]) : null; }
{
  const baseChoose = chooseTheme;
  chooseTheme = function () { if (useCustom && customArena && startingMatch && netRole !== 'client') return customArena.th; return baseChoose(); };
}
function validArena(a) {
  if (!a || typeof a !== 'object' || !own(THEMES, a.th) || !Array.isArray(a.ob)) return null;
  const ob = a.ob.slice(0, 60).filter(o => Array.isArray(o) && own(PROPS, o[0]) && !DECOR_ONLY.has(o[0])).map(([t, x, z, r]) => [t, clamp(Math.round(+x || 0), -20, 20), clamp(Math.round(+z || 0), -20, 20), r ? 1 : 0]);
  return { th: a.th, ob };
}
const DECOR_ONLY = new Set();
const ed = { th: 'park', ob: [], tool: 'crate', mirror: true, rot: 0 };
function edCovers(th) { return [...new Set(['crate', ...(THEMES[th].cover || []), ...(THEMES[th].center || [])])].filter(t => own(PROPS, t)); }
function openEditor() {
  if (customArena) { ed.th = customArena.th; ed.ob = customArena.ob.map(a => a.slice()); }
  else { const saved = validArena(load('arena', null)); if (saved) { ed.th = saved.th; ed.ob = saved.ob; } }
  hide('menu'); show('editor'); edRenderUI(); edDraw();
}
function edRenderUI() {
  const tr = $('edThemes'); tr.textContent = '';
  THEME_KEYS.forEach(k => { const b = document.createElement('button'); b.textContent = THEMES[k].name; b.className = k === ed.th ? 'sel' : ''; b.onclick = () => { ed.th = k; if (!edCovers(k).includes(ed.tool)) ed.tool = 'crate'; edRenderUI(); edDraw(); }; tr.appendChild(b); });
  const pr = $('edPalette'); pr.textContent = '';
  [...edCovers(ed.th), 'erase'].forEach(t => { const b = document.createElement('button'); b.textContent = t === 'erase' ? '🧽 Erase' : PROP_NAME[t] || t; b.className = t === ed.tool ? 'sel' : ''; b.onclick = () => { ed.tool = t; edRenderUI(); }; pr.appendChild(b); });
  $('edMirror').textContent = ed.mirror ? '🪞 Mirror: on' : '🪞 Mirror: off';
  $('edRot').textContent = ed.rot ? '↻ Turned' : '↻ Straight';
  $('edCount').textContent = `${ed.ob.length}/60 props`;
}
function edBlocked(x, z, hx, hz) {
  if (Math.abs(x) + hx > 20.5 || Math.abs(z) + hz > 20.5) return true;
  return SPAWNS.some(([sx, sz]) => Math.abs(sx - x) < hx + 2.5 && Math.abs(sz - z) < hz + 2.5);
}
function edAt(x, z) { return ed.ob.findIndex(([t, ox, oz, r]) => { const [hx, hz] = propDims(t), [a, b] = r ? [hz, hx] : [hx, hz]; return Math.abs(ox - x) <= a + 0.3 && Math.abs(oz - z) <= b + 0.3; }); }
function edClick(ev) {
  const c = $('edCanvas'), rc = c.getBoundingClientRect(), k = c.width / rc.width;
  const x = Math.round(((ev.clientX - rc.left) * k) / 10 - HALF), z = Math.round(((ev.clientY - rc.top) * k) / 10 - HALF);
  const pts = ed.mirror ? [[x, z], [-x, z], [x, -z], [-x, -z]] : [[x, z]];
  const seen = new Set();
  for (const [px, pz] of pts) {
    const key = px + ',' + pz; if (seen.has(key)) continue; seen.add(key);
    if (ed.tool === 'erase' || ev.button === 2) { const i = edAt(px, pz); if (i >= 0) ed.ob.splice(i, 1); continue; }
    if (ed.ob.length >= 60) break;
    const [hx0, hz0, rotOk] = propDims(ed.tool), r = rotOk && ed.rot ? 1 : 0, [hx, hz] = r ? [hz0, hx0] : [hx0, hz0];
    if (edBlocked(px, pz, hx, hz)) continue;
    if (ed.ob.some(([t, ox, oz, rr]) => { const [a0, b0] = propDims(t), [a, b] = rr ? [b0, a0] : [a0, b0]; return Math.abs(ox - px) < a + hx + 0.4 && Math.abs(oz - pz) < b + hz + 0.4; })) continue;
    ed.ob.push([ed.tool, px, pz, r]);
  }
  edRenderUI(); edDraw();
}
function edDraw() {
  const c = $('edCanvas'), g = c.getContext('2d'), th = THEMES[ed.th], S = 10;
  g.fillStyle = th.a; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
  for (let i = 0; i <= 44; i += 2) { g.beginPath(); g.moveTo(i * S, 0); g.lineTo(i * S, 440); g.stroke(); g.beginPath(); g.moveTo(0, i * S); g.lineTo(440, i * S); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(220, 0); g.lineTo(220, 440); g.moveTo(0, 220); g.lineTo(440, 220); g.stroke(); g.setLineDash([]);
  SPAWNS.forEach(([x, z], i) => { g.fillStyle = DOGS[i].hex; g.beginPath(); g.arc((x + HALF) * S, (z + HALF) * S, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('P' + (i + 1), (x + HALF) * S, (z + HALF) * S + 3.5); });
  ed.ob.forEach(([t, x, z, r]) => {
    const [hx0, hz0] = propDims(t), [hx, hz] = r ? [hz0, hx0] : [hx0, hz0];
    g.fillStyle = 'rgba(40,30,20,0.75)'; g.fillRect((x - hx + HALF) * S, (z - hz + HALF) * S, hx * 2 * S, hz * 2 * S);
    g.strokeStyle = '#ffb347'; g.lineWidth = 2; g.strokeRect((x - hx + HALF) * S, (z - hz + HALF) * S, hx * 2 * S, hz * 2 * S);
    g.fillStyle = '#fff'; g.font = '9px sans-serif'; g.textAlign = 'center'; g.fillText(t, (x + HALF) * S, (z + HALF) * S + 3);
  });
}
function edPlay() {
  customArena = { th: ed.th, ob: ed.ob.map(a => a.slice()) }; useCustom = true; store('arena', customArena);
  hide('editor'); show('menu'); renderCustomBtn(); startMatch();
}
function edShare() {
  const a = { th: ed.th, ob: ed.ob };
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base = JOIN_URL || (location.protocol.startsWith('http') ? location.href.split('#')[0] : '');
  const url = base + '#arena=' + code;
  $('edLink').value = url; $('edLink').select();
  try { navigator.clipboard.writeText(url); $('edMsg').textContent = 'Link copied. Anyone who opens it gets this arena.'; } catch (e) { $('edMsg').textContent = 'Copy the link above to share this arena.'; }
}
function loadArenaHash() {
  const m = /#arena=([A-Za-z0-9_-]+)/.exec(location.hash); if (!m) return false;
  try {
    const a = validArena(JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))));
    if (!a) return false;
    customArena = a; useCustom = true; store('arena', a); renderCustomBtn();
    killFeed(`🛠️ Loaded a shared arena (${THEMES[a.th].name}, ${a.ob.length} props). Press START to play it.`);
    try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) {}
    return true;
  } catch (e) { return false; }
}
function renderCustomBtn() { const b = $('customOff'); if (b) b.classList.toggle('hidden', !(useCustom && customArena)); }

// ---------- practice / tutorial ----------
const TUT = [
  { t: () => touchMode ? 'Move with the left stick' : 'Move with W A S D', ok: i => Math.hypot(i.mx, i.mz) > 0.5, n: 50 },
  { t: () => touchMode ? 'Aim with the right stick to bark-shoot' : 'Aim with the mouse and hold left click to bark-shoot', ok: i => i.shoot, n: 40 },
  { t: () => touchMode ? 'Tap 🔄 to reload' : 'Press R to reload', ok: i => i.reload, n: 1 },
  { t: () => touchMode ? 'Tap 💨 to dash' : 'Press Shift to dash', ok: i => i.dash, n: 1 },
  { t: () => touchMode ? 'Tap 🦷 next to a dummy to bite' : 'Get close to a dummy and right click (or E) to bite', ok: i => i.bite, n: 1 },
  { t: () => touchMode ? 'Hold 💣, aim, then let go to throw a bomb' : 'Hold Q to aim a bomb, then let go to throw it', ok: i => i.bomb, n: 15 },
  { t: () => touchMode ? 'Tap ⭐ for your breed’s special move' : 'Press F for your breed’s special move', ok: i => i.special, n: 1 },
  { t: () => 'Walk over a glowing pickup to grab a new weapon', ok: () => { const me = localDog(); return me && me.weapon !== 'blaster'; }, n: 1 },
  { t: () => 'Knock out a practice dummy!', ok: () => practice.kills > 0, n: 1 },
];
function startPractice() {
  if (netRole !== 'local') return;
  practice = { step: 0, cnt: 0, kills: 0, last: null, saved: { mode, pickups: cfg.pickups, bots: isBotSlot.slice() } };
  mode = 'dm'; cfg.pickups = true;
  for (let i = 0; i < 8; i++) isBotSlot[i] = i !== hostSlot;
  hide('menu'); show('tut'); renderTut();
  startMatch();
}
function endPractice(back) {
  if (!practice) return;
  const s = practice.saved; practice = null;
  mode = s.mode; cfg.pickups = s.pickups; s.bots.forEach((v, i) => { isBotSlot[i] = v; });
  hide('tut'); lastCardSig = '';
  if (back) goMenu();
}
function renderTut() {
  if (!practice) return;
  const el = $('tutSteps'); el.textContent = '';
  TUT.forEach((s, i) => { const d = document.createElement('div'); d.className = 'step' + (i < practice.step ? ' done' : i === practice.step ? ' cur' : ''); d.textContent = (i < practice.step ? '✅ ' : i === practice.step ? '👉 ' : '• ') + s.t(); el.appendChild(d); });
  if (practice.step >= TUT.length) { const d = document.createElement('div'); d.className = 'step cur'; d.textContent = '🎉 You’re ready! Keep practising or head back to the menu.'; el.appendChild(d); }
}
function tutTick(dt) {
  if (!practice || practice.step >= TUT.length) return;
  const s = TUT[practice.step], i = practice.last || { mx: 0, mz: 0 };
  if (s.ok(i)) practice.cnt += s.n > 1 ? dt : 1;
  if (practice.cnt >= s.n) {
    practice.step++; practice.cnt = 0;
    wplay('uiPick', 1, 1.2, 0);
    announce(practice.step >= TUT.length ? 'Training complete!' : pick(['Nice!', 'Good dog!', 'Great!', 'You got it!']), practice.step >= TUT.length);
    renderTut();
  }
}
{
  const baseHuman = humanInput;
  humanInput = function (p, dt, pads) { const out = baseHuman(p, dt, pads); if (practice && p === localDog()) practice.last = out; return out; };
}

// ---------- daily challenges ----------
const CHALLENGES = [
  { id: 'win', t: 'Win a match', goal: 1, f: r => (r.won ? 1 : 0) },
  { id: 'kills', t: 'Get 15 knockouts', goal: 15, f: r => r.kills },
  { id: 'bite', t: 'Get 3 bite knockouts', goal: 3, f: r => (r.st ? r.st.biteKills : 0), host: true },
  { id: 'bomb', t: 'Get 4 bomb knockouts', goal: 4, f: r => (r.st ? r.st.bombKills : 0), host: true },
  { id: 'spec', t: 'Use your special move 8 times', goal: 8, f: r => (r.st ? r.st.specials : 0), host: true },
  { id: 'cats', t: 'Knock out 20 cats in Cat Waves', goal: 20, f: r => (r.st ? r.st.catKills : 0), host: true },
  { id: 'pick', t: 'Grab 10 pickups', goal: 10, f: r => (r.st ? r.st.pickups : 0), host: true },
  { id: 'dmg', t: 'Deal 1500 damage', goal: 1500, f: r => (r.st ? Math.round(r.st.dmg) : 0), host: true },
  { id: 'koth', t: 'Win a King of the Hill match', goal: 1, f: r => (r.won && r.mode === 'koth' ? 1 : 0) },
  { id: 'matches', t: 'Play 3 matches', goal: 3, f: () => 1 },
  { id: 'acc', t: 'Finish a match with 40% accuracy (20+ shots)', goal: 1, f: r => (r.st && r.st.shots >= 20 && r.st.hits / r.st.shots >= 0.4 ? 1 : 0), host: true },
  { id: 'team', t: 'Win a team match (Teams or Fetch)', goal: 1, f: r => (r.won && (r.mode === 'teams' || r.mode === 'fetch') ? 1 : 0) },
];
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function dailyState() {
  const day = todayKey();
  let st = load('daily', null);
  if (!st || typeof st !== 'object' || !st.prog || !Array.isArray(st.ids) || st.ids.some(id => !CHALLENGES.find(c => c.id === id)) || st.d !== day) {
    let h = 0; for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const r = mkRng(h || 7), pool = CHALLENGES.map(c => c.id), ids = [];
    while (ids.length < 3) { const id = pool.splice(Math.floor(r() * pool.length), 1)[0]; ids.push(id); }
    st = { d: day, ids, prog: {}, claimed: false, streak: st && st.claimed && st.d === yesterdayKey() ? (st.streak || 0) : 0 };
    store('daily', st);
  }
  return st;
}
function yesterdayKey() { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function dailyProgress(r) {
  const st = dailyState();
  for (const id of st.ids) { const c = CHALLENGES.find(x => x.id === id); if (!c) continue; st.prog[id] = Math.min(c.goal, (st.prog[id] || 0) + (c.f(r) || 0)); }
  const all = st.ids.every(id => (st.prog[id] || 0) >= CHALLENGES.find(x => x.id === id).goal);
  if (all && !st.claimed) {
    st.claimed = true; st.streak = (st.streak || 0) + 1;
    lifetime.dailies = (lifetime.dailies || 0) + 1; store('stats', lifetime);
    setTimeout(() => announce('Daily challenges complete!'), 1500);
  }
  store('daily', st);
}
function renderDaily() {
  const el = $('dailyList'); if (!el) return;
  const st = dailyState(); el.textContent = '';
  st.ids.forEach(id => {
    const c = CHALLENGES.find(x => x.id === id); if (!c) return;
    const v = st.prog[id] || 0, d = document.createElement('div'); d.className = 'daily';
    d.innerHTML = `<div>${v >= c.goal ? '✅' : '⬜'} ${esc(c.t)} <span class="dv">${v}/${c.goal}</span></div><div class="pb"><div style="width:${Math.round(v / c.goal * 100)}%"></div></div>`;
    el.appendChild(d);
  });
  const f = document.createElement('div'); f.className = 'dfoot';
  f.textContent = st.claimed ? `🏅 All done for today! Streak: ${st.streak} day${st.streak === 1 ? '' : 's'} • Complete days to unlock the Halo, Star Glasses and Rainbow Bandana` : `Complete all three for a streak. Days completed: ${lifetime.dailies || 0} • Unlock the Halo (3 days), Star Glasses (5), Rainbow Bandana (7)`;
  el.appendChild(f);
  $('dailySum').textContent = `Daily challenges (${st.ids.filter(id => (st.prog[id] || 0) >= CHALLENGES.find(x => x.id === id).goal).length}/3)`;
}
COS.hat.push({ id: 'halo', name: 'Halo', need: ['dailies', 3] });
COS.glasses.push({ id: 'stars', name: 'Star glasses', need: ['dailies', 5] });
if (COS.band) COS.band.push({ id: 'rainbow', name: 'Rainbow bandana', need: ['dailies', 7] });
if (lifetime.dailies === undefined) lifetime.dailies = 0;
{
  const baseApply = applyCosmetics;
  applyCosmetics = function (model, cos) {
    const r = baseApply(model, cos);
    if (!model || !cos) return r;
    const P = model.parts;
    if (cos.hat === 'halo') { const h = mk(torG(0.32, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffc107, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.2 }), 0, 0.95, 0, P.cos, false); h.rotation.x = Math.PI / 2; }
    if (cos.glasses === 'stars') for (const sx of [-1, 1]) { const st = mk(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: 0xffd600, emissive: 0xff9800, emissiveIntensity: 0.6 }), sx * 0.2, 0.08, 0.5, P.cos, false); st.scale.z = 0.3; }
    if (cos.band === 'rainbow') [0xff1744, 0xff9100, 0xffea00, 0x00e676, 0x2979ff, 0xd500f9].forEach((c, i) => { const r2 = mk(torG(0.38, 0.03, 20), stdM(c), 0, -0.02 - i * 0.04, 0.02, P.neckCos, false); r2.rotation.x = Math.PI / 2; });
    return r;
  };
}

// ---------- host migration: if the host leaves, the next friend in line takes over ----------
{
  const baseApplySnap = applySnap;
  applySnap = function (s) {
    if (s && typeof s === 'object') {
      if (Array.isArray(s.p)) setPlayerCount(s.p.length);
      if (Array.isArray(s.sf)) players.forEach((p, i) => { p.netSf = (s.sf[i] | 0) & 3; });
      lastSnapM = s;
      $('hostAway').classList.toggle('hidden', !s.hid);
    }
    return baseApplySnap(s);
  };
}
// ---------- wiring ----------
function wireExtras() {
  renderBreedPickers();
  wireVoice();
  wireBig();
  wireAimOptions();
  setArenaSize(ARENA_FOR[players.length] || 44);
  $('practiceBtn').addEventListener('click', e => { e.currentTarget.blur(); ensureAudio(); musicOn = true; startPractice(); });
  $('tutExit').addEventListener('click', () => endPractice(true));
  $('editorBtn').addEventListener('click', e => { e.currentTarget.blur(); openEditor(); });
  $('customOff').addEventListener('click', () => { useCustom = false; renderCustomBtn(); });
  const c = $('edCanvas');
  c.addEventListener('mousedown', edClick);
  c.addEventListener('contextmenu', e => e.preventDefault());
  $('edMirror').addEventListener('click', () => { ed.mirror = !ed.mirror; edRenderUI(); });
  $('edRot').addEventListener('click', () => { ed.rot = ed.rot ? 0 : 1; edRenderUI(); });
  $('edClear').addEventListener('click', () => { ed.ob = []; edRenderUI(); edDraw(); });
  $('edRandom').addEventListener('click', () => {
    ed.ob = []; const covers = edCovers(ed.th), mir = ed.mirror; ed.mirror = true;
    for (let i = 0; i < 60 && ed.ob.length < 28; i++) {
      ed.tool = pick(covers); ed.rot = dice() < 0.5 ? 1 : 0;
      const x = Math.round(rand(3, 17)), z = Math.round(rand(3, 17)), rc = c.getBoundingClientRect(), k = rc.width / c.width;
      edClick({ clientX: rc.left + (x + HALF) * 10 * k, clientY: rc.top + (z + HALF) * 10 * k, button: 0 });
    }
    ed.mirror = mir; ed.tool = 'crate'; ed.rot = 0; edRenderUI(); edDraw();
  });
  $('edPlay').addEventListener('click', edPlay);
  $('edShare').addEventListener('click', edShare);
  $('edBack').addEventListener('click', () => { store('arena', { th: ed.th, ob: ed.ob }); hide('editor'); show('menu'); });
  const mp = $('msPlayers'); mp.value = String(cfg.players);
  mp.addEventListener('change', () => {
    cfg.players = clamp(+mp.value || 4, 4, 8); store('cfg', cfg);
    if (netRole === 'client') return;
    setPlayerCount(cfg.players);
    if (state === 'menu') { setArenaSize(ARENA_FOR[players.length] || 44); buildArena(themeKey); players.forEach(p => p.spawn(p.cfg.spawn[0], p.cfg.spawn[1])); }
  });
  const saved = validArena(load('arena', null)); if (saved && saved.ob.length) customArena = saved;
  loadArenaHash(); renderDaily(); renderCustomBtn();
  if (settings.quality === 'auto') { const b = document.querySelector('#setQuality [data-v="auto"]'); if (b) b.classList.add('sel'); }
}


// =====================================================================
