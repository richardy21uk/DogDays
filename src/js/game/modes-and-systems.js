// 20b. GAMEPLAY SYSTEMS: chat, emotes, announcer, stats, power-ups,
//      specials, killstreaks, cats, gas, throwables, hazards, modes,
//      camera, touch controls, settings screens
// =====================================================================
let KOTH_TARGET = 60, firstBlood = false, spectating = false, specIdx = 0;
let npcs = [], npcIdC = 1, strikes = [], gas = [], pools = [], obj = null, waveState = null, hz = null, hzStatic = null;
const clientNpcs = new Map();
let netStrikes = [], netGas = [], netObj = null, netHz = null, potatoInfo = { holder: -1, fuse: 0 }, waveInfo = { wave: 0, left: 0 };

// ---------- settings ----------
KEYMAP[1].special = 'Numpad9'; KEYMAP[2].special = 'Period'; KEYMAP[3].special = 'Digit7';
function applyKeySettings() { Object.assign(KEYMAP[0], DEFAULT_P1_KEYS, settings.keys || {}); }
applyKeySettings();
function applyQuality() {
  const low = settings.quality === 'low';
  renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, 2));
  sun.castShadow = !low;
}
applyQuality();
const saveSettings = () => store('settings', settings);

// ---------- announcer ----------
let annT = 0;
function announce(text, speak = true) {
  if (netRole === 'host') netEvents.push(['an', text, speak ? 1 : 0]);
  const el = $('announce'); el.textContent = text; el.classList.remove('hidden');
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); annT = 120;
  wplay('uiAnn', 0.7, 1, 0);
}

// ---------- chat, emotes, speech bubbles ----------
const EMOTES = [
  { txt: 'Woof! 🐶', snd: id => sfx.bark(id, 'blaster') },
  { txt: 'Awoooo! 🐺', snd: id => sfx.howl(id) },
  { txt: '💕 *wags* 💕', snd: () => sfx.heal() },
  { txt: 'Heh heh 😂', snd: id => sfx.laugh(id) },
];
function bubbleTex(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.roundRect(6, 6, 500, 96, 40); x.fill();
  x.beginPath(); x.moveTo(230, 100); x.lineTo(256, 124); x.lineTo(282, 100); x.fill();
  x.fillStyle = '#222'; x.font = '600 38px Segoe UI, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text.length > 26 ? text.slice(0, 25) + '…' : text, 256, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function showBubble(p, text) {
  p.bubbleT = 160; p.bubbleText = text;
  const m = p.model; if (!m) return;
  if (!m.parts.bubble) { const spr = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, color: 0xb4b8c2 })); spr.position.y = 4.0; spr.renderOrder = 6; m.group.add(spr); m.parts.bubble = spr; }
  const spr = m.parts.bubble;
  if (spr.material.map) spr.material.map.dispose();
  spr.material.map = bubbleTex(text); spr.material.needsUpdate = true; spr.visible = true;
  spr.scale.set(3.4 / m.baseScale, 0.85 / m.baseScale, 1);
}
function emote(p, n) {
  if (!EMOTES[n] || p.emoteCd > 0) return;
  p.emoteCd = 50; EMOTES[n].snd(p.id); showBubble(p, EMOTES[n].txt);
  if (netRole === 'host') netEvents.push(['em', p.id, n]);
}
const dogLabel = p => p.netName ? `${p.netName} (${p.name})` : (localHuman(p) ? `You (${p.name})` : p.name);
function addChatLine(p, text) {
  const el = document.createElement('div'); el.className = 'cl';
  const who = document.createElement('b'); who.style.color = ringHex(p); who.textContent = dogLabel(p) + ': ';
  const msg = document.createElement('span'); msg.textContent = text;
  el.append(who, msg);
  const log = $('chatLog'); log.appendChild(el);
  while (log.children.length > 7) log.firstChild.remove();
  setTimeout(() => el.remove(), 14000);
}
if (!['all', 'clean', 'off'].includes(settings.chat)) settings.chat = 'clean';
function chatShow(p, text) { const mine = p === localDog(); if (settings.chat === 'off' && !mine) return; if (settings.chat === 'clean' && !mine) text = text.replace(new RegExp(RUDE.source, 'gi'), w => '*'.repeat(w.length)); addChatLine(p, text); showBubble(p, text); wplay('uiMsg', 1, 1, 0); }
function chatSay(p, text) {
  text = String(text).replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80);
  if (!text || !p) return; const now = performance.now(); if (p.remotePeer && now - (p.saidAt || -9999) < 700) return; p.saidAt = now;
  chatShow(p, text);
  if (netRole === 'host') netEvents.push(['ch', p.id, text]);
}
let chatSeq = 0, emoSeq = 0;
const chatOpen = () => !$('chatBox').classList.contains('hidden');
function openChat() { const b = $('chatBox'); b.classList.remove('hidden'); b.value = ''; b.focus(); for (const k in keys) keys[k] = false; mouseDown = mouseRight = false; }
function closeChat() { const b = $('chatBox'); b.classList.add('hidden'); b.blur(); }
function sendChat(text) {
  if (!text.trim()) return;
  if (netRole === 'client') { if (groom) groom.presence({ msg: { s: ++chatSeq, t: text.slice(0, 80) } }); }
  else chatSay(localDog() || players[0], text);
}
function sendEmote(n) {
  if (netRole === 'client') { if (groom) groom.presence({ emo: { s: ++emoSeq, n } }); }
}

// ---------- stats, awards, lifetime unlocks ----------
const newStats = () => ({ kills: 0, deaths: 0, biteKills: 0, bombKills: 0, dmg: 0, shots: 0, hits: 0, specials: 0, catKills: 0, pickups: 0, surviveLow: 100 });
players.forEach(p => { p.st = newStats(); p.cos = p.id === 0 ? myCos : randomCos(); });
function computeAwards() {
  const P = players;
  const best = (f, min = 1) => { let b = null, bv = -Infinity; for (const p of P) { const v = f(p); if (v > bv) { bv = v; b = p; } } return bv >= min ? [b, bv] : null; };
  const list = [], add = (icon, title, r, fmt) => { if (r) list.push([icon, title, r[0].id, fmt(r[1])]); };
  add('🏅', 'Top Dog', best(p => p.st.kills), v => `${v} knockout${v === 1 ? "" : "s"}`);
  add('🐱', 'Cat Wrangler', best(p => p.st.catKills), v => `${v} cats`);
  add('💣', 'Bomb Squad', best(p => p.st.bombKills), v => `${v} with bombs`);
  add('🦷', 'Jaws', best(p => p.st.biteKills), v => `${v} with bites`);
  add('🎯', 'Sharpshooter', best(p => p.st.shots >= 10 ? p.st.hits / p.st.shots : 0, 0.05), v => `${Math.round(Math.min(1, v) * 100)}% hits`);
  add('🔫', 'Trigger Happy', best(p => p.st.shots, 30), v => `${v} shots`);
  add('💥', 'Heavy Hitter', best(p => Math.round(p.st.dmg), 80), v => `${v} damage`);
  add('🩹', 'Survivor', best(p => 100 - p.st.surviveLow, 70), v => `won a round on ${100 - v} HP`);
  add('⭐', 'Show-off', best(p => p.st.specials, 3), v => `${v} specials`);
  return list.slice(0, 6);
}
function showAwards(list) {
  const el = $('awards'); el.textContent = '';
  (Array.isArray(list) ? list : []).slice(0, 8).forEach(a => {
    if (!Array.isArray(a)) return;
    const p = players[a[2] | 0]; if (!p) return;
    const d = document.createElement('div');
    d.textContent = `${String(a[0]).slice(0, 4)} ${String(a[1]).slice(0, 24)} — ${dogLabel(p)}: ${String(a[3]).slice(0, 30)}`;
    el.appendChild(d);
  });
}
function recordLifetime(kills, deaths, won) {
  const before = new Set(); COS_KEYS.forEach(k => COS[k].forEach(i => { if (cosUnlocked(i)) before.add(k + i.id); }));
  lifetime.kills += kills | 0; lifetime.deaths += deaths | 0; lifetime.matches++; if (won) lifetime.wins++;
  store('stats', lifetime);
  const fresh = []; COS_KEYS.forEach(k => COS[k].forEach(i => { if (cosUnlocked(i) && !before.has(k + i.id)) fresh.push(i.name); }));
  $('unlocks').textContent = fresh.length ? `🔓 Unlocked: ${fresh.join(', ')}! Try them on in the Wardrobe.` : '';
}

