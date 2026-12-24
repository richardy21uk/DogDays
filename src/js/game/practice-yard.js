
// =====================================================================
// PRACTICE YARD: every dog, every weapon, three dummies and no waiting
// =====================================================================
const YARD_HOME = [[-7, -4], [0, -6.5], [7, -4]], yardOn = () => !!(practice && practice.yard), yardDogs = () => players.filter(p => isBotSlot[p.id]);
function yardStart() {
  if (netRole !== 'local' || practice) return;
  practice = { yard: true, step: TUT.length, cnt: 0, kills: 0, last: null, dummies: 'still', free: true, hits: [], from: 0, ko: 0, keep: { cfg: { ...cfg }, difficulty, custom: useCustom }, saved: { mode, pickups: cfg.pickups, bots: isBotSlot.slice() } };
  mode = 'dm'; difficulty = 'easy'; useCustom = false; Object.assign(cfg, { map: 'park', players: 4, pickups: false, powerups: false, hazards: false, startBombs: 4, rule: 'none', time: 'noon' });      // only for now, never saved
  for (let i = 0; i < 8; i++) isBotSlot[i] = i !== hostSlot; hide('menu'); startMatch(); stateTimer = Math.min(stateTimer, 60); showCenter('1', 'Try anything you like', 0); yardDraw(); show('yard');
}
{ const b = endPractice; endPractice = function (back) { if (yardOn()) { const k = practice.keep; Object.assign(cfg, k.cfg); difficulty = k.difficulty; useCustom = k.custom; lobbyTheme = null; lastCardSig = ''; hide('yard'); setTimeout(() => { if (state === 'menu') { applyChosenBreeds(true); } }, 0); } return b(back); }; }
{ const b = goMenu; goMenu = function (...a) { if (practice) endPractice(false); if (netRole !== 'client' && state !== 'menu' && players.length !== cfg.players) { lobbyTheme = null; setPlayerCount(cfg.players); setArenaSize(ARENA_FOR[players.length] || 44); } return b.apply(this, a); }; }
{ const b = customLayout; customLayout = function () { return yardOn() ? [['crate', -13, -14, 0], ['crate', 13, -14, 0]] : b(); }; }
const yardPlace = (p, x, z) => { p.spawn(x, z); p.angle = Math.atan2(-x, 8 - z); p.sync(); };
{ const b = spawnAll; spawnAll = function () { b(); if (!yardOn()) return; yardDogs().forEach((p, i) => yardPlace(p, ...YARD_HOME[i % 3])); const me = localDog(); if (me) { me.spawn(0, 8); me.angle = Math.PI; me.sync(); } }; }
{ const b = respawnPlayer; respawnPlayer = function (p) { const r = b(p); if (yardOn() && isBotSlot[p.id]) { yardPlace(p, ...YARD_HOME[Math.max(0, yardDogs().indexOf(p)) % 3]); p.invuln = 20; } return r; }; }
// the dummies: stand still, wander up and down, or fight (the normal bot brain, and only against you)
{ const b = botInput; botInput = function (p, dt) {
  const out = b(p, dt); if (!yardOn() || practice.dummies === 'fight') return out; const me = localDog(), i = yardDogs().indexOf(p); if (me) p.angle += clamp(wrapAngle(Math.atan2(me.x - p.x, me.z - p.z) - p.angle), -0.05 * dt, 0.05 * dt);
  const h = YARD_HOME[Math.max(0, i) % 3], gx = h[0] + (practice.dummies === 'walk' ? Math.sin(roundTime * 0.022 + i * 2) * 4.5 : 0), dx = gx - p.x, dz = h[1] - p.z, d = Math.hypot(dx, dz); if (d > 0.4 && p.stunT <= 0) { const k = Math.min(1, d / 1.5); out.mx = dx / d * k; out.mz = dz / d * k; } return out; }; }
{ const b = damage; damage = function (t, amt, by, dx, dz, why) {
  const was = t.hp, up = t.alive, r = b(t, amt, by, dx, dz, why); if (yardOn() && t.isBot && by && by === localDog() && t.hp < was) { const P = practice, n = was - Math.max(0, t.hp); if (!P.from || roundTime - (P.lastAt || 0) > 150 || P.who !== t) { P.from = roundTime; P.who = t; } P.lastAt = roundTime; P.last1 = n; P.hits.push([roundTime, n]); if (up && !t.alive) { P.ko = (roundTime - P.from) / 60; P.from = 0; } t.yardHit = roundTime; } return r; }; }
{ const b = update; update = function (dt, t) {
  b(dt, t); if (!yardOn() || state !== 'playing') return; const me = localDog(), P = practice; P.hits = P.hits.filter(h => roundTime - h[0] < 180);
  for (const p of yardDogs()) { if (!p.alive) p.respawnT = Math.min(p.respawnT, 70); else if (p.hp < 100 && roundTime - (p.yardHit || 0) > 200) p.hp = 100; }
  if (me && P.free) { if (!(p => p.windT > 0 || p.leapT > 0 || p.tunnelT > 0 || p.twirlT > 0 || p.slideT > 0 || p.chargeT > 0 || p.frenzyT > 0)(me)) me.specCd = Math.min(me.specCd, 25); me.bombs = BOMB.max; if (me.weapon !== 'blaster') me.reserve = Math.max(me.reserve, WEAPONS[me.weapon].reserve); if (P.dummies === 'fight' && me.hp < 40) me.hp = 100; } }; }

