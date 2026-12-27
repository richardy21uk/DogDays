
// =====================================================================
// 88. CALL-OUTS: the announcer names every boss, and calls the moments that need a warning
//     Each call has a recording of its own in voice/call-*.mp3. build.mjs lists the ones that are there, so a new recording only has to be put
//     in that folder. Until then a short line from the first recording session plays instead. What each one should say is in announcer-lines.json
// =====================================================================
const CALL_REC = new Set([/*CALLS*/]), CALL_NEAR = {};
for (const [clip, L] of Object.entries({
  'boss-wave': 'boss-catnip boss-grill boss-galleon boss-snowmeow boss-yeti boss-mech boss-gurney boss-drpurr boss-chef boss-blimp boss-judges boss-whiskers',
  'cut-look-out': 'boss-quacks boss-mower boss-jetski boss-fork boss-mixer boss-heli boss-gander boss-dustup m-stampede m-cukes m-geese m-pigeons m-clean mower-in car big-wave pigeons-in judge needles sprinklers avalanche magnet helicopter',
  'cut-look-out-nuts-incoming': 'boss-nutking', 'cut-look-out-everybody-bark': 'boss-postmaster', 'cut-nuts-incoming': 'big-nut', 'cut-everybody-bark': 'm-heist m-post m-nightmare',
  'cut-go-go-go': 'm-mouse m-tour tired ten-seconds thin-ice chef-snack', 'cut-cats-on-the-prowl': 'm-conga m-tower', 'cut-what-a-fetch': 'm-fetch', 'cut-here-kitty-kitty': 'm-bubbles', 'cut-a-big-fat-cat': 'm-giant captain',
  'cut-let-the-fur-fly': 'm-party m-swap gold pack-attack', 'cut-oh-no': 'm-dark m-concert back last-spare surrounded', 'cut-paws-at-the-ready': 'm-moon back-up last-life',
  'cut-good-dog': 'stay-down captain-down golden', 'cut-what-a-good-dog': 'halfway all-clear', 'cut-fetch-a-bandage': 'dog-down', '': 'm-trojan run-today run-rush run-short run-carry run-solo lives-none lives-nine t-puppy t-show t-pumped t-noses t-little t-thick t-bombs t-zoomies t-dare t-demo boss-angry boss-nearly slipped-off rush-clear run-clear day-best best-ever dog-level',
})) for (const k of L.split(' ')) CALL_NEAR[k] = clip;
const callClip = k => (CALL_REC.has('call-' + k) ? 'call-' + k : CALL_NEAR[k] || null);
const callAt = new Map(), callLog = [];
// rank: what it may talk over (see voxRank). gap: seconds before the same call can come round again
function callOut(k, rank = 2, gap = 25) { const n = performance.now(); if (!own(CALL_NEAR, k) || n < (callAt.get(k) ?? -1e9) + gap * 1000) return; callAt.set(k, n); callLog.push(k); if (callLog.length > 40) callLog.shift(); const f = callClip(k); if (!f) return; if (!f.startsWith('call-')) { if (rank < 4 && n < (callAt.get(f) ?? -1e9) + 20000) return; callAt.set(f, n); } voxPlay(f, rank); }      // the stand-in lines cover several calls each, so they're kept further apart
{ const b = voxWarm; voxWarm = function () { b(); if (!settings.announcer) return; const W = mode === 'waves', L = Object.keys(CALL_NEAR).filter(k => (/^(boss-|m-|back|stay|half|tired|captain|gold$|dog-down|last|all-clear|pack)/.test(k) ? W : !W) && (!k.startsWith('boss-') || k === 'boss-angry' || k === 'boss-nearly') && !/^(t|run|lives|day|best|dog-level|rush|slipped)-?/.test(k)).map(callClip); voxQ.push(...[...new Set(L)].filter(k => k && !vox.files.has(k) && !voxQ.includes(k))); voxStep(); voxStep(); }; }
{ const b = startMatch; startMatch = function (...a) { callAt.clear(); return b.apply(this, a); }; }

// ---------- arena hazards. What's written on the banner -> the call ----------
const CALL_FOR = [[/Lawnmower/, 'mower-in'], [/Car coming/, 'car'], [/Big wave/, 'big-wave'], [/PIGEONS/, 'pigeons-in'], [/Judge on the move/, 'judge'], [/Mind the needles|Watch the edge/, 'needles'], [/Sprinklers/, 'sprinklers'], [/AVALANCHE/, 'avalanche'], [/crane magnet/, 'magnet'], [/Helicopter/, 'helicopter'], [/Thin ice/, 'thin-ice'], [/BIG nut/, 'big-nut'], [/Order up/, 'chef-snack'], [/has a GOLDEN/, 'golden']];
const callFor = t => { const m = CALL_FOR.find(q => q[0].test(String(t))); if (m) callOut(m[1], 2, 50); };
{ const b = announce; announce = function (t, speak = true) { b(t, speak); if (!speak) callFor(t); }; }
{ const b = clientEvent; clientEvent = function (e) { const r = b(e); if (Array.isArray(e) && e[0] === 'an' && !e[2]) callFor(e[1]); return r; }; }
{ let t = 0, was = 0, ring = false; onFrame(function () {
  if (state !== 'playing' || practice) { was = 0; ring = false; return; } if (++t % 15) return; const M = MODES[mode]; if (!M) return;
  if (M.timed) { const left = DM_TIME - roundTime; if (was > 600 && left <= 600 && left > 240) callOut('ten-seconds', 4, 20); was = left; }
  if (M.zone) { const z = zoneAt(roundTime); if (z.last && !ring) callOut('surrounded', 3, 20); ring = !!z.last; }
}); }

