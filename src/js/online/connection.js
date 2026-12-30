// 21. ONLINE MULTIPLAYER: the host's browser runs the game; joiners send
//     their controls as room presence and draw the host's snapshots.
// =====================================================================
// Where friends open the game. Leave empty to use this page's own address.
// If you run the game from a file on your computer, set this to the web address where you put a copy, e.g. 'https://you.github.io/DogDays/'.
const JOIN_URL = window.dogdaysDesktop ? 'https://richardy21uk.github.io/DogDays/' : '';      // friends of somebody on the desktop version can play from the web page
const PEER_PREFIX = 'barkarena3d-';
// Relay for friends whose network blocks direct connections (some home routers, most mobile data, school/work Wi-Fi).
// Make a free account at metered.ca (Open Relay: 20 GB a month), then put your app name and API key here.
// With these empty the game still works, it just can't relay for those blocked networks.
const TURN_RELAY = { meteredApp: 'dogdays', apiKey: '8947567bcbadaa29a94166e6d4d319d89763' };
// ---------- timings, in milliseconds ----------
const NET = { ver: 26, beat: 1500, lost: 15000, silent: 9000, dial: 9000, hello: 4000, grace: 9000, giveUp: 300000, held: 120000, maxMsg: 15500, backlog: 48000 };
let iceCache = null;
// Relay details are fetched once and reused for an hour. A failed fetch is never remembered, and the list is kept short: browsers get slow to connect with five or more.
function getIceServers() {
  if (iceCache && performance.now() - iceCache.at < 3.6e6) return iceCache.list;
  const stun = [{ urls: 'stun:stun.l.google.com:19302' }], none = [...stun, { urls: 'stun:stun.cloudflare.com:3478' }]; if (!TURN_RELAY.meteredApp || !TURN_RELAY.apiKey) return Promise.resolve(none);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000), mine = iceCache = { at: performance.now(), list: null };
  mine.list = fetch(`https://${TURN_RELAY.meteredApp}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(TURN_RELAY.apiKey)}`, { signal: ctl.signal }).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(list => {
    const turn = (Array.isArray(list) ? list : []).filter(s => /^turns?:/.test(String(s && (Array.isArray(s.urls) ? s.urls[0] : s.urls)))), best = [turn[0], turn.find(s => /^turns:/.test(String(s.urls))) || turn[turn.length - 1]].filter((s, i, a) => s && a.indexOf(s) === i); if (!best.length) throw 0; return stun.concat(best); })
    .catch(() => { if (iceCache === mine) iceCache = null; return none; }).finally(() => clearTimeout(timer));
  return mine.list;
}

