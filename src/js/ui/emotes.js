const EMO_BASE = EMOTES.length;
EMOTES.push(
  { txt: '🐕 *tail wag*', snd: () => wplay('wag'), anim: 'wag' },
  { txt: '🙇 *play bow*', snd: id => sfx.bark(id, 'blaster'), anim: 'bow' },
  { txt: '🌀 *zoomies*', snd: () => wplay('zoom'), anim: 'spin' },
);
function emoAnimFor(text) { const e = EMOTES.find(x => x.txt === text); return e && e.anim; }
function emoteAnims(dt, t) {
  for (const p of players) {
    const m = p.model; if (!m) continue;
    if (p.bubbleText && p.bubbleText !== p._emoSeen && p.bubbleT > 150) { p._emoSeen = p.bubbleText; const a = emoAnimFor(p.bubbleText); if (a) p._emo = { a, t: 0 }; }
    if (!p._emo) continue;
    const e = p._emo; e.t += dt; const k = Math.min(1, e.t / 12) * Math.min(1, Math.max(0, (110 - e.t) / 20));
    if (e.a === 'wag' && m.parts.tail) { m.parts.tail.rotation.y = Math.sin(t * 0.04) * 0.9 * k; m.group.rotation.z = Math.sin(t * 0.02) * 0.06 * k; }
    if (e.a === 'bow') { m.group.rotation.x = 0.35 * k; }
    if (e.a === 'spin') { m.group.rotation.y += e.t * 0.22 * k; }
    if (e.t > 110) { p._emo = null; m.group.rotation.x = 0; m.group.rotation.z = 0; }
  }
}
// the wheel: hold G (or D-pad up on a gamepad) and point, release to send
const wheel = document.createElement('div'); wheel.id = 'emoWheel'; wheel.className = 'hidden'; document.body.appendChild(wheel);
let wheelOpen = false, wheelSel = -1, wheelFrom = null, pendingEmote = null, padWheel = false;
function renderWheel() {
  const n = EMOTES.length, R = 120;
  wheel.innerHTML = '<div class="wc">Emote</div>' + EMOTES.map((e, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return `<div class="we${i === wheelSel ? ' on' : ''}" style="transform:translate(${Math.cos(a) * R - 55}px,${Math.sin(a) * R - 17}px)">${esc(e.txt)}</div>`; }).join('');
}
function openWheel(fromPad) { if (wheelOpen || state === 'menu') return; wheelOpen = true; padWheel = !!fromPad; wheelSel = -1; wheelFrom = [mouseX, mouseY]; wheel.classList.remove('hidden'); renderWheel(); }
function closeWheel() { if (!wheelOpen) return; wheelOpen = false; wheel.classList.add('hidden'); if (wheelSel >= 0) pendingEmote = wheelSel; }
let mouseX = innerWidth / 2, mouseY = innerHeight / 2;
addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; if (wheelOpen && !padWheel) { const dx = mouseX - wheelFrom[0], dy = mouseY - wheelFrom[1]; if (Math.hypot(dx, dy) > 25) { const n = EMOTES.length; let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; const s = Math.round(a / (Math.PI * 2) * n) % n; if (s !== wheelSel) { wheelSel = s; renderWheel(); } } } }, { passive: true });
addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !(typeof chatOpen === 'function' && chatOpen())) openWheel(false); if (e.code === 'Digit8') pendingEmote = EMO_BASE; if (e.code === 'Digit9') pendingEmote = EMO_BASE + 1; if (e.code === 'Digit0') pendingEmote = EMO_BASE + 2; });
addEventListener('keyup', e => { if (e.code === 'KeyG') closeWheel(); });
function padWheelTick() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = pads[0]; if (!gp || !gp.connected) return;
  const up = gp.buttons[12] && gp.buttons[12].pressed;
  if (up && !wheelOpen) openWheel(true);
  if (wheelOpen && padWheel) { const x = gp.axes[2] || 0, y = gp.axes[3] || 0; if (Math.hypot(x, y) > 0.5) { const n = EMOTES.length; let a = Math.atan2(y, x) + Math.PI / 2; if (a < 0) a += Math.PI * 2; const s = Math.round(a / (Math.PI * 2) * n) % n; if (s !== wheelSel) { wheelSel = s; renderWheel(); } } }
  if (!up && wheelOpen && padWheel) closeWheel();
}
{ const bHI = humanInput; humanInput = function (p, dt, pads) { const o = bHI(p, dt, pads); if (pendingEmote !== null && ctlIdx(p) === 0) { o.emote = pendingEmote; pendingEmote = null; } if (wheelOpen && ctlIdx(p) === 0) o.shoot = false; return o; }; }
// clients send theirs through the room
{ const bSE = sendEmote; sendEmote = function (n) { return bSE(n); }; }

// ================= REPLAYS: the last ~10 seconds after a great knockout =================
