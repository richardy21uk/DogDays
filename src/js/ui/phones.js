document.body.classList.toggle('touch', touchMode);
{ const hint = document.createElement('div'); hint.id = 'rotateHint'; hint.textContent = '📱 Turn your phone sideways for a wider view'; document.body.appendChild(hint); setTimeout(() => hint.remove(), 600000); }
function fitScreen() {
  const a = innerWidth / innerHeight;
  document.body.classList.toggle('portrait', a < 0.9);
  // a tall, narrow screen sees more of the arena with a wider lens
  const fov = a < 1 ? Math.min(78, 50 + (1 - a) * 46) : 50;
  if (state === 'menu' && Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
addEventListener('resize', fitScreen); addEventListener('orientationchange', () => setTimeout(fitScreen, 250)); fitScreen();
// sound starts on the first tap (phones block it until then)
['touchstart', 'pointerdown'].forEach(ev => addEventListener(ev, () => { try { ensureAudio(); } catch (e) {} }, { passive: true, once: false }));
// phones start on the lighter graphics, auto quality can still step up or down from there
if (touchMode && settings.quality === 'auto' && (Math.min(screen.width, screen.height) < 600 || (navigator.deviceMemory && navigator.deviceMemory <= 4))) { window.__autoLow = true; try { applyQuality(); } catch (e) {} }
// an emote button next to the action buttons; tap it, then tap an emote
{ const tb = document.getElementById('tbtns'); if (tb) { const b = document.createElement('button'); b.textContent = '😀'; b.setAttribute('aria-label', 'Emotes'); tb.appendChild(b);
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (wheelOpen) { wheelSel = -1; closeWheel(); } else { openWheel(true); padWheel = false; } }, { passive: false }); }
  wheel.addEventListener('touchstart', e => { const el = e.target.closest('.we'); if (!el) return; e.preventDefault(); e.stopPropagation(); wheelSel = [...wheel.querySelectorAll('.we')].indexOf(el); closeWheel(); }, { passive: false }); }
// keep the phone awake during a match
let wakeLock = null;
async function keepAwake(on) { try { if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; } } catch (e) {} }
{ let lastPlay = null; onFrame(function (dt, t) { const play = state !== 'menu'; if (play !== lastPlay) { lastPlay = play; if (touchMode) keepAwake(play); } }); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && touchMode && state !== 'menu') keepAwake(true); });
// no double-tap zoom or pinch zoom getting in the way of play
document.addEventListener('gesturestart', e => e.preventDefault());
let lastTouchEnd = 0; document.addEventListener('touchend', e => { const now = Date.now(); if (now - lastTouchEnd < 320 && e.target.closest && !e.target.closest('input, textarea, select')) e.preventDefault(); lastTouchEnd = now; }, { passive: false });


// kill cam also when the last knockout happened outside the main update (arena events, network, tests)
{ let kcPrev = state; onFrame(function (dt, t) { 
  if (netRole !== 'client' && kcPrev === 'playing' && (state === 'roundEnd' || state === 'matchEnd') && !killcam && lastKill && performance.now() - lastKill.at < 1500 && !practice) startKillcam(lastKill.x, lastKill.z);
  kcPrev = state; }); }




// ================= THEMED ARENA WALLS =================