// ---------- the connection itself ----------
// makePeerRoom().host(code) and .join(code) both give a "room": { peers, onPeers, presence, on, leave }. The host's also has emit, sendSnap and kick;
// a joiner's also has redial() (same seat, same connection id) and onLost(why), where why is 'left' (the host chose to go), 'kick' or 'drop'.
function makePeerRoom() {
  if (typeof window.Peer !== 'function') return null;
  async function openPeer(id) {
    const iceServers = await getIceServers();
    return new Promise((res, rej) => {
      const pr = new window.Peer(id, { config: { iceServers } }); let up = false; pr._waiters = new Set();
      const t = setTimeout(() => { if (!up) { pr.destroy(); rej({ code: 'timeout' }); } }, 12000);
      pr.on('open', () => { if (up) return; up = true; clearTimeout(t); res(pr); });
      pr.on('error', e => { const code = (e && e.type) || 'error'; if (!up) { clearTimeout(t); pr.destroy(); rej({ code }); return; } pr._waiters.forEach(f => f(code, String((e && e.message) || ''))); });
      // losing the matchmaking server doesn't end a game in progress, but new friends need it, so keep trying to get back
      pr._keep = setInterval(() => { if (up && pr.disconnected && !pr.destroyed) try { pr.reconnect(); } catch (e) {} }, 3000);
    });
  }
  const shut = pr => { clearInterval(pr._keep); try { pr.destroy(); } catch (e) {} };
  const say = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
  function shared(peer) {
    const subs = {}, watchers = [], others = new Map(); let mine = {};
    const list = () => [{ peer: peer.id, isMe: true, presence: mine }, ...others.values()];
    return { others, list, setMine: p => { mine = { ...mine, ...p }; },
      fire: (joined = [], left = []) => watchers.forEach(f => { try { f({ peers: list(), joined, left }); } catch (e) { console.warn('party', e); } }),
      deliver: (topic, data) => (subs[topic] || []).forEach(f => { try { f(data); } catch (e) { console.warn(topic, e); } }),
      on: (topic, f) => { (subs[topic] = subs[topic] || []).push(f); }, onPeers: f => { watchers.push(f); } };
  }

  async function host(code) {
    const peer = await openPeer(PEER_PREFIX + code.slice(5)), b = shared(peer), conns = new Map();
    const drop = (c, bye) => { if (conns.get(c.peer) !== c) return; conns.delete(c.peer); const e = b.others.get(c.peer); if (e) { b.others.delete(c.peer); e.bye = bye; b.fire([], [e]); } };
    peer.on('connection', c => {
      const register = () => {      // a joiner's first message can arrive before this side reports 'open', so whichever comes first counts
        c._seen = performance.now(); const prev = conns.get(c.peer); if (prev !== c) { conns.set(c.peer, c); c._full = true; c._ev = []; if (prev) try { prev.close(); } catch (e) {} }
        let e = b.others.get(c.peer), fresh = !e; if (!e) b.others.set(c.peer, e = { peer: c.peer, isMe: false, presence: {} }); if (!c._hi && c.open) { c._hi = 1; say(c, { t: 'hi', v: NET.ver }); } if (fresh || prev !== c) b.fire([e]); return e; };
      c.on('open', register);
      c.on('data', d => { if (c._dead || !d || typeof d !== 'object') return; const e = register(); if (d.t === 'ping') { say(c, { t: 'pong', n: d.n }); return; } if (d.t === 'bye') { c._dead = 1; drop(c, true); try { c.close(); } catch (x) {} return; }
        if (d.t === 'pres' && d.p && typeof d.p === 'object') { const js = JSON.stringify(d.p); if (js.length < 4096 && js !== e.js) { const first = !e.presence.role && d.p.role; e.js = js; e.presence = { ...e.presence, ...d.p }; if (first) c._full = true; b.fire(first ? [e] : []); } } });
      c.on('close', () => drop(c, false)); c.on('error', () => { if (!c.open) drop(c, false); });      // an error on a line that still works is not a goodbye
    });
    const beat = setInterval(() => { const now = performance.now(); for (const c of [...conns.values()]) { if (now - c._seen > NET.lost) { drop(c, false); try { c.close(); } catch (e) {} } else say(c, { t: 'beat' }); } }, NET.beat);
    return { name: code, peers: b.list, onPeers: f => { b.onPeers(f); setTimeout(() => f({ peers: b.list(), joined: b.list(), left: [] }), 0); }, on: b.on, presence: b.setMine,
      emit: (topic, data) => conns.forEach(c => say(c, { t: 'emit', topic, data })),
      // each friend gets the whole picture once, then only what changed. If their line is backed up they skip ahead instead of falling further behind
      sendSnap(full, delta, events) { conns.forEach(c => { if (!c.open || c._dead) return; const dc = c.dataChannel, stuck = ((dc && dc.bufferedAmount) || 0) + (c.bufferSize || 0) * 1000; if (events.length) c._ev = c._ev.concat(events).slice(-90); if (stuck > NET.backlog) { c._full = true; return; } const m = c._full ? { t: 'snap', k: 1, s: full, e: c._ev } : { t: 'snap', s: delta, e: c._ev }; fitMsg(m); c._full = false; c._ev = []; say(c, m); }); },
      refresh: () => conns.forEach(c => { c._full = true; }), kick: id => { const c = conns.get(id); if (!c) return; say(c, { t: 'kick' }); c._dead = 1; drop(c, true); setTimeout(() => { try { c.close(); } catch (e) {} }, 300); },
      leave: () => { clearInterval(beat); conns.forEach(c => { c._dead = 1; say(c, { t: 'bye' }); }); setTimeout(() => shut(peer), 350); } };
  }

  // connect, then wait for the host's hello: a line can report 'open' and never carry anything
  function dial(peer, id) { return new Promise((res, rej) => {
    if (peer.destroyed) return rej({ code: 'closed' }); const c = peer.connect(id, { serialization: 'json' }); if (!c) return rej({ code: 'network' }); let done = false; const end = (ok, v) => { if (done) return; done = true; clearTimeout(t); peer._waiters.delete(err); if (ok) res(v); else { try { c.close(); } catch (e) {} rej(v); } };
    const err = (code, why) => (code === 'peer-unavailable' && why && !why.includes(id)) || end(false, { code: code === 'peer-unavailable' ? 'gone' : code }); let t = setTimeout(() => end(false, { code: 'no-answer' }), NET.dial); peer._waiters.add(err);
    c.on('open', () => { clearTimeout(t); t = setTimeout(() => end(false, { code: 'no-answer' }), NET.hello); }); c.on('error', () => end(false, { code: 'no-answer' })); c.on('close', () => end(false, { code: 'no-answer' })); c.on('data', d => { if (d && d.t === 'hi') end(true, { c, ver: d.v | 0 }); });
  }); }

  async function join(code) {
    const id = PEER_PREFIX + code.slice(5), peer = await openPeer(`ddj-${Array.from(crypto.getRandomValues(new Uint8Array(12)), v => (v % 36).toString(36)).join('')}`), b = shared(peer); let c = null, over = false, pres = {}, pend = null, timer = null, seen = 0, onLost = () => {}, friends = () => [], pong = new Map(), pingN = 0;
    const lost = (from, why) => { if (over || from !== c) return; c = null; try { from.close(); } catch (e) {} onLost(why); };
    const wire = conn => { c = conn; seen = performance.now(); conn.on('data', d => { if (conn !== c || !d) return; seen = performance.now(); if (d.t === 'pong') { const f = pong.get(d.n); if (f) f(); return; } if (d.t === 'emit' && typeof d.topic === 'string') b.deliver(d.topic, d.data); else if (d.t === 'snap') b.deliver('snap', d); else if (d.t === 'bye') lost(conn, 'left'); else if (d.t === 'kick') lost(conn, 'kick'); }); conn.on('close', () => lost(conn, 'drop')); conn.on('error', () => { if (!conn.open) lost(conn, 'drop'); }); say(c, { t: 'pres', p: pres }); };
    const connect = async tries => { let last; for (let i = 0; i < tries; i++) { try { const r = await dial(peer, id); if (over) { r.c.close(); throw { code: 'closed' }; } if (r.ver !== NET.ver) { r.c.close(); throw { code: 'version' }; } return r.c; } catch (e) { last = e; if (['gone', 'version', 'closed'].includes(e.code)) throw e; } } throw last; };
    try { wire(await connect(3)); } catch (e) { shut(peer); throw e; }
    // friends in the same party may time their line to this browser. That's all they can do with it
    peer.on('connection', q => { if (q.label !== 'ddping' || !friends().includes(q.peer) || over) { setTimeout(() => { try { q.close(); } catch (e) {} }, 0); return; } let k = 0; q.on('data', d => { if (d && d.t === 'ping' && ++k < 12) say(q, { t: 'pong', n: d.n }); }); q.on('error', () => {}); setTimeout(() => { try { q.close(); } catch (e) {} }, 9000); });
    // the middle one of five round trips, in milliseconds, or null if nothing came back
    const trips = async line => { const L = []; for (let i = 0; i < 5; i++) { const n = ++pingN, t = performance.now(); const ok = await new Promise(r => { const w = setTimeout(() => r(false), 1500); pong.set(n, () => { clearTimeout(w); r(true); }); say(line, { t: 'ping', n }); }); pong.delete(n); if (ok) L.push(performance.now() - t); else if (i > 1 && !L.length) return null; await new Promise(r => setTimeout(r, 60)); } return L.length ? Math.round(L.sort((a, b) => a - b)[L.length >> 1]) : null; };
    const probe = async id => { let q; try { q = peer.connect(id, { serialization: 'json', label: 'ddping' }); } catch (e) {} if (!q) return null; const up = await new Promise(r => { const w = setTimeout(() => r(false), 6000), no = () => { clearTimeout(w); r(false); }; q.on('open', () => { clearTimeout(w); r(true); }); q.on('error', no); q.on('close', no); }); if (up) q.on('data', d => { const f = d && d.t === 'pong' && pong.get(d.n); if (f) f(); }); const ms = up ? await trips(q) : null; try { q.close(); } catch (e) {} return ms; };
    const beat = setInterval(() => { if (!c) return; if (performance.now() - seen > NET.silent) lost(c, 'drop'); else say(c, { t: 'pres', p: pres }); }, NET.beat);
    return { name: code, _cut: () => c && c.close(), peers: b.list, onPeers: b.onPeers, on: b.on, myId: peer.id, onLost: f => { onLost = f; }, allow: f => { friends = f; }, alive: () => !!c, ping: () => (c ? trips(c) : Promise.resolve(null)), probe, quit: () => { onLost = () => {}; }, redial: async () => { if (!c) wire(await connect(1)); },
      presence: p => { b.setMine(p); pres = { ...pres, ...p }; pend = { ...pend, ...p }; if (!timer) timer = setTimeout(() => { timer = null; say(c, { t: 'pres', p: pend }); pend = null; }, 30); },
      leave: () => { over = true; clearInterval(beat); say(c, { t: 'bye' }); setTimeout(() => shut(peer), 350); } };
  }
  return { host, join };
}
// the library refuses anything over 16 KB, so trim the least important things first
function fitMsg(m) { let n = enc.encode(JSON.stringify(m)).length; while (n > NET.maxMsg) { const s = m.s; if (m.e.length > 10) m.e = m.e.slice(-Math.ceil(m.e.length / 2)); else if (s.b && s.b.length > 4) s.b = s.b.slice(0, Math.floor(s.b.length * 0.6)); else if (s.n && s.n.length > 4) s.n = s.n.slice(0, Math.floor(s.n.length * 0.7)); else break; n = enc.encode(JSON.stringify(m)).length; } return n; }
const WKEYS = Object.keys(WEAPONS), PKEYS = Object.keys(PICKUP_INFO);
const SFX_OK = new Set(Object.keys(sfx));

