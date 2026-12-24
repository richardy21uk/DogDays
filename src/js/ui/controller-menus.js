const padNav = { prev: {}, rep: 0, el: null, at: null };
function padNavPress(what) {
  const open = [...document.querySelectorAll('.overlay')].filter(o => !o.classList.contains('hidden') && getComputedStyle(o).visibility !== 'hidden' && o.offsetParent !== undefined);
  const top = ['settings', 'wardrobe', 'editor', 'pause'].map(id => open.find(o => o.id === id)).find(Boolean) || open[open.length - 1];
  if (what === 'start') { if (state === 'menu') { if (top && top.id === 'menu') $('startBtn').click(); } else if (state === 'matchEnd') { const a = $('againBtn'); if (a.offsetWidth) a.click(); } else togglePause(); return; }
  if (!top) return;
  if (what === 'b') { if (top.id === 'menu' || top.id === 'end') return; if (top.id !== 'endScreen' && top.id !== 'joinPanel') { const c = [...top.querySelectorAll('button')].find(x => /^\W*(done|close|back|resume)\W*$/i.test(x.textContent)); c ? c.click() : togglePause(); } return; }
  const items = [...top.querySelectorAll('button, select, input:not([type=text]):not(.txt), summary')].filter(e => !e.disabled && e.offsetWidth && e.offsetHeight && !e.closest('.hidden') && (e.tagName === 'SUMMARY' || !e.closest('details:not([open])'))); if (!items.length) return;
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  let cur = items.includes(padNav.el) ? padNav.el : null;
  if (!cur) { const first = padNav.at && padNav.top === top.id ? items.slice().sort((a, c) => Math.hypot(mid(a)[0] - padNav.at[0], mid(a)[1] - padNav.at[1]) - Math.hypot(mid(c)[0] - padNav.at[0], mid(c)[1] - padNav.at[1]))[0] : top.querySelector('.big:not(.hidden)') || items[0]; cur = first; if (what !== 'a') { padFocus(cur, top); return; } }
  if (what === 'a') { const at = mid(cur); cur.click(); padNav.at = at; return; }
  if ((what === 'l' || what === 'r') && (cur.tagName === 'SELECT' || cur.type === 'range')) {
    const d = what === 'r' ? 1 : -1; if (cur.tagName === 'SELECT') cur.selectedIndex = clamp(cur.selectedIndex + d, 0, cur.options.length - 1); else cur.value = +cur.value + d * 5;
    cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
  const [cx, cy] = mid(cur), dx = what === 'r' ? 1 : what === 'l' ? -1 : 0, dy = what === 'd' ? 1 : what === 'u' ? -1 : 0; let best = null, bs = 1e9;
  for (const e of items) { if (e === cur) continue; const [x, y] = mid(e), along = (x - cx) * dx + (y - cy) * dy, off = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx); if (along < 6) continue; const sc = along + off * 2.2; if (sc < bs) { bs = sc; best = e; } }
  if (best) padFocus(best, top);
}
function padFocus(e, top) { document.querySelectorAll('.padSel').forEach(x => x.classList.remove('padSel')); e.classList.add('padSel'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); padNav.el = e; padNav.top = top.id; padNav.at = [r.left + r.width / 2, r.top + r.height / 2]; ui.tap(); }
function padMenuTick() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of pads) {
    if (!gp || !gp.connected) continue;
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const now = { a: b(0), b: b(1), start: b(9), u: b(12) || ay < -0.6, d: b(13) || ay > 0.6, l: b(14) || ax < -0.6, r: b(15) || ax > 0.6 }, was = padNav.prev[gp.index] || now;
    const inMenu = paused || state === 'menu' || state === 'matchEnd' || !$('pause').classList.contains('hidden');
    for (const k in now) { const dir = 'udlr'.includes(k); if (!now[k]) { if (dir) padNav[k + gp.index] = 0; continue; }
      const t = performance.now(); let hit = !was[k]; if (dir) { if (hit) padNav[k + gp.index] = t + 380; else if (padNav[k + gp.index] && t > padNav[k + gp.index]) { hit = true; padNav[k + gp.index] = t + 110; } }
      if (hit && (inMenu || k === 'start')) padNavPress(k); }
    padNav.prev[gp.index] = now;
  }
}
(function padLoop() { requestAnimationFrame(padLoop); try { padMenuTick(); } catch (e) { if (!padNav.warned) { padNav.warned = 1; console.warn(e); } } })();
addEventListener('mousemove', () => { if (padNav.el) { padNav.el.classList.remove('padSel'); padNav.el = null; } }, { passive: true });

// ================= PACING AND FAIR STARTS =================
