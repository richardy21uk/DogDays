// 21b. THE PARTY: host, join, drop, come back, hand over
//      You stay in the party until you press Leave. A refresh, a dropped line or a host who goes home doesn't break it up.
// =====================================================================
const partyId = (() => { try { let v = sessionStorage.getItem('dd_seat'); if (!v) { v = dice().toString(36).slice(2, 14); sessionStorage.setItem('dd_seat', v); } return v; } catch (e) { return dice().toString(36).slice(2, 14); } })();      // which seat is mine: one per tab, and it survives a refresh
const party = { save() { if (netRole === 'local' || !roomCode) return; try { sessionStorage.setItem('dd_party', JSON.stringify({ role: netRole, code: roomCode, base: baseCode || partyBase(roomCode), gen: hostGen, watch: watchMode ? 1 : 0, t: Date.now() })); } catch (e) {} }, load() { try { const p = JSON.parse(sessionStorage.getItem('dd_party')); return p && parseCode(p.code) && Date.now() - p.t < 9e5 ? p : null; } catch (e) { return null; } }, clear() { try { sessionStorage.removeItem('dd_party'); } catch (e) {} } };
const partyBase = c => String(c || '').replace(/m\d+$/, ''), partyCode = (base, gen) => (gen > 0 ? `${base}m${gen}` : base), linkFor = c => { const u = JOIN_URL || (location.protocol.startsWith('http') ? location.href.split('#')[0] : ''); return u ? u + '#' + c : c; };
const banned = new Set();
addEventListener('pagehide', () => party.save()); setInterval(() => { party.save(); if (netRole === 'host') syncRemotePlayers(); }, 4000);

// ---------- host ----------
function openParty(room, code) {      // everything that has to happen when this browser becomes the host, however it got there
  groom = room; roomCode = code; netRole = 'host'; netEvents = []; mySlot = -1; lastSent = {}; room.presence({ role: 'host' });
  room.onPeers(ch => { if (groom !== room) return; syncRemotePlayers(ch.left); if (ch.joined.length) sendArena(); shareBoard(); }); $('linkBox').value = linkFor(code); show('lobby'); hide('hostBtn'); netMsg(''); party.save(); sendArena(); lobbyTick = 0;
}
async function startHosting() {
  if (netRole !== 'local') return; const lib = await roomReady; if (!lib) { netMsg('Couldn’t load the online play library. Check your internet connection and reload.'); return; }
  netMsg('Connecting…'); $('hostBtn').disabled = true; let err = null;
  try { for (let i = 0; i < 3; i++) { const code = 'bark-' + dice().toString(36).replace(/m/g, 'n').slice(2, 8).padEnd(6, '7'); try { const r = await lib.host(code); hostGen = 0; baseCode = null; openParty(r, code); return; } catch (e) { err = e; await sleep(600); } } } finally { $('hostBtn').disabled = false; }
  netMsg(`Couldn’t start hosting (${(err && err.code) || 'error'}). Check your internet connection and try again.`);
}
// back to being on your own: your dog is the first one again, the rest are bots
function resetSeats() { hostSlot = 0; players.forEach((p, i) => { freeSeat(p); p.isBot = isBotSlot[i] = i !== 0; }); lastCardSig = ''; }
function stopHosting() {
  party.clear(); if (groom) groom.leave(); groom = null; netRole = 'local'; hostGen = 0; baseCode = null; banned.clear();
  resetSeats(); hide('lobby'); show('hostBtn'); netMsg('');
}
function freeSeat(p) { p.remotePeer = p.remoteCid = p.remotePid = p.netName = p.netInp = null; p.heldAt = 0; p.isBot = isBotSlot[p.id] = true; }
function kickFriend(p) { if (netRole !== 'host' || !p.remotePeer) return; banned.add(p.remoteCid); const id = p.remotePeer; killFeed(`🌐 <b>${esc(p.netName || 'Pup')}</b> was removed from the party`); freeSeat(p); groom.kick(id); }
// match the people connected to the dogs. Somebody who drops keeps their seat for two minutes while a bot minds it
function syncRemotePlayers(left = []) {
  if (!groom) return; const byCid = new Map(), str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, n);
  for (const pr of groom.peers()) { const q = pr.presence; if (pr.isMe || !q || q.role !== 'join') continue; const cid = str(q.cid || pr.peer, 24); if (banned.has(cid)) { groom.kick(pr.peer); return; } const prev = byCid.get(cid); if (!prev || (q.t || 0) >= (prev.presence.t || 0)) byCid.set(cid, pr); }
  const now = performance.now(), byes = new Set(left.filter(e => e.bye).map(e => e.peer));
  for (const p of players) {
    if (p.remotePeer && !byCid.has(p.remoteCid)) { const who = `<b>${esc(p.netName || 'A friend')}</b>`; if (byes.has(p.remotePeer)) { killFeed(`🌐 ${who} left the party`); freeSeat(p); p.cos = randomCos(); if (p.model) applyCosmetics(p.model, p.cos); } else { killFeed(`🌐 ${who} lost connection. Keeping their place…`); p.remotePeer = null; p.netInp = null; p.heldAt = now; p.isBot = isBotSlot[p.id] = true; } }
    else if (!p.remotePeer && p.remoteCid && p.heldAt && now - p.heldAt > NET.held && !byCid.has(p.remoteCid)) freeSeat(p);
  }
  for (const [cid, pr] of byCid) {
    const q = pr.presence, pid = str(q.pf && q.pf.i, 24) || null, name = (typeof q.name === 'string' && str(q.name, 14).trim()) || 'Pup'; let p = players.find(x => x.remoteCid === cid) || (pid && players.find(x => !x.remotePeer && x.remoteCid && x.remotePid === pid)) || null;
    if (!p) { const open = players.filter(x => x.id !== hostSlot && !x.remotePeer); p = open.find(x => x.isBot && !x.remoteCid) || open.find(x => !x.remoteCid) || open.sort((a, b) => a.heldAt - b.heldAt)[0]; if (!p) continue; p.lastMsgSeq = p.lastEmoSeq = null; killFeed(`🌐 <b>${esc(name)}</b> joined as ${p.name}`); }
    else if (p.isBot && p.remoteCid) killFeed(`🌐 <b>${esc(name)}</b> is back as ${p.name}`);
    const msg = q.msg, emo = q.emo, ms = msg && typeof msg === 'object' ? msg.s : 0, es = emo && typeof emo === 'object' ? emo.s : 0; if (p.remotePeer !== pr.peer) { p.lastMsgSeq = ms; p.lastEmoSeq = es; }
    p.remotePeer = pr.peer; p.remoteCid = cid; p.remotePid = pid; p.heldAt = 0; p.isBot = isBotSlot[p.id] = false; p.netName = name; p.netInp = q.inp && typeof q.inp === 'object' ? q.inp : null; p.loadedArena = q.ok;
    if (Array.isArray(q.cos)) { const c = cosFromIdx(q.cos); if (JSON.stringify(c) !== JSON.stringify(p.cos)) { p.cos = c; if (p.model) applyCosmetics(p.model, c); } }
    if (msg && ms !== p.lastMsgSeq) { p.lastMsgSeq = ms; chatSay(p, String(msg.t || '')); } if (emo && es !== p.lastEmoSeq) { p.lastEmoSeq = es; if (p.alive) emote(p, emo.n | 0); }
  }
}
// Nobody starts until everybody has the arena on screen (or eight seconds have gone by)
const gate = { id: -1, t: 0, open: true, sub: '', said: '' };
function gateOpen(dt) {
  if (netRole !== 'host') return true; if (gate.id !== arenaId) Object.assign(gate, { id: arenaId, t: 0, open: false, sub: $('centerSub').textContent, said: '' }); if (gate.open) return true;
  const slow = players.filter(p => p.remotePeer && p.loadedArena !== arenaId); gate.t += dt; if (!slow.length || gate.t > 480) { gate.open = true; if (gate.said) showCenter('3', gate.sub, 0); return true; }
  const txt = `Waiting for ${slow.map(p => p.netName || 'a friend').slice(0, 3).join(', ')} to load…`; if (gate.t > 30 && txt !== gate.said) { gate.said = txt; showCenter('🐾', txt, 0); } return false;
}
// ---------- sending the game: 20 times a second, only what has changed ----------
let lastSent = {};
function netTick(dt) {
  if (!groom || netRole !== 'host') { netEvents.length = 0; return; } snapTimer += dt; if (snapTimer < 3) return; snapTimer = Math.min(snapTimer - 3, 3);
  const s = buildSnap(), events = s.e, delta = {}, now = {}; delete s.e; s.nm[hostSlot] = myName() || null; s.nx = fixedMap() ? [] : lineup.slice(0, 2); s.ho = hostLine();
  for (const k in s) { const js = now[k] = JSON.stringify(s[k]) ?? 'null'; if (lastSent[k] !== js) delta[k] = s[k] ?? null; } for (const k in lastSent) if (!(k in now)) delta[k] = null; lastSent = now; groom.sendSnap(s, delta, events);
}