// ---------- the panel ----------
const yard = mkEl('div', 'hidden'); yard.id = 'yard'; document.body.appendChild(yard);
const yardWeapon = k => { const me = localDog(); if (!me || !own(WEAPONS, k)) return; if (!me.alive) return; me.setWeapon(k); me.reloadT = 0; yardDraw(); }, yardDog = i => { const me = localDog(); if (!me || me.windT > 0 || me.leapT > 0 || me.tunnelT > 0) return; const n = SPECIALS.length; setBreed(me, ((i % n) + n) % n, true, 0); me.specCd = 0; yardDraw(); };
let yardShut = touchMode;
function yardDraw() {
  if (!yardOn()) return; const me = localDog(), P = practice, bi = bIdx(me), sp = SPECIALS[bi], pick1 = (a, v, on, html, title) => `<button data-${a}="${v}" class="${on ? 'sel' : ''}" aria-pressed="${on}" title="${esc(title || '')}">${html}</button>`;
  yard.classList.toggle('shut', yardShut);
  yard.innerHTML = `<button class="yHead" data-fold="1" aria-expanded="${!yardShut}"><b>Practice yard</b><span>${yardShut ? 'Change dog or weapon' : 'Hide'}</span></button><div class="yBody">
    <h4>Dog ${touchMode ? '' : kbd('[', ']')}</h4><div class="yDogs">${DOGS.map((d, i) => pick1('dog', i, i === bi, `<em style="background:${d.hex}"></em>${esc(d.nick)}`, d.name)).join('')}</div><p><b>${sp.icon} ${esc(sp.name)}</b> ${esc(cap(sp.desc))}.</p>
    <h4>Weapon ${touchMode ? '' : kbd(',', '.')}</h4><div class="yGuns">${Object.keys(WEAPONS).map(k => pick1('gun', k, k === me.weapon, weaponPic(k) ? `<img src="${weaponPic(k)}" alt="${esc(WEAPONS[k].name)}">` : WEAPONS[k].icon, WEAPONS[k].name)).join('')}</div>
    <div class="yRow">${Object.keys(THROWABLES).map(k => pick1('bomb', k, k === me.throwType, `${THROWABLES[k].icon} ${esc(THROWABLES[k].name.replace('Chew-Toy ', '').replace(' Bomb', '').replace('Ball ', ''))}`, THROWABLES[k].name)).join('')}</div>
    <h4>Dummies</h4><div class="yRow">${[['still', 'Stand still'], ['walk', 'Move'], ['fight', 'Fight back']].map(([k, n]) => pick1('dum', k, k === P.dummies, n)).join('')}</div>
    <div class="yRow">${pick1('free', 1, P.free, P.free ? 'No waiting: on' : 'No waiting: off', 'Specials, throws and ammo never run out')}</div>
    <div class="yNum"></div><div class="yRow"><button data-learn="1">Step-by-step lesson</button><button data-out="1">Main menu</button></div></div>`; yardNumbers(true);
}
function yardNumbers(force) { const e = yard.querySelector('.yNum'); if (!e || !yardOn()) return; const P = practice, h = `<span>Last hit<b>${P.last1 ? Math.max(1, Math.round(P.last1)) : '–'}</b></span><span>In 3 seconds<b>${Math.round(P.hits.reduce((a, x) => a + x[1], 0))}</b></span><span>Knockout in<b>${P.ko ? P.ko.toFixed(1) + 's' : '–'}</b></span>`; if (force || e._h !== h) { e._h = h; e.innerHTML = h; } }
yard.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !yardOn()) return; const d = b.dataset, me = localDog(); b.blur();
  if (d.dog) yardDog(+d.dog); else if (d.gun) yardWeapon(d.gun); else if (d.bomb) { me.throwType = d.bomb; yardDraw(); } else if (d.dum) { practice.dummies = d.dum; for (const p of yardDogs()) p.hp = 100; yardDraw(); } else if (d.free) { practice.free = !practice.free; yardDraw(); } else if (d.fold) { yardShut = !yardShut; yardDraw(); } else if (d.out) goMenu(); else if (d.learn) { goMenu(); startPractice(); } });
