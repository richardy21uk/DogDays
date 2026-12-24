// 18. HUD
// =====================================================================
const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
function showCenter(big, sub, frames) { $('centerBig').textContent = big; $('centerSub').textContent = sub; centerT = frames; $('centerMsg').style.display = 'block'; if (netRole === 'host') netEvents.push(['c', big, sub, frames]); }
function hideCenter() { $('centerMsg').style.display = 'none'; centerT = 0; if (netRole === 'host') netEvents.push(['hc']); }
let lastCardSig = '';
function ctrlLabel(p, i) {
  if (p.remotePeer || (netRole === 'client' && p.netName)) return `<div class="netTag">🌐 ${esc(p.netName || 'Online')}${netRole === 'client' && i === mySlot ? ' (you)' : ''}</div>`;
  if (netRole === 'client') return `<div class="netTag">${p.isBot ? '🤖 Bot' : i === 0 ? '👑 Host' : '🎮 Host\'s keyboard'}</div>`;
  return `<button class="tog ${isBotSlot[i] ? 'bot' : ''}" data-slot="${i}">${isBotSlot[i] ? '🤖 Bot' : '🎮 Human'}</button>`;
}
function renderHUD() {
  const cd = state === 'matchEnd' ? 'none' : 'flex';
  if ($('cards').style.display !== cd) $('cards').style.display = cd;
  const sig = [state === 'menu', meShown(), localDog() && localDog().id, mode, netRole, mySlot, settings.cb, ...players.map(p => [isBotSlot[p.id], p.isBot, p.netName, p.remotePeer].join(','))].join('|');
  if (sig !== lastCardSig) {
    lastCardSig = sig;
    $('cards').innerHTML = players.map((p, i) => `<div class="card" id="cd${i}" style="--c:${ringHex(p)}">
        <div class="cname">${p === localDog() ? '<em>You</em>' : ''}${esc(p.netName || p.name)}</div>
        <div class="score" id="cs${i}"></div>
        <div class="bar"><div class="hp" id="ch${i}"></div></div>
        <div class="rbar" id="cr${i}"><div id="crw${i}"></div></div>
        <div class="wpn" id="cw${i}"></div>
        <div class="stat" id="ct${i}"></div>
        ${ctrlLabel(p, i)}
      </div>`).join('');
  }
  const setT = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
  const setS = (id, k, v) => { const e = $(id); if (e && e.style[k] !== v) e.style[k] = v; };
  players.forEach((p, i) => {
    const hp = state === 'menu' ? 100 : Math.max(0, Math.min(100, Math.ceil(p.hp || 0)));
    const reloading = p.alive && p.reloadT > 0;
    let wpn = 'Ready to bark';
    if (state !== 'menu') {
      if (!p.alive) wpn = MODES[mode].respawn && state === 'playing' ? `Back in ${Math.max(1, Math.ceil(p.respawnT / 60))}s` : 'Out';
      else if (reloading && ownDog(p) && !meShown()) wpn = 'Reloading';
      else if (!ownDog(p) || meShown()) wpn = ' '; else { const w = WEAPONS[p.weapon]; wpn = `${weaponPic(p.weapon) ? '' : w.icon + ' '}${p.mag}/${w.mag}${p.reserve === Infinity ? '' : ' +' + p.reserve}`; }
    }
    const score = mode === 'dm' ? `${p.frags} KO` : isTeam() ? (mode === 'fetch' && p.score ? `🎾${p.score}` : '') : mode === 'koth' ? `${p.score}s` : mode === 'waves' ? `🐱 ${p.score}` : WIN_ROUNDS > 3 ? `${p.score} / ${WIN_ROUNDS}` : '●'.repeat(Math.min(p.score, WIN_ROUNDS)) + '○'.repeat(Math.max(0, WIN_ROUNDS - p.score));
    let st = '';
    if (state !== 'menu' && p.alive) {
      const sp = SPECIALS[spIdx(p)];
      st = (p.specCd > 0 ? `${sp.icon}${Math.ceil(p.specCd / 60)}s` : `${sp.icon}✔`) + ` ${(THROWABLES[p.throwType] || THROWABLES.bomb).icon}${p.bombs}`;
      for (const k of ['zoom', 'double', 'big']) if (p.pw && p.pw[k] > 0) st += ' ' + POWERUPS[k].icon;
      if (p.shield > 0) st += ` 🛡️${p.shield}`;
      if (p.hasPotato) st += ' 🥔'; if (p.carrying) st += ' 🎾'; if (p.stunT > 0) st += ' 💫';
    }
    setT('cs' + i, score); setT('cw' + i, wpn); { const e = $('cw' + i), pic = state !== 'menu' && p.alive && wpn !== 'Reloading' ? weaponPic(p.weapon) : null, bg = pic ? `url(${pic})` : ''; if (e && e._pic !== bg) { e._pic = bg; e.style.backgroundImage = bg; e.classList.toggle('hasPic', !!pic); } } setT('ct' + i, st);
    setS('ch' + i, 'width', hp + '%');
    setS('cr' + i, 'visibility', reloading ? 'visible' : 'hidden');
    setS('crw' + i, 'width', (reloading ? Math.round((1 - p.reloadT / p.reloadDur) * 100) : 0) + '%');
    const card = $('cd' + i); if (card) { card.classList.toggle('dead', state !== 'menu' && !p.alive); card.classList.toggle('solo', ownDog(p) && !meShown()); }
  });
  let info = '', sub = '';
  const left = Math.max(0, DM_TIME - roundTime) / 60, clock = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  const tn = (theme ? theme.name : '') + (rule === 'none' ? '' : `</span><span class="seg">${esc(ruleName())}`);
  const seg = (...a) => a.filter(Boolean).map((x, k) => `<span class="${k ? 'seg' : 'seg hi'}">${x}</span>`).join(''), sides = `<span style="color:${teamHex(0)}">Blue ${teamScore[0]}</span> – <span style="color:${teamHex(1)}">${teamScore[1]} Red</span>`;
  if (state === 'menu') info = '';
  else if (practice) info = seg('Practice', tn);
  else if (mode === 'dm') info = seg(clock, 'Most knockouts wins', tn);
  else if (mode === 'teams') info = seg(sides, `Round ${roundNum}`, `First to ${WIN_ROUNDS}`, tn);
  else if (mode === 'fetch') info = seg(sides, clock, `First to ${WIN_ROUNDS}`, tn);
  else if (mode === 'koth') { const lead = players.slice().sort((a, b) => b.score - a.score)[0]; info = seg(clock, lead.score ? `${lead.name} leads: ${lead.score} of ${KOTH_TARGET}s` : `First to ${KOTH_TARGET}s on the hill`, tn); }
  else if (mode === 'waves') info = seg(`Wave ${waveInfo.wave}`, `${waveInfo.left} cat${waveInfo.left === 1 ? '' : 's'} left`, tn);
  else info = seg(`Round ${roundNum}`, `First to ${WIN_ROUNDS} wins`, tn);
  if (state === 'playing' && MODES[mode].zone && !practice) { const z = zoneAt(roundTime); sub = z.last ? '🚐 The Dog Catcher has you surrounded!' : z.shrinking ? '🚐 The ring is shrinking! Stay inside it!' : `🚐 Ring shrinks in ${z.next}s`; }
  if (state === 'playing' && mode === 'potato' && potatoInfo.holder >= 0 && players[potatoInfo.holder]) sub = `🥔 ${dogLabel(players[potatoInfo.holder])} has the potato: ${Math.max(0, Math.ceil(potatoInfo.fuse / 60))}s!`;
  if ($('roundInfo').innerHTML !== info) $('roundInfo').innerHTML = info;
  if ($('subInfo').textContent !== sub) $('subInfo').textContent = sub;
}
$('cards').addEventListener('click', e => {
  const b = e.target.closest('.tog'); if (!b) return;
  const s = Number(b.dataset.slot); if (s > 3 || s === hostSlot) return;
  if (netRole === 'client' || players[s].remotePeer) return;
  isBotSlot[s] = !isBotSlot[s];
  players[s].isBot = isBotSlot[s];
  b.blur();
  lastCardSig = '';
});

// =====================================================================
