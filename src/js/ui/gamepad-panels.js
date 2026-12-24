function padFor(p) { const ci = ctlIdx(p); if (ci < 0) return null; const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = pads[ci]; return gp && gp.connected ? gp : null; }
function rumble(p, strong, weak, ms) { if (settings.rumble === 'off') return; const gp = padFor(p); const va = gp && gp.vibrationActuator; if (va && va.playEffect) va.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => {}); }
{ const bD = damage; damage = function (t, amt, attacker, dx, dz, cause) {
  const hp0 = t.hp; bD(t, amt, attacker, dx, dz, cause); const lost = hp0 - t.hp;
  if (lost > 0 && localHuman(t)) rumble(t, 0.25 + lost / 40, 0.5, 90 + lost * 3);
  if (lost > 0 && attacker && attacker !== t && localHuman(attacker)) rumble(attacker, 0, 0.25, 50);
}; }
const PAD_STYLES = {
  xbox: { shoot: 'RT', reload: 'X', dash: 'B', bite: 'RB', bomb: 'LT', special: 'Y', emote: '↑', move: 'L-stick', aim: 'R-stick' },
  ps: { shoot: 'R2', reload: '□', dash: '○', bite: 'R1', bomb: 'L2', special: '△', emote: '↑', move: 'L-stick', aim: 'R-stick' },
  nin: { shoot: 'ZR', reload: 'Y', dash: 'A', bite: 'R', bomb: 'ZL', special: 'X', emote: '↑', move: 'L-stick', aim: 'R-stick' },
};
function padStyle(gp) { const id = (gp && gp.id || '').toLowerCase(); if (/054c|playstation|dualsense|dualshock|wireless controller/.test(id)) return 'ps'; if (/057e|nintendo|pro controller|joy-con/.test(id)) return 'nin'; return 'xbox'; }
const padBar = document.createElement('div'); padBar.id = 'padPanels'; document.body.appendChild(padBar);
function padPanels() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : [];
  const locals = players.filter((p, i) => i < cfg.players && localHuman(p) && netRole !== 'client');
  const show = (state === 'playing' || state === 'countdown') && (pads.length > 0 || locals.length > 1);
  padBar.style.display = show ? '' : 'none'; if (!show) return;
  const html = locals.map(p => {
    const gp = padFor(p), st = PAD_STYLES[padStyle(gp)], hp = Math.max(0, Math.round(p.hp)), w = WEAPONS[p.weapon];
    const ammo = w ? `${weaponTag(p.weapon)} ${p.mag}/${w.mag}` : '';
    const prompt = gp ? `<span class="pp">${st.shoot} fire · ${st.dash} dash · ${st.bite} bite · ${st.bomb} bomb · ${st.special} special · ${st.reload} reload · ${st.emote} emotes</span>` : '<span class="pp">⌨️ keyboard</span>';
    return `<div class="pcard" style="--c:${ringHex(p)}"><b>${esc(tagName(p))}</b> ${gp ? '🎮' : ''}<div class="phb"><i style="width:${hp}%"></i></div><span>${hp} HP · ${ammo}</span>${prompt}</div>`;
  }).join('');
  if (padBar._h !== html) { padBar._h = html; padBar.innerHTML = html; }
}

// ================= UNLOCK SHOP: earn bones, buy wardrobe items =================