// ---------- Cat Waves ----------
const callBoss = (id, end) => callOut(end && cw.wave === 8 && cw.m === 8 && id !== 'whiskers' ? 'back' : 'boss-' + id, 4, 6);
const callAfter = (k, f) => { const b = CWE[k]; CWE[k] = function (...a) { const r = b.apply(this, a); if (inAir()) f(...a); return r; }; };
callAfter('start', (w, mid, m = w, rough = 0) => { if (settings.announcer) for (const id of [BOSS_KEYS[mid], (WAVES[m] || WAVES[w] || {}).end]) { const f = id && callClip('boss-' + id); if (f) voxFile(f); } if (rough) setTimeout(() => { if (inAir()) callOut('gold', 2, 20); }, 4200); });
callAfter('twist', a => { const k = Object.keys(MOMENTS).find(q => MOMENTS[q].name === String(a)); if (k) callOut('m-' + k, 2, 30); });
callAfter('bossDown', (x, z, end) => { if (end === 2) callOut('stay-down', 3, 5); else if (!end) callOut('halfway', 3, 10); });
callAfter('tired', () => callOut('tired', 2, 30)); callAfter('capIn', () => callOut('captain', 3, 20)); callAfter('capDown', () => callOut('captain-down', 2, 20));
callAfter('down', () => callOut('dog-down', 2, 45)); callAfter('lastLife', () => callOut('last-life', 4, 20)); callAfter('fuse', () => callOut('pack-attack', 1, 40));
{ const b = showCenter; showCenter = function (big, sub, frames) { b(big, sub, frames); if (inAir() && /^Back on your paws/.test(String(sub))) callOut(/last spare/.test(sub) ? 'last-spare' : 'back-up', 4, 5); }; }
{ const b = voxEnd; voxEnd = function (t) { if (/All nine waves cleared/.test(String(t))) callOut('all-clear', 5, 5); else b(t); }; }
// ---------- what sort of run it is, how it went, and how your dog did ----------
// these wait for a gap instead of talking over anything. Given up on after a while, or once ok() says it's too late
const TWIST_CALL = ['puppy', 'show', 'pumped', 'noses', 'little', 'thick', 'bombs', 'zoomies', 'dare', 'demo'];
function callSoon(L, wait, ok) { if (!settings.announcer) return; L = L.filter(k => callClip(k)); L.forEach(k => voxFile(callClip(k))); let tries = 0; const go = () => { if (!L.length || !ok() || ++tries > 60) return; if (paused || vox.now && audioCtx.currentTime < vox.until + 0.35) return void setTimeout(go, 300); callOut(L.shift(), 2, 5); setTimeout(go, 900); }; setTimeout(go, wait); }
const runCalls = () => {
  const S = cw.set, day = cw.day, L = [], tw = day ? day.tw : S && /^t\d+$/.test(S.twist) ? +S.twist.slice(1) : -1, first = day ? DAY_AT : cw.base | 0;
  if (cw.wave > first) return cw.phase === 'intro' ? ['run-carry'] : []; if (day) L.push('run-today'); else if (cwType() !== 'full') L.push(cwType() === 'rush' ? 'run-rush' : 'run-short'); else if (players.length === 1) L.push('run-solo');
  if (TWIST_CALL[tw]) L.push('t-' + TWIST_CALL[tw]); if (cwLifeSet() === 'nine') L.push('lives-nine'); else if (cwLifeSet() === 'none') L.push('lives-none'); return L; };
let runSaid = false; callAfter('start', () => { if (runSaid) return; runSaid = true; setTimeout(() => { if (inAir() && !cwOnRoad()) { if (settings.announcer) voxFile(callClip(cw.day || cwType() === 'short' ? 'run-clear' : cwType() === 'rush' ? 'rush-clear' : 'all-clear')); } if (inAir() && !cwOnRoad()) callSoon(runCalls(), 0, () => inAir() && cw.phase !== 'end'); }, 1500); });
callAfter('slip', () => callOut('slipped-off', 3, 10));
const was = { best: 0, day: 0, lv: 0, dog: '' }, bossSeen = { q: null, ph: 0, low: false }; let wasT = 0;
onFrame(function () {
  if (!inAir()) runSaid = false; const q = cwBoss; if (inAir() && q && !q.gone) { if (q !== bossSeen.q) { bossSeen.q = q; bossSeen.ph = q.ph | 0; bossSeen.low = false; } if ((q.ph | 0) > bossSeen.ph) { bossSeen.ph = q.ph | 0; if (q.k !== 'whiskers') callOut('boss-angry', 2, 40); } if (!bossSeen.low && q.end && q.k !== 'whiskers' && q.max && q.hp / q.max < 0.16) { bossSeen.low = true; callOut('boss-nearly', 2, 40); } }
  if (state === 'matchEnd' || ++wasT % 20) return; was.best = cats.best; was.day = dayBest(); was.dog = myBreed; was.lv = dogLv(dogXp(myBreed));      // how things stood before the match was added up
});
{ const b = voxEnd; voxEnd = function (t) {
  const s = String(t); if (/Boss rush finished/.test(s)) callOut('rush-clear', 5, 5); else if (/(Short|Today’s) run finished/.test(s)) callOut('run-clear', 5, 5); else b(t); const from = { ...was };
  setTimeout(() => { if (state !== 'matchEnd') return; const L = []; if (from.best > 0 && cats.best > from.best) L.push('best-ever'); else if (dayBest() > from.day) L.push('day-best'); if (from.dog === myBreed && dogLv(dogXp(myBreed)) > from.lv) L.push('dog-level'); callSoon(L, 1600, () => state === 'matchEnd'); }, 900); }; }
Object.assign(window.__dbgX = window.__dbgX || {}, { callOut, callLog, CALL_NEAR, CALL_REC, callClip });