// ---------- power-ups ----------
function applyPowerup(p, type) {
  const P = POWERUPS[type];
  if (type === 'shield') { p.shield = 3; p.pw.shield = P.time; }
  else p.pw[type] = P.time;
  if (type === 'big') p.hp = Math.min(150, p.hp + 50);
  fx('power');
  sparks(p.x, 1.5, p.z, P.color, 16, 0.2);
}
let speedMul0 = p => (p.pw.zoom > 0 ? 1.6 : 1) * (p.pw.big > 0 ? 0.88 : 1) * (p.slowT > 0 ? 0.55 : 1) * (p.coneT > 0 ? 0.8 : 1) * (p.carrying ? 0.85 : 1) * (p.hasPotato ? 1.15 : 1);
function shieldFx(t) {
  if (netRole === 'host') netEvents.push(['sh', r1(t.x), r1(t.z)]);
  sparks(t.x, 1.6, t.z, 0x40c4ff, 12, 0.22); sfx.shieldHit();
}

// ---------- specials ----------
function specialFx(kind, x, z) {
  if (netRole === 'host') netEvents.push(['sx', kind, r1(x), r1(z)]);
  if (kind === 0) { sparks(x, 1.2, z, 0xb388ff, 16, 0.22); shockRing(x, z, 0xb388ff, 2.5, 14); wplay('warp', 0.6); }
  else if (kind === 1) {
    shockRing(x, z, 0x9ccc65, 9, 26);
    for (let i = 0; i < 10; i++) spawnParticle({ geo: projGeo.trail, x: x + rand(-1, 1), y: 1, z: z + rand(-1, 1), vx: rand(-0.15, 0.15), vy: rand(0.02, 0.06), vz: rand(-0.15, 0.15), mat: stdM(0x9ccc65, { transparent: true, opacity: 0.6 }), size: rand(2, 3.5), life: 40, grav: 0, shrink: true, spin: 0 });
    wplay('grumble');
  } else if (kind === 2) { shockRing(x, z, 0xffd54f, 3, 14); sfx.whoosh(); }
}
function moveDir(p) { const dl = Math.hypot(p.vx, p.vz); return dl > 0.03 ? [p.vx / dl, p.vz / dl] : [Math.sin(p.angle), Math.cos(p.angle)]; }
function useSpecial(p) {
  if (p.specCd > 0 || !p.alive || p.stunT > 0 || state !== 'playing') return;
  const sp = SPECIALS[bIdx(p)].id; p.specCd = SPECIALS[bIdx(p)].cd || SPECIAL_CD; if (p.st) p.st.specials++;
  if (sp === 'slide') { const [dx, dz] = moveDir(p); p.dashX = dx; p.dashZ = dz; p.dashT = 24; p.lowT = 30; fx('whoosh'); puff(p.x, p.z, 10); }
  else if (sp === 'blink') {
    const [dx, dz] = moveDir(p); let d = 7.5;
    while (d > 1 && isBlocked(p.x + dx * d, p.z + dz * d, p.r)) d -= 0.5;
    specialFx(0, p.x, p.z);
    const wl = HALF - p.r - WALL_GAP; p.x = clamp(p.x + dx * d, -wl, wl); p.z = clamp(p.z + dz * d, -wl, wl);
    p.invuln = Math.max(p.invuln, 12); specialFx(0, p.x, p.z);
  } else if (sp === 'snort') {
    specialFx(1, p.x, p.z);
    for (const t of enemiesOf(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 4.0) { damage(t, 8, p, dx, dz, 'snort'); t.stunT = Math.max(t.stunT, 42); t.kx += dx / (d || 1) * 0.4; t.kz += dz / (d || 1) * 0.4; } }
    for (const n of npcEnemies(p)) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < 4.0) { hitNpc(n, 10, p, n.x - p.x, n.z - p.z); n.stunT = 80; } }
  } else if (sp === 'charge') { p.chargeT = 24; p.chargeHit = new Set(); specialFx(2, p.x, p.z); sfx.bark(p.id, 'kibble'); }
}
function chargeHits(p) {
  for (const t of enemiesOf(p)) {
    if (p.chargeHit.has(t)) continue;
    const dx = t.x - p.x, dz = t.z - p.z;
    if (Math.hypot(dx, dz) < p.r + t.r + 0.3) { p.chargeHit.add(t); damage(t, 22, p, dx, dz, 'charge'); t.stunT = Math.max(t.stunT, 18); }
  }
  for (const n of npcEnemies(p)) { if (p.chargeHit.has(n)) continue; if (Math.hypot(n.x - p.x, n.z - p.z) < p.r + n.r + 0.3) { p.chargeHit.add(n); hitNpc(n, 40, p, n.x - p.x, n.z - p.z); } }
}

// ---------- gore extras ----------
const meatGeo = new THREE.DodecahedronGeometry(0.16, 0), boneBitGeo = capG(0.05, 0.22, 3, 6);
var addPool;      // set up further down
var goreBurst;      // set up further down
function detachPart(p, which) {
  const m = p.model; if (!m) return;
  const part = which === 1 ? m.parts.tail : m.parts.ears[0];
  if (!part || !part.parent) return;
  m.group.updateMatrixWorld(true); scene.attach(part);
  gibs.push({ obj: part, s: part.scale.x, vx: rand(-0.15, 0.15), vy: rand(0.25, 0.4), vz: rand(-0.15, 0.15), ax: rand(-0.3, 0.3), ay: rand(-0.3, 0.3), az: rand(-0.3, 0.3), life: 400, bleed: true, rest: false });
  bleed(p.x, p.z, 0, 0, false, which === 1 ? 1.0 : 2.5);
}
function maimCheck(t) {
  if (gore !== 'full' || !t.model) return;
  if (t.hp < 45 && !(t.maimed & 1)) { t.maimed |= 1; detachPart(t, 1); if (netRole === 'host') netEvents.push(['mm', t.id, 1]); }
  if (t.hp < 22 && !(t.maimed & 2)) { t.maimed |= 2; detachPart(t, 2); if (netRole === 'host') netEvents.push(['mm', t.id, 2]); }
}

// ---------- killstreaks ----------
function onKillStreak(p, cat = false) {
  const s = cat ? p.catStreak : p.streak, a = cat ? 8 : 3, b = cat ? 15 : 5;
  if (s === a) { announce(`${p.name}: SQUIRREL STRIKE!`); callStrike(p); }
  else if (s === b) { announce(`${p.name} called THE MAILMAN!`); spawnMailman(p); }
}
function callStrike(p) {
  const targets = mode === 'waves' ? npcs.filter(n => n.alive && n.type !== 'mailman') : enemiesOf(p);
  for (let i = 0; i < 6; i++) {
    const t = targets.length ? pick(targets) : null;
    strikes.push({ x: clamp((t ? t.x : rand(-15 * AS, 15 * AS)) + rand(-3 * AS, 3 * AS), -(HALF - 2), HALF - 2), z: clamp((t ? t.z : rand(-15 * AS, 15 * AS)) + rand(-3 * AS, 3 * AS), -(HALF - 2), HALF - 2), t: 75 + i * 14, owner: p });
  }
}
function updateStrikes(dt) {
  for (let i = strikes.length - 1; i >= 0; i--) {
    const s = strikes[i]; s.t -= dt;
    if (s.t <= 0) {
      strikes.splice(i, 1);
      explosionFx(s.x, s.z, 0.6);
      for (const t of players) { if (!t.alive) continue; const d = Math.hypot(t.x - s.x, t.z - s.z); if (d < 3.3 && (t === s.owner ? false : canHurt(s.owner, t))) damage(t, 42 * (1 - d / 3.3 * 0.5), s.owner, t.x - s.x || 0.1, t.z - s.z, 'strike'); }
      for (const n of npcEnemies(s.owner)) if (Math.hypot(n.x - s.x, n.z - s.z) < 3.3) hitNpc(n, 50, s.owner, n.x - s.x, n.z - s.z);
    }
  }
}
const strikeVis = [];
function renderStrikes(list, t) {
  let i = 0;
  for (const s of list) {
    if (!strikeVis[i]) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), basicM(0xff3d00, { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; g.add(ring);
      const acorn = new THREE.Group(); mk(sphG(0.3, 12), stdM(0xa0522d), 0, 0, 0, acorn).scale.set(1, 1.3, 1); mk(new THREE.SphereGeometry(0.32, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0x5d4037), 0, 0.15, 0, acorn); g.add(acorn);
      g.userData = { ring, acorn }; scene.add(g); strikeVis.push(g);
    }
    const g = strikeVis[i++]; g.visible = true; g.position.set(s.x, 0, s.z);
    g.userData.ring.scale.setScalar(3.3 * (0.6 + 0.4 * Math.abs(Math.sin(t * 0.01))));
    g.userData.acorn.position.y = Math.max(0.3, s.t * 0.33); g.userData.acorn.rotation.y += 0.2;
  }
  for (; i < strikeVis.length; i++) strikeVis[i].visible = false;
}

