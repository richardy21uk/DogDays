
// =====================================================================
// SPECIAL MOVES: one for each breed. All the numbers are at the top. "hurt" is the health a hit really takes off.
// The host decides what happens; everybody else gets the pictures and sounds through 'sq' events and the flags in s.sv.
// =====================================================================
const SPX = {
  slide: { hurt: 21, stun: 24 },
  blink: { hop: 7.5, fake: 100, burst: 72 },
  snort: { wind: 8, hurt: 22, stun: 45, puff: 24, reach: 4.5, blow: 7 },
  charge: { wind: 9, hurt: 15, stun: 8, slam: 26, slamHurt: 7 },
  tunnel: { most: 84, least: 20, rumble: 20, hurt: 13, reach: 3.2 },
  frenzy: { time: 180, heal: 2, most: 12, rate: 0.3 },
  bounce: { wind: 9, fly: 38, hop: 7.5, hurt: 14, stun: 14, reach: 4.2 },
  twirl: { time: 54, hurt: 8, reach: 2.8, bat: 3.4 },
  hitBack: 24,      // every hit you land with a weapon takes this much (in 60ths of a second) off the wait
};
Object.assign(VERBS, { slide: 'bowled over', snort: 'snorted at', charge: 'bowled over', bounce: 'belly-flopped', twirl: 'twirled past', tunnel: 'ambushed' });
const spOf = p => (SPECIALS[spIdx(p)] || SPECIALS[0]).id, spWall = p => HALF - p.r - WALL_GAP;
// dogs are tougher than their health says (see pacing), so a special's damage is scaled up to land as written
const spHurt = (t, n, p, dx, dz, why) => damage(t, mode === 'waves' || mode === 'potato' ? n : n / TOUGH, p, dx, dz, why);
const spNear = (p, r, f) => { for (const t of enemiesOf(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (t.alive && d < r && !(t.invuln > 0)) f(t, dx, dz, d || 1); } };
const spCats = (p, r, n, stun) => { for (const c of npcEnemies(p)) if (Math.hypot(c.x - p.x, c.z - p.z) < r) { hitNpc(c, n, p, c.x - p.x, c.z - p.z); if (stun) c.stunT = stun; } };

function useSpecial(p) {
  if (p.specCd > 0 || !p.alive || p.stunT > 0 || state !== 'playing' || p.windT > 0 || p.leapT > 0 || p.tunnelT > 0) return;
  const id = spOf(p), S = SPX[id]; p.specCd = (SPECIALS[spIdx(p)].cd || SPECIAL_CD) * (rule === 'quick' ? 0.33 : 1); if (p.st) p.st.specials++;
  if (S.wind) { p.windT = S.wind; spShow('wind', p, p.x, p.z); } else spGo(p, id);      // the big hits give a moment's warning
}
function spGo(p, id) {
  const S = SPX[id];
  if (id === 'slide') { const [dx, dz] = moveDir(p); p.dashX = dx; p.dashZ = dz; p.dashT = 30; p.lowT = 34; p.slideT = 30; p.slideHit = new Set(); fx('whoosh'); puff(p.x, p.z, 10); }
  else if (id === 'blink') {
    if (p.weapon === 'blaster') { p.reloadT = 0; p.mag = WEAPONS.blaster.mag; } p.pw.double = Math.max(p.pw.double, S.burst);      // lands loaded and barking fast
    const [dx, dz] = moveDir(p), w = spWall(p); let d = S.hop; while (d > 1 && isBlocked(p.x + dx * d, p.z + dz * d, p.r)) d -= 0.5; if (d <= 1) d = 0;
    const o = { x: p.x, z: p.z, vx: 0, vz: 0, r: p.r, hp: 100, t: S.fake, by: p }; decoys.push(o); spShow('fake', p, p.x, p.z); specialFx(0, p.x, p.z);
    for (const q of players) if (q.isBot && q.alive && q.aiTarget === p && dice() < 0.75) q.aiFool = o;
    p.x = clamp(p.x + dx * d, -w, w); p.z = clamp(p.z + dz * d, -w, w); p.invuln = Math.max(p.invuln, 12); specialFx(0, p.x, p.z);
  } else if (id === 'snort') {
    p.invuln = Math.max(p.invuln, S.puff); specialFx(1, p.x, p.z); spNear(p, S.reach, (t, dx, dz, d) => { spHurt(t, S.hurt, p, dx, dz, 'snort'); t.stunT = Math.max(t.stunT, S.stun); t.kx += dx / d * 0.4; t.kz += dz / d * 0.4; }); spCats(p, S.reach, 16, 80);
    batBack(p, S.blow); for (const b of bombs) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < S.blow) { b.vx = dx / d * 0.34; b.vz = dz / d * 0.34; b.vy = Math.max(b.vy, 0.2); if (b.owner !== p && canHurt(b.owner, p)) { b.owner = p; b.team = p.team; } } }
  } else if (id === 'charge') { p.chargeT = 24; p.chargeHit = new Set(); specialFx(2, p.x, p.z); sfx.bark(p.id, 'kibble'); }
  else if (id === 'tunnel') { p.tunnelT = S.most; p.tunnelAt = 0; p.rumbled = false; p.charging = false; p.bombCharge = 0; puff(p.x, p.z, 14); fx('whoosh'); }
  else if (id === 'frenzy') { p.pw.zoom = Math.max(p.pw.zoom, S.time); p.frenzyT = S.time; p.frenzyFed = 0; fx('howl', p.id); shockRing(p.x, p.z, 0x90caf9, 2, 9); }
  else if (id === 'bounce') {
    const w = spWall(p); let d = clamp(p.specDist ?? S.hop - 1, 1.5, S.hop); const s = Math.sin(p.angle), c = Math.cos(p.angle), X = k => clamp(p.x + s * k, -w, w), Z = k => clamp(p.z + c * k, -w, w); while (d > 0 && isBlocked(X(d), Z(d), p.r)) d -= 0.5; d = Math.max(0, d);
    Object.assign(p, { leapT: S.fly, leapA: [p.x, p.z], leapB: [X(d), Z(d)] }); p.invuln = Math.max(p.invuln, S.fly + 2); fx('boing'); spShow('leap', p, ...p.leapB);
  } else if (id === 'twirl') { p.twirlT = S.time; p.invuln = Math.max(p.invuln, S.time); p.twirlHit = 0; fx('whoosh'); }
}
/** Shots near p turn round and fly back at whoever fired them. They're p's shots from then on. */
function batBack(p, reach) {
  let n = 0; for (const b of bullets) {
    if (b.owner === p || (b.owner && !b.npc && !canHurt(b.owner, p))) continue; const m = b.mesh.position; if (Math.hypot(m.x - p.x, m.z - p.z) > reach) continue; const from = b.owner && b.owner !== p && b.owner.alive ? b.owner : null, v = Math.hypot(b.vx, b.vz) || 0.5, a = from ? Math.atan2(from.x - m.x, from.z - m.z) : Math.atan2(-b.vx, -b.vz);
    b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.speed = b.speed || v; b.owner = p; b.team = p.team; b.npc = false; b.curve = 0; b.hit = new Set([p]); b.life = Math.max(b.life, 45); b.mesh.rotation.y = a; if (n++ < 3) spShow('bat', p, m.x, m.z); } return n;
}
/** What a dog can and can't do in the middle of a special. Runs on the host, before the dog acts on its controls. */
function specialGate(p, inp) {
  ruleGate(inp);
  const tap = inp.special && !p.specHeld; p.specHeld = !!inp.special; p.specDist = inp.bombDist ?? null; if (p.isBot && p.aiTarget) p.specDist = Math.hypot(p.aiTarget.x - p.x, p.aiTarget.z - p.z);
  const T = SPX.tunnel; if (p.tunnelT > 0 && tap && p.tunnelAt > T.least) p.tunnelT = Math.min(p.tunnelT, T.rumble);      // press again to pop up early
  const busy = p.windT > 0 || p.leapT > 0 || p.tunnelT > 0 || p.twirlT > 0; if (!busy) return; inp.shoot = inp.bite = inp.dash = inp.bomb = inp.special = false; inp.throwDist = undefined; if (p.charging) { p.charging = false; p.bombCharge = 0; }
  const k = p.leapT > 0 || (p.tunnelT > 0 && p.tunnelT <= T.rumble) ? 0 : p.windT > 0 ? 0.4 : 1; inp.mx *= k; inp.mz *= k;
}
function chargeHits(p) {
  const S = SPX.charge, s = Math.sin(p.angle), c = Math.cos(p.angle);
  for (const t of enemiesOf(p)) { if (p.chargeHit.has(t) || !t.alive || t.invuln > 0) continue; const dx = t.x - p.x, dz = t.z - p.z; if (Math.hypot(dx, dz) < p.r + t.r + 0.3) { p.chargeHit.add(t); spHurt(t, S.hurt, p, dx, dz, 'charge'); t.stunT = Math.max(t.stunT, S.stun); t.kx += s * 0.3; t.kz += c * 0.3; Object.assign(t, { slamT: 22, slamX: s, slamZ: c, slamBy: p }); } }
  for (const n of npcEnemies(p)) { if (p.chargeHit.has(n)) continue; if (Math.hypot(n.x - p.x, n.z - p.z) < p.r + n.r + 0.3) { p.chargeHit.add(n); hitNpc(n, 40, p, n.x - p.x, n.z - p.z); } }
}
function updateSpecials2(dt) {
  for (const p of players) {
    if (!p.alive) { p.windT = p.leapT = p.tunnelT = p.twirlT = p.slideT = p.frenzyT = p.slamT = 0; continue; }
    if (p.windT > 0) { if (p.stunT > 0 || p.flatT > 0 || p.dunkT > 0) { p.windT = 0; p.specCd *= 0.5; } else { p.windT -= dt; if (p.windT <= 0) { p.windT = 0; spGo(p, spOf(p)); } } }      // stunned mid wind-up: no special, but only half the wait
    if (p.frenzyT > 0) { p.frenzyT -= dt; if (p.cooldown > 0) p.cooldown -= dt * SPX.frenzy.rate; }
    if (p.slideT > 0) {
      p.slideT -= dt; const S = SPX.slide;
      spNear(p, p.r * 2 + 0.9, (t, dx, dz, d) => { if (p.slideHit.has(t) || d > p.r + t.r + 0.4) return; p.slideHit.add(t); spHurt(t, S.hurt, p, dx, dz, 'slide'); t.stunT = Math.max(t.stunT, S.stun); t.kx += p.dashX * 0.7 + dx / d * 0.3; t.kz += p.dashZ * 0.7 + dz / d * 0.3; puff(t.x, t.z, 8); fx('boing'); });
      for (const n of npcEnemies(p)) { if (p.slideHit.has(n)) continue; if (Math.hypot(n.x - p.x, n.z - p.z) < p.r + n.r + 0.4) { p.slideHit.add(n); hitNpc(n, 24, p, n.x - p.x, n.z - p.z); } }
    }
    if (p.slamT > 0) {      // bowled over by a charge: hitting something solid hurts
      p.slamT -= dt; if (Math.hypot(p.kx, p.kz) > 0.12 && isBlocked(p.x + p.slamX * 0.45, p.z + p.slamZ * 0.45, p.r)) { p.slamT = 0; const by = p.slamBy; spShow('slam', p, p.x + p.slamX, p.z + p.slamZ); p.stunT = Math.max(p.stunT, SPX.charge.slam); if (by) spHurt(p, SPX.charge.slamHurt, by, p.slamX, p.slamZ, 'charge'); p.kx = p.kz = 0; }
    }
    if (p.tunnelT > 0) {
      const S = SPX.tunnel; p.tunnelT -= dt; p.tunnelAt += dt; p.invuln = Math.max(p.invuln, 3); if (!p.rumbled && p.tunnelT <= S.rumble) { p.rumbled = true; spShow('rumble', p, p.x, p.z); }
      if (p.tunnelT <= 0) { p.tunnelT = 0; p.invuln = Math.max(p.invuln, 10); fx('boom'); spNear(p, S.reach, (t, dx, dz, d) => { spHurt(t, S.hurt, p, dx, dz, 'tunnel'); t.kx += dx / d * 0.6; t.kz += dz / d * 0.6; }); spCats(p, S.reach, 30); }
    }
    if (p.leapT > 0) {
      const S = SPX.bounce; p.leapT = Math.max(0, p.leapT - dt); const u = 1 - p.leapT / S.fly; p.x = lerp(p.leapA[0], p.leapB[0], u); p.z = lerp(p.leapA[1], p.leapB[1], u); p.kx = p.kz = 0;
      if (p.leapT <= 0) { p.invuln = Math.min(p.invuln, 6); spShow('land', p, p.x, p.z); spNear(p, S.reach, (t, dx, dz, d) => { spHurt(t, S.hurt, p, dx, dz, 'bounce'); t.kx += dx / d * 0.8; t.kz += dz / d * 0.8; t.stunT = Math.max(t.stunT, S.stun); }); spCats(p, S.reach, 26); }
    }
    if (p.twirlT > 0) {
      const S = SPX.twirl; p.twirlT -= dt; p.twirlHit -= dt; batBack(p, S.bat);
      if (p.twirlHit <= 0) { p.twirlHit = 18; spNear(p, S.reach, (t, dx, dz, d) => { spHurt(t, S.hurt, p, dx, dz, 'twirl'); t.kx += dx / d * 0.1; t.kz += dz / d * 0.1; }); spCats(p, S.reach, 10); }
    }
  }
  for (let i = decoys.length - 1; i >= 0; i--) {      // Smirk's stand-in: soaks up shots until one hits it or time runs out
    const o = decoys[i]; o.t -= dt; for (const b of bullets) if (b.owner !== o.by && !(b.owner && isTeam() && b.owner.team === o.by.team) && Math.hypot(b.mesh.position.x - o.x, b.mesh.position.z - o.z) < o.r + 0.5) { b.life = 0; o.t = 0; break; }
    if (o.t <= 0 || !o.by.alive) { o.t = 0; decoys.splice(i, 1); spShow('pop', o.by, o.x, o.z); }
  }
}
const decoys = [];
{ const b = damage; damage = function (t, amt, by, dx, dz, why) {
  const was = t.hp, r = b(t, amt, by, dx, dz, why); if (by && by !== t && t.hp < was && by.alive && players.includes(by) && (WEAPONS[why] || why === 'bite')) {
    if (by.frenzyT > 0 && by.frenzyFed < SPX.frenzy.most && by.hp < 100) { const h = Math.min(SPX.frenzy.heal * (why === 'bite' ? 2 : 1), 100 - by.hp); by.hp += h; by.frenzyFed += h; }
    if (by.specCd > 0 && !(Math.abs(roundTime - by.specHitAt) < 8)) { by.specHitAt = roundTime; by.specCd = Math.max(0, by.specCd - SPX.hitBack); } }
  return r; }; }

