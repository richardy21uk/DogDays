// =====================================================================
// 93. REASONS TO COME BACK: levels for each dog, and Today's run
// =====================================================================
// ---------- a level for every dog, from the matches you play as it. Nothing here makes a dog stronger, only better dressed ----------
const DOG_TOP = 20, dogXpFor = lv => 90 * (lv - 1) * (lv - 1), dogLv = x => clamp(Math.floor(Math.sqrt((Number.isFinite(+x) ? Math.max(0, +x) : 0) / 90)) + 1, 1, DOG_TOP);
if (!lifetime.dogXp || typeof lifetime.dogXp !== 'object' || Array.isArray(lifetime.dogXp)) {      // the matches you've already played count
  lifetime.dogXp = {}; for (const [n, c] of Object.entries(lifetime.breeds || {})) { const i = DOGS.findIndex(d => d.nick === n || d.name === n); if (i >= 0) lifetime.dogXp[i] = clamp(+c || 0, 0, 400) * 60; }
}
const dogXp = i => Math.max(0, +lifetime.dogXp[i] || 0);
function countDogs() { const L = DOGS.map((_, i) => dogLv(dogXp(i))); lifetime.dogTop = Math.max(...L); lifetime.dogs5 = L.filter(v => v >= 5).length; } countDogs();
const DOG_GIFTS = [...COS.band, ...COS.hat].filter(i => i.need && (i.need[0] === 'dogTop' || i.need[0] === 'dogs5'));
{ const b = awardXP; awardXP = function (kills, won) {
  const r = b(kills, won), me = localDog(); if (!me) return r; const i = bIdx(me), was = dogLv(dogXp(i)), had = DOG_GIFTS.filter(cosUnlocked), gain = 30 + Math.min(200, kills) * 12 + (won ? 120 : 0) + (mode === 'waves' ? Math.min(9, cw.wave + 1) * 40 : 0); lifetime.dogXp[i] = Math.min(1e7, dogXp(i) + gain); countDogs(); store('stats', lifetime);
  const now = dogLv(dogXp(i)), el = $('unlocks'); if (el) { const x = document.createElement('div'); x.className = 'xpGain'; const got = DOG_GIFTS.filter(q => cosUnlocked(q) && !had.includes(q)).map(q => q.name); x.textContent = now > was ? `🐾 ${DOGS[i].nick} is now level ${now}!${got.length ? ` New in the Wardrobe: ${got.join(', ')}` : ''}` : now < DOG_TOP ? `🐾 ${DOGS[i].nick}: level ${now}, ${(dogXpFor(now + 1) - dogXp(i)).toLocaleString('en-GB')} XP to the next` : `🐾 ${DOGS[i].nick}: top level`; el.prepend(x); } renderBreedPickers(); return r; }; }
{ const b = renderBreedPickers; renderBreedPickers = function () {
  b(); for (const id of ['breedRow', 'joinBreeds']) { const row = $(id); if (!row) continue; row.querySelectorAll('.breedBtn').forEach((e, i) => { const l = dogLv(dogXp(i)); if (l > 1) e.appendChild(mkEl('em', 'dogLv', String(l))).setAttribute('aria-label', `Level ${l}`); });
    const x = dogXp(myBreed), l = dogLv(x), a = dogXpFor(l), z = dogXpFor(l + 1), next = DOG_GIFTS.find(q => !cosUnlocked(q)), top = l >= DOG_TOP; const d = mkEl('div', 'dogBar', `<span>${esc(DOGS[myBreed].nick)}, level ${l}</span><i><u style="width:${top ? 100 : Math.round((x - a) / (z - a) * 100)}%"></u></i>`); d.title = next ? `Next gift: ${next.name}. To get it, ${needText(next.need)}` : 'Every dog gift unlocked'; row.appendChild(d); } }; renderBreedPickers(); }

