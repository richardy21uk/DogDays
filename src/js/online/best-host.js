// =====================================================================
// THE BEST HOST. One player's browser runs the match, so it matters whose. In the lobby everybody quietly times their line to everybody
// else and watches how smoothly their own game runs. The host's told if somebody would do it better, and the same list says who
// takes over if the host goes home.
// Handing over in the lobby is done with nobody letting go of the old host until everybody's holding on to the new one: if anything
// goes wrong, the old host simply carries on
// =====================================================================
const HOSTING = { gap: 40, share: 0.35, probe: 45000, tell: 5000, ready: 16000, spare: 30000 };
const lines = {}; let hostView = null, hostSay = null, hostNo = new Set(), swap = null, spare = null, probeAt = -1e9, probeFor = '', probing = false;
const pace = { n: 0, t: 0, last: 0, fps: 60 };      // how smoothly this browser's running, worked out every few seconds
onFrame(() => { const now = performance.now(), d = now - pace.last; pace.last = now; if (d > 1000 || document.hidden) { pace.n = pace.t = 0; return; } pace.n++; pace.t += d; if (pace.t > 4000) { pace.fps = Math.round(1000 * pace.n / pace.t); pace.n = pace.t = 0; } });
const isTouchy = () => touchMode || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), mySide = () => ({ v: 1, f: clamp(pace.fps | 0, 1, 240), t: isTouchy() ? 1 : 0, h: document.hidden ? 1 : 0, l: { ...lines } });

// ---------- timing the lines ----------
function partyPeers() { const s = lastSnapM; return s && Array.isArray(s.sl) ? s.sl.filter(x => typeof x === 'string' && /^ddj-[a-z0-9]{12}$/.test(x)).slice(0, 8) : []; }
async function probeAll() {
  const room = groom; if (probing || netRole !== 'client' || !room.ping || swap || watchMode) return; probing = true;
  try { const all = partyPeers(), me = room.myId, h = await room.ping(); if (groom !== room) return; if (h === null) delete lines.host; else lines.host = h; for (const k in lines) if (k !== 'host' && !all.includes(k)) delete lines[k];
    // each pair is timed once, by whichever comes first in the alphabet
    for (const id of all.filter(x => x > me)) { if (groom !== room || state !== 'menu' || swap) break; const ms = await room.probe(id) ?? await room.probe(id); if (groom !== room) return; lines[id] = ms === null ? -1 : ms; }
  } catch (e) {} finally { probing = false; if (groom === room && netRole === 'client') room.presence({ hq: mySide() }); }
}
function hostingTick() {
  if (netRole === 'client' && groom) {
    const all = partyPeers(), key = all.join(); if (state === 'menu' && !swap && mySlot >= 0 && !document.hidden && (key !== probeFor || performance.now() - probeAt > HOSTING.probe)) { probeFor = key; probeAt = performance.now(); probeAll(); }
    else groom.presence({ hq: mySide() });
  } else if (netRole === 'host' && groom) rankHosts(); else { hostView = hostSay = null; }
  drawHostTip();
}
setInterval(() => { try { hostingTick(); } catch (e) { if (!hostingTick.w) { hostingTick.w = 1; console.warn('hosting', e); } } }, HOSTING.tell);

