
// =====================================================================
// ROAD TO BEST IN SHOW: nine matches on your own, one on each map, each a bit harder, ending in the Dog Show hall
// =====================================================================
const ROAD = [
  { map: 'park', mode: 'lds', dogs: 4, bots: 'sleepy', rounds: 1 },
  { map: 'yard', mode: 'fetch', dogs: 4, bots: 'easy', rounds: 2, minutes: 2 },
  { map: 'beach', mode: 'koth', dogs: 4, bots: 'easy', rounds: 1, minutes: 2 },
  { map: 'snow', mode: 'lds', dogs: 5, bots: 'easy', rounds: 2 },
  { map: 'night', mode: 'potato', dogs: 5, bots: 'normal', rounds: 2 },
  { map: 'vet', mode: 'waves', dogs: 4, bots: 'normal', rounds: 1, waves: 4 },
  { map: 'kitchen', mode: 'dm', dogs: 6, bots: 'normal', rounds: 1, minutes: 2 },
  { map: 'rooftop', mode: 'teams', dogs: 6, bots: 'normal', rounds: 2 },
  { map: 'show', mode: 'lds', dogs: 8, bots: 'hard', rounds: 2 },
];
const ROAD_TRIES = 3, road = loadInto({ at: 0, tries: ROAD_TRIES, best: 0 }, 'road'); road.at = clamp(road.at | 0, 0, ROAD.length - 1); road.tries = clamp(road.tries | 0, 1, ROAD_TRIES); road.best = clamp(road.best | 0, 0, ROAD.length);
let roadRun = null;      // while a run is being played: the settings to put back afterwards, and how the last match went
function onRoad() { return !!roadRun; }
const roadGoal = s => (s.mode === 'waves' ? `Survive ${s.waves} waves` : s.mode === 'fetch' ? `First to ${s.rounds} goals` : s.mode === 'dm' ? `Most knockouts in ${s.minutes} minutes` : s.mode === 'koth' ? 'Hold the hill the longest' : s.rounds === 1 ? 'One round to win it' : `First to ${s.rounds} rounds`), roadBots = s => ({ sleepy: 'Sleepy', easy: 'Puppy', normal: 'Good Boy', hard: 'Alpha' })[s.bots], roadMode = s => MODES[s.mode].name.replace(/ \(.*/, '');
const saveRoad = () => store('road', road);
function roadSet() {      // this match's rules. They only live in memory, so your own match settings are never touched
  const s = ROAD[road.at]; mode = s.mode; difficulty = s.bots; Object.assign(cfg, { map: s.map, players: s.dogs, rounds: s.rounds, minutes: s.minutes || 2, pickups: true, powerups: true, hazards: true, startBombs: 2, ff: false, rule: 'none' }); isBotSlot.forEach((v, i) => { isBotSlot[i] = i !== hostSlot; }); useCustom = false; lastCardSig = '';
}
function roadStart() { if (netRole !== 'local' || onRoad()) return; roadRun = { cfg: { ...cfg }, mode, difficulty, bots: [...isBotSlot], custom: useCustom, won: false }; hide('road'); roadSet(); startMatch(); }
function roadLeave() { const s = roadRun; roadRun = null; if (!s) return; Object.assign(cfg, s.cfg); mode = s.mode; difficulty = s.difficulty; s.bots.forEach((v, i) => { isBotSlot[i] = v; }); useCustom = s.custom; lastCardSig = ''; setPlayerCount(cfg.players); setArenaSize(ARENA_FOR[players.length] || 44); lobbyTheme = null; }
{ const b = startMatch; startMatch = function (...a) { if (onRoad() && state === 'matchEnd') roadSet(); const r = b.apply(this, a); if (onRoad()) { roadRun.won = false; roadRun.over = false; $('centerSub').textContent = `Match ${road.at + 1} of ${ROAD.length}. ${road.at === ROAD.length - 1 ? 'The final! ' : ''}${roadGoal(ROAD[road.at])}`; } return r; }; }
{ const b = goMenu; goMenu = function (...a) { if (onRoad()) roadLeave(); const r = b.apply(this, a); $('endScreen').classList.remove('onRoad'); $('againBtn').textContent = 'Play again'; return r; }; }
{ const b = recordLifetime; recordLifetime = function (k, d, won) { if (onRoad() && ROAD[road.at].mode === 'waves') won = roadRun.over; if (onRoad()) roadRun.won = !!won; return b(k, d, won); }; }
{ const b = update; update = function (dt, t) { b(dt, t); if (onRoad() && state === 'playing' && waveState && waveState.wave > ROAD[road.at].waves) { roadRun.over = true; endMatch(); } }; }
{ const b = endMatch; endMatch = function (...a) { const r = b.apply(this, a); if (onRoad()) roadResult(); return r; }; }
function roadResult() {
  const s = ROAD[road.at], won = roadRun.won, last = road.at === ROAD.length - 1, box = $('roadEnd'), n = road.at + 1; let h, next;
  if (won) {
    const gain = last ? 300 : 20 + road.at * 10; lifetime.bones += gain; road.best = Math.max(road.best, n); if (last) { lifetime.shows = (lifetime.shows | 0) + 1; win('road'); road.at = 0; road.tries = ROAD_TRIES; } else road.at++; store('stats', lifetime); const S = ROAD[road.at];
    if (s.mode === 'waves') $('endTitle').textContent = 'You held off the cats!'; if (last) $('endTitle').textContent = '🏆 Best in Show!';
    h = last ? `<b>You’ve won the whole show.</b><span>+${gain} bones${lifetime.shows === 1 ? ', and the champion rosette is waiting in your wardrobe' : ''}.</span>` : `<b>Match ${n} of ${ROAD.length} won. +${gain} bones</b><span>Next: ${esc(mapName(S.map))}, ${esc(roadMode(S))}. ${roadGoal(S)}${S.mode === 'waves' ? '' : `, against ${roadBots(S)} bots`}.</span>`; next = last ? 'Start a new run' : 'Next match';
  } else { road.tries--; if (road.tries > 0) { h = `<b>Not this time. ${road.tries === 1 ? 'One try' : road.tries + ' tries'} left.</b><span>${esc(mapName(s.map))}, ${esc(roadMode(s))}. ${roadGoal(s)}.</span>`; next = 'Try again'; } else { h = `<b>That’s the end of this run.</b><span>You got as far as match ${n} of ${ROAD.length}. Your best is ${road.best} won.</span>`; next = 'Start again'; road.at = 0; road.tries = ROAD_TRIES; } }
  saveRoad(); box.innerHTML = h + roadTries(road.tries); $('againBtn').textContent = next; $('endScreen').classList.add('onRoad'); renderProfile();
}
const roadTries = n => `<div class="tries" aria-label="${n} tries left">${Array.from({ length: ROAD_TRIES }, (_, i) => `<i class="${i < n ? '' : 'gone'}">🦴</i>`).join('')}</div>`;

// ---------- the road itself ----------
{ const e = mkEl('div'); e.id = 'roadEnd'; $('awards').after(e); const body = sheet('road', 'Road to Best in Show'), foot = document.querySelector('#road .shFoot'), go = mkEl('button', 'big'), over = mkEl('button', '', 'Start over'); go.id = 'roadGo'; go.addEventListener('click', roadStart); over.addEventListener('click', () => { road.at = 0; road.tries = ROAD_TRIES; saveRoad(); draw(); }); const done = foot.firstChild; done.className = 'spClose'; done.textContent = 'Back'; foot.prepend(over); foot.append(go);
  function draw() { const fresh = road.at === 0 && road.tries === ROAD_TRIES; go.textContent = fresh ? 'Start' : `Play match ${road.at + 1}`; over.classList.toggle('hidden', fresh); body.innerHTML = `<p class="sHint">Nine matches on your own, one on every map, each harder than the last. You have three tries for the whole run. Win them all for 300 bones and the champion rosette.</p><div class="roadTop">${roadTries(road.tries)}<span>${lifetime.shows ? `Best in Show ${lifetime.shows === 1 ? 'once' : lifetime.shows + ' times'}` : road.best ? `Your best: ${road.best} of ${ROAD.length} won` : ''}</span></div><div class="roadGrid">${ROAD.map((s, i) => `<div class="roadS${i < road.at ? ' done' : i === road.at ? ' now' : ''}${i === ROAD.length - 1 ? ' final' : ''}"><span class="mapPic" style="background-image:url(${MAP_PIC[s.map]})"><em>${i < road.at ? '✓' : i + 1}</em></span><b>${esc(mapName(s.map))}</b><i>${esc(roadMode(s))}</i><i>${s.mode === 'waves' ? 'You and three bots' : `${s.dogs} dogs, ${roadBots(s)}`}</i></div>`).join('')}</div>`; }
  const b = mkEl('button', '', 'Road to Best in Show'); b.id = 'roadBtn'; b.addEventListener('click', ev => { ev.currentTarget.blur(); draw(); show('road'); }); $('startBtn').after(b);
  onFrame(() => { const off = netRole !== 'local'; if (b.classList.contains('hidden') !== off) b.classList.toggle('hidden', off); }); }      // it's a solo run
TROPHY.push(['road', '🎖️', 'Red Carpet', 'Win every match on the Road to Best in Show']);

{ const st = document.createElement('style'); st.textContent = `
  #road .panel.sheet { width: min(900px, calc(94vw / var(--uiz, 1))); } .roadGrid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; } .roadS.final { grid-column: span 2; } .roadS.final .mapPic { aspect-ratio: 33 / 9; } .roadS { border-radius: 13px; overflow: hidden; background: rgba(255,255,255,.05); padding-bottom: 8px; text-align: center; border: 2px solid transparent; } .roadS b { display: block; font-size: .88rem; margin-top: 6px; } .roadS i { display: block; font-style: normal; font-size: .76rem; color: #b9bbdc; line-height: 1.35; padding: 0 4px; }
  .roadS .mapPic { position: relative; filter: saturate(.35) brightness(.6); } .roadS.now .mapPic, .roadS.done .mapPic { filter: none; } .roadS.now { border-color: var(--gold); background: rgba(255,214,107,.1); } .roadS em { position: absolute; left: 7px; top: 7px; width: 26px; height: 26px; line-height: 26px; border-radius: 50%; background: rgba(16,12,40,.85); color: #fff; font: 800 .82rem/26px Inter, 'Segoe UI', sans-serif; } .roadS.done em { background: #2fa866; } .roadS.now em { background: var(--gold); color: var(--ink); }
  .roadTop { display: flex; align-items: center; justify-content: space-between; margin: 0 4px 10px; font-size: .88rem; color: #cfd1ee; } .tries i { font-style: normal; font-size: 1.25rem; margin-right: 3px; } .tries i.gone { opacity: .22; filter: grayscale(1); }
  #road .shFoot { gap: 10px; align-items: center; } #road .shFoot .spClose { margin-left: auto; padding: 10px 22px; } #roadEnd { display: none; } .onRoad #roadEnd { display: flex; flex-direction: column; gap: 4px; align-items: center; margin: 4px 0 14px; padding: 12px 16px; border-radius: 13px; background: rgba(255,214,107,.12); } #roadEnd b { font-size: 1.02rem; } #roadEnd span { font-size: .88rem; color: #cfd1ee; }
  #menu #roadBtn { background: rgba(24,20,56,.9); margin-top: 12px; padding: 11px 20px; font-size: .95rem; } body:has(#road:not(.hidden)) #menu { visibility: hidden; } @media (max-width: 760px) { .roadGrid { grid-template-columns: repeat(2, 1fr); } }
`; document.head.appendChild(st); }