// ---------- Today's run: three waves of Cat Waves with the same maps, weapons and twist for everybody, everywhere, until midnight ----------
//   A twist is only ever a starting kit, made of the upgrades the mode already has. perks go up to three
const DAY_TWISTS = [
  ['Puppy day', 'Everybody starts every wave with two puppies', { pal: 1, pack: 1 }], ['Show-offs', 'Specials come back in a fraction of the time', { show: 3 }], ['Pumped up', 'Power bars fill nearly twice as fast', { juice: 3 }], ['Sharp noses', 'A third of your shots hit for double', { crit: 3 }],
  ['Little dogs, big barks', 'Half as much damage again, but only 70 health', { big: 3 }, { max: 70 }], ['Thick skinned', '200 health each, but only one spare life', { fur: 0 }, { max: 200, lives: 1 }], ['Bomb squad', 'Carry six bark bombs', { bag: 3, wreck: 2 }, { bombs: 6 }], ['Zoomies', 'Everybody runs a third faster', { zoom: 3 }], ['Daredevils', 'Close calls fill your bar and heal you', { dare: 3 }], ['Demolition day', 'Exploding scenery is far more dangerous to cats', { wreck: 3, magnet: 1 }],
];
const DAY_AT = 2, DAY_LEN = 3, dayOk = k => typeof k === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(k), dayNum = k => { const [y, m, d] = k.split('-').map(Number); return y * 1e4 + m * 100 + d; };
function dayPlan(k) { const r = mkRng(dayNum(k) % 99991 * 7 + 13); for (let i = 0; i < 5; i++) r(); const L = [0, 1, 2, 3, 4, 5, 6, 7], take = l => l.splice(Math.floor(r() * l.length), 1)[0], maps = [take(L), take(L), take(L)].sort((a, b) => a - b), G = CWW_KEYS.slice(1); return { k, maps, rest: L, guns: [take(G), take(G)], tw: Math.floor(r() * DAY_TWISTS.length) }; }
const dayNo = w => (cw.day ? w - DAY_AT + 1 : w + 1), dayLast = () => DAY_AT + DAY_LEN - 1;
let dayRun = (() => { const o = load('dayrun', {}), n = v => (Number.isFinite(+v) ? clamp(Math.floor(+v), 0, 9999999) : 0); return { d: dayOk(o && o.d) ? o.d : '', best: n(o && o.best), won: o && o.won ? 1 : 0, streak: Math.min(9999, n(o && o.streak)), last: dayOk(o && o.last) ? o.last : '' }; })();
const dayBest = () => (dayRun.d === todayKey() ? dayRun.best : 0), dayStreak = () => (dayRun.last === todayKey() || dayRun.last === yesterdayKey() ? dayRun.streak : 0);
function recordDay(score, won) {
  const k = cw.day.k, el = $('unlocks'), L = []; if (dayNum(k) < dayNum(todayKey()) - 1) return; if (dayRun.d !== k) { dayRun.d = k; dayRun.best = 0; dayRun.won = 0; } const s = clamp(Math.round(score), 0, 9999999), better = s > dayRun.best; if (better) dayRun.best = s;
  if (won && !dayRun.won) { dayRun.won = 1; dayRun.streak = dayRun.last && (dayRun.last === yesterdayKey() || dayRun.last === k) ? dayRun.streak + (dayRun.last === k ? 0 : 1) : 1; dayRun.last = k; lifetime.runs = (lifetime.runs | 0) + 1; lifetime.bones += 60; store('stats', lifetime); L.push(`📅 Today’s run finished. +60 bones. ${dayRun.streak} day${dayRun.streak === 1 ? '' : 's'} in a row`); }
  L.push(better ? `📅 Today’s run: ${s.toLocaleString('en-GB')}, your best today` : `📅 Today’s run: ${s.toLocaleString('en-GB')}. Your best today is ${dayRun.best.toLocaleString('en-GB')}`); store('dayrun', dayRun); if (el) for (const t of L) { const x = document.createElement('div'); x.className = 'xpGain'; x.textContent = t; el.prepend(x); } drawDay();
}
{ const b = recordLifetime; recordLifetime = function (k, d, won) { const day = mode === 'waves' && !practice && cw.day; const r = b(k, d, won); if (day) { recordDay(cw.score, cw.won); worldPush(); if (netRole === 'client' && groom) groom.presence({ pf: myCard() }); else shareBoard(); } return r; }; }
const dayRoute = () => [cw.day.rest[0], cw.day.rest[1], ...cw.day.maps];
// called while a run is being set up
function dayStart() {
  const D = cw.day, T = DAY_TWISTS[D.tw], kit = T[3] || {}; cw.route = dayRoute(); cw.rough = 0; cw.lives = kit.lives || 3;
  players.forEach(p => { const c = dogOf(p); c.w = [...D.guns]; c.lv = [3, 3]; c.xp = [0, 0]; c.cur = 0; c.bombs = kit.bombs || 3; c.perks = {}; for (const q in T[2]) if (T[2][q]) c.perks[q] = T[2][q]; if (c.perks.bag) c.bag = 3 + c.perks.bag; c.max = kit.max || 100; c.hp = c.max; });
}
{ const b = cwWave; cwWave = function (w) { b(w); if (cw.day && cw.on && DAY_TWISTS[cw.day.tw][2].pal) players.forEach(p => { dogOf(p).pup = 2; }); }; }
{ const b = goMenu; goMenu = function (...a) { cw.day = null; cw.dayGo = 0; return b.apply(this, a); }; }
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s && cw.day && (inAir() || state === 'matchEnd')) s.cwD = cw.day.k; return s; }; }
{ const b = applySnap; applySnap = function (s) { if (netRole === 'client' && s && Array.isArray(s.cwA)) { if (dayOk(s.cwD)) { if (!cw.day || cw.day.k !== s.cwD) cw.day = dayPlan(s.cwD); } else cw.day = null; } return b(s); }; }
// ---------- the button ----------
const dayBtn = mkEl('button', 'msBtn hidden'); dayBtn.id = 'cwDayBtn'; $('cwBtn').before(dayBtn); let dayDrawn = '';
const dayText = () => { const P = dayPlan(todayKey()), T = DAY_TWISTS[P.tw]; return { maps: P.maps.map(m => mapName(WAVES[m].map)).join(', '), guns: P.guns.map(g => CWW[g].name).join(' and '), tw: T[0], say: T[1] }; };
function drawDay() { dayDrawn = todayKey(); const D = dayText(), B = dayBest(), S = dayStreak(); dayBtn.innerHTML = `<b>Today’s run${dayRun.d === dayDrawn && dayRun.won ? ' ✅' : ''}</b><small>${esc(D.tw)}${B ? ` · best ${B.toLocaleString('en-GB')}` : ''}${S > 1 ? ` · ${S} days running` : ''}</small><small class="dayMore">${esc(D.say)}. ${esc(D.maps)}. ${esc(D.guns)}.</small>`; }
function startDay() { if (netRole === 'client' || state !== 'menu') return; const b = document.querySelector('[data-mode=waves]'); if (b && mode !== 'waves') b.click(); cw.goOn = 0; cw.dayGo = performance.now(); $('startBtn').click(); }
dayBtn.addEventListener('click', e => { e.currentTarget.blur(); startDay(); }); drawDay();
onFrame(() => { const on = mode === 'waves' && state === 'menu' && netRole !== 'client'; if (dayBtn.classList.contains('hidden') === on) { dayBtn.classList.toggle('hidden', !on); if (on) drawDay(); } if (on && dayDrawn !== todayKey()) drawDay(); });
{ const b = renderDaily; renderDaily = function () { b(); const el = $('dailyList'); if (!el) return; const D = dayText(), q = mkEl('button', 'msBtn dayRow', `<b>Today’s run${dayRun.d === todayKey() && dayRun.won ? ' ✅' : ''}</b><small>Cat Waves, three waves. ${esc(D.tw)}${dayBest() ? `. Best ${dayBest().toLocaleString('en-GB')}` : ''}</small>`); q.type = 'button'; q.addEventListener('click', () => { startDay(); }); el.prepend(q); }; renderDaily(); }

{ const st = document.createElement('style'); st.textContent = `
  .breedBtn { position: relative; } .dogLv { position: absolute; right: -4px; top: -6px; min-width: 19px; padding: 1px 5px; border-radius: 99px; background: var(--gold); color: #2a1a00; font: 800 .68rem/1.35 Inter, system-ui, sans-serif; font-style: normal; text-align: center; }
  .dogBar { flex-basis: 100%; grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 7px; font-size: .78rem; flex-wrap: wrap; } .dogBar span { font-weight: 700; } .dogBar i { flex: 0 1 130px; height: 7px; border-radius: 7px; background: rgba(255,255,255,.16); overflow: hidden; } .dogBar u { display: block; height: 100%; background: var(--gold); } .dogBar small { opacity: .75; }
  #cwDayBtn { flex-wrap: wrap; row-gap: 3px; } #cwDayBtn .dayMore { flex: 1 0 100%; text-align: left; font-weight: 500; line-height: 1.35; }
  .dayRow { width: 100%; margin-bottom: 8px; }
`; document.head.appendChild(st); }