// ---------- NPCs: cats, the boss, the mailman ----------
function spawnNpc(type, x, z, owner = null) {
  const T = NPC_TYPES[type], m = buildNpcModel(type, npcIdC);
  m.group.position.set(x, 0, z); scene.add(m.group);
  const n = { id: npcIdC++, type, x, z, vx: 0, vz: 0, angle: 0, hp: T.hp, max: T.hp, r: T.r, model: m, owner, atkCd: 30, stunT: 0, flash: 0, life: T.life || Infinity, isNpc: true, alive: true, walk: 0, shootCd: 120, lunge: 0 };
  npcs.push(n); return n;
}
function spawnMailman(owner) {
  for (let tries = 0; tries < 30; tries++) {
    const x = clamp(owner.x + rand(-6, 6), -19, 19), z = clamp(owner.z + rand(-6, 6), -19, 19);
    if (!isBlocked(x, z, 1.2)) { spawnNpc('mailman', x, z, owner); puff(x, z, 12); return; }
  }
}
function npcEnemies(p) {
  return npcs.filter(n => n.alive && (n.type === 'mailman' ? (mode !== 'waves' && n.owner && n.owner !== p && !(isTeam() && n.owner.team === p.team)) : true));
}
function canHitNpc(owner, n) { return n.type === 'mailman' ? (mode !== 'waves' && !!owner && n.owner !== owner && !(isTeam() && n.owner && n.owner.team === owner.team)) : true; }
function npcTargets(n) {
  if (n.type === 'mailman') {
    if (mode === 'waves') return npcs.filter(c => c.alive && c.type !== 'mailman');
    const o = n.owner; return players.filter(p => p.alive && p !== o && !(o && isTeam() && p.team === o.team));
  }
  return players.filter(p => p.alive);
}
function resolveBody(b) {
  for (const o of obstacles) {
    if (!o.active) continue;
    const c = Math.min(ROUND, o.hx - 0.05, o.hz - 0.05), ex = o.hx - c, ez = o.hz - c, rr = b.r + c;
    const cx = clamp(b.x, o.x - ex, o.x + ex), cz = clamp(b.z, o.z - ez, o.z + ez), dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz);
    if (d < rr && d > 1e-4) { b.x = cx + dx / d * rr; b.z = cz + dz / d * rr; }
  }
  b.x = clamp(b.x, -HALF + b.r, HALF - b.r); b.z = clamp(b.z, -HALF + b.r, HALF - b.r);
}
function hitNpc(n, dmg, attacker, dx = 0, dz = 0) {
  if (!n.alive || state !== 'playing') return;
  n.hp -= dmg; n.flash = 1;
  const L = Math.hypot(dx, dz) || 1; n.vx += dx / L * 0.12; n.vz += dz / L * 0.12;
  if (attacker && attacker.st) { attacker.st.dmg += dmg; attacker.st.hits++; }
  if (dice() < 0.5) bleed(n.x, n.z, dx / L, dz / L, false, 0.9);
  if (n.hp <= 0) npcDie(n, attacker);
}
function npcDie(n, killer, quiet = false) {
  if (!n.alive) return;
  n.alive = false; scene.remove(n.model.group);
  npcs = npcs.filter(o => o !== n);
  if (netRole === 'host') netEvents.push(['nd', n.id, r1(n.x), r1(n.z), quiet ? 1 : 0]);
  npcDeathFx(n.x, n.z, quiet);
  if (quiet) return;
  if (n.type === 'boss') announce('Mr. Whiskers is down!');
  if (killer && n.type !== 'mailman') {
    killer.score += n.type === 'boss' ? 10 : n.type === 'fatcat' ? 2 : 1;
    if (killer.st) killer.st.catKills++;
    killer.catStreak = (killer.catStreak || 0) + 1; onKillStreak(killer, true);
  }
  if (n.type === 'mailman' && killer) killFeed(`<b style="color:${ringHex(killer)}">${killer.name}</b> took out the mailman 📮`);
}
function npcDeathFx(x, z, quiet) {
  if (quiet) { puff(x, z, 10); return; }
  bleed(x, z, 0, 0, true, 0.9); fx('splat'); sfx.hiss();
  if (gore === 'full') for (let i = 0; i < 10 * FX_SCALE(); i++) { const a = rand(0, 6.28), s = rand(0.08, 0.3); spawnParticle({ geo: meatGeo, x, y: 1, z, vx: Math.cos(a) * s, vy: rand(0.15, 0.4), vz: Math.sin(a) * s, mat: pick(bloodMats), size: rand(0.6, 1.2), life: 240, spin: 0.25, rest: true }); }
  else puff(x, z, 10, fluffMats[0], 1);
}
function npcAttack(n, t) {
  const T = NPC_TYPES[n.type]; n.lunge = 12;
  if (t.isNpc) hitNpc(t, T.dmg, n.owner, t.x - n.x, t.z - n.z);
  else damage(t, T.dmg, n.type === 'mailman' ? n.owner : null, t.x - n.x || 0.1, t.z - n.z, n.type === 'mailman' ? 'mailman' : 'cat');
  if (n.type !== 'mailman') sfx.hiss(); else fx('chomp');
}
function npcShoot(n, a) {
  const mesh = buildProjectile('hairball'); const x = n.x + Math.sin(a) * 2, z = n.z + Math.cos(a) * 2;
  mesh.position.set(x, 1.5, z); scene.add(mesh);
  bullets.push({ id: bulletIdC++, mesh, type: 'hairball', owner: null, npc: n, team: -1, vx: Math.sin(a) * 0.35, vz: Math.cos(a) * 0.35, speed: 0.35, dmg: 18, life: 140, age: 0, bounces: 0, hit: new Set(), trailT: 0 });
  sfx.hiss();
}
function updateNpcs(dt) {
  for (const n of npcs.slice()) {
    if (!n.alive) continue;
    n.life -= dt; if (n.life <= 0) { npcDie(n, null, true); continue; }
    n.atkCd -= dt; n.shootCd -= dt; n.stunT = Math.max(0, n.stunT - dt); n.flash = Math.max(0, n.flash - 0.1 * dt); n.lunge = Math.max(0, n.lunge - dt);
    const T = NPC_TYPES[n.type], targets = npcTargets(n);
    let tgt = null, bd = Infinity;
    if (n.type === 'mailman' && mode !== 'waves') tgt = targets.slice().sort((a, b) => (b.score + b.frags + b.st.kills) - (a.score + a.frags + a.st.kills))[0] || null;
    if (!tgt) for (const t of targets) { const d = Math.hypot(t.x - n.x, t.z - n.z); if (d < bd) { bd = d; tgt = t; } }
    let mx = 0, mz = 0;
    if (tgt && n.stunT <= 0) {
      const d = Math.hypot(tgt.x - n.x, tgt.z - n.z), ang = Math.atan2(tgt.x - n.x, tgt.z - n.z);
      n.angle += wrapAngle(ang - n.angle) * Math.min(1, 0.2 * dt);
      if (d > n.r + 0.9) { const st = steer(n.x, n.z, ang, n.id % 2 ? 1 : -1); mx = st.mx; mz = st.mz; }
      if (d < n.r + (tgt.r || 1) + 0.5 && n.atkCd <= 0) { n.atkCd = 40; npcAttack(n, tgt); }
      if (T.ranged && n.shootCd <= 0 && d < 22 && hasLOS(n.x, n.z, tgt.x, tgt.z)) { n.shootCd = 80; npcShoot(n, ang); }
    }
    const sp = n.stunT > 0 ? 0 : T.speed, k = Math.min(1, 0.25 * dt);
    n.vx += (mx * sp - n.vx) * k; n.vz += (mz * sp - n.vz) * k;
    n.x += n.vx * dt; n.z += n.vz * dt;
    resolveBody(n);
    animateNpc(n, n.model, dt);
  }
}
function animateNpc(n, m, dt) {
  n.walk = (n.walk || 0) + dt * (0.1 + Math.hypot(n.vx, n.vz) * 3);
  m.group.position.set(n.x, 0, n.z); m.group.rotation.y = n.angle;
  const sw = Math.sin(n.walk * 1.5) * 0.6 * Math.min(1, Math.hypot(n.vx, n.vz) * 10);
  m.parts.legs.forEach((l, i) => { l.rotation.x = (i % 2 ? sw : -sw) * (i > 1 ? -1 : 1); });
  if (m.parts.tail) m.parts.tail.rotation.y = Math.sin(n.walk * 0.8) * 0.5;
  m.inner.scale.setScalar(1 + (n.flash || 0) * 0.15);
  m.inner.position.z = (n.lunge || 0) > 0 ? Math.sin(n.lunge / 12 * Math.PI) * 0.5 : 0;
  m.inner.rotation.z = (n.stunT || 0) > 0 ? Math.sin(performance.now() * 0.02) * 0.2 : 0;
  const f = clamp(n.hp / n.max, 0, 1); m.parts.hpFill.scale.x = Math.max(0.01, f); m.parts.hpFill.position.x = -(1 - f) / 2;
  m.parts.hpBar.rotation.y = -n.angle;
}

