// =====================================================================
// CAT WAVES 8b. THE RUN AS A WHOLE: which way next, picking up where you left off, and learning it a bit at a time
// =====================================================================
// ---------- the way there: which map each wave is on. The show is always last ----------
const routeTo = w => Array.from({ length: clamp(w, 0, 8) + 1 }, (_, i) => i), mapsLeft = () => [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !(cw.route || []).includes(i));
// two maps to choose from: the easiest one left, or a harder one with something in it for you
function makeFork() {
  cw.fork = null; const next = cw.wave + 1; if (cwOnRoad() || next > 8) return; const L = mapsLeft(); players.forEach(p => { const c = dogOf(p); c.rv = -1; }); if (next === 8 || L.length < 2) return; cw.fork = [L[0], L[1 + ri(Math.min(3, L.length - 1))]]; const solo = players.every(p => p.isBot); if (solo) players.forEach(p => { dogOf(p).rv = ri(2); }); tell('fork', cw.fork[0], cw.fork[1]);
}
const forkOpen = c => !!cw.fork && !(c.rv >= 0);
function takeFork() {
  const next = cw.wave + 1, L = mapsLeft(); if (!cw.route) cw.route = routeTo(cw.wave); let hard = 0, m = next >= 8 ? 8 : L[0] ?? next; if (cw.fork && !cwOnRoad()) { const v = [0, 0]; players.forEach(p => { const q = dogOf(p).rv; if (q === 0 || q === 1) v[q]++; }); hard = v[0] === v[1] ? (v[0] ? ri(2) : 0) : v[1] > v[0] ? 1 : 0; m = cw.fork[hard]; if (!hard) cw.lives = Math.min(6, cw.lives + 1); } cw.route[next] = m; cw.route.length = next + 1; cw.rough = hard; cw.fork = null;
}
CWE.fork = (a, b) => { cw.fork = [clamp(a | 0, 0, 8), clamp(b | 0, 0, 8)]; cwOwn.rv = -1; players.forEach(p => { if (!p.isBot || netRole === 'client') dogOf(p).rv = -1; }); };
// golden weapons, for one wave only
function lendGold() { for (const p of players) { const c = dogOf(p); c.loan = { i: c.cur, w: c.w[c.cur], lv: c.lv[c.cur] }; c.lv[c.cur] = CW_GOLD; } }
function endLoan(c) { const L = c.loan; c.loan = null; if (!L || L.lv >= CW_GOLD || c.w[L.i] !== L.w || c.lv[L.i] < CW_GOLD) return; c.lv[L.i] = Math.min(CW_LV, L.lv + 1); }

// ---------- saved after every wave ----------
const RUN_BITS = ['cur', 'max', 'bag', 'bombs', 'gx', 'kills', 'score', 'saves', 'used', 'hits', 'dmg'];
function saveRun() {
  if (!airHost() || cwOnRoad() || practice || cw.wave < 1 || (cw.wave <= cw.from && !cw.resumed)) return; store('catrun', { v: 1, w: cw.wave, route: cw.route.slice(0, cw.wave + 1), rough: cw.rough | 0, score: Math.round(cw.score), lives: cw.lives, fuses: cw.fuses | 0, dogs: players.map(p => { const c = dogOf(p), o = { g: [...c.w], lv: [...c.lv], xp: [...c.xp], perks: { ...c.perks } }; for (const k of RUN_BITS) o[k] = Math.round(c[k] || 0); return o; }) }); drawRun();
}
const dropRun = () => { store('catrun', {}); drawRun(); };
// a saved run is somebody's file, so everything in it is checked before it's used
function savedRun() {
  const r = load('catrun', {}); if (!r || r.v !== 1) return null; const n = (v, a, b, d = a) => (Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d), w = n(r.w, 1, 8), route = []; for (let i = 0; i <= w; i++) { const m = Array.isArray(r.route) ? n(r.route[i], 0, 8, -1) : -1; if (m < 0 || route.includes(m) || (m === 8) !== (i === 8)) return null; route.push(m); } if (!Array.isArray(r.dogs) || !r.dogs.length) return null;
  const dogs = r.dogs.slice(0, 8).map(d => { d = d && typeof d === 'object' ? d : {}; const g = Array.isArray(d.g) ? d.g : [], lv = Array.isArray(d.lv) ? d.lv : [], xp = Array.isArray(d.xp) ? d.xp : [], o = { w: [own(CWW, g[0]) ? g[0] : 'blaster', own(CWW, g[1]) ? g[1] : null], lv: [n(lv[0], 1, CW_GOLD), n(lv[1], 0, CW_GOLD)], xp: [n(xp[0], 0, 9), n(xp[1], 0, 9)], perks: {} }; for (const k of PERK_KEYS) { const q = n(d.perks && d.perks[k], 0, PERK_MAX); if (q) o.perks[k] = q; } if (o.w[1] && !o.lv[1]) o.lv[1] = 1; for (const k of RUN_BITS) o[k] = n(d[k], 0, k === 'cur' ? 1 : k === 'max' ? 400 : k === 'bag' || k === 'bombs' ? 9 : 1e9); o.max = Math.max(100, o.max); o.bag = Math.max(3, o.bag); if (!o.w[1]) o.cur = 0; return o; });
  return { wave: w, route, rough: r.rough ? 1 : 0, score: n(r.score, 0, 1e9), lives: n(r.lives, 1, 6), fuses: n(r.fuses, 0, 9999), dogs };
}

