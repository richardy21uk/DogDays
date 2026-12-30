// =====================================================================
// THE DESKTOP VERSION. Only does anything inside the DogDays app (see desktop/): a way to quit, proper full screen, and words that fit
// =====================================================================
const DESK = window.dogdaysDesktop && window.dogdaysDesktop.v === 1 ? window.dogdaysDesktop : null;
if (DESK) {
  document.body.classList.add('desk'); const q = mkEl('button', '', 'Quit'); q.id = 'quitGame'; const nav = document.querySelector('#menu .mxNav'); if (nav) nav.appendChild(q); let sure = 0; q.addEventListener('click', () => { if (netRole === 'host' && players.some(p => p.remotePeer) && performance.now() - sure > 4000) { sure = performance.now(); q.textContent = 'Friends are here. Quit?'; setTimeout(() => { q.textContent = 'Quit'; }, 4000); return; } DESK.quit(); });
  // the window's own full screen, so Escape opens the pause menu and doesn't drop you out to the desktop
  { const old = $('fsBtn'), b = old.cloneNode(true), mark = on => { b.textContent = on ? '⛶ Leave full screen' : '⛶ Full screen'; b.classList.toggle('sel', on); b.dataset.on = on ? 1 : ''; }; b.disabled = false; old.replaceWith(b); b.addEventListener('click', () => DESK.setFull(!b.dataset.on)); DESK.onFull(mark); Promise.resolve(DESK.isFull()).then(mark); }
  DESK.onAway(() => autoPause());
  const swap = (sel, from, to) => { const r = document.querySelector(sel); if (!r) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.includes(from)) w.currentNode.data = w.currentNode.data.replace(from, to); };
  swap('#credits', 'saved in this browser only', 'saved on this computer, and in Steam Cloud if you use it'); swap('#settings', 'live in this browser. Back them up to move to another one.', 'are saved by themselves. Back them up if you’d like a copy.'); swap('#settings', 'live in this browser', 'are saved on this computer');
}
