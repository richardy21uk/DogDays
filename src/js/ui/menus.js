// 19. MENUS
// =====================================================================
function selRow(rowId, attr, value) { document.querySelectorAll(`#${rowId} button`).forEach(b => b.classList.toggle('sel', b.dataset[attr] === value)); }
$('modeRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.mode; selRow('modeRow', 'mode', mode); lastCardSig = ''; spawnAll(); });
$('diffRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; difficulty = b.dataset.diff; store('diff', difficulty); selRow('diffRow', 'diff', difficulty); });
$('goreRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; gore = b.dataset.gore; store('gore', gore); selRow('goreRow', 'gore', gore); if (gore !== 'full') clearDecals(); });
selRow('diffRow', 'diff', difficulty); selRow('goreRow', 'gore', gore);
$('startBtn').addEventListener('click', e => { e.currentTarget.blur(); startMatch(); });
$('againBtn').addEventListener('click', e => { e.currentTarget.blur(); startMatch(); });
$('menuBtn').addEventListener('click', e => { e.currentTarget.blur(); if (netRole === 'client') leaveGame(); else goMenu(); });
$('resumeBtn').addEventListener('click', e => { e.currentTarget.blur(); togglePause(); });
$('quitBtn').addEventListener('click', e => { e.currentTarget.blur(); if (netRole === 'client') leaveGame(); else goMenu(); });
$('musicVol').value = musicVol; $('sfxVol').value = sfxVol;
$('musicVol').addEventListener('input', e => { musicVol = +e.target.value; store('music', musicVol); applyVolumes(); });
$('sfxVol').addEventListener('input', e => { sfxVol = +e.target.value; store('sfx', sfxVol); applyVolumes(); });
function togglePause() {
  if (!$('settings').classList.contains('hidden')) { hide('settings'); return; }
  if (!$('wardrobe').classList.contains('hidden')) { hide('wardrobe'); return; }
  if (state === 'menu' || state === 'matchEnd') return;
  if (netRole === 'client') { $('pause').classList.toggle('hidden'); return; }
  paused = !paused;
  if (netRole === 'host') { if (paused) showCenter('⏸', 'The host paused the game', 0); else hideCenter(); }
  if (paused) { show('pause'); mouseDown = mouseRight = false; } else hide('pause');
  musicGain.gain.value = (musicVol / 100) * 0.5 * (paused ? 0.4 : 1);
}

// =====================================================================
