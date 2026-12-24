
// =====================================================================
// CHOOSING THE MAP: pick one in Match settings, or vote between three after a match
// =====================================================================
const MAP_PIC = { park: '{{img/map-park.webp}}', yard: '{{img/map-yard.webp}}', snow: '{{img/map-snow.webp}}', beach: '{{img/map-beach.webp}}', night: '{{img/map-night.webp}}', vet: '{{img/map-vet.webp}}', kitchen: '{{img/map-kitchen.webp}}', show: '{{img/map-show.webp}}', rooftop: '{{img/map-rooftop.webp}}' };
const mapName = k => (own(THEMES, k) ? THEMES[k].name.replace(/^\S+\s/, '') : 'Random'), fixedMap = () => (own(THEMES, cfg.map) ? cfg.map : null);
const mapTile = (k, extra = '') => { const b = mkEl('button', 'mapT', `<span class="mapPic" style="${k === 'random' ? '' : `background-image:url(${MAP_PIC[k]})`}">${k === 'random' ? '?' : ''}</span><b>${esc(k === 'random' ? 'Random' : mapName(k))}</b>${extra}`); b.dataset.map = k; return b; };
{ const b = chooseTheme; chooseTheme = function () {
  if (netRole !== 'client' && !window.__forceTheme && !(useCustom && customArena && startingMatch)) { const f = fixedMap(); if (f) { lobbyTheme = null; return (lastTheme = f); } }
  return b(); }; }

// ---------- in Match settings ----------
{ const box = mkEl('div', 'sGroup mapBox', '<h3>Map</h3>'), grid = mkEl('div', 'mapGrid'); box.appendChild(grid); for (const k of ['random', ...THEME_KEYS]) grid.appendChild(mapTile(k));
  document.querySelector('#matchSet .sCols').before(box); box.insertBefore(mkEl('p', 'sHint', 'Random plays a different map every round. Pick one to play every round there.'), grid);
  const mark = () => { const f = fixedMap() || 'random'; grid.querySelectorAll('button').forEach(b => { const on = b.dataset.map === f; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); };
  grid.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || netRole === 'client' || b.dataset.map === (fixedMap() || 'random')) return; cfg.map = b.dataset.map; store('cfg', cfg); if (useCustom && fixedMap()) { useCustom = false; renderCustomBtn(); } mark(); renderMatchSettings();
    const f = fixedMap(); if (f && state === 'menu' && f !== themeKey) setTimeout(() => { if (state !== 'menu' || fixedMap() !== f) return; clearTransient(); buildArena(chooseTheme()); arenaId++; sendArena(); spawnAll(); }, 30); });      // the menu shows the map you picked
  { const b = renderMatchSettings; renderMatchSettings = function () { b(); mark(); }; } mark(); }