// ---------- joining ----------
const myName = () => String(load('name', '') || '').trim().slice(0, 14);
const JOIN_ERR = { gone: 'That party isn’t open right now. Check the code, or ask the host to reopen the game.', version: 'You and the host have different versions of the game. Both refresh the page, then try again.', timeout: 'Couldn’t reach the matchmaking server. Check your internet connection.', 'no-answer': 'Found the host, but couldn’t get a connection through. Try again, or try another network.' };
async function joinGame(code, quiet = false) {
  code = parseCode(code); if (!code) { $('joinStatus').textContent = 'That code doesn’t look right. It should look like bark-ab12cd.'; return false; } if (netRole !== 'local' || joinGame.busy) return false; joinGame.busy = true;
  try {
    ensureAudio(); musicOn = true; const name = ($('nameBox').value.trim() || myName() || 'Pup').slice(0, 14); store('name', name); $('joinStatus').textContent = 'Connecting…'; const lib = await roomReady; if (!lib) { $('joinStatus').textContent = 'Couldn’t load the online play library. Check your internet connection and reload.'; return false; }
    // the party may have moved on to a new host since the link was sent, so look there too
    const base = partyBase(code), g0 = +((/m(\d+)$/.exec(code) || [])[1] || 0); let room = null, err = null;
    await new Promise(done => { const gens = quiet ? [g0] : [0, 1, 2, 3, 4, 5].map(k => g0 + k); let left = gens.length; gens.forEach(async (g, i) => { if (i) await sleep(1500 + i * 400); if (!room) try { const r = await lib.join(partyCode(base, g)); if (room) r.leave(); else { room = r; code = partyCode(base, g); done(); } } catch (e) { if (!err || err.code === 'gone') err = e; } if (!--left) done(); }); });
    if (!room) { $('joinStatus').textContent = JOIN_ERR[err && err.code] || `Couldn’t join (${(err && err.code) || 'error'}). Try again in a moment.`; return false; }
    enterParty(room, code, name); return true;
  } finally { joinGame.busy = false; }
}
function enterParty(room, code, name) {
  groom = room; roomCode = code; netRole = 'client'; mySlot = -1; myPeer = room.myId; arenaMsg = null; arenaId = -1; lastSnapAt = performance.now(); lostShown = false; hostGen = +((/m(\d+)$/.exec(code) || [])[1] || 0); baseCode = partyBase(code); hide('menu'); netMsg(''); clearTransient(); hideCenter(); hide('endScreen'); players.forEach(p => { p.removeModel(); p.alive = false; p.remotePeer = null; });
  let cur = null; room.on('snap', m => { if (!m || !m.s || typeof m.s !== 'object') return; if (m.k) cur = { ...m.s }; else if (!cur) return; else for (const k in m.s) if (m.s[k] === null) delete cur[k]; else cur[k] = m.s[k]; try { applySnap({ ...cur, e: m.e }); } catch (e) { console.warn('snap', e); } });
  room.on('arena', d => { if (d && typeof d === 'object') arenaMsg = d; }); room.on('board', takeBoard); room.on('swap', d => onSwap(room, d)); room.onLost(why => linkLost(room, why)); room.allow(partyPeers); if (!room.alive()) setTimeout(() => linkLost(room, 'drop'), 0);
  room.presence({ role: watchMode ? 'watch' : 'join', name, cid: partyId, t: Date.now(), cos: cosIdx(myCos), br: myBreed, co: myCoat, bc: myBark, rdy: false, inp: {}, pf: myCard(), hv: 1, hq: mySide() }); probeAt = -1e9; myReady = false; party.save();
  show('joinPanel'); $('joinRow').style.display = 'none'; $('joinTitle').textContent = `In the party ${code}`; $('joinStatus').textContent = 'Connected! Waiting for the host…'; $('leaveBtn').textContent = 'Leave party';
}
function leaveGame() {
  party.clear(); if (groom) groom.leave(); groom = null; netRole = 'local'; mySlot = -1; myPeer = null; lastSnapM = null; hostGen = 0; baseCode = null; hideCenter(); hide('hostAway'); clientBullets.forEach(b => scene.remove(b.mesh)); clientBullets.clear();
  resetSeats(); hide('joinPanel'); hide('pause'); $('againBtn').style.display = ''; $('menuBtn').textContent = 'Main menu'; try { if (location.hash) history.replaceState(null, '', location.href.split('#')[0]); } catch (e) {} goMenu();
}