// ---------- who'd be best ----------
const sane = q => { if (!q || typeof q !== 'object' || q.v !== 1) return null; const l = {}; if (q.l && typeof q.l === 'object') for (const k of Object.keys(q.l).slice(0, 10)) { const v = q.l[k]; if (Number.isFinite(v)) l[k] = clamp(v, -1, 5000); } return { f: clamp(+q.f || 1, 1, 240), t: q.t ? 1 : 0, h: q.h ? 1 : 0, l }; };
// lower is better: roughly, how many thousandths of a second the rest of the party would feel
function hostScore(a, all) {
  const others = all.filter(b => b !== a); let sum = 0, worst = 0, known = 0, cut = 0;
  for (const b of others) { const ms = a.me ? b.q.l.host : b.me ? a.q.l.host : a.q.l[b.id] ?? b.q.l[a.id]; if (ms === undefined) continue; if (ms < 0) { cut++; continue; } known++; sum += ms; worst = Math.max(worst, ms); }
  const line = known ? sum / known + worst * 0.5 : 0, slow = Math.max(0, 50 - a.q.f) * 4; return { line, slow, cut, sure: known + cut === others.length, total: line + slow + cut * 2000 + (a.q.t ? 600 : 0) + (a.q.h ? 1500 : 0) };
}
function rankHosts() {
  const here = groom.peers().filter(pr => !pr.isMe && pr.presence && pr.presence.role), join = here.filter(pr => pr.presence.role === 'join'), all = [{ me: 1, id: myPeer, seat: hostSlot, q: { ...mySide(), l: {} } }]; let whole = here.length > 0;
  for (const pr of join) { const p = players.find(x => x.remotePeer === pr.peer), q = sane(pr.presence.hq); if (!q) { whole = false; continue; } if (p) all.push({ id: pr.peer, seat: p.id, name: p.netName || 'A friend', cid: p.remoteCid, q }); } whole = whole && here.every(pr => pr.presence.hv);
  all.forEach(a => { a.s = hostScore(a, all); }); const rest = all.filter(a => !a.me).sort((a, b) => a.s.total - b.s.total || a.seat - b.seat);
  hostView = { whole, order: rest.map(a => a.seat), all };      // somebody on an older version doesn't know about any of this, so then it's seat order, as it always was
  const me = all[0], b = rest[0]; let say = null;
  if (whole && state === 'menu' && !swap && b && b.s.sure && me.s.sure && !b.q.t && !b.q.h && !b.s.cut && !hostNo.has(b.cid) && b.s.total < me.s.total - Math.max(HOSTING.gap, me.s.total * HOSTING.share)) say = { peer: b.id, cid: b.cid, name: b.name, why: me.q.t ? 'phone' : me.s.cut > b.s.cut ? 'reach' : me.s.slow - b.s.slow > me.s.line - b.s.line ? 'pc' : 'line' };
  hostSay = say && rankHosts.last === say.cid ? say : null; rankHosts.last = say && say.cid;      // twice running, so that one hiccup doesn't set it off
}
const hostLine = () => (netRole === 'host' && hostView && hostView.whole ? hostView.order : []);