// ---------- stink gas ----------
function updateGas(dt) {
  for (let i = gas.length - 1; i >= 0; i--) {
    const g = gas[i]; g.t -= dt; g.tick -= dt;
    if (g.t <= 0) { gas.splice(i, 1); continue; }
    if (g.tick <= 0) {
      g.tick = 20;
      for (const p of players) if (p.alive && Math.hypot(p.x - g.x, p.z - g.z) < g.r && p !== g.owner && canHurt(g.owner, p)) { p.slowT = Math.max(p.slowT, 25); damage(p, 3, g.owner, 0.01, 0, 'stink'); }
      for (const n of npcEnemies(g.owner)) if (Math.hypot(n.x - g.x, n.z - g.z) < g.r) { hitNpc(n, 4, g.owner); n.stunT = Math.max(n.stunT, 10); }
    }
  }
}
const gasVis = [];
function renderGas(list, t) {
  let i = 0;
  for (const g of list) {
    for (let k = 0; k < 4; k++) {
      if (!gasVis[i]) { const m = new THREE.Mesh(sphG(1, 14), new THREE.MeshStandardMaterial({ color: 0x9ccc65, transparent: true, opacity: 0.32, roughness: 1, depthWrite: false })); scene.add(m); gasVis.push(m); }
      const m = gasVis[i++]; m.visible = true;
      const a = k * 1.57 + t * 0.0006;
      m.position.set(g.x + Math.cos(a) * g.r * 0.35, 0.9 + Math.sin(t * 0.002 + k) * 0.2, g.z + Math.sin(a) * g.r * 0.35);
      m.scale.set(g.r * 0.7, g.r * 0.45, g.r * 0.7);
      m.material.opacity = 0.32 * Math.min(1, g.t / 60);
    }
  }
  for (; i < gasVis.length; i++) gasVis[i].visible = false;
}

// ---------- throwables (aimed arcs) ----------
const G_THROW = 0.018;
function launchTo(p, D) {
  D = clamp(D, 2, 20);
  const a = p.angle, x = p.x + Math.sin(a) * 1.1, z = p.z + Math.cos(a) * 1.1, y = 1.9;
  const T = 22 + D * 1.3, vh = (D - 1.1) / T, vy = (0.26 - y + 0.5 * G_THROW * T * T) / T;
  return { x, y, z, vx: Math.sin(a) * vh, vy, vz: Math.cos(a) * vh };
}
const throwDist = p => (p.bombDist != null ? p.bombDist : 3 + 17 * p.bombCharge);
function throwBomb(p, D, kind = p.throwType || 'bomb') {
  if (!p.alive || p.bombs <= 0 || state !== 'playing') return;
  p.bombs--; p.throwAnim = 14;
  if (p.bombs <= 0) p.throwType = 'bomb';
  const l = launchTo(p, D), mesh = buildProjectile(kind);
  mesh.position.set(l.x, l.y, l.z); scene.add(mesh);
  bombs.push({ id: bulletIdC++, kind, mesh, owner: p, team: p.team, ...l, fuse: 90, spin: rand(-0.3, 0.3) });
  fx('throwB');
}
function stepBombBody(b, dt) {
  b.vy -= G_THROW * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < 0.26) { b.y = 0.26; if (b.vy < 0) b.vy = b.vy < -0.06 ? -b.vy * 0.42 : 0; b.vx *= 0.7; b.vz *= 0.7; }
  if (Math.abs(b.x) > HALF - 0.3) { b.x = Math.sign(b.x) * (HALF - 0.3); b.vx *= -0.6; }
  if (Math.abs(b.z) > HALF - 0.3) { b.z = Math.sign(b.z) * (HALF - 0.3); b.vz *= -0.6; }
  if (b.y < 2.4) for (const o of obstacles) {
    if (!o.active) continue;
    const ox = Math.abs(b.x - o.x), oz = Math.abs(b.z - o.z);
    if (ox < o.hx + 0.26 && oz < o.hz + 0.26) {
      if ((o.hx + 0.26 - ox) < (o.hz + 0.26 - oz)) { b.vx *= -0.55; b.x = o.x + Math.sign(b.x - o.x) * (o.hx + 0.27); }
      else { b.vz *= -0.55; b.z = o.z + Math.sign(b.z - o.z) * (o.hz + 0.27); }
      break;
    }
  }
}
function updateBombs(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i]; if (!b) continue;
    stepBombBody(b, dt / 2); stepBombBody(b, dt / 2);
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += b.spin * dt; b.mesh.rotation.z += b.spin * 0.7 * dt;
    b.fuse -= dt;
    const sp = b.mesh.userData.spark; if (sp) sp.scale.setScalar(b.fuse < 35 && Math.floor(b.fuse / 4) % 2 ? 2.4 : 1 + dice() * 0.6);
    if (dice() < 0.3 * dt) sparks(b.x, b.y + 0.45, b.z, b.kind === 'stink' ? 0x9ccc65 : 0xffd27a, 1, 0.05);
    if (b.fuse <= 0) { scene.remove(b.mesh); bombs.splice(i, 1); explodeBomb(b); }
  }
}
function blast(b, radius, dmg, cause) {
  for (const o of obstacles) if (o.active && o.maxHp && Math.hypot(o.x - b.x, o.z - b.z) < radius + Math.max(o.hx, o.hz)) hitCover(o, dmg * 1.4, o.x, o.z);
  for (const t of players) {
    if (!t.alive) continue;
    if (t !== b.owner && !canHurt(b.owner, t)) continue;
    const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz);
    if (d > radius || !hasLOS(b.x, b.z, t.x, t.z, 0.05)) continue;
    damage(t, dmg * Math.pow(1 - d / radius, 0.6) * (t === b.owner ? 0.5 : 1), b.owner, dx || 0.01, dz, cause);
    if (t.alive) { const L = d || 1; t.kx += dx / L * 0.5; t.kz += dz / L * 0.5; }
  }
  for (const n of npcEnemies(b.owner)) { const d = Math.hypot(n.x - b.x, n.z - b.z); if (d < radius) hitNpc(n, dmg * (1 - d / radius * 0.6), b.owner, n.x - b.x, n.z - b.z); }
}
function explodeBomb(b) {
  if (b.kind === 'stink') { gas.push({ x: b.x, z: b.z, r: THROWABLES.stink.radius, t: 300, tick: 0, owner: b.owner }); fx('stinkS'); puff(b.x, b.z, 10, stdM(0x9ccc65, { transparent: true, opacity: 0.6 }), 0.8); return; }
  if (b.kind === 'cluster') {
    explosionFx(b.x, b.z, 0.5);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + rand(-0.3, 0.3), mesh = buildProjectile('bomblet'); mesh.position.set(b.x, 0.6, b.z); scene.add(mesh); bombs.push({ id: bulletIdC++, kind: 'bomblet', mesh, owner: b.owner, team: b.team, x: b.x, y: 0.6, z: b.z, vx: Math.cos(a) * rand(0.12, 0.2), vy: rand(0.22, 0.32), vz: Math.sin(a) * rand(0.12, 0.2), fuse: rand(38, 62), spin: rand(-0.4, 0.4) }); }
    return;
  }
  if (b.kind === 'bomblet') { explosionFx(b.x, b.z, 0.55); blast(b, 3.2, 34, 'cluster'); return; }
  explosionFx(b.x, b.z); blast(b, THROWABLES.bomb.radius, BOMB.dmg, 'bomb');
}
// Arc preview: a moving dotted path with a landing marker sized to the blast
const arcDots = [], arcMarks = [], arcGeo = sphG(0.1, 6);
const arcMatA = basicM(0xffffff, { transparent: true, opacity: 0.9, depthWrite: false }), arcMatB = basicM(0xffb347, { transparent: true, opacity: 0.9, depthWrite: false });
function drawArc(list) {
  let k = 0, r = 0;
  const now = performance.now();
  for (const { p, D, kind } of list) {
    const b = launchTo(p, D), pts = [];
    for (let i = 0; i < 160; i++) { stepBombBody(b, 1); pts.push([b.x, b.y, b.z]); if (b.y <= 0.27 && b.vy === 0 && Math.hypot(b.vx, b.vz) < 0.02) break; }
    const off = (now * 0.004) % 4;
    for (let i = Math.floor(off); i < pts.length; i += 4) {
      if (!arcDots[k]) { const m = new THREE.Mesh(arcGeo, arcMatA); m.renderOrder = 4; scene.add(m); arcDots.push(m); }
      const m = arcDots[k++], f = i / pts.length; m.visible = true; m.material = f > 0.6 ? arcMatB : arcMatA;
      m.position.set(...pts[i]); m.scale.setScalar(1.1 - f * 0.5);
    }
    if (!arcMarks[r]) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), basicM(0xff5252, { transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), basicM(0xff5252, { transparent: true, opacity: 0.12, depthWrite: false }));
      const cross = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.2, 16), basicM(0xffffff, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
      for (const m of [ring, disc, cross]) { m.rotation.x = -Math.PI / 2; g.add(m); }
      cross.position.y = 0.01; g.userData = { ring, disc, cross }; scene.add(g); arcMarks.push(g);
    }
    const land = pts[pts.length - 1], g = arcMarks[r++], rad = (THROWABLES[kind] || THROWABLES.bomb).radius;
    g.visible = true; g.position.set(land[0], 0.07, land[2]);
    const pulse = 1 + Math.sin(now * 0.012) * 0.04;
    g.userData.ring.scale.setScalar(rad * pulse); g.userData.disc.scale.setScalar(rad); g.userData.cross.scale.setScalar(1 / 1);
    const col = kind === 'stink' ? 0x9ccc65 : 0xff5252; g.userData.ring.material.color.setHex(col); g.userData.disc.material.color.setHex(col);
  }
  for (; k < arcDots.length; k++) arcDots[k].visible = false;
  for (; r < arcMarks.length; r++) arcMarks[r].visible = false;
}
let laser = null;
function drawLaser(p) {
  if (!laser) { laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.75 })); scene.add(laser); }
  if (!p || !p.alive || p.weapon !== 'sniper') { laser.visible = false; return; }
  const sx = p.x + Math.sin(p.angle) * 1.9, sz = p.z + Math.cos(p.angle) * 1.9;
  let d = 0.5; while (d < 40) { const x = sx + Math.sin(p.angle) * d, z = sz + Math.cos(p.angle) * d; if (Math.abs(x) > HALF || Math.abs(z) > HALF || obstacles.some(o => o.active && Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz)) break; d += 0.5; }
  const pos = laser.geometry.attributes.position; pos.setXYZ(0, sx, 1.55, sz); pos.setXYZ(1, sx + Math.sin(p.angle) * d, 1.55, sz + Math.cos(p.angle) * d); pos.needsUpdate = true;
  laser.visible = true;
}

