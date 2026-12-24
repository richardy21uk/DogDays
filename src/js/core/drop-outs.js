function autoPause() { if (netRole === 'local' && (state === 'playing' || state === 'countdown') && !paused) togglePause(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
addEventListener('gamepaddisconnected', autoPause);
{ const note = document.createElement('div'); note.id = 'gfxLost'; note.className = 'hidden'; note.setAttribute('role', 'alert'); note.innerHTML = '<div class="panel"><h2>Graphics paused</h2><p>Your graphics card reset. The game will carry on in a moment.</p><button class="big">Reload</button></div>'; note.querySelector('button').onclick = () => location.reload(); document.body.appendChild(note);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); autoPause(); note.classList.remove('hidden'); });
  renderer.domElement.addEventListener('webglcontextrestored', () => { note.classList.add('hidden'); renderer.shadowMap.needsUpdate = true; }); }

// ================= MENUS ON A CONTROLLER: stick or d-pad to move, A to choose, B to go back, Start to play or pause =================