// ---------- handing over in the lobby ----------
const canSwap = p => netRole === 'host' && state === 'menu' && !swap && !!p && !!p.remotePeer && !!(hostView && hostView.whole);
const swapNote = t => { netMsg(t); lobbyTick = 0; drawHostTip(); };
const dropSpare = () => { const s = spare; spare = null; if (s) { clearTimeout(s.timer); if (s.room) s.room.leave(); } };
function keepSpare(n, code, room, kind) { spare = { n, code, room, kind, timer: setTimeout(() => { if (spare && spare.n === n) { dropSpare(); if (netRole === 'client') swap = null; } }, HOSTING.spare) }; }
async function offerHost(p) {
  if (!canSwap(p)) return; const room = groom, to = p.remotePeer, name = p.netName || 'your friend', base = partyBase(baseCode || roomCode), code = partyCode(base, hostGen + 1), n = dice().toString(36).slice(2, 9), S = swap = { n, to, name, code, left: room.peers().filter(x => !x.isMe).map(x => x.peer).sort().join() };
  const t0 = performance.now(), said = id => { const pr = room.peers().find(x => x.peer === id), q = pr && pr.presence && pr.presence.sw; return Array.isArray(q) && q[0] === n ? q[1] : undefined; };
  const ok = () => { if (groom !== room || netRole !== 'host' || state !== 'menu' || swap !== S) throw 'changed'; if (room.peers().filter(x => !x.isMe).map(x => x.peer).sort().join() !== S.left) throw 'changed'; if (performance.now() - t0 > HOSTING.ready) throw 'slow'; };
  const until = async ids => { for (;;) { ok(); const r = ids.map(said); if (r.includes(0)) throw 'no'; if (r.every(x => x === 1)) return; await sleep(150); } };
  try {
    swapNote(`Handing over to ${name}…`); room.emit('swap', { n, a: 'host', to, code, by: myName() || 'The host' }); await until([to]);
    room.emit('swap', { n, a: 'join', to, code }); const lib = await roomReady, mine = await lib.join(code); if (swap !== S) { mine.leave(); throw 'changed'; } keepSpare(n, code, mine, 'join'); await until(room.peers().filter(x => !x.isMe).map(x => x.peer));
  } catch (e) { if (groom === room && netRole === 'host') { room.emit('swap', { n, a: 'stay' }); if (swap === S) swapNote(`Couldn’t hand over to ${name}, so you’re still hosting. Nobody was disconnected.`); } dropSpare(); if (swap === S) swap = null; if (e !== 'changed') hostNo.add(p.remoteCid); drawHostTip(); return; }
  // everybody has hold of the new host, so let go
  const mine = spare.room; clearTimeout(spare.timer); spare = null; swap = null;
  room.emit('swap', { n, a: 'go', to, code, me: partyId, nm: myName(), set: { mode, difficulty, cfg: { ...cfg }, cat: { ...catSet } }, ban: [...banned].slice(-10) });
  hostSay = hostView = null; groom = null; netRole = 'local'; setTimeout(() => room.leave(), 1200); banned.clear(); resetSeats(); hide('lobby'); show('hostBtn'); netMsg(''); enterParty(mine, code, (myName() || 'Pup').slice(0, 14)); $('joinStatus').textContent = `${name} is hosting now. Same party, same link.`;
}
async function onSwap(room, d) {
  if (groom !== room || netRole !== 'client' || !d || typeof d !== 'object' || typeof d.n !== 'string') return; const n = d.n.slice(0, 12), mine = d.to === room.myId, tell = v => { if (groom === room) room.presence({ sw: [n, v] }); };
  if (d.a === 'stay') { if (swap && swap.n === n) swap = null; if (spare && spare.n === n) dropSpare(); return; }
  if (d.a === 'go') { const s = spare; if (!s || s.n !== n || !s.room) return; clearTimeout(s.timer); spare = null; swap = null; takeSwap(room, s, d, mine); return; }
  const code = parseCode(d.code); if (!code || partyBase(code) !== partyBase(roomCode) || state !== 'menu') return tell(0); const lib = await roomReady;
  if (d.a === 'host' && mine) { swap = { n }; try { dropSpare(); const r = await lib.host(code); if (!swap || swap.n !== n || groom !== room) { r.leave(); return; } keepSpare(n, code, r, 'host'); tell(1); } catch (e) { if (swap && swap.n === n) swap = null; tell(0); } }
  else if (d.a === 'host') swap = { n };
  else if (d.a === 'join' && !mine) { swap = { n }; try { dropSpare(); const r = await lib.join(code); if (!swap || swap.n !== n || groom !== room) { r.leave(); return; } keepSpare(n, code, r, 'join'); tell(1); } catch (e) { if (swap && swap.n === n) swap = null; tell(0); } }
}
function takeSwap(old, s, d, mine) {
  const snap = lastSnapM, code = s.code, name = (myName() || 'Pup').slice(0, 14); setTimeout(() => old.leave(), 200); if (old.quit) old.quit();
  if (!mine) { groom = null; netRole = 'local'; enterParty(s.room, code, name); return; }
  const cids = (Array.isArray(snap && snap.ci) ? snap.ci : []).map(c => (typeof c === 'string' ? c.slice(0, 24) : null)), hs = (snap && snap.hs) | 0, seat = Math.max(0, cids.indexOf(partyId)); if (snap && typeof d.me === 'string') { cids[hs] = d.me.slice(0, 24); if (Array.isArray(snap.nm)) snap.nm[hs] = String(d.nm || '').slice(0, 14); }
  groom = null; netRole = 'local'; clientBullets.forEach(b => scene.remove(b.mesh)); clientBullets.clear(); hide('hostAway'); hostNo.clear(); takeOver(s.room, code, partyBase(code), hostGen + 1, { ...snap, st: 'menu', hs: -1 }, cids, seat); (Array.isArray(d.ban) ? d.ban : []).slice(0, 10).forEach(b => { if (typeof b === 'string') banned.add(b.slice(0, 24)); });
  // the match they'd set up comes along too, just for now: your own settings stay as they were on this computer
  const q = d.set && typeof d.set === 'object' ? d.set : {}; if (own(MODES, q.mode)) mode = q.mode; if (['sleepy', 'easy', 'normal', 'hard'].includes(q.difficulty)) { difficulty = q.difficulty; selRow('diffRow', 'diff', difficulty); }
  const c = q.cfg && typeof q.cfg === 'object' ? q.cfg : {}; for (const k in cfg) if (own(c, k) && typeof c[k] === typeof cfg[k] && (typeof c[k] !== 'string' || /^[\w-]{1,20}$/.test(c[k]))) cfg[k] = c[k]; cfg.players = clamp(cfg.players | 0 || 4, 4, 8); cfg.rounds = clamp(cfg.rounds | 0, 1, 10); cfg.minutes = clamp(+cfg.minutes || 2, 1, 10); cfg.startBombs = clamp(cfg.startBombs | 0, 0, 9); if (cfg.map !== 'random' && !own(THEMES, cfg.map)) cfg.map = 'random'; if (cfg.rule !== 'random' && !own(RULES, cfg.rule)) cfg.rule = 'none';
  catSet = cleanSet(q.cat); $('msPlayers').value = String(cfg.players); renderMatchSettings(); sizeMenu(); netMsg(`👑 You’re hosting now. ${String(d.nm || 'Your friend').slice(0, 14)} handed over to you, and everybody’s still here.`); lobbyTick = 0;
}