addEventListener('keydown', e => { if (!yardOn() || paused || chatOpen() || e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; const G = Object.keys(WEAPONS), me = localDog(), step = { BracketLeft: ['d', -1], BracketRight: ['d', 1], Comma: ['w', -1], Period: ['w', 1] }[e.code]; if (!step || !me) return; if (step[0] === 'd') yardDog(bIdx(me) + step[1]); else yardWeapon(G[(G.indexOf(me.weapon) + step[1] + G.length) % G.length]); });
let yardPad = 0;
onFrame(function () {
  if (!yardOn()) { if (!yard.classList.contains('hidden')) hide('yard'); return; } yardNumbers(); const me = localDog(); if (me && yard._w !== me.weapon) { yard._w = me.weapon; yardDraw(); }
  const gp = padFor(me); if (gp && gp.connected && !paused) { const h = i => (gp.buttons[i] && gp.buttons[i].pressed ? 1 : 0), now = h(14) ? 1 : h(15) ? 2 : h(13) ? 3 : 0, G = Object.keys(WEAPONS); if (now && now !== yardPad) { if (now < 3) yardDog(bIdx(me) + (now === 1 ? -1 : 1)); else yardWeapon(G[(G.indexOf(me.weapon) + 1) % G.length]); } yardPad = now; }
});
{ const st = document.createElement('style'); st.textContent = `
  #yard { position: fixed; right: calc(14px + env(safe-area-inset-right, 0px)); top: 76px; width: 268px; max-height: calc(100vh - 92px); overflow-y: auto; scrollbar-width: thin; z-index: 44; color: #ecebff; background: rgba(20,17,48,.9); border: 1px solid var(--line); border-radius: 15px; font-size: .84rem; }
  #yard .yHead { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; margin: 0; padding: 10px 13px; background: none; border: 0; box-shadow: none; text-align: left; } #yard .yHead b { font-size: .95rem; color: var(--gold); } #yard .yHead span { font-size: .76rem; color: #b9bbdc; } #yard .yBody { padding: 0 11px 11px; } #yard.shut .yBody { display: none; } #yard.shut { width: auto; }
  #yard h4 { margin: 8px 2px 5px; font-size: .78rem; font-weight: 700; color: #b9bbdc; } #yard p { margin: 6px 2px 2px; line-height: 1.35; color: #cfd1ee; } #yard .yBody button { margin: 0; padding: 6px 7px; font-size: .78rem; border-radius: 9px; min-width: 0; }
  .yDogs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; } .yDogs em { display: block; width: 14px; height: 14px; border-radius: 50%; margin: 0 auto 3px; } .yGuns { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; } .yGuns img { width: 100%; height: 26px; object-fit: contain; display: block; } .yRow { display: flex; gap: 5px; margin-top: 6px; } .yRow button { flex: 1; }
  .yNum { display: flex; gap: 6px; margin: 9px 0 2px; } .yNum span { flex: 1; text-align: center; font-size: .7rem; color: #b9bbdc; background: rgba(255,255,255,.06); border-radius: 9px; padding: 6px 2px; } .yNum b { display: block; font-size: 1.05rem; color: #fff; } body:has(#yard:not(.hidden)) #weatherTag { display: none; }
  @media (max-width: 700px), (max-height: 560px) { #yard { top: 54px; max-height: calc(100vh - 64px); } }
`; document.head.appendChild(st); }
$('practiceBtn').textContent = 'Practice yard';
Object.assign(window.__dbgX = window.__dbgX || {}, { yardStart: () => yardStart(), practice: () => practice, yardDog, yardWeapon, rule: () => [rule, sameSp], setCfg: o => Object.assign(cfg, o), lines: () => PACK });