// ---------- the vote ----------
// The host offers three maps (never the one you're on) at the end of a match. Everybody gets one vote, bots get none, and the host's own vote settles a tie.
const vote = { id: 0, opts: [], mine: -1, said: new Map(), t: [0, 0, 0] }, voteBox = mkEl('div', 'hidden', '<div class="label">Where next?</div><div class="voteRow"></div>'); voteBox.id = 'vote'; $('awards').after(voteBox);
function voteOpen() {
  vote.said.clear(); vote.mine = -1; vote.opts = []; vote.id = vote.id % 9999 + 1;
  if (!fixedMap() && !(useCustom && customArena) && !practice && !onRoad()) { for (let i = lineup.length - 1; i >= 0; i--) if (lineup[i] === themeKey) lineup.splice(i, 1); while (lineup.length < 3) lineup.push(pick(THEME_KEYS.filter(k => k !== themeKey && !lineup.includes(k)))); vote.opts = lineup.slice(0, 3); }
  voteDraw();
}
function voteCount() { const t = [0, 0, 0]; if (vote.mine >= 0) t[vote.mine]++; for (const p of players) { const v = p.remotePeer ? vote.said.get(p.remoteCid) : undefined; if (v !== undefined) t[v]++; } return t; }
function voteWinner() { const t = voteCount(), top = Math.max(...t); if (!top) return -1; return vote.mine >= 0 && t[vote.mine] === top ? vote.mine : t.indexOf(top); }
function voteDraw() {
  const on = state === 'matchEnd' && vote.opts.length === 3 && !(netRole === 'client' && mySlot < 0), row = voteBox.lastChild; voteBox.classList.toggle('hidden', !on); if (!on) return; const t = netRole === 'client' ? vote.t : voteCount(), crowd = netRole !== 'local', sig = vote.id + vote.opts.join() + vote.mine + t; if (row._s === sig) return; row._s = sig;
  if (row._id !== vote.id + vote.opts.join()) { row._id = vote.id + vote.opts.join(); row.textContent = ''; vote.opts.forEach((k, i) => { const b = mapTile(k, '<i></i>'); b.addEventListener('click', () => voteFor(i)); row.appendChild(b); }); }
  [...row.children].forEach((b, i) => { b.classList.toggle('sel', vote.mine === i); b.setAttribute('aria-pressed', vote.mine === i); b.querySelector('i').textContent = crowd ? (t[i] === 1 ? '1 vote' : `${t[i]} votes`) : ''; });
}
function voteFor(i) { if (state !== 'matchEnd' || !vote.opts[i]) return; vote.mine = i; if (netRole === 'client' && groom) groom.presence({ vo: [vote.id, i] }); voteDraw(); }
{ const b = syncRemotePlayers; syncRemotePlayers = function (...a) { const r = b.apply(this, a); if (groom && netRole === 'host' && state === 'matchEnd') { for (const pr of groom.peers()) { const v = pr.presence && pr.presence.vo, p = !pr.isMe && players.find(q => q.remotePeer === pr.peer); if (p && Array.isArray(v) && v[0] === vote.id && [0, 1, 2].includes(v[1])) vote.said.set(p.remoteCid, v[1]); } voteDraw(); } return r; }; }
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s && state === 'matchEnd' && vote.opts.length) s.vo = [vote.id, ...vote.opts.map(k => THEME_KEYS.indexOf(k)), ...voteCount()]; return s; }; }
{ const b = applySnap; applySnap = function (s) { b(s); if (netRole !== 'client') return; const v = s && Array.isArray(s.vo) ? s.vo.map(x => x | 0) : null; if (!v) vote.opts = []; else { if (v[0] !== vote.id) { vote.id = v[0]; vote.mine = -1; } vote.opts = v.slice(1, 4).map(i => THEME_KEYS[i]).filter(Boolean); vote.t = [0, 1, 2].map(i => clamp(v[4 + i] | 0, 0, 8)); } voteDraw(); }; }
{ const b = endMatch; endMatch = function (...a) { const r = b.apply(this, a); voteOpen(); return r; }; }
{ const b = startMatch; startMatch = function (...a) {
  if (netRole !== 'client' && state === 'matchEnd' && vote.opts.length) { const k = vote.opts[voteWinner()]; if (k) { const i = lineup.indexOf(k); if (i >= 0) lineup.splice(i, 1); lineup.unshift(k); lobbyTheme = null; } } vote.opts = []; return b.apply(this, a); }; }

{ const st = document.createElement('style'); st.textContent = `
  .mapGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(140px, 44%), 1fr)); gap: 8px; margin: 2px 4px 10px; } .mapT { display: flex !important; flex-direction: column; padding: 0 0 7px !important; overflow: hidden; border-radius: 12px !important; text-align: center; font-size: .82rem !important; gap: 5px; border: 2px solid transparent !important; background: rgba(255,255,255,.07) !important; color: #e8e8fb !important; }
  .mapPic { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 16 / 9; background: linear-gradient(135deg, #3b3780, #1f7f8c) center / cover; font-size: 1.9rem; font-weight: 900; color: #ffe08a; } .mapT.sel { border-color: var(--gold) !important; color: #fff !important; } .mapT b { font-weight: 700; padding: 0 4px; } .mapT i { font-style: normal; font-size: .75rem; color: #b9bbdc; min-height: 1em; margin-top: -3px; }
  @media (min-width: 1000px) and (min-height: 561px) { #endScreen { justify-content: flex-end; align-items: center; padding: 0 4vw 0 0; } #endScreen .panel { max-width: min(480px, 42vw); } #wstats { right: auto; left: 14px; } }
  #endScreen .panel { max-height: calc((100vh - 24px) / var(--uiz, 1)); overflow-y: auto; scrollbar-width: thin; } #endScreen .panel > .row:last-child { position: sticky; bottom: -22px; margin: 0 -10px -22px; padding: 8px 10px 18px; background: rgba(24,20,56,.96); border-radius: 12px; }
  @media (max-height: 560px) { #endScreen { justify-content: flex-end; align-items: center; padding: 0 10px; } #endScreen .panel { max-width: 56vw; padding: 14px 18px 22px; } } @media (max-width: 560px) { #endScreen { padding-bottom: 12px; } }
  #vote { margin: 4px 0 14px; } #vote .label { margin: 0 0 6px; } .voteRow { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; } .voteRow .mapT i:empty { display: none; } @media (max-height: 560px) { .voteRow .mapPic { aspect-ratio: 3 / 1; } }
`; document.head.appendChild(st); }