// ---------- bots ----------
/** Would this bot use its special right now? d: distance to its target, off: how far it is from facing it */
function botWants(p, d, clear, off, danger, goal) {
  switch (spOf(p)) {
    case 'slide': return danger || (d < 6.5 && d > 2 && clear && off < 0.4 && p.reloadT > 0);
    case 'blink': return (p.hp < 35 && d < 10) || (d < 15 && clear && !goal && off < 0.4 && p.mag <= 3) || (danger && dice() < 0.02);
    case 'snort': return d < 3.8 || (danger && d < 9 && dice() < 0.04);
    case 'charge': return d < 9 && clear && off < 0.3 && (p.hp > 45 || p.aiTarget && p.aiTarget.hp < 30) && enemiesOf(p).filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 14 && hasLOS(p.x, p.z, e.x, e.z)).length < 3;      /* not into the middle of a crowd */
    case 'tunnel': return !p.carrying && ((d > 3 && d < 11) || (danger && p.hp < 55));
    case 'frenzy': return clear && d < 17 && p.reloadT <= 0 && p.mag > 2;
    case 'bounce': return d > 2.5 && d < 8.5 && off < 0.35;
    case 'twirl': return d < 2.9 || (danger && dice() < 0.05);
  } return false;
}
{ const b = botInput; botInput = function (p, dt) {
  const out = b(p, dt); if (p.aiFool && !(p.aiFool.t > 0)) p.aiFool = null;
  if (p.tunnelT > 0) { let t = null, bd = 1e9; for (const e of [...enemiesOf(p), ...npcEnemies(p)]) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; t = e; } } if (t) { const st = steer(p.x, p.z, Math.atan2(t.x + (t.vx || 0) * 14 - p.x, t.z + (t.vz || 0) * 14 - p.z), p.aiStrafe); out.mx = st.mx; out.mz = st.mz; out.special = bd < 2.5; } }
  if (out.special && spOf(p) === 'slide' && p.aiTarget && p.aiState !== 'COVER' && p.aiState !== 'ZONE') { const dx = p.aiTarget.x - p.x, dz = p.aiTarget.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < 6.5) { out.mx = dx / d; out.mz = dz / d; } }      // slide into them, not past them
  return out; }; }

