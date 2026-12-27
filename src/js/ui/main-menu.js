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
  drawLocal(); ms.addEventListener('toggle', drawLocal); addEventListener('dd-local', drawLocal);
})();
// Nothing in the arena gets to stand between a close-up camera and your dog. `sees`: the camera spots to keep clear, [x, y, z] each.
// Whatever is in the way is put out of sight, and comes back as soon as the close-up is over
function inTheWay(p, sees) {
  const out = []; for (const o of obstacles) { if (!o.mesh || topOf(o) < 0.7) continue; let hit = false; for (const [cx, , cz] of sees) { for (let i = 0; i <= 20 && !hit; i++) { const s = i / 20, x = lerp(p.x, cx, s), z = lerp(p.z, cz, s), dx = Math.max(0, Math.abs(x - o.x) - o.hx), dz = Math.max(0, Math.abs(z - o.z) - o.hz); if (dx * dx + dz * dz < (s < 0.08 ? 0.9 : 2.3 + s) ** 2) hit = true; } if (hit) break; } if (hit) out.push(o); } return out;
}
const menuHid = { sig: '', L: [] };
onFrame(() => {
  const pod = state === 'matchEnd' && podium && podium.group.visible;      // the same for the winner: a tall tree sunk into the floor still sticks out over the podium
  const p = state === 'menu' && menuOv() ? players[hostSlot] || players[0] : null, sig = p ? [arenaId, layoutKey, obstacles.length, p.x.toFixed(1), p.z.toFixed(1), menuOv.d.toFixed(1)].join() : pod ? 'pod' + arenaId + layoutKey + obstacles.length : ''; if (sig !== menuHid.sig) { for (const o of menuHid.L) o.mesh.visible = true; menuHid.L = []; menuHid.sig = sig; if (p) { const a = Math.atan2(-p.x, -p.z), d = menuOv.d; menuHid.L = inTheWay(p, [-0.35, -0.12, 0.12, 0.35].map(q => [p.x + Math.sin(a + q) * d, 3, p.z + Math.cos(a + q) * d])).filter(o => o.mesh.visible); } else if (pod) menuHid.L = [...new Set([...inTheWay({ x: 0, z: 0 }, [-5, -1, 3, 7].map(x => [x, 3, 14])), ...obstacles.filter(o => o.mesh && Math.abs(o.x) - o.hx < 6 && Math.abs(o.z) - o.hz < 4)])].filter(o => o.mesh.visible); } for (const o of menuHid.L) o.mesh.visible = false;
});
// your chosen dog stands in the middle of the menu
const menuWide = matchMedia('(min-width: 1000px) and (min-height: 561px)');
function menuOv() {
  if (state !== 'menu' || !menuWide.matches || $('menu').classList.contains('hidden')) return null;
  const p = players[hostSlot] || players[0]; if (!p || !p.model) return null;
  const tall = clamp((p.model.parts.head.position.y * (p.model.baseScale || 1)) / 1.9, 1, 1.6), a = Math.atan2(-p.x, -p.z) + Math.sin(performance.now() * 0.00035) * 0.35, d = menuOv.d = 8 * tall;
  return [[p.x + Math.sin(a) * d, 3.1 * tall, p.z + Math.cos(a) * d], [p.x, 2.05 * tall, p.z]];
}

// ================= DOGDAYS: SOUND =================