// ---------- the button on the menu ----------
const runBtn = mkEl('button', 'msBtn hidden'); runBtn.id = 'cwRunBtn'; $('cwBtn').after(runBtn); let runHas = null;
function drawRun() { runHas = savedRun(); if (runHas) runBtn.innerHTML = `<b>Carry on your run</b><small>Wave ${runHas.wave + 1}, ${esc(mapName(WAVES[runHas.route[runHas.wave]].map))} · ${runHas.score.toLocaleString('en-GB')} points</small>`; }
runBtn.addEventListener('click', e => { e.currentTarget.blur(); if (!savedRun()) return drawRun(); cw.goOn = performance.now(); $('startBtn').click(); }); drawRun(); onFrame(() => { const on = mode === 'waves' && state === 'menu' && !!runHas && netRole !== 'client'; if (runBtn.classList.contains('hidden') === on) runBtn.classList.toggle('hidden', !on); });

// ---------- learning it: one new thing a wave, the first time through ----------
//   lk 2: just shooting. 1: power shots too. 0: everything
const teaching = () => !cats.learnt && !cwOnRoad(), lockFor = w => (teaching() ? Math.max(0, 2 - w) : 0);
const cwLesson = mkEl('div', ''); cwLesson.id = 'cwLesson'; cwHud.appendChild(cwLesson); let lesson = { w: -1, t: 0, done: false };
onFrame(function (dt) {
  if (!inAir()) { if (cwLesson._h) setH(cwLesson, ''); return; } const me = localDog(), c = me && dogOf(me); if (lesson.w !== cw.wave || lesson.run !== cw.from) lesson = { w: cw.wave, run: cw.from, t: 0, done: false, was: c && c.pow, f: cw.fuses | 0 }; let h = ''; const teach = cw.lk > 0 || (cw.wave === 2 && !cats.learnt && !cwOnRoad() && cw.from < 2);
  if (teach && c && !lesson.done && cwUp(c) && cw.phase !== 'intro' && !cwBusy()) {
    const K = KEYMAP[netRole === 'client' ? 0 : ctlIdx(me)] || KEYMAP[0], gp = padFor(me), PS = gp ? PAD_STYLES[padStyle(gp)] : null, k = PS ? `<kbd>${esc(PS.bite)}</kbd>` : touchMode ? '🦷' : `<kbd>${esc(nice(K.bite))}</kbd> or right click`; lesson.t += dt;
    if (cw.lk === 2) { if (c.fire) lesson.n = (lesson.n || 0) + dt; h = `${touchMode ? 'Hold your right thumb down' : PS ? 'Push the right stick' : 'Hold the left mouse button'} to shoot. Things with red rings explode`; if ((lesson.n > 90 && lesson.t > 420) || lesson.t > 900) lesson.done = true; }
    else if (cw.lk === 1) { if (lesson.was >= 60 && c.pow < lesson.was - 40) lesson.done = true; lesson.was = c.pow; h = c.pow >= 100 ? `Your bar’s full. Press ${k} for a power shot` : 'New: power shots. Hitting cats fills the bar on the left'; if (c.pow < 100 && lesson.t > 420) h = ''; }
    else { h = (cw.fuses | 0) > lesson.f ? '' : c.pow >= 100 || cw.ch ? `Press ${k}. Then everybody else adds theirs` : 'New: pack attacks. Power shots used together turn into something much bigger'; if ((cw.fuses | 0) > lesson.f) lesson.done = true; if (c.pow < 100 && !cw.ch && lesson.t > 420) h = ''; if (cw.ch && cw.ch.s) h = ''; }
  } setH(cwLesson, h ? `<span>${h}</span>` : '');
});
{ const b = CWE.cleared; CWE.cleared = (w, ...a) => { b(w, ...a); if (cw.wave >= 2 && !cats.learnt) { cats.learnt = 1; saveCats(); cats.mark(); } }; }
{ const L = mkEl('label', 'sLine', '<span class="sName"><b>Teach me as I go</b><i>One new thing each wave for the first three. Switches itself off when you’ve seen it all.</i></span><span class="sCtl"></span>'), s = mkEl('input', 'sw'); s.type = 'checkbox'; s.id = 'cwTeach'; L.htmlFor = 'cwTeach'; L.lastChild.appendChild(s); $('cwAuto').closest('label').after(L); s.addEventListener('change', () => { cats.learnt = s.checked ? 0 : 1; saveCats(); }); const m = cats.mark; Object.defineProperty(cats, 'mark', { enumerable: false, configurable: true, writable: true, value: () => { m(); s.checked = !cats.learnt; } }); cats.mark(); }