// ---------- what everybody sees and hears ----------
Object.assign(WREC, { spready: [0.7, 0.3, 1, l => { l.kn(0, [[988, 0.16, 0.7], [1976, 0.08, 0.25]], 0.7); l.kn(0.09, [[1319, 0.2, 0.8], [2637, 0.1, 0.3], [5274, 0.04, 0.1]], 0.8); }, 1], rumble: [0.5, 0.5, 1, l => { l.nz(0, 0.45, 160, 70, 1, { type: 'lp', a: 0.08, k: 3, am: [23, 0.6] }); l.sw(0, 0.42, 58, 44, 0.7, { a: 0.05, k: 3 }); }, 1] });
const spMarks = [];
function spMark(x, z, color, r, T, p, grow) { const m = new THREE.Mesh(cachedGeo('spmark', () => new THREE.RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false })); m.position.set(x, 0.1, z); m.scale.setScalar(r); scene.add(m); spMarks.push({ m, r, t: 0, T, p, grow }); }
/** A still copy of a dog as it stands. It shares the real one's shapes and paint, so it costs next to nothing. */
function dogCopy(g) { const o = g.isMesh && !g.isInstancedMesh ? new THREE.Mesh(g.geometry, g.material) : new THREE.Group(); o.position.copy(g.position); o.quaternion.copy(g.quaternion); o.scale.copy(g.scale); o.visible = g.visible; o.castShadow = g.castShadow; for (const c of g.children) if (!c.isSprite && !c.isLight && !c.isInstancedMesh) o.add(dogCopy(c)); return o; }
const fakes = new Map(), dropFake = id => { const f = fakes.get(id); if (f) { scene.remove(f.o); if (f.tag) scene.remove(f.tag); fakes.delete(id); } };
function spShow(kind, p, x, z) { if (netRole === 'host') netEvents.push(['sq', kind, p.id, r1(x), r1(z)]); spDraw(kind, p, x, z); }
function spDraw(kind, p, x, z) {
  const S = SPX[spOf(p)] || {}, col = p.hex || '#ffe08a';
  if (kind === 'wind') { spMark(x, z, col, (S.reach || 3) * 1.05, S.wind || 10, p, -0.75); soundAt(x, z, () => wplay('nutflick', 0.8, 0.8)); }
  else if (kind === 'fake') { dropFake(p.id); const o = dogCopy(p.model.group); o.position.x = x; o.position.z = z; o.visible = true; scene.add(o); let tag = null; if (p._tag) { tag = new THREE.Sprite(p._tag.material); tag.scale.copy(p._tag.scale); tag.renderOrder = 20; tag.position.set(x, 0.3, z + 2.05); scene.add(tag); } fakes.set(p.id, { o, tag, by: p, t: SPX.blink.fake + 20 }); }      // with the real one's name tag, or nobody would fall for it
  else if (kind === 'pop') { dropFake(p.id); sparks(x, 1.3, z, 0xb388ff, 14, 0.2); puff(x, z, 8); soundAt(x, z, () => sfx.squeak()); }
  else if (kind === 'bat') { sparks(x, 1.5, z, 0xfff0a0, 7, 0.2); soundAt(x, z, () => sfx.shieldHit()); }
  else if (kind === 'slam') { shockRing(x, z, 0xffd54f, 3.2, 14); puff(x, z, 12); sparks(x, 1.6, z, 0xffe082, 12, 0.22); soundAt(x, z, () => { sfx.boing(); wplay('thud', 1); }); if (p === localDog()) addShake(0.5); }
  else if (kind === 'rumble') { spMark(x, z, 0xa1744f, SPX.tunnel.reach, SPX.tunnel.rumble, null, 0); puff(x, z, 6); soundAt(x, z, () => wplay('rumble', 1)); }
  else if (kind === 'leap') { spMark(x, z, col, SPX.bounce.reach, SPX.bounce.fly, null, 0); puff(p.x, p.z, 8); }
  else if (kind === 'land') { shockRing(x, z, 0xffcc80, SPX.bounce.reach, 14); puff(x, z, 12); soundAt(x, z, () => { sfx.boom(); }); const me = localDog(); if (me && Math.hypot(me.x - x, me.z - z) < 14) addShake(0.45); }
}
{ const b = clientEvent; clientEvent = function (e) { if (Array.isArray(e) && e[0] === 'sq') { const p = players[e[2] | 0], n = i => clamp(Number.isFinite(+e[i]) ? +e[i] : 0, -HALF, HALF); if (p && p.model && typeof e[1] === 'string') spDraw(e[1], p, n(3), n(4)); return; } return b(e); }; }
// flags: 1 underground, 2 twirling, 4 in the air, 8 frenzied, 16 winding up
const spBits = p => (p.alive ? (p.tunnelT > 0 ? 1 : 0) | (p.twirlT > 0 ? 2 : 0) | (p.leapT > 0 ? 4 : 0) | (p.frenzyT > 0 ? 8 : 0) | (p.windT > 0 ? 16 : 0) : 0);
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s) s.sv = players.map(spBits); return s; }; }
{ const b = applySnap; applySnap = function (s) { b(s); if (netRole === 'client' && s && Array.isArray(s.sv)) players.forEach((p, i) => { p.spNet = (s.sv[i] | 0) & 31; }); }; }
{ const b = clearTransient; clearTransient = function () { for (const o of spMarks) { scene.remove(o.m); o.m.material.dispose(); } spMarks.length = 0; decoys.length = 0; for (const id of [...fakes.keys()]) dropFake(id); for (const p of players) { p.windT = p.leapT = p.tunnelT = p.twirlT = p.slideT = p.frenzyT = p.slamT = p.spNet = 0; p.aiFool = null; p.specHeld = true; } b(); }; }
function specialVisuals(dt) {
  if (paused && netRole !== 'client') dt = 0;
  for (const p of players) {
    if (!p.model) continue; const f = !p.alive ? 0 : netRole === 'client' ? p.spNet | 0 : spBits(p), was = p._sf | 0, g = p.model.group, size = p.model.baseScale * (p.sizeMul || 1); p._sf = f;
    if (f & 1) { g.visible = false; p._dig = (p._dig || 0) + dt; if (p._dig > 3) { p._dig = 0; puff(p.x, p.z, 2); addSprite({ x: p.x + rand(-0.4, 0.4), y: 0.25, z: p.z + rand(-0.4, 0.4), vx: rand(-0.02, 0.02), vy: 0.025, vz: rand(-0.02, 0.02), color: pick([0x6d4c41, 0x8d6e63, 0x5d4037]), size: rand(0.6, 1.1), grow: 0.02, life: 34, opacity: 0.85 }); } }
    else if (was & 1) { g.visible = true; if (p.alive) { puff(p.x, p.z, 20); shockRing(p.x, p.z, 0x8d6e63, SPX.tunnel.reach, 9); for (let i = 0; i < 14 * FX_SCALE(); i++) { const a = rand(0, 6.28), v = rand(0.06, 0.18); addSprite({ x: p.x, y: 0.5, z: p.z, vx: Math.cos(a) * v, vy: rand(0.12, 0.25), vz: Math.sin(a) * v, grav: 0.012, color: pick([0x6d4c41, 0x8d6e63]), size: rand(0.35, 0.6), life: 40 }); } } }
    if (f & 2) { p._spin = (p._spin || 0) + 0.55 * dt; g.rotation.y = p.angle + p._spin; p._spk = (p._spk || 0) + dt; if (p._spk > 10) { p._spk = 0; sparkle(p.x, p.z); shockRing(p.x, p.z, 0xf8bbd0, SPX.twirl.bat, 12, 1.1); } } else p._spin = 0;
    if (f & 4) { p._leap = netRole !== 'client' ? 1 - p.leapT / SPX.bounce.fly : Math.min(1, (was & 4 ? p._leap : 0) + dt / SPX.bounce.fly); const u = p._leap; g.position.y = Math.sin(u * Math.PI) * 4.6; g.rotation.x = u < 0.5 ? -0.5 + u * 1.6 : 0.3 + (u - 0.5) * 2; } else if (was & 4) p._land = 1;
    if (p._land > 0) { p._land = Math.max(0, p._land - dt / 14); const q = Math.sin(p._land * Math.PI) * 0.3; g.scale.set(size * (1 + q), size * (1 - q), size * (1 + q)); }
    if (f & 22) g.visible = true;      // no safe-for-a-moment flicker in the middle of a move
    if (f & 16) g.scale.set(size * 1.14, size * 0.8, size * 1.14);      // crouching to spring
    if (f & 8) { p._howl = (p._howl || 0) + dt; if (p._howl > 7) { p._howl = 0; sparks(p.x, 0.5, p.z, 0x90caf9, 2, 0.09); } }
  }
  for (let i = spMarks.length - 1; i >= 0; i--) { const o = spMarks[i]; o.t += dt; const u = o.t / o.T; if (u >= 1) { scene.remove(o.m); o.m.material.dispose(); spMarks.splice(i, 1); continue; } if (o.p) o.m.position.set(o.p.x, 0.1, o.p.z); o.m.scale.setScalar(o.r * (1 + o.grow * u)); o.m.material.opacity = 0.45 + 0.45 * u; }
  for (const [id, f] of fakes) { f.t -= dt; f.o.rotation.z = Math.sin(f.t * 0.5) * 0.02; if (f.tag) f.tag.visible = !!(f.by._tag && f.by._tag.visible); if (f.t <= 0) dropFake(id); }
}
// your own special is ready again: a chime, a ring round your dog and a flash on the button
let spWait = 0, spFlash = 0;
onFrame(function (dt) { const m = localDog(), on = !!m && m.alive && state === 'playing' && !killcam; if (on && spWait > 0 && m.specCd <= 0) { spFlash = 60; wplay('spready', 1); shockRing(m.x, m.z, 0xffe08a, 2.8, 20); sparks(m.x, 1, m.z, 0xffe08a, 8, 0.14); } spWait = on ? m.specCd : 0; spFlash = Math.max(0, spFlash - dt); document.body.classList.toggle('spReady', spFlash > 0); });
{ const st = document.createElement('style'); st.textContent = `.spReady .mKeys .mk:last-child, .spReady #tbtns [data-act=special] { outline: 3px solid var(--gold); box-shadow: 0 0 18px rgba(255,214,107,.75); }`; document.head.appendChild(st); }
Object.assign(window.__dbgX = window.__dbgX || {}, { SPX, useSpecial: i => useSpecial(players[i]), decoys: () => decoys.length, fakes: () => fakes.size, sound: k => { const b = wmake(k, 0); return b && b.duration; }, fakeT: () => { const f = [...fakes.values()][0]; return f && [!!f.tag, f.tag && f.tag.visible, f.tag && !!f.tag.parent, f.tag && f.tag.scale.toArray(), f.tag && f.tag.position.toArray(), f.tag && !!f.tag.material.map]; }, fakeO: () => { const f = [...fakes.values()][0]; return f && f.o; }, bullets: () => bullets, P: () => players });
