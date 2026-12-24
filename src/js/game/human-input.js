// 13. HUMAN INPUT
// =====================================================================
function humanInput(p, dt, pads) {
  const ci = ctlIdx(p), k = KEYMAP[ci] || KEYMAP[0], out = { mx: 0, mz: 0, shoot: false, reload: false, dash: false, bite: false, bomb: false, special: false, emote: null, bombDist: null };
  if (ci < 0) return out;
  if (chatOpen() || !$('settings').classList.contains('hidden')) return out;
  if (keys[k.up]) out.mz -= 1; if (keys[k.down]) out.mz += 1;
  if (keys[k.left]) out.mx -= 1; if (keys[k.right]) out.mx += 1;
  if (keys[k.reload]) out.reload = true;
  if (keys[k.dash] || (ci === 0 && keys['ShiftRight'])) out.dash = true;
  if (keys[k.bite]) out.bite = true;
  if (keys[k.bomb]) out.bomb = true;
  if (keys[k.special]) out.special = true;
  if (ci === 0) {
    p.angle = Math.atan2(mouseWorld.x - p.x, mouseWorld.z - p.z);
    if (mouseDown) out.shoot = true;
    if (mouseRight) out.bite = true;
    for (let i = 0; i < 7; i++) if (keys['Digit' + (i + 1)]) { out.emote = i; keys['Digit' + (i + 1)] = false; }
    if (out.bomb || out.special) out.bombDist = Math.hypot(mouseWorld.x - p.x, mouseWorld.z - p.z);
    if (touch.active) {
      if (Math.hypot(touch.mx, touch.mz) > 0.15) { out.mx = touch.mx; out.mz = touch.mz; }
      if (touch.aiming) { p.angle = Math.atan2(touch.ax, touch.az); if (touch.fire) out.shoot = true; }
      out.bite = out.bite || touch.bite; out.dash = out.dash || touch.dash; out.special = out.special || touch.special; out.reload = out.reload || touch.reload;
      if (touch.bomb) { out.bomb = true; out.bombDist = 4 + touch.aimMag * 16; }
    }
  } else {
    if (keys[k.tl]) p.angle += 0.075 * dt;
    if (keys[k.tr]) p.angle -= 0.075 * dt;
    if (keys[k.shoot]) out.shoot = true;
  }
  const gp = pads[ci];
  if (gp && gp.connected) {
    const ax = i => gp.axes[i] || 0, bt = i => gp.buttons[i] && gp.buttons[i].pressed;
    if (Math.abs(ax(0)) > 0.2 || Math.abs(ax(1)) > 0.2) { out.mx = ax(0); out.mz = ax(1); }
    if (Math.hypot(ax(2), ax(3)) > 0.3) { p.angle = Math.atan2(ax(2), ax(3)); if (out.bomb) out.bombDist = null; }
    if (bt(7) || bt(0)) out.shoot = true;
    if (bt(2)) out.reload = true;
    if (bt(1) || bt(4)) out.dash = true;
    if (bt(5)) out.bite = true;
    if (bt(6)) { out.bomb = true; if (ci !== 0 || Math.hypot(ax(2), ax(3)) > 0.3) out.bombDist = null; }
    if (bt(3)) { out.special = true; out.bombDist = null; }
  }
  return out;
}

// =====================================================================