// ---------- the line in the lobby ----------
const hostTip = mkEl('div', 'hidden', '<p></p><div class="row"><button id="hostYes"></button><button id="hostNoBtn">Keep hosting</button></div>'); hostTip.id = 'hostTip'; $('lobbyList').after(hostTip);
const WHY = { line: n => `<b>${n}</b> has a quicker connection to everybody. The game would feel smoother if they hosted.`, pc: n => `<b>${n}</b>’s computer is running the game more smoothly, and the host’s sets the pace for everybody.`, phone: n => `<b>${n}</b> is on a computer, which would host this better than a phone or tablet.`, reach: n => `<b>${n}</b> can reach everybody directly, and you can’t.` };
function drawHostTip() { const s = netRole === 'host' && state === 'menu' && !swap ? hostSay : null; if (hostTip.classList.contains('hidden') === !s && (!s || hostTip.dataset.k === s.cid + s.why)) return; hostTip.classList.toggle('hidden', !s); if (!s) return; hostTip.dataset.k = s.cid + s.why; hostTip.querySelector('p').innerHTML = WHY[s.why](esc(s.name)); $('hostYes').textContent = `Let ${s.name} host`; }
$('hostYes').addEventListener('click', () => { const s = hostSay; if (s) offerHost(players.find(p => p.remotePeer === s.peer)); });
$('hostNoBtn').addEventListener('click', () => { if (hostSay) hostNo.add(hostSay.cid); hostSay = null; drawHostTip(); });
$('lobbyList').addEventListener('click', e => { const b = e.target.closest('.mkHost'); if (b) offerHost(players[b.dataset.p | 0]); });
{ const st = document.createElement('style'); st.textContent = `#hostTip { margin: 10px 0; padding: 11px 13px; border-radius: 13px; background: rgba(255,200,90,.12); border: 1px solid rgba(255,205,110,.5); text-align: left; } #hostTip.hidden { display: none; } #hostTip p { font-size: .84rem; line-height: 1.4; margin: 0 0 9px; } #hostTip .row { justify-content: flex-start; gap: 7px; margin: 0; } #hostTip button { margin: 0; padding: 7px 13px; font-size: .82rem; } #hostYes { background: var(--gold); color: var(--ink); border-color: var(--gold); } #lobbyList .mkHost { margin: 0 0 0 auto; padding: 4px 9px; font-size: .72rem; } #lobbyList .mkHost + .kick { margin-left: 5px; }`; document.head.appendChild(st); }
testHook({ hosting: { offerHost, rank: () => { rankHosts(); return hostView; }, view: () => hostView, say: () => hostSay, swap: () => swap, spare: () => spare, side: mySide, lines, probe: probeAll } });