// ---------- stage hazards ----------
function initHazard() {
  hz = null; hzStatic = null;
  if (!cfg.hazards) return;
  const k = themeKey;
  if (k === 'park') { const spr = []; for (let i = 0; i < 400 && spr.length < 3; i++) { const x = rand(-14 * AS, 14 * AS), z = rand(-14 * AS, 14 * AS); if (!isBlocked(x, z, i < 250 ? 2.4 : 1.5) && spr.every(s => Math.hypot(s[0] - x, s[1] - z) > 8)) spr.push([r1(x), r1(z)]); } hzStatic = { k, spr }; hz = { k, on: spr.map(() => 0), t: 300 }; }
  else if (k === 'snow') { const ice = []; for (let i = 0; i < 400 && ice.length < 4; i++) { const x = rand(-15 * AS, 15 * AS), z = rand(-15 * AS, 15 * AS), r = i < 200 ? rand(2.4, 3.6) : 2.2; if (!isBlocked(x, z, r * 0.8) && ice.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r + 1)) ice.push([r1(x), r1(z), r1(r)]); } hzStatic = { k, ice }; hz = { k }; }
  else if (k === 'yard') { hzStatic = { k }; hz = { k, ph: 0, t: rand(400, 700), x: -30, z: 0, dir: 1 }; }
  else if (k === 'beach') { hzStatic = { k }; hz = { k, ph: 0, t: rand(500, 800), z: -30, hit: [] }; }
  else if (k === 'night') { hzStatic = { k }; hz = { k, ph: 0, t: rand(400, 700), x: 0, z: 0, y: 22 }; }
}
function updateHazard(dt) {
  if (!hz) return;
  if (hz.k === 'park') {
    hz.t -= dt; if (hz.t <= 0) { hz.t = rand(240, 420); hz.on = hz.on.map(() => (dice() < 0.6 ? 240 : 0)); }
    hz.on = hz.on.map(v => Math.max(0, v - dt));
    hzStatic.spr.forEach((s, i) => { if (hz.on[i] > 0) for (const p of players) if (p.alive && Math.hypot(p.x - s[0], p.z - s[1]) < 5 && sprHit(sprAng(i + 9), p.x - s[0], p.z - s[1], Math.hypot(p.x - s[0], p.z - s[1]), 5)) { p.slowT = Math.max(p.slowT, 12); soak(p, 0.4 * dt); } });
  } else if (hz.k === 'snow') {
    for (const p of players) p.onIce = p.alive && hzStatic.ice.some(s => Math.hypot(p.x - s[0], p.z - s[1]) < s[2]);
  } else if (hz.k === 'yard') {
    if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 110; hz.dir = dice() < 0.5 ? 1 : -1; hz.z = r1(rand(-16 * AS, 16 * AS)); hz.x = -(HALF + 5) * hz.dir; announce('🚜 Lawnmower incoming!', false); } }
    else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
    else {
      hz.x += 0.42 * hz.dir * dt;
      for (const p of players) if (p.alive && Math.abs(p.x - hz.x) < 1.7 && Math.abs(p.z - hz.z) < 1.7 && !(p.mowT > 0)) { p.mowT = 40; damage(p, 70, null, 0.01, (p.z - hz.z) || 1, 'mower'); p.kz += Math.sign(p.z - hz.z || 1) * 0.9; }
      for (const n of npcs.slice()) if (n.alive && Math.abs(n.x - hz.x) < 1.7 && Math.abs(n.z - hz.z) < 1.7) hitNpc(n, 70, null, 0, 1);
      if (dice() < 0.4 * dt) spawnParticle({ geo: projGeo.trail, x: hz.x, y: 0.4, z: hz.z + rand(-1, 1), vx: rand(-0.1, 0.1), vy: rand(0.1, 0.2), vz: rand(-0.1, 0.1), mat: stdM(theme.tuft), size: 0.6, life: 30 });
      if (Math.abs(hz.x) > HALF + 6) { hz.ph = 0; hz.t = rand(600, 900); }
    }
  } else if (hz.k === 'beach') {
    if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 100; hz.z = -(HALF + 5); hz.hit = []; announce('🌊 Big wave!', false); } }
    else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
    else {
      hz.z += 0.3 * dt;
      for (const p of players) if (p.alive && Math.abs(p.z - hz.z) < 2 && !sheltered(p, 0, 1)) { p.kz += 0.06 * dt; if (!hz.hit.includes(p.id)) { hz.hit.push(p.id); bowlOver(p, 0, 1, 0.45); } }
      for (const n of npcs) if (n.alive && Math.abs(n.z - hz.z) < 2) n.vz += 0.05 * dt;
      if (hz.z > HALF + 6) { hz.ph = 0; hz.t = rand(700, 1000); }
    }
  } else if (hz.k === 'night') {
    if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { const tg = players.filter(p => p.alive), t2 = tg.length ? pick(tg) : null; hz.x = r1(t2 ? clamp(t2.x + rand(-2 * AS, 2 * AS), -(HALF - 3), HALF - 3) : rand(-15 * AS, 15 * AS)); hz.z = r1(t2 ? clamp(t2.z + rand(-2 * AS, 2 * AS), -(HALF - 3), HALF - 3) : rand(-15 * AS, 15 * AS)); hz.ph = 1; hz.t = 120; } }
    else if (hz.ph === 1) { hz.t -= dt; hz.y = 2 + (hz.t / 120) * 20; if (hz.t <= 0) { hz.ph = 2; hz.t = 50; hz.y = 1.2; craneSmash(); } }
    else { hz.t -= dt; hz.y = Math.min(22, hz.y + 0.5 * dt); if (hz.t <= 0) { hz.ph = 0; hz.t = rand(500, 800); } }
  }
}
function craneSmash() {
  explosionFx(hz.x, hz.z, 0.7);
  for (const p of players) { const d = Math.hypot(p.x - hz.x, p.z - hz.z); if (p.alive && d < 2.8) damage(p, 90, null, p.x - hz.x || 0.1, p.z - hz.z, 'crane'); }
  for (const n of npcs.slice()) if (n.alive && Math.hypot(n.x - hz.x, n.z - hz.z) < 2.8) hitNpc(n, 90, null, 0, 0);
}
let hzVis = null;
function renderHazard(state_, statics, t) {
  if (!statics) { if (hzVis) hzVis.group.visible = false; return; }
  if (!hzVis || hzVis.arena !== arenaGroup || hzVis.k !== statics.k) {
    const g = new THREE.Group(); arenaGroup.add(g); hzVis = { arena: arenaGroup, k: statics.k, group: g };
    if (statics.k === 'park') hzVis.spr = (statics.spr || []).map(([x, z]) => { const s = sprinklerModel(0.6); s.position.set(x, 0, z); g.add(s); return s; });
    else if (statics.k === 'snow') (statics.ice || []).forEach(([x, z, r]) => { const m = mk(new THREE.CircleGeometry(r, 32), new THREE.MeshPhysicalMaterial({ color: 0xcdeeff, roughness: 0.03, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }), x, 0.03, z, g, false); m.rotation.x = -Math.PI / 2; });
    else if (statics.k === 'yard') {
      const mw = new THREE.Group(); mk(boxG(2.2, 0.8, 1.6), stdM(0xd32f2f, { roughness: 0.4, metalness: 0.3 }), 0, 0.7, 0, mw); mk(boxG(1.0, 0.5, 1.0), DARK(), -0.3, 1.3, 0, mw);
      for (const x of [-0.8, 0.8]) for (const z of [-0.85, 0.85]) mk(cylG(0.3, 0.3, 0.2, 12), M.rubber(), x, 0.3, z, mw).rotation.x = Math.PI / 2;
      const handle = mk(boxG(0.1, 1.2, 0.1), DARK(), -1.3, 1.3, 0, mw); handle.rotation.z = 0.6;
      g.add(mw); hzVis.mower = mw;
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(ARENA, 3.4), basicM(0xff1744, { transparent: true, opacity: 0.22, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.position.y = 0.06; g.add(lane); hzVis.lane = lane;
    } else if (statics.k === 'beach') {
      const w = new THREE.Group(); const body = mk(boxG(ARENA + 4, 2.2, 3.5), new THREE.MeshStandardMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 1.1, 0, w, false);
      mk(boxG(ARENA + 4, 0.4, 1.2), stdM(0xffffff, { transparent: true, opacity: 0.85 }), 0, 2.3, 0.9, w, false); g.add(w); hzVis.wave = w;
      const warn = new THREE.Mesh(new THREE.PlaneGeometry(ARENA, 3), basicM(0x29b6f6, { transparent: true, opacity: 0.3, depthWrite: false })); warn.rotation.x = -Math.PI / 2; warn.position.set(0, 0.06, -HALF + 1.5); g.add(warn); hzVis.warn = warn;
    } else if (statics.k === 'night') {
      const mag = new THREE.Group(); mk(cylG(1.6, 1.6, 0.8, 24), M.metal('magnet', '#455a64', 0.3), 0, 0, 0, mag); mk(cylG(1.62, 1.62, 0.2, 24), stdM(0xd32f2f), 0, -0.35, 0, mag);
      mk(cylG(0.05, 0.05, 30, 6), DARK(), 0, 15, 0, mag); g.add(mag); hzVis.mag = mag;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), basicM(0xff1744, { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; g.add(ring); hzVis.ring = ring;
    }
  }
  const S = state_ || {};
  hzVis.group.visible = true;
  if (statics.k === 'park' && hzVis.spr) hzVis.spr.forEach((s, i) => { const on = S.on && S.on[i] > 0; s.userData.on = on; });
  if (statics.k === 'yard') { const on = S.ph >= 1; hzVis.mower.visible = S.ph === 2; hzVis.mower.position.set(+S.x || 0, 0, +S.z || 0); hzVis.mower.rotation.y = (S.dir || 1) > 0 ? 0 : Math.PI; hzVis.lane.visible = on; hzVis.lane.position.z = +S.z || 0; hzVis.lane.material.opacity = S.ph === 1 ? 0.2 + Math.abs(Math.sin(t * 0.012)) * 0.25 : 0.12; }
  if (statics.k === 'beach') { hzVis.wave.visible = S.ph === 2; hzVis.wave.position.z = +S.z || -30; hzVis.warn.visible = S.ph === 1; hzVis.warn.material.opacity = 0.2 + Math.abs(Math.sin(t * 0.012)) * 0.3; }
  if (statics.k === 'night') { const act = S.ph >= 1; hzVis.mag.visible = act; hzVis.mag.position.set(+S.x || 0, (+S.y || 22) + 0.4, +S.z || 0); hzVis.ring.visible = S.ph === 1; hzVis.ring.position.set(+S.x || 0, 0.07, +S.z || 0); hzVis.ring.scale.setScalar(2.8 * (1 - ((+S.t || 0) / 120) * 0.6)); }
}

// ---------- modes ----------
function initMode() {
  obj = null; waveState = null;
  if (mode === 'fetch') { obj = { kind: 'fetch', goals: [[-19.5, 0], [19.5, 0]], carrier: -1, resetT: 0 }; placeBall(); }
  else if (mode === 'koth') {
    const spots = [];
    for (let i = 0; i < 80 && spots.length < 5; i++) { const x = rand(-12 * AS, 12 * AS), z = rand(-12 * AS, 12 * AS); if (!isBlocked(x, z, 2.2) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 7)) spots.push([r1(x), r1(z)]); }
    if (!spots.length) spots.push([0, 0]);
    obj = { kind: 'koth', spots, i: 0, x: spots[0][0], z: spots[0][1], r: 3.6, t: 1800, owner: -1 };
  } else if (mode === 'potato') obj = { kind: 'potato', holder: -1, fuse: 0, max: 1, giveT: 120, passCd: 0, block: -1, blockT: 0 };
  else if (mode === 'waves') waveState = { wave: 0, queue: [], spawnT: 0, breakT: 60 };
}
function placeBall() { let x = 0, z = 0; for (let i = 0; i < 60; i++) { x = rand(-3, 3); z = rand(-7, 7); if (!isBlocked(x, z, 1)) break; } obj.bx = r1(x); obj.bz = r1(z); obj.carrier = -1; }
function updateMode(dt) {
  if (mode === 'waves') { updateWaves(dt); return; }
  if (!obj) return;
  if (obj.kind === 'fetch') {
    if (obj.resetT > 0) { obj.resetT -= dt; if (obj.resetT <= 0) placeBall(); }
    else if (obj.carrier >= 0) {
      const c = players[obj.carrier];
      if (!c || !c.alive) obj.carrier = -1;
      else {
        obj.bx = c.x; obj.bz = c.z;
        const g = obj.goals[c.team];
        if (Math.hypot(c.x - g[0], c.z - g[1]) < 2.6) {
          teamScore[c.team]++; c.score++;
          announce(`GOAL! Team ${TEAM_NAMES[c.team]} scores!`); fx('fanfare'); sparks(g[0], 1.5, g[1], teamColor(c.team), 30, 0.3);
          obj.carrier = -1; obj.resetT = 120; obj.bx = 999;
          if (teamScore[c.team] >= WIN_ROUNDS) { endMatch(); return; }
        }
      }
    } else if (obj.bx < 900) {
      for (const p of players) if (p.alive && Math.hypot(p.x - obj.bx, p.z - obj.bz) < 1.8) { obj.carrier = p.id; fx('pickup'); killFeed(`🎾 <b style="color:${ringHex(p)}">${esc(dogLabel(p))}</b> grabbed the ball!`); break; }
    }
    players.forEach(p => { p.carrying = obj.carrier === p.id; });
  } else if (obj.kind === 'koth') {
    obj.t -= dt;
    if (obj.t <= 0) { obj.i = (obj.i + 1) % obj.spots.length; [obj.x, obj.z] = obj.spots[obj.i]; obj.t = 1800; announce('The hill has moved!'); }
    const inside = players.filter(p => p.alive && Math.hypot(p.x - obj.x, p.z - obj.z) < obj.r);
    obj.owner = inside.length === 1 ? inside[0].id : -1;
    if (obj.owner >= 0) { const o = players[obj.owner]; o.hillT = (o.hillT || 0) + dt; o.score = Math.floor(o.hillT / 60); if (o.score >= KOTH_TARGET) { endMatch(); return; } }
  } else if (obj.kind === 'potato') {
    obj.blockT = Math.max(0, obj.blockT - dt); if (obj.blockT <= 0) obj.block = -1;
    if (obj.holder < 0) {
      obj.giveT -= dt;
      if (obj.giveT <= 0) { const alive = players.filter(p => p.alive); if (alive.length > 1) { givePotato(pick(alive), -1); obj.max = obj.fuse = rand(600, 900); } }
    } else {
      const h = players[obj.holder];
      if (!h || !h.alive) { obj.holder = -1; obj.giveT = 60; }
      else {
        obj.fuse -= dt; obj.passCd = Math.max(0, obj.passCd - dt);
        if (obj.passCd <= 0) for (const p of players) if (p !== h && p.alive && p.id !== obj.block && Math.hypot(p.x - h.x, p.z - h.z) < h.r + p.r + 0.35) { givePotato(p, h.id); break; }
        if (obj.fuse <= 0) { explosionFx(h.x, h.z); obj.holder = -1; obj.giveT = 90; kill(h, null, 'potato', 0, 0); }
      }
    }
    players.forEach(p => { p.hasPotato = obj.holder === p.id; });
  }
}
function givePotato(p, from) {
  obj.holder = p.id; obj.passCd = 30; obj.block = from; obj.blockT = 60;
  fx('boing'); showBubble(p, '🥔 HOT POTATO!');
  if (netRole === 'host') netEvents.push(['bb', p.id, '🥔 HOT POTATO!']);
}
function updateWaves(dt) {
  const w = waveState; if (!w) return;
  if (w.breakT > 0) { w.breakT -= dt; if (w.breakT <= 0) nextWave(); return; }
  if (w.queue.length) { w.spawnT -= dt; if (w.spawnT <= 0) { w.spawnT = rand(25, 60); spawnCatFromQueue(); } }
  else if (!npcs.some(n => n.alive && n.type !== 'mailman')) {
    announce(`Wave ${w.wave} cleared!`); w.breakT = 240;
    players.forEach(p => { if (!p.alive) { p.spawn(p.cfg.spawn[0], p.cfg.spawn[1], 120); puff(p.x, p.z, 12); } else p.hp = Math.min(Math.max(p.hp, 100), p.hp + 30); });
    spawnPickup(); spawnPickup();
  }
}
function nextWave() {
  const w = ++waveState.wave, q = [];
  for (let i = 0; i < 3 + w * 2; i++) q.push('cat');
  for (let i = 0; i < Math.max(0, w - 2); i++) q.push('fatcat');
  if (w % 5 === 0) q.push('boss');
  waveState.queue = shuffle(q);
  announce(w % 5 === 0 ? `Wave ${w}. BOSS INCOMING!` : `Wave ${w}`);
}
function spawnCatFromQueue() {
  const type = waveState.queue.shift();
  for (let tries = 0; tries < 40; tries++) {
    const side = Math.floor(rand(0, 4)), t = rand(-19 * AS, 19 * AS);
    const x = side < 2 ? (side ? (HALF - 2.5) : -(HALF - 2.5)) : t, z = side < 2 ? t : (side === 2 ? (HALF - 2.5) : -(HALF - 2.5));
    if (isBlocked(x, z, 1.2) || players.some(p => p.alive && Math.hypot(p.x - x, p.z - z) < 7)) continue;
    spawnNpc(type, x, z); puff(x, z, 10); return;
  }
  waveState.queue.unshift(type);
}
let objVis = null;
function renderObjective(o, t) {
  const kind = o ? o.kind : null;
  if (!objVis || objVis.kind !== kind || !objVis.group.parent) {
    if (objVis) scene.remove(objVis.group);
    objVis = { kind, group: new THREE.Group() }; scene.add(objVis.group);
    if (kind === 'fetch') { objVis.goals = (o.goals || [[-19.5, 0], [19.5, 0]]).map((g, i) => { const m = buildGoalModel(i); m.position.set(+g[0] || 0, 0, +g[1] || 0); objVis.group.add(m); return m; }); objVis.ball = buildFetchBall(); objVis.group.add(objVis.ball); }
    else if (kind === 'koth') { objVis.hill = buildHill(); objVis.group.add(objVis.hill); }
  }
  if (kind === 'fetch') { const b = objVis.ball, bx = +o.bx; b.visible = bx < 900 && !(o.carrier >= 0); b.position.set(bx || 0, Math.abs(Math.sin(t * 0.005)) * 0.3, +o.bz || 0); b.rotation.y += 0.03; }
  else if (kind === 'koth') {
    const h = objVis.hill, r = +o.r || 3.6; h.position.set(+o.x || 0, 0, +o.z || 0); h.scale.set(r, 1, r);
    const own = o.owner >= 0 && players[o.owner] ? ringColor(players[o.owner]) : 0xffd54f;
    for (const k of ['ring', 'disc', 'wall']) h.userData[k].material.color.setHex(own);
    h.userData.crown.rotation.y += 0.02; h.userData.crown.scale.set(1 / r, 1, 1 / r);
  }
}
function botGoal(p) {
  if (!obj) return null;
  if (obj.kind === 'fetch') {
    if (p.carrying) return obj.goals[p.team];
    if (obj.carrier < 0 && obj.bx < 900) {
      const mates = players.filter(q => q.alive && q.team === p.team).sort((a, b) => Math.hypot(a.x - obj.bx, a.z - obj.bz) - Math.hypot(b.x - obj.bx, b.z - obj.bz));
      if (mates[0] === p) return [obj.bx, obj.bz];
    }
    if (obj.carrier >= 0) { const c = players[obj.carrier]; return c.team !== p.team ? [c.x, c.z] : [c.x + Math.sign(obj.goals[p.team][0]) * 3, c.z + 2]; }
    return null;
  }
  if (obj.kind === 'koth') return [obj.x, obj.z];
  return null;
}
function botPotato(p, dt, D, out) {
  const h = obj && obj.holder >= 0 ? players[obj.holder] : null, others = players.filter(q => q !== p && q.alive);
  if (!others.length) return out;
  let ang, aimAt;
  const sp = SPECIALS[bIdx(p)].id;
  if (h === p) {
    const t = others.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    ang = Math.atan2(t.x - p.x, t.z - p.z); aimAt = t;
    const d = Math.hypot(t.x - p.x, t.z - p.z);
    if (d < 6 && p.dashCd <= 0) out.dash = true;
    if (p.specCd <= 0 && sp !== 'snort' && d < 8) out.special = true;
  } else if (h) {
    ang = Math.atan2(p.x - h.x, p.z - h.z) + 0.6 * p.aiStrafe; aimAt = h;
    const d = Math.hypot(h.x - p.x, h.z - p.z);
    if (d < 5 && p.dashCd <= 0) out.dash = true;
    if (p.specCd <= 0 && ((sp === 'snort' && d < 4.2) || (sp === 'blink' && d < 6))) out.special = true;
  } else { aimAt = others[0]; ang = Math.atan2(-p.x, -p.z) + p.aiStrafe; }
  const st = steer(p.x, p.z, ang, p.aiStrafe); out.mx = st.mx; out.mz = st.mz;
  if (aimAt) { const want = Math.atan2(aimAt.x - p.x, aimAt.z - p.z), diff = wrapAngle(want - p.angle); p.angle += clamp(diff, -D.turn * dt, D.turn * dt); out.shoot = h !== p && Math.abs(diff) < 0.3 && hasLOS(p.x, p.z, aimAt.x, aimAt.z); }
  if (p.mag <= 0) out.reload = true;
  return out;
}

// ---------- camera helpers ----------
function localDog() { if (netRole === 'client') return mySlot >= 0 ? players[mySlot] : null; return players.find(p => localHuman(p)) || null; }
renderer.domElement.addEventListener('mousedown', () => { if (spectating) specIdx++; });
window.addEventListener('keydown', e => { if (e.code === 'Tab' && spectating) { specIdx++; e.preventDefault(); } });

// ---------- touch controls ----------
const touch = { active: false, mx: 0, mz: 0, ax: 0, az: 0, aimMag: 0, aiming: false, fire: false, bite: false, dash: false, bomb: false, special: false, reload: false };
function setupTouch() {
  if (!touchMode) return;
  document.body.classList.add('touch'); show('touch');
  const sticks = {};
  const stickEl = id => $(id), knob = id => $(id).querySelector('.knob');
  const start = (side, t) => {
    const el = stickEl(side === 'L' ? 'stickL' : 'stickR');
    sticks[side] = { id: t.identifier, x: t.clientX, y: t.clientY };
    el.style.left = (t.clientX - 60) + 'px'; el.style.top = (t.clientY - 60) + 'px'; el.style.display = 'block';
  };
  const move = (side, t) => {
    const s = sticks[side]; if (!s) return;
    let dx = t.clientX - s.x, dy = t.clientY - s.y; const d = Math.hypot(dx, dy), max = 55;
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob(side === 'L' ? 'stickL' : 'stickR').style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / max, ny = dy / max;
    if (side === 'L') { touch.mx = nx; touch.mz = ny; }
    else { touch.ax = nx; touch.az = ny; touch.aimMag = Math.min(1, Math.hypot(nx, ny)); touch.aiming = touch.aimMag > 0.2; touch.fire = touch.aimMag > 0.6 && !touch.bomb; }
  };
  const end = side => { delete sticks[side]; const el = stickEl(side === 'L' ? 'stickL' : 'stickR'); el.style.display = 'none'; knob(side === 'L' ? 'stickL' : 'stickR').style.transform = ''; if (side === 'L') { touch.mx = touch.mz = 0; } else { touch.aiming = false; touch.fire = false; } };
  const zone = $('touch');
  zone.addEventListener('touchstart', e => {
    if (e.target.closest('button')) return;
    touch.active = true; unlockMusic();
    for (const t of e.changedTouches) { const side = t.clientX < window.innerWidth / 2 ? 'L' : 'R'; if (!sticks[side]) { start(side, t); move(side, t); } }
    e.preventDefault();
  }, { passive: false });
  zone.addEventListener('touchmove', e => { for (const t of e.changedTouches) for (const side of ['L', 'R']) if (sticks[side] && sticks[side].id === t.identifier) move(side, t); e.preventDefault(); }, { passive: false });
  const fin = e => { for (const t of e.changedTouches) for (const side of ['L', 'R']) if (sticks[side] && sticks[side].id === t.identifier) end(side); };
  zone.addEventListener('touchend', fin); zone.addEventListener('touchcancel', fin);
  document.querySelectorAll('#tbtns button').forEach(b => {
    const act = b.dataset.act;
    b.addEventListener('touchstart', e => { touch.active = true; touch[act] = true; e.preventDefault(); }, { passive: false });
    b.addEventListener('touchend', e => { touch[act] = false; e.preventDefault(); }, { passive: false });
  });
}

// ---------- settings, wardrobe and match settings screens ----------
const REBIND = [['up', 'Move up'], ['down', 'Move down'], ['left', 'Move left'], ['right', 'Move right'], ['reload', 'Reload'], ['dash', 'Dash'], ['bite', 'Bite'], ['bomb', 'Throw (hold)'], ['special', 'Special move']];
let rebinding = null;
const keyName = c => (c || '').replace(/^Key/, '').replace(/^Digit/, '').replace('Left', ' L').replace('Right', ' R');
function renderSettings() {
  const sel = (rowId, attr, value) => document.querySelectorAll(`#${rowId} button`).forEach(b => b.classList.toggle('sel', b.dataset[attr] === String(value)));
  sel('setQuality', 'v', settings.quality); sel('setCamera', 'v', settings.camera); sel('setCb', 'v', settings.cb ? 'on' : 'off'); sel('setAnn', 'v', settings.announcer ? 'on' : 'off');
  document.querySelectorAll('.goreRow button').forEach(b => b.classList.toggle('sel', b.dataset.gore === gore));
  const list = $('keyList'); list.textContent = '';
  REBIND.forEach(([k, label]) => {
    const row = document.createElement('div'); row.className = 'keyrow';
    const l = document.createElement('span'); l.textContent = label;
    const b = document.createElement('button'); b.textContent = rebinding === k ? 'Press a key…' : keyName(KEYMAP[0][k]);
    b.addEventListener('click', () => { rebinding = k; renderSettings(); });
    row.append(l, b); list.appendChild(row);
  });
}
window.addEventListener('keydown', e => {
  if (!rebinding) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code !== 'Escape') { settings.keys = Object.assign({}, settings.keys || {}, { [rebinding]: e.code }); saveSettings(); applyKeySettings(); }
  rebinding = null; renderSettings();
}, true);
function renderWardrobe() {
  $('lifeStats').textContent = `Lifetime: ${lifetime.kills} kills • ${lifetime.wins} wins • ${lifetime.matches} matches`;
  const box = $('wardrobeRows'); box.textContent = '';
  COS_KEYS.forEach(k => {
    const lab = document.createElement('div'); lab.className = 'label'; lab.textContent = { hat: 'Hats', glasses: 'Glasses', band: 'Bandanas', win: 'Victory pose: tap one to watch it' }[k]; lab.dataset.k = k;
    const row = document.createElement('div'); row.className = 'row';
    COS[k].forEach(item => {
      const b = document.createElement('button'), ok = cosUnlocked(item);
      b.textContent = ok ? item.name : `🔒 ${item.name} (${needText(item.need)})`;
      b.disabled = !ok; b.classList.toggle('sel', myCos[k] === item.id);
      b.addEventListener('click', () => { myCos[k] = item.id; store('cos', myCos); players[0].cos = myCos; if (players[0].model) applyCosmetics(players[0].model, myCos); if (netRole === 'client' && groom) groom.presence({ cos: cosIdx(myCos) }); renderWardrobe(); });
      row.appendChild(b);
    });
    box.append(lab, row);
  });
}
function renderMatchSettings() {
  $('msRounds').value = cfg.rounds; $('msMinutes').value = cfg.minutes; $('msBombs').value = cfg.startBombs;
  $('msPickups').checked = cfg.pickups; $('msFF').checked = cfg.ff; $('msHazards').checked = cfg.hazards; $('msPowerups').checked = cfg.powerups;
}
function wireScreens() {
  const pickBtn = (rowId, fn) => $(rowId).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); saveSettings(); renderSettings(); });
  pickBtn('setQuality', v => { settings.quality = v; applyQuality(); });
  pickBtn('setCamera', v => { settings.camera = v; });
  pickBtn('setCb', v => { settings.cb = v === 'on'; lastCardSig = ''; players.forEach(p => { if (p.model) p.model.ring.material.color.set(ringColor(p)); }); });
  pickBtn('setAnn', v => { settings.announcer = v === 'on'; });
  document.querySelectorAll('.goreRow').forEach(r => r.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; gore = b.dataset.gore; store('gore', gore); if (gore !== 'full') clearDecals(); renderSettings(); }));
  $('resetKeys').addEventListener('click', () => { settings.keys = null; saveSettings(); applyKeySettings(); renderSettings(); });
  for (const id of ['settingsBtn', 'pauseSettingsBtn']) $(id).addEventListener('click', e => { e.currentTarget.blur(); renderSettings(); show('settings'); });
  $('closeSettings').addEventListener('click', () => { rebinding = null; hide('settings'); });
  $('wardrobeBtn').addEventListener('click', e => { e.currentTarget.blur(); renderWardrobe(); show('wardrobe'); });
  $('closeWardrobe').addEventListener('click', () => hide('wardrobe'));
  const ms = () => { cfg.rounds = clamp(+$('msRounds').value || 3, 1, 9); cfg.minutes = clamp(+$('msMinutes').value || 2, 1, 10); cfg.startBombs = clamp(+$('msBombs').value | 0, 0, 4); cfg.pickups = $('msPickups').checked; cfg.ff = $('msFF').checked; cfg.hazards = $('msHazards').checked; cfg.powerups = $('msPowerups').checked; store('cfg', cfg); };
  for (const id of ['msRounds', 'msMinutes', 'msBombs', 'msPickups', 'msFF', 'msHazards', 'msPowerups']) $(id).addEventListener('change', ms);
  renderMatchSettings();
  $('chatBox').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { sendChat($('chatBox').value); closeChat(); } else if (e.key === 'Escape') closeChat(); });
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.code === 'Enter' && state !== 'menu' && !chatOpen()) { e.preventDefault(); openChat(); return; }
    if (netRole === 'client' && state !== 'menu' && /^Digit[1-4]$/.test(e.code)) sendEmote(+e.code.slice(5) - 1);
  });
  setupTouch();
}


// =====================================================================