const STATES = ['menu', 'countdown', 'playing', 'roundEnd', 'matchEnd'];
const roomReady = Promise.resolve(makePeerRoom());
let localCharge = 0, groom = null, roomCode = null, myPeer = null, arenaMsg = null, snapTimer = 0, lastInpSent = '', lostShown = false, pendingCode = null;
const clientBullets = new Map();
const netMsg = t => { $('netMsg').textContent = t; };
const enc = new TextEncoder();

function remoteInput(p) {
  const i = p.netInp || {};
  const n = v => (Number.isFinite(+v) ? clamp(+v, -1, 1) : 0);
  if (Number.isFinite(+i.a)) p.angle = +i.a;
  const gd = Number.isFinite(+i.gd) && +i.gd >= 0 ? clamp(+i.gd, 2, 20) : null;
  return { mx: n(i.mx), mz: n(i.mz), shoot: !!i.s, bite: !!i.b, dash: !!i.d, reload: !!i.r, bomb: !!i.g, bombDist: gd, special: !!i.sp };
}
var sendArena;      // set up further down
function buildSnap() {
  const TK = Object.keys(THROWABLES);
  let ob = null;
  if (obj && obj.kind === 'fetch') ob = { k: 'fetch', bx: r1(obj.bx), bz: r1(obj.bz), carrier: obj.carrier, goals: obj.goals };
  else if (obj && obj.kind === 'koth') ob = { k: 'koth', x: obj.x, z: obj.z, r: obj.r, owner: obj.owner };
  else if (obj && obj.kind === 'potato') ob = { k: 'potato', holder: obj.holder, fuse: Math.round(obj.fuse) };
  return {
    st: state, md: mode, ai: arenaId, rn: roundNum, ts: teamScore, rt: Math.round(roundTime), z: r1(zoneR), zc: [r1(zoneCX), r1(zoneCZ)], cf: [WIN_ROUNDS, DM_TIME, KOTH_TARGET],
    sl: players.map(p => p.remotePeer), nm: players.map(p => p.netName), ci: players.map(p => p.remoteCid || null), sf: players.map(p => (p.tunnelT > 0 ? 1 : 0) | (p.twirlT > 0 ? 2 : 0)), hs: hostSlot, hg: hostGen, bc: baseCode || roomCode, hid: document.hidden ? 1 : 0,
    p: players.map(p => [r1(p.x || 0), r1(p.z || 0), r2(p.angle || 0), Math.ceil(p.hp || 0), p.alive ? 1 : 0, WKEYS.indexOf(p.weapon), p.mag | 0, p.reserve === Infinity ? -1 : (p.reserve | 0),
      p.alive && p.reloadT > 0 ? Math.round((1 - p.reloadT / p.reloadDur) * 100) : -1, p.life, r2(p.flash || 0), r2(p.recoil || 0), Math.round(p.biteAnim || 0), Math.round(p.invuln || 0),
      Math.round(p.dashT || 0), p.score, p.frags, Math.ceil((p.respawnT || 0) / 60), p.isBot ? 1 : 0, p.bombs | 0, p.charging ? r2(p.bombCharge) : -1,
      (p.pw.zoom > 0 ? 1 : 0) | (p.pw.double > 0 ? 2 : 0) | (p.pw.big > 0 ? 4 : 0), p.shield | 0, Math.ceil((p.specCd || 0) / 60),
      (p.stunT > 0 ? 1 : 0) | (p.lowT > 0 ? 2 : 0) | (p.chargeT > 0 ? 4 : 0) | (p.carrying ? 8 : 0) | (p.hasPotato ? 16 : 0) | (p.shakeT > 0 ? 32 : 0) | (p.soak > 0.45 ? 64 : 0) | (p.flatT > 0 ? 128 : 0) | (p.dunkT > 0 ? 256 : 0) | (p.coldT > 0 ? 512 : 0), TK.indexOf(p.throwType), r2(p.sizeMul || 1), p.maimed | 0, ...cosIdx(p.cos)]),
    b: [...bullets.slice(-70).map(b => [b.id, PROJ.indexOf(b.type), r1(b.mesh.position.x), r1(b.mesh.position.z), r1(b.mesh.position.y), r2(Math.atan2(b.vx, b.vz))]), ...bombs.map(b => [b.id, PROJ.indexOf(b.kind), r1(b.x), r1(b.z), r1(b.y), 0])],
    k: pickups.map(pk => [pk.id, PKEYS.indexOf(pk.type), r1(pk.x), r1(pk.z)]),
    n: npcs.map(n => [n.id, NPC_KEYS.indexOf(n.type), r1(n.x), r1(n.z), r2(n.angle), Math.round(n.hp / n.max * 100), n.stunT > 0 ? 1 : 0, Math.round(n.lunge || 0)]),
    sk: strikes.map(s => [r1(s.x), r1(s.z), Math.round(s.t)]),
    gs: gas.map(g => [r1(g.x), r1(g.z), r1(g.r), Math.round(g.t)]),
    ob, wv: waveState ? [waveState.wave, npcs.filter(n => n.alive && n.type !== 'mailman').length + waveState.queue.length] : null,
    hz: hz ? { k: hz.k, on: hz.on, ph: hz.ph, t: Math.round(hz.t || 0), x: r1(hz.x || 0), z: r1(hz.z || 0), y: r1(hz.y || 0), dir: hz.dir, fl: hz.fl | 0, col: hz.col | 0, ice: hz.ice ? hz.ice.map(i => [r2(i.c), Math.round(i.o)]) : undefined } : null,
    o: obstacles.map(o => (o.active ? 1 : 0)).join(''),
    e: netEvents.splice(0, 60),
  };
}
// ---------- joiner ----------
function parseCode(v) { const m = /bark-[a-z0-9]{4,10}/.exec(String(v || '').toLowerCase()); return m ? m[0] : null; }
function openJoinPanel(code) {
  pendingCode = code;
  hide('menu'); show('joinPanel');
  $('joinRow').style.display = '';
  $('joinTitle').textContent = code ? `You've been invited to ${code}` : 'Join an online game';
  $('joinStatus').textContent = '';
  $('leaveBtn').textContent = 'Play offline instead';
  $('nameBox').value = load('name', '');
  setTimeout(() => $('nameBox').focus(), 50);
}
// =====================================================================
