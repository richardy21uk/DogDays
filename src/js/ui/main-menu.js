const LOGO = document.getElementById('bootLogo') ? document.getElementById('bootLogo').src : '';
document.querySelectorAll('img.logo').forEach(i => { i.src = LOGO; });
const MODE_TIPS = { lds: 'Every dog for itself. Last one standing takes the round.', teams: 'Blue against Red. The last team standing takes the round.', dm: 'You come back every time. Most knockouts when time runs out wins.', fetch: 'Two teams, one ball. Carry it to your goal to score.',
  koth: 'Stand on the hill to score. The hill moves around.', potato: 'Bump into another dog to pass the potato on before it goes bang.', waves: 'Team up and survive wave after wave of cats.' };
(function dogdaysMenu() {
  const panel = document.querySelector('#menu .panel'), el = id => document.getElementById(id), kids = [...panel.children];
  const mkd = (cls, ...c) => { const d = document.createElement('div'); d.className = cls; d.append(...c.filter(Boolean)); return d; };
  const head = t => { const h = document.createElement('div'); h.className = 'label'; h.textContent = t; return h; };

  const logo = panel.querySelector('img.logo'), tip = mkd('modeTip'); tip.id = 'modeTip';
  const ms = kids.find(k => k.tagName === 'DETAILS' && k.id !== 'dailyBox'), local = mkd('row'); local.id = 'localRow';
  ms.querySelector('summary').textContent = 'Match settings'; ms.append(head('Playing on this computer'), local);
  const play = mkd('mxPlay mxBox', head('Your dog'), el('breedRow'), head('Mode'), el('modeRow'), tip, head('Bots'), el('diffRow'), ms);
  const editor = el('editorBtn'), tools = mkd('row mxTools', el('wardrobeBtn'), el('practiceBtn'), el('settingsBtn'), editor);
  const side = mkd('mxSide mxBox', el('profileCard'), tools, head('Play online'), el('hostBtn'), mkd('mxJoin', el('codeBox'), el('codeJoinBtn')), el('lobby'), el('netMsg'), el('dailyBox'));
  const go = mkd('mxGo', el('customOff'), el('startBtn'));
  panel.className = 'panel mx'; panel.textContent = ''; panel.append(mkd('mxLogo', logo), play, side, go);
  const showTip = () => { tip.textContent = MODE_TIPS[mode] || ''; }; showTip(); el('modeRow').addEventListener('click', showTip);
  const drawLocal = () => { local.textContent = ''; for (let i = 0; i < 4; i++) { const b = document.createElement('button'), me = i === hostSlot, bot = isBotSlot[i]; b.textContent = me ? 'P' + (i + 1) + ' You' : `P${i + 1} ${bot ? 'Bot' : 'Human'}`; b.classList.toggle('sel', !bot); b.disabled = me || netRole === 'client' || !!players[i].remotePeer;
    b.addEventListener('click', () => { isBotSlot[i] = !isBotSlot[i]; players[i].isBot = isBotSlot[i]; lastCardSig = ''; drawLocal(); }); local.appendChild(b); } };
  drawLocal(); ms.addEventListener('toggle', drawLocal);
})();
// your chosen dog stands in the middle of the menu
const menuWide = matchMedia('(min-width: 1000px) and (min-height: 561px)');
function menuOv() {
  if (state !== 'menu' || !menuWide.matches || $('menu').classList.contains('hidden')) return null;
  const p = players[hostSlot] || players[0]; if (!p || !p.model) return null;
  const tall = clamp((p.model.parts.head.position.y * (p.model.baseScale || 1)) / 1.9, 1, 1.6), a = Math.atan2(-p.x, -p.z) + Math.sin(performance.now() * 0.00035) * 0.35, d = 8 * tall;
  return [[p.x + Math.sin(a) * d, 3.1 * tall, p.z + Math.cos(a) * d], [p.x, 2.05 * tall, p.z]];
}

// ================= DOGDAYS: SOUND =================