// ---------- when the line goes quiet ----------
// First assume it's a blip and dial the same host again. Only when the matchmaking server says the host has really gone does the party move to somebody else.
async function linkLost(room, why) {
  if (groom !== room || netRole !== 'client') return; swap = null; dropSpare(); if (why === 'kick') { leaveGame(); netMsg('The host removed you from the party.'); return; }
  const t0 = performance.now(); let gone = why === 'left'; if (!gone) showCenter('📡', 'Connection dropped. Getting you back in…', 0);
  while (!gone && groom === room) {
    try { await room.redial(); if (groom === room) { hideCenter(); lastSnapAt = performance.now(); killFeed('🌐 You’re back in the party'); } return; }
    catch (e) { const el = performance.now() - t0; if (e.code === 'version') { leaveGame(); netMsg(JOIN_ERR.version); return; } if (e.code === 'gone' && el > NET.grace) gone = true; else if (el > NET.giveUp) { leaveGame(); netMsg('Couldn’t get back to the party. Use the invite link to try again.'); return; } else await sleep(el > 30000 ? 4000 : 800); }
  }
  if (groom === room) await handOver(room);
}
// Everybody works down the same list, so the first friend who can host does, and the rest find them
async function handOver(room) {
  const s = lastSnapM; if (!s) { leaveGame(); netMsg('The host closed the party.'); return; }
  const cids = (Array.isArray(s.ci) ? s.ci : []).map(c => (typeof c === 'string' ? c.slice(0, 24) : null)), hs = s.hs | 0, rank = i => { const k = Array.isArray(s.ho) ? s.ho.indexOf(i) : -1; return k < 0 ? 50 + i : k; }, line = cids.map((c, i) => ({ c, i })).filter(q => q.c && q.i !== hs).sort((a, b) => rank(a.i) - rank(b.i)), base = partyBase(baseCode || roomCode), gen0 = (s.hg | 0) + 1, lib = await roomReady;
  groom = null; netRole = 'local'; room.leave(); migrating = true; clientBullets.forEach(b => scene.remove(b.mesh)); clientBullets.clear(); hide('hostAway');
  try { for (let k = 0; k < Math.max(1, line.length); k++) {
    const gen = gen0 + k, code = partyCode(base, gen), next = line[k], nm = next && Array.isArray(s.nm) && s.nm[next.i] ? String(s.nm[next.i]).slice(0, 14) : 'a friend';
    if (next && next.c === partyId) { showCenter('👑', 'The host left, so you’re hosting now. Friends are reconnecting…', 0); for (let i = 0; i < 4; i++) { try { const r = await lib.host(code); if (!migrating) { r.leave(); return; } takeOver(r, code, base, gen, s, cids, next.i); return; } catch (e) { if (e && e.code === 'unavailable-id' && i > 0 && await joinGame(code, true)) { hideCenter(); return; } await sleep(1200); } } }
    else { showCenter('📡', `The host left. ${nm} is taking over…`, 0); for (const t0 = performance.now(); performance.now() - t0 < 16000;) { await sleep(1300); if (!migrating) return; if (await joinGame(code, true)) { hideCenter(); killFeed(`🌐 Back together. ${esc(nm)} is hosting now`); return; } } }
  } } finally { migrating = false; }
  leaveGame(); netMsg('The party has ended: nobody was able to take over hosting.');
}
function takeOver(room, code, base, gen, s, cids, seat) {
  hostSlot = seat; hostGen = gen; baseCode = base; if (own(MODES, s.md)) mode = s.md; cfg.players = clamp(Array.isArray(s.p) ? s.p.length : 4, 4, 8); setPlayerCount(Array.isArray(s.p) ? s.p.length : 4); const now = performance.now();
  players.forEach((p, i) => { p.remotePeer = null; p.netInp = null; const keep = i !== seat && i !== (s.hs | 0) && cids[i]; p.remoteCid = keep || null; p.heldAt = keep ? now : 0; p.netName = keep && Array.isArray(s.nm) && s.nm[i] ? String(s.nm[i]).slice(0, 14) : null; p.isBot = isBotSlot[i] = i !== seat; });
  if (Array.isArray(s.cf)) { cfg.rounds = clamp(s.cf[0] | 0, 1, 9); } lastSnapM = null; hide('joinPanel'); hide('endScreen'); $('againBtn').style.display = ''; $('menuBtn').textContent = 'Main menu'; openParty(room, code); try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) {}
  const live = ['countdown', 'playing', 'roundEnd', 'air'].includes(s.st); if (s.st === 'air') cwResume = { df: cw.df, wave: cw.wave, route: cw.route, rough: cw.rough | 0, score: cw.score, lives: cw.lives, dogs: ALL_PLAYERS.map(p => { const c = dogOf(p); return { w: [...(c.w || ['blaster', null])], lv: [...(c.lv || [1, 0])], cur: c.cur | 0, perks: { ...c.perks }, max: c.max || 100, bag: 3 + (perk(c, 'bag') || 0) }; }) }; if (!live) { goMenu(); netMsg('👑 The host left, so you’re hosting now. Everyone’s still in the party.'); return; }
  const was = (Array.isArray(s.p) ? s.p : []).map(d => (Array.isArray(d) ? [d[15] | 0, d[16] | 0] : [0, 0])), ts = Array.isArray(s.ts) ? [s.ts[0] | 0, s.ts[1] | 0] : [0, 0]; startMatch(); players.forEach((p, i) => { if (was[i]) [p.score, p.frags] = was[i]; }); teamScore = ts; hideCenter(); killFeed('👑 The host left, so you’re hosting now. Scores were kept and friends are reconnecting.');
}
// ---------- after a refresh: straight back to where you were ----------
async function resumeParty() {
  const p = party.load(); if (!p) return false; watchMode = !!p.watch; const lib = await roomReady; if (!lib) return false; const away = Date.now() - p.t, base = parseCode(p.base) || partyBase(p.code), gen = p.gen | 0;
  if (p.role === 'client') { openJoinPanel(p.code); $('joinStatus').textContent = 'Getting you back into your party…'; return joinGame(p.code); }
  // the host: if friends have already moved on, join them, otherwise reopen the same party under the same code
  netMsg('Reopening your party…'); hide('hostBtn'); if (away > NET.grace) for (const g of [gen + 1, gen + 2]) if (await joinGame(partyCode(base, g), true)) return true;
  for (let i = 0; i < 8; i++) { try { const r = await lib.host(p.code); hostGen = gen; baseCode = gen ? base : null; openParty(r, p.code); netMsg('Your party is open again. Friends will drop back in.'); return true; } catch (e) { await sleep(1500); } }
  show('hostBtn'); netMsg('Couldn’t reopen your party. Host a new one and share the new link.'); party.clear(); return false;
}
function buildClientArena(msg) {
  setArenaSize(clamp(+msg.sz || 44, 44, 60));
  const th = own(THEMES, msg.th) ? msg.th : 'park';
  const list = (Array.isArray(msg.ob) ? msg.ob : []).slice(0, 60)
    .filter(o => Array.isArray(o) && own(PROPS, o[0]))
    .map(([t, x, z, r, sc]) => [t, clamp(+x || 0, -(HALF - 0.3), HALF - 0.3), clamp(+z || 0, -(HALF - 0.3), HALF - 0.3), (r | 0) & 3, clamp(+sc || 1, 0.6, 1.5)]);
  clientBullets.forEach(b => scene.remove(b.mesh)); clientBullets.clear();
  clearTransient();
  hide('endScreen');
  players.forEach(p => { p.removeModel(); p.alive = false; });
  buildArena(th, list);
  const hs = msg.hzs && typeof msg.hzs === 'object' ? msg.hzs : null;
  hzStatic = hs && own(THEMES, hs.k) ? { k: hs.k, L: clamp(+hs.L || 0, 0, 40), band: clamp(+hs.band || 0, 0, 12), road: clamp(+hs.road || 0, 0, 12), spr: Array.isArray(hs.spr) ? hs.spr.slice(0, 6).map(a => [clamp(+a[0] || 0, -(HALF - 2), HALF - 2), clamp(+a[1] || 0, -(HALF - 2), HALF - 2)]) : [], ice: Array.isArray(hs.ice) ? hs.ice.slice(0, 6).map(a => [clamp(+a[0] || 0, -(HALF - 2), HALF - 2), clamp(+a[1] || 0, -(HALF - 2), HALF - 2), clamp(+a[2] || 3, 1, 5)]) : [] } : null;
  arenaId = msg.ai;
  setMusic(th);
}
function clientEvent(e) {
  if (!Array.isArray(e)) return;
  const n = i => (Number.isFinite(+e[i]) ? +e[i] : 0);
  const P = i => players[n(i)] && n(i) >= 0 ? players[n(i)] : null;
  switch (e[0]) {
    case 's': if (SFX_OK.has(e[1])) sfx[e[1]](...e.slice(2, 5).map(v => (typeof v === 'number' || typeof v === 'string' ? v : 0))); break;
    case 'b': bleed(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), clamp(n(3), -2, 2), clamp(n(4), -2, 2), !!e[5]); break;
    case 'p': puff(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), clamp(n(3) | 0, 1, 12), dustMat, clamp(n(4), 0, 3) || 0.3); break;
    case 'k': {
      const t = P(1), a = n(2) >= 0 ? P(2) : null;
      if (!t) break;
      KC[t.id] = String(e[3]); killDirs[t.id] = [clamp(n(4), -1, 1), clamp(n(5), -1, 1)];
      killFeed(killMsg(t, a, String(e[3])));
      addShake(t.id === mySlot || (a && a.id === mySlot) ? 0.55 : 0.3);
      break;
    }
    case 'h': addShake(n(1) === mySlot || n(2) === mySlot ? 0.25 : 0.05); if (players[n(1)]) players[n(1)].hurtT = 18; hurtFrom(P(1), P(2)); break;
    case 'f': catcherCall(); break;
    case 'c': showCenter(String(e[1]).slice(0, 40), String(e[2]).slice(0, 90), Math.max(0, n(3))); break;
    case 'hc': hideCenter(); break;
    case 'e': clientEnd(e[1], e[2], e[3], e[4], e[5]); break;
    case 'i': impactFx(PROJ[n(1)] || 'blaster', clamp(n(2), -HALF, HALF), 1.4, clamp(n(3), -HALF, HALF), !!e[4]); break;
    case 'x': explosionFx(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), clamp(n(3) || 1, 0.3, 1.5)); break;
    case 'an': announce(String(e[1]).slice(0, 60), !!e[2]); break;
    case 'em': { const p = P(1); if (p && EMOTES[n(2)]) { EMOTES[n(2)].snd(p.id); showBubble(p, EMOTES[n(2)].txt); } break; }
    case 'ch': { const p = P(1); if (p) { chatShow(p, String(e[2]).slice(0, 80)); } break; }
    case 'bb': { const p = P(1); if (p) showBubble(p, String(e[2]).slice(0, 30)); break; }
    case 'sh': sparks(clamp(n(1), -HALF, HALF), 1.6, clamp(n(2), -HALF, HALF), 0x40c4ff, 12, 0.22); sfx.shieldHit(); break;
    case 'gb': goreBurst(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), !!e[3]); break;
    case 'cn': { const p = P(1); if (p) p.coneT = 420; break; }
    case 'fl': flashFx(clamp(n(1), -HALF, HALF), clamp(n(2), -HALF, HALF), n(3) & 255); break;
    case 'mm': { const p = P(1); if (p && p.model && !(p.maimed & n(2))) { p.maimed |= n(2); detachPart(p, n(2)); } break; }
    case 'nd': { const c = clientNpcs.get(n(1)); if (c) { scene.remove(c.model.group); clientNpcs.delete(n(1)); } npcDeathFx(clamp(n(2), -HALF, HALF), clamp(n(3), -HALF, HALF), !!e[4]); break; }
    case 'sx': specialFx(clamp(n(1) | 0, 0, 2), clamp(n(2), -HALF, HALF), clamp(n(3), -HALF, HALF)); break;
  }
}
function clientEnd(ids, title, sub, awards, stats) {
  state = 'matchEnd';
  clientBullets.forEach(b => scene.remove(b.mesh)); clientBullets.clear();
  clientNpcs.forEach(c => scene.remove(c.model.group)); clientNpcs.clear();
  clearPickups(); drawArc([]);
  players.forEach(p => { p.removeModel(); p.alive = false; });
  obstacles.forEach(o => { o.active = false; o.targetY = -3; });
  const winners = (Array.isArray(ids) ? ids : []).map(i => players[i]).filter(Boolean).slice(0, 2);
  removePodium();
  if (winners.length) buildPodium(winners);
  $('endTitle').textContent = String(title).slice(0, 60); voxEnd($('endTitle').textContent);
  $('endSub').textContent = String(sub).slice(0, 160);
  showAwards(awards);
  if (mySlot >= 0 && Array.isArray(stats) && Array.isArray(stats[mySlot])) recordLifetime(+stats[mySlot][0] || 0, +stats[mySlot][1] || 0, winners.includes(players[mySlot]));
  $('againBtn').style.display = 'none'; $('menuBtn').textContent = '🚪 Leave party';
  setMusic('victory');
  hideCenter(); hide('joinPanel'); show('endScreen');
}
function applySnap(s) {
  if (!s || typeof s !== 'object') return;
  lastSnapAt = performance.now();
  if (lostShown) { lostShown = false; hideCenter(); }
  if (own(MODES, s.md)) mode = s.md;
  if (Array.isArray(s.ts)) teamScore = [s.ts[0] | 0, s.ts[1] | 0];
  if (Array.isArray(s.cf)) { WIN_ROUNDS = clamp(s.cf[0] | 0, 1, 9); DM_TIME = clamp(+s.cf[1] || 7200, 600, 60000); KOTH_TARGET = clamp(s.cf[2] | 0, 10, 600); }
  roundNum = s.rn | 0; roundTime = Number.isFinite(+s.rt) ? +s.rt : 0;
  zoneR = clamp(Number.isFinite(+s.z) ? +s.z : ZONE_MAX, 0, ZONE_MAX);
  if (Array.isArray(s.zc)) { zoneCX = clamp(+s.zc[0] || 0, -HALF, HALF); zoneCZ = clamp(+s.zc[1] || 0, -HALF, HALF); }
  mySlot = myPeer && Array.isArray(s.sl) ? s.sl.indexOf(myPeer) : -1;
  if (s.ai !== arenaId) {
    if (arenaMsg && arenaMsg.ai === s.ai) buildClientArena(arenaMsg);
    else return;
  }
  for (const e of Array.isArray(s.e) ? s.e.slice(0, 80) : []) { try { clientEvent(e); } catch (err) {} }
  const st = STATES.includes(s.st) ? s.st : state;
  if (st !== state) {
    if (state === 'matchEnd') { removePodium(); hide('endScreen'); }
    if (st === 'menu') setMusic('menu');
    state = st;
  }
  if (state === 'menu') { show('joinPanel'); $('joinStatus').textContent = mySlot >= 0 ? `Connected as P${mySlot + 1} ${players[mySlot].name}. Waiting for the host to start…` : 'Connected! Waiting for the host…'; }
  else if (!$('joinPanel').classList.contains('hidden')) hide('joinPanel');
  const TK = Object.keys(THROWABLES);
  (Array.isArray(s.p) ? s.p : []).slice(0, 8).forEach((d, i) => {
    if (!Array.isArray(d)) return;
    const p = players[i];
    const v = d.map(x => (Number.isFinite(+x) ? +x : 0));
    const [x, z, a, hp, alive, wi, mag, res, rel, life, flash, recoil, bite, inv, dash, score, frags, resp, bot, nb, chg, pwb, sh, spc, fl, tt, sz, maim, ...ci] = v;
    p.netName = Array.isArray(s.nm) && typeof s.nm[i] === 'string' ? s.nm[i].slice(0, 14) : null;
    p.isBot = !!bot; p.score = score | 0; p.frags = frags | 0; p.respawnT = (resp | 0) * 60;
    const cos = cosFromIdx(ci);
    if (state === 'matchEnd') return;
    const cx = clamp(x, -HALF, HALF), cz = clamp(z, -HALF, HALF);
    if (alive && (!p.model || p.life !== life)) { p.cos = cos; p.spawn(cx, cz, inv); p.life = life; p.maimed = 0; }
    else if (p.model && JSON.stringify(p.cos) !== JSON.stringify(cos)) { p.cos = cos; applyCosmetics(p.model, cos); }
    if (!alive && p.alive) { const kd = killDirs[i] || [rand(-1, 1), rand(-1, 1)]; p.alive = false; dismember(p, kd[0], kd[1]); delete killDirs[i]; }
    p.alive = !!alive;
    p.hp = clamp(hp, 0, 150);
    if (!p.alive) return;
    const w = WKEYS[wi] || 'blaster';
    if (w !== p.weapon) p.setWeapon(w);
    p.mag = mag | 0; p.reserve = res < 0 ? Infinity : res | 0;
    p.reloadDur = 100; p.reloadT = rel >= 0 ? clamp(100 - rel, 0, 100) : 0;
    p.flash = Math.max(p.flash, clamp(flash, 0, 1)); p.recoil = Math.max(p.recoil, clamp(recoil, 0, 1));
    p.biteAnim = Math.max(p.biteAnim, clamp(bite, 0, 12)); p.invuln = clamp(inv, 0, 200); p.dashT = clamp(dash, 0, 24);
    p.bombs = nb | 0; p.throwType = TK[tt] || 'bomb';
    if (i !== mySlot) { p.charging = chg >= 0; p.bombCharge = Math.max(0, chg); }
    p.pw = { zoom: pwb & 1 ? 1 : 0, double: pwb & 2 ? 1 : 0, big: pwb & 4 ? 1 : 0, shield: sh > 0 ? 1 : 0 }; p.shield = sh | 0;
    p.specCd = (spc | 0) * 60; p.stunT = fl & 1 ? 2 : 0; p.lowT = fl & 2 ? 2 : 0; p.chargeT = fl & 4 ? 2 : 0; p.carrying = !!(fl & 8); p.hasPotato = !!(fl & 16); p.shakeT = fl & 32 ? 2 : 0; p.drip = !!(fl & 64); p.flatT = fl & 128 ? 2 : 0; p.dunkT = fl & 256 ? 2 : 0; p.coldT = fl & 512 ? 2 : 0;
    p.sizeMul = clamp(sz || 1, 0.5, 2); p.r = 1.1 * p.sizeMul;
    if (p.model && (maim & 1) && !(p.maimed & 1)) { p.maimed |= 1; detachPart(p, 1); }
    if (p.model && (maim & 2) && !(p.maimed & 2)) { p.maimed |= 2; detachPart(p, 2); }
    p.tx = cx; p.tz = cz; p.ta = a;
  });
  if (typeof s.o === 'string') obstacles.forEach((o, i) => { const on = s.o[i] === '1'; o.active = on; o.targetY = on ? 0 : (state === 'matchEnd' ? -3 : -2.6); });
  const seen = new Set();
  for (const b of (Array.isArray(s.b) ? s.b : []).slice(0, 120)) {
    if (!Array.isArray(b)) continue;
    const [id, ti, x, z, y, h] = b.map(v => (Number.isFinite(+v) ? +v : 0));
    seen.add(id);
    let cb = clientBullets.get(id);
    if (!cb) {
      const type = PROJ[ti] || 'blaster';
      const mesh = buildProjectile(type);
      mesh.position.set(x, y, z); scene.add(mesh);
      cb = { mesh, type, tx: x, tz: z, ty: y, h, age: 0, trailT: 0 };
      clientBullets.set(id, cb);
    } else { cb.tx = x; cb.tz = z; cb.ty = y; cb.h = h; }
  }
  for (const [id, cb] of clientBullets) if (!seen.has(id)) { scene.remove(cb.mesh); clientBullets.delete(id); }
  const pseen = new Set();
  for (const k of (Array.isArray(s.k) ? s.k : []).slice(0, 10)) {
    if (!Array.isArray(k)) continue;
    const [id, ti, x, z] = k.map(v => (Number.isFinite(+v) ? +v : 0));
    pseen.add(id);
    if (pickups.some(pk => pk.id === id)) continue;
    const type = PKEYS[ti] || 'treat';
    const model = buildPickupModel(type);
    model.group.position.set(clamp(x, -HALF, HALF), 0, clamp(z, -HALF, HALF));
    scene.add(model.group);
    pickups.push({ id, group: model.group, inner: model.inner, x, z, type, t: rand(0, 6) });
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (!pseen.has(pickups[i].id)) { scene.remove(pickups[i].group); pickups.splice(i, 1); }
  const nseen = new Set();
  for (const a of (Array.isArray(s.n) ? s.n : []).slice(0, 80)) {
    if (!Array.isArray(a)) continue;
    const [id, ti, x, z, ang, hpp, stun, lunge] = a.map(v => (Number.isFinite(+v) ? +v : 0));
    nseen.add(id);
    let c = clientNpcs.get(id);
    const type = NPC_KEYS[ti] || 'cat';
    if (!c) { const model = buildNpcModel(type, id); scene.add(model.group); c = { id, type, model, x, z, vx: 0, vz: 0, angle: ang, hp: 100, max: 100 }; clientNpcs.set(id, c); }
    c.tx = clamp(x, -HALF, HALF); c.tz = clamp(z, -HALF, HALF); c.ta = ang; c.hp = clamp(hpp, 0, 100); c.stunT = stun ? 2 : 0; c.lunge = lunge;
  }
  for (const [id, c] of clientNpcs) if (!nseen.has(id)) { scene.remove(c.model.group); clientNpcs.delete(id); }
  netStrikes = (Array.isArray(s.sk) ? s.sk : []).slice(0, 20).map(a => ({ x: clamp(+a[0] || 0, -HALF, HALF), z: clamp(+a[1] || 0, -HALF, HALF), t: +a[2] || 0 }));
  netGas = (Array.isArray(s.gs) ? s.gs : []).slice(0, 10).map(a => ({ x: clamp(+a[0] || 0, -HALF, HALF), z: clamp(+a[1] || 0, -HALF, HALF), r: clamp(+a[2] || 3, 1, 6), t: +a[3] || 0 }));
  const ob = s.ob && typeof s.ob === 'object' ? s.ob : null;
  netObj = ob && ['fetch', 'koth', 'potato'].includes(ob.k) ? { kind: ob.k, bx: +ob.bx || 0, bz: +ob.bz || 0, carrier: ob.carrier | 0, goals: Array.isArray(ob.goals) ? ob.goals : [[-19.5, 0], [19.5, 0]], x: +ob.x || 0, z: +ob.z || 0, r: clamp(+ob.r || 3.6, 1, 8), owner: Number.isFinite(+ob.owner) ? +ob.owner : -1, holder: Number.isFinite(+ob.holder) ? +ob.holder : -1, fuse: +ob.fuse || 0 } : null;
  if (netObj && netObj.kind === 'potato') potatoInfo = { holder: netObj.holder, fuse: netObj.fuse };
  if (Array.isArray(s.wv)) waveInfo = { wave: s.wv[0] | 0, left: s.wv[1] | 0 };
  netHz = s.hz && typeof s.hz === 'object' ? s.hz : null;
}
function clientUpdate(dt, t) {
  aimRay();
  const me = mySlot >= 0 ? players[mySlot] : null;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const k = KEYMAP[0], typing = chatOpen() || !$('settings').classList.contains('hidden');
  let mx = 0, mz = 0;
  if (!typing) { if (keys[k.up] || keys.ArrowUp) mz -= 1; if (keys[k.down] || keys.ArrowDown) mz += 1; if (keys[k.left] || keys.ArrowLeft) mx -= 1; if (keys[k.right] || keys.ArrowRight) mx += 1; }
  let a = me && me.alive ? Math.atan2(mouseWorld.x - me.x, mouseWorld.z - me.z) : 0;
  let sh = !typing && (mouseDown && !spectating || keys.Space), bi = !typing && (mouseRight || keys[k.bite]), da = !typing && (keys[k.dash] || keys.ShiftRight), re = !typing && keys[k.reload], gb = !typing && keys[k.bomb], sp = !typing && keys[k.special];
  let gd = me ? Math.hypot(mouseWorld.x - me.x, mouseWorld.z - me.z) : 10;
  const gp = pads[0];
  if (gp && gp.connected) {
    const ax = i => gp.axes[i] || 0, bt = i => gp.buttons[i] && gp.buttons[i].pressed;
    if (Math.abs(ax(0)) > 0.2 || Math.abs(ax(1)) > 0.2) { mx = ax(0); mz = ax(1); }
    if (Math.hypot(ax(2), ax(3)) > 0.3) { a = Math.atan2(ax(2), ax(3)); gd = -1; }
    sh = sh || bt(7) || bt(0); re = re || bt(2); da = da || bt(1) || bt(4); bi = bi || bt(5); if (bt(6)) { gb = true; gd = -1; } if (bt(3)) { sp = true; gd = -1; }
  }
  if (touch.active) {
    if (Math.hypot(touch.mx, touch.mz) > 0.15) { mx = touch.mx; mz = touch.mz; }
    if (touch.aiming) { a = Math.atan2(touch.ax, touch.az); sh = sh || touch.fire; }
    bi = bi || touch.bite; da = da || touch.dash; if (touch.special) { sp = true; gd = -1; } re = re || touch.reload;
    if (touch.bomb) { gb = true; gd = 4 + touch.aimMag * 16; }
  }
  if (me && chaseOn()) { [mx, mz] = steerCam(mx, mz); a = aimAng(me); gd = Math.hypot(mouseWorld.x - me.x, mouseWorld.z - me.z); }
  const idle = state === 'menu' || !$('pause').classList.contains('hidden');
  const inp = idle ? { mx: 0, mz: 0, a: r2(a), s: 0, b: 0, d: 0, r: 0, g: 0, sp: 0 } : { mx: r2(mx), mz: r2(mz), a: r2(a), s: sh ? 1 : 0, b: bi ? 1 : 0, d: da ? 1 : 0, r: re ? 1 : 0, g: gb ? 1 : 0, gd: r1(gd), sp: sp ? 1 : 0 };
  if (!idle && gb && me && me.alive && me.bombs > 0 && state === 'playing') { localCharge = Math.min(1, localCharge + dt / 45); me.charging = true; me.bombCharge = localCharge; me.bombDist = gd >= 0 ? gd : null; }
  else { if (localCharge > 0 && me) me.throwAnim = 14; localCharge = 0; if (me) { me.charging = false; me.bombDist = null; } }
  drawArc(me && me.charging ? [{ p: me, D: throwDist(me), kind: me.throwType }] : []);
  drawLaser(me && me.alive && me.weapon === 'sniper' ? me : null);
  const sig = JSON.stringify(inp);
  if (groom && sig !== lastInpSent) { lastInpSent = sig; groom.presence({ inp }); }

  for (const p of players) {
    if (!p.alive || !p.model) continue;
    const kk = Math.min(1, 0.35 * dt);
    if (p === me && state === 'playing' && !idle) {
      // predict our own movement so it feels instant, then ease toward the host's position
      const len = Math.hypot(mx, mz), nx2 = len > 0 ? mx / Math.max(1, len) : 0, nz2 = len > 0 ? mz / Math.max(1, len) : 0;
      const SPEED = 0.145 * speedMul(p);
      [p.pvx, p.pvz] = glide(p.pvx || 0, p.pvz || 0, nx2 * SPEED, nz2 * SPEED, dt, p);
      p.vx = p.pvx; p.vz = p.pvz;
      p.x += p.pvx * dt; p.z += p.pvz * dt;
      resolvePlayer(p, nx2, nz2);
      const ex = (p.tx ?? p.x) - p.x, ez = (p.tz ?? p.z) - p.z, err = Math.hypot(ex, ez);
      if (err > 3.5 || p.dashT > 0 || p.chargeT > 0 || (p.spNet & 4)) { p.x += ex * Math.min(1, 0.5 * dt); p.z += ez * Math.min(1, 0.5 * dt); }
      else { p.x += ex * Math.min(1, 0.06 * dt); p.z += ez * Math.min(1, 0.06 * dt); }
      p.angle = a;
    } else {
      const nx = lerp(p.x, p.tx ?? p.x, kk), nz = lerp(p.z, p.tz ?? p.z, kk);
      p.vx = (nx - p.x) / Math.max(dt, 0.01); p.vz = (nz - p.z) / Math.max(dt, 0.01);
      p.x = nx; p.z = nz;
      if (p.ta !== undefined) p.angle += wrapAngle(p.ta - p.angle) * Math.min(1, 0.4 * dt);
    }
    p.flash = Math.max(0, p.flash - 0.12 * dt); p.recoil = Math.max(0, p.recoil - 0.15 * dt);
    p.biteAnim = Math.max(0, p.biteAnim - dt); p.invuln = Math.max(0, p.invuln - dt); p.dashT = Math.max(0, p.dashT - dt);
    p.throwAnim = Math.max(0, (p.throwAnim || 0) - dt); p.bubbleT = Math.max(0, (p.bubbleT || 0) - dt); p.hurtT = Math.max(0, (p.hurtT || 0) - dt);
    animateDog(p, dt);
    if (p === me) p.model.ring.material.opacity = 0.6 + Math.sin(t * 0.008) * 0.4;
  }
  for (const cb of clientBullets.values()) {
    const m = cb.mesh, kk = Math.min(1, 0.5 * dt);
    m.position.x += (cb.tx - m.position.x) * kk; m.position.z += (cb.tz - m.position.z) * kk; m.position.y += (cb.ty - m.position.y) * kk;
    cb.age += dt;
    if (cb.type === 'bone' || cb.type === 'frisbee') m.rotation.y += 0.45 * dt;
    else if (['bomb', 'stink', 'cluster', 'bomblet'].includes(cb.type)) { m.rotation.x += 0.2 * dt; if (dice() < 0.3 * dt) sparks(m.position.x, m.position.y + 0.45, m.position.z, 0xffd27a, 1, 0.05); }
    else m.rotation.y = cb.h;
    if (cb.type === 'blaster') m.scale.setScalar(1 + cb.age * 0.008);
    if (cb.type === 'hose') m.scale.setScalar(1 + cb.age * 0.05);
  }
  for (const c of clientNpcs.values()) {
    const kk = Math.min(1, 0.35 * dt), nx = lerp(c.x, c.tx ?? c.x, kk), nz = lerp(c.z, c.tz ?? c.z, kk);
    c.vx = (nx - c.x) / Math.max(dt, 0.01); c.vz = (nz - c.z) / Math.max(dt, 0.01); c.x = nx; c.z = nz;
    c.angle += wrapAngle((c.ta || 0) - c.angle) * Math.min(1, 0.3 * dt);
    c.lunge = Math.max(0, (c.lunge || 0) - dt);
    animateNpc(c, c.model, dt);
  }
  updateZoneVisual(t);
  renderObjective(netObj, t); renderHazard(netHz, hzStatic, t); renderStrikes(netStrikes, t); renderGas(netGas, t);
  if (state !== 'menu' && state !== 'matchEnd' && performance.now() - lastSnapAt > 6000 && !lostShown) {
    lostShown = true; showCenter('📡', 'Waiting for the host… (their tab may be asleep or they left)', 0);
  }
}

// ---------- wiring ----------
$('hostBtn').addEventListener('click', e => { e.currentTarget.blur(); startHosting(); });
$('stopHostBtn').addEventListener('click', e => { e.currentTarget.blur(); stopHosting(); });
$('copyBtn').addEventListener('click', () => {
  const v = $('linkBox').value;
  const fallback = () => { $('linkBox').select(); netMsg('Press Ctrl+C (or Cmd+C) to copy the link.'); };
  try { navigator.clipboard.writeText(v).then(() => netMsg('Link copied! Paste it to your friends.'), fallback); } catch (err) { fallback(); }
});
$('codeJoinBtn').addEventListener('click', () => { const c = parseCode($('codeBox').value); if (!c) { netMsg('Paste a join link or a code like bark-ab12cd.'); return; } openJoinPanel(c); });
$('joinBtn').addEventListener('click', e => { e.currentTarget.blur(); joinGame(pendingCode); });
$('nameBox').addEventListener('keydown', e => { if (e.key === 'Enter') joinGame(pendingCode); });
$('leaveBtn').addEventListener('click', () => { if (netRole === 'client') leaveGame(); else { hide('joinPanel'); show('menu'); } });
window.addEventListener('hashchange', () => { const c = parseCode(location.hash); if (!c || netRole !== 'local') return; if (state !== 'menu') { hide('pause'); goMenu(); } openJoinPanel(c); });

// =====================================================================
