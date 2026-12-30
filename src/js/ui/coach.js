// =====================================================================
// 92. LEARNING THE GAME ONE THING AT A TIME, in every mode
//     Each browser remembers what its player has been shown. A button you haven't met yet isn't on the screen, though it still works if you press it.
//     The next thing comes along once you've used the last one, or had long enough to. Anybody who's played before sees none of this.
// =====================================================================
const learnt = (() => { const o = load('learn', null), old = (lifetime.matches | 0) > 0 || cats.learnt; if (o && typeof o === 'object' && Array.isArray(o.k)) return { k: o.k.filter(q => typeof q === 'string').slice(0, 40), all: o.all ? 1 : 0 }; return { k: [], all: old ? 1 : 0 }; })();
const saveLearnt = () => store('learn', { k: learnt.k, all: learnt.all }), knows = k => !!learnt.all || !!practice || learnt.k.includes(k);
function learn(k) { if (learnt.k.includes(k)) return; learnt.k.push(k); saveLearnt(); }
const keyFor = (m, code, pad, touch) => { const gp = padFor(m); return touchMode ? touch : `<kbd>${esc(gp ? PAD_STYLES[padStyle(gp)][pad] : nice(code))}</kbd>`; }, coachKeys = m => KEYMAP[netRole === 'client' ? 0 : ctlIdx(m)] || KEYMAP[0];
// ok: can it be taught yet. say: the words, or '' while there's nothing to do about it. did: have they done it. wait: it can take as long as it likes without holding the others up
const AIM = m => (touchMode ? 'Hold your right thumb down' : padFor(m) ? 'Push the right stick' : 'Hold the left mouse button');
const COACH = {
  waves: [
    { k: 'shoot', say: m => `${AIM(m)} to shoot. Things with red rings explode`, did: (m, c, L) => (L.n += c.fire ? L.dt : 0) > 90 && L.t > 300 },
    { k: 'dash', say: (m, c, K) => `New: dash. ${keyFor(m, K.dash, 'dash', '💨')} leaps out of the way, and nothing can hit you while you’re in the air`, did: (m, c) => c.roll > 0 },
    { k: 'bomb', ok: (m, c) => c.bombs > 0 && eshots.length > 3, say: (m, c, K) => `New: bark bombs. ${keyFor(m, K.bomb, 'bomb', '💣')} clears every cat shot at once. You’ve got ${c.bombs}`, did: (m, c, L) => { const d = c.bombs < L.was; L.was = c.bombs; return d; } },
    { k: 'power', ok: () => cw.lk < 2, wait: 1, say: (m, c, K, L) => (c.pow >= 100 ? `Your bar’s full. Press ${keyFor(m, K.bite, 'bite', '🦷')}${touchMode || padFor(m) ? '' : ' or right click'} for a power shot` : L.t < 420 ? 'New: power shots. Hitting cats fills the bar on the left' : ''), did: (m, c, L) => { const d = L.was >= 60 && c.pow < L.was - 40; L.was = c.pow; return d; } },
    { k: 'special', ok: (m, c) => cw.lk < 2 && c.sp <= 0 && foes.length > 2, say: (m, c, K) => `New: your dog’s special, ${SPECIALS[spIdx(m)].name}. Press ${keyFor(m, K.special || 'KeyF', 'special', '⭐')}. It comes back after a while`, did: (m, c, L) => { const d = c.sp > L.was + 60; L.was = c.sp; return d; } },
    { k: 'reload', ok: (m, c) => !!c.w[1], say: (m, c, K) => `Now you’ve got two weapons. ${keyFor(m, K.reload, 'reload', '🔄')} swaps between them`, did: (m, c, L) => { if (L.was === 0) L.was = c.cur + 1; const d = L.was !== c.cur + 1; return d; } },
    { k: 'pack', ok: () => cw.lk === 0, wait: 1, say: (m, c, K, L) => (cw.ch && cw.ch.s ? '' : c.pow >= 100 ? `Press ${keyFor(m, K.bite, 'bite', '🦷')}. Then everybody else adds theirs` : L.t < 420 ? 'New: pack attacks. Power shots used together turn into something much bigger' : ''), did: (m, c, L) => { if (!L.f) L.f = (cw.fuses | 0) + 1; return (cw.fuses | 0) >= L.f; } },
    { k: 'line', ok: () => cw.lk === 0 && players.length > 1, say: () => 'New: line up. Stand in a row with a friend, both shooting the same way, and it all comes out as one enormous shot', did: (m, c) => c.lk > 0 },
  ],
  arena: [
    { k: 'shoot', say: m => `${AIM(m)} to bark at them`, did: (m, i, L) => (L.n += i.shoot ? L.dt : 0) > 50 && L.t > 200 },
    { k: 'dash', say: (m, i, K) => `New: dash. ${keyFor(m, K.dash, 'dash', '💨')} gets you out of trouble`, did: (m, i) => !!i.dash },
    { k: 'pickup', say: () => 'New: pickups. Walk over anything glowing for a better weapon', did: m => m.weapon !== 'blaster' },
    { k: 'bomb', ok: m => m.bombs > 0, say: (m, i, K) => `New: throwing. Hold ${keyFor(m, K.bomb, 'bomb', '💣')} to aim, let go to throw`, did: (m, i) => !!i.bomb },
    { k: 'special', ok: m => !(m.specCd > 0), say: (m, i, K) => `New: your dog’s special, ${SPECIALS[spIdx(m)].name}. Press ${keyFor(m, K.special || 'KeyF', 'special', '⭐')}`, did: (m, i) => !!i.special },
    { k: 'bite', say: (m, i, K) => `New: biting. Get right up close and press ${keyFor(m, K.bite, 'bite', '🦷')}. It hurts`, did: (m, i) => !!i.bite },
  ],
};
const COACH_ALL = [...new Set([...COACH.waves, ...COACH.arena].map(q => q.k))];
let coachIn = {}, coachOn = [], coachGap = 0;
{ const b = humanInput; humanInput = function (p, dt, pads) { const o = b(p, dt, pads); if (p === localDog()) coachIn = o || {}; return o; }; }
const coachEl = mkEl('div', ''); coachEl.id = 'coach'; $('hud').appendChild(coachEl);
onFrame(function (dt) {
  const m = localDog(), air = inAir(), play = !learnt.all && !practice && m && (air ? !cwBusy() && !cwOnRoad() && cwUp(dogOf(m)) : state === 'playing' && m.alive && !m.isBot); let h = '';
  if (!learnt.all && practice && practice.step >= TUT.length) { learnt.all = 1; saveLearnt(); }
  if (!air && state !== 'playing' && coachOn.length) { coachOn = []; coachGap = 0; }
  if (play) {
    const A = air ? COACH.waves : COACH.arena, c = air ? dogOf(m) : coachIn, K = coachKeys(m); coachOn = coachOn.filter(L => A.includes(L.d)); coachGap -= dt;
    for (const L of coachOn) { L.t += dt; L.dt = dt; if (L.d.did(m, c, L) || (!L.d.wait && L.t > 1000)) { L.end = 1; learn(L.d.k); coachGap = Math.max(coachGap, 260); } } coachOn = coachOn.filter(L => !L.end);
    if (coachGap <= 0 && !coachOn.some(L => !L.d.wait || L.t < 420)) { const d = A.find(q => !learnt.k.includes(q.k) && !coachOn.some(L => L.d === q) && (!q.ok || q.ok(m, c))); if (d) { coachOn.push({ d, t: 0, n: 0, dt, was: d.k === 'bomb' ? c.bombs : d.k === 'reload' ? 0 : d.k === 'special' ? (c.sp || 0) : d.k === 'power' ? c.pow : 0 }); wplay('uiPick', 0.5, 1.2, 0); } }
    for (const L of coachOn) if (!h) h = L.d.say(m, c, K, L);
    if (COACH_ALL.every(q => learnt.k.includes(q))) { learnt.all = 1; saveLearnt(); }
  }
  setH(coachEl, h ? `<span>${h}</span>` : ''); const B = document.body.classList, seen = k => knows(k) || coachOn.some(L => L.d.k === k); for (const k of ['dash', 'bomb', 'special', 'bite', 'reload']) { const q = k === 'bite' && air ? 'power' : k, off = state !== 'menu' && !seen(q); if (B.contains('no-' + k) !== off) B.toggle('no-' + k, off); } { const now = coachOn.length ? coachOn[coachOn.length - 1].d.k : ''; if (coachEl.dataset.k !== now) { coachEl.dataset.k = now; B.forEach(c => c.startsWith('new-') && B.remove(c)); if (now) B.add('new-' + now); } } { const off = air && !seen('pack'); if (B.contains('no-pack') !== off) B.toggle('no-pack', off); }
});
// the switch under Choose a wave brings the lessons back everywhere
$('cwTeach').addEventListener('change', e => { learnt.all = e.target.checked ? 0 : 1; learnt.k = []; coachOn = []; saveLearnt(); });
{ const st = document.createElement('style'); st.textContent = `
  #coach { position: absolute; left: 50%; bottom: 62px; transform: translateX(-50%); text-align: center; width: min(640px, 76vw); pointer-events: none; z-index: 3; } body:has(#cwTw.on) #coach, body:has(#intro:not(.hidden)) #coach { visibility: hidden; } #coach span { display: inline-block; padding: 9px 20px; border-radius: 12px; background: rgba(12,9,32,.88); border: 2px solid var(--cyan); color: #fff; font-weight: 700; font-size: 1rem; line-height: 1.4; animation: cwPopIn .25s ease-out; } @media (max-width: 1250px) { body:not(.touch):not(.inAir) #coach { bottom: 104px; } } body.touch:not(.inAir) #coach { bottom: auto; top: 128px; } @media (max-height: 520px), (max-width: 760px) { #coach span { font-size: .82rem; padding: 6px 12px; } }
  .no-dash #cwMe [data-k=dash], .no-bomb #cwMe [data-k=bomb], .no-special #cwMe [data-k=special], .no-reload #cwMe [data-k=swap], .no-bite.inAir #cwMe .pow, .no-pack #cwMe .pk, .no-dash #me [data-k=dash], .no-bomb #me [data-k=bomb], .no-special #me [data-k=special] { display: none !important; }
  .no-dash #tbtns [data-act=dash], .no-bomb #tbtns [data-act=bomb], .no-special #tbtns [data-act=special], .no-bite #tbtns [data-act=bite], .no-reload.inAir #tbtns [data-act=reload] { visibility: hidden; }
  .new-dash #cwMe [data-k=dash], .new-bomb #cwMe [data-k=bomb], .new-special #cwMe [data-k=special], .new-reload #cwMe [data-k=swap], .new-power #cwMe .pow, .new-pack #cwMe .pk, .new-dash #me [data-k=dash], .new-bomb #me [data-k=bomb], .new-special #me [data-k=special], .new-dash #tbtns [data-act=dash], .new-bomb #tbtns [data-act=bomb], .new-special #tbtns [data-act=special], .new-bite #tbtns [data-act=bite], .new-power #tbtns [data-act=bite], .new-reload #tbtns [data-act=reload] { box-shadow: 0 0 0 3px var(--cyan) !important; }
  .cwMore { margin-top: 10px; } .cwMore summary { cursor: pointer; font-weight: 800; padding: 6px 0; } .cwMore summary:focus-visible { outline: 2px solid var(--gold); }
`; document.head.appendChild(st); }