// ---------- choosing the way, after choosing an upgrade ----------
function chooseFork(i, p = localDog()) { if (!cw.fork || !p || !inAir() || cw.phase !== 'pick') return; const c = dogOf(p); if (c.rv >= 0 || (i !== 0 && i !== 1)) return; c.rv = i; if (netRole === 'client') cwOwn.rv = i; fxLocal('power'); }
function drawFork(el, who, row) {
  row.textContent = ''; row.classList.add('two'); const c = dogOf(who); cw.fork.forEach((m, i) => { const W = WAVES[m], b = mkEl('button', 'way' + (i ? ' hard' : ''), `<div class="wayPic" style="background-image:url(${MAP_PIC[W.map]})"></div><kbd>${i + 1}</kbd><b>${esc(mapName(W.map))}</b><i>${i ? 'Tougher cats' : 'The easier way'}. At the end: ${esc(BOSSES[W.end].name)}</i><u>${i ? '🌟 Everyone’s weapon turns gold for the wave' : '🦴 One spare life'}</u>`); b.disabled = c.rv >= 0; b.addEventListener('click', () => chooseFork(i, who)); row.appendChild(b); });
}
{ const st = document.createElement('style'); st.textContent = `
  #cwLesson { position: absolute; left: 50%; top: 66px; transform: translateX(-50%); text-align: center; width: min(620px, 74vw); } body:has(#cwTw.on) #cwLesson { visibility: hidden; } #cwLesson span { display: inline-block; padding: 9px 20px; border-radius: 12px; background: rgba(12,9,32,.86); border: 2px solid var(--cyan); font-weight: 700; font-size: 1rem; line-height: 1.35; animation: cwPopIn .25s ease-out; } @keyframes cwPopIn { from { transform: translateY(10px); opacity: 0; } } body.touch #cwLesson { top: 112px; } @media (max-height: 520px), (max-width: 760px) { #cwLesson span { font-size: .82rem; padding: 6px 12px; } }
  .cwCards.two { grid-template-columns: repeat(2, 1fr) !important; } .cwCards .way { padding-top: 0 !important; overflow: hidden; } .cwCards .way .wayPic { display: block; align-self: stretch; height: clamp(74px, 19vh, 150px); margin: 0 -40px 10px; background-size: cover; background-position: center; } .cwCards .way u { text-decoration: none; letter-spacing: 0; font-weight: 800; color: #9ff0b0; } .cwCards .way.hard u { color: #ffd54f; } .cwCards .way kbd { z-index: 1; } @media (max-width: 760px) { .cwCards .way { display: flex !important; text-align: center !important; padding: 0 8px 10px !important; gap: 0 !important; } .cwCards .way .wayPic { height: 84px; } .cwCards .way i { font-size: .74rem; } .cwCards .way u { font-size: .78rem; } }
  #cwCard em.rough { display: inline-block; font-style: normal; font-size: .85rem; font-weight: 800; color: #2a1a00; background: var(--gold); border-radius: 99px; padding: 3px 14px; margin-top: 8px; width: auto; height: auto; }
`; document.head.appendChild(st); }
