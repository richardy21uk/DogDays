const replay = { recs: [], ok: !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream), stream: null, lastSave: -1e9, clips: [] };
function recMime() { for (const m of ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4']) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ''; }
function newRec() {
  const chunks = [], r = new MediaRecorder(replay.stream, { mimeType: recMime() || undefined, videoBitsPerSecond: 2500000 });
  r.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  r.start(1000); return { r, chunks, t0: performance.now() };
}
function replayTick() {
  if (!replay.ok || settings.replays === 'off' || window.__autoLow || settings.quality === 'low' || state === 'menu') { if (replay.recs.length) { replay.recs.forEach(x => { try { x.r.stop(); } catch (e) {} }); replay.recs = []; } return; }
  if (!replay.stream) { try { repCv.width = 960; repCv.height = 540; replay.stream = repCv.captureStream(25); } catch (e) { replay.ok = false; return; } }
  const now = performance.now();
  // two staggered recorders: one is always holding between 6 and 12 seconds of play
  if (replay.recs.length < 2 && (!replay.recs.length || now - replay.recs[0].t0 > 6000)) { try { replay.recs.push(newRec()); } catch (e) { replay.ok = false; } }
  for (let i = replay.recs.length - 1; i >= 0; i--) if (!replay.recs[i].saving && now - replay.recs[i].t0 > 12500) { try { replay.recs[i].r.stop(); } catch (e) {} replay.recs.splice(i, 1); }
}
function saveReplay(why) {
  if (!replay.ok || !replay.recs.length) return;
  const now = performance.now(); if (now - replay.lastSave < 4000) return; replay.lastSave = now;
  const live = replay.recs.filter(x => x.r.state === 'recording' && !x.saving); if (!live.length) return; const rec = live.reduce((a, b) => (a.t0 < b.t0 ? a : b)); rec.saving = true;
  setTimeout(() => {                      // keep rolling a moment past the knockout
    replay.recs = replay.recs.filter(x => x !== rec);
    rec.r.onstop = () => {
      const blob = new Blob(rec.chunks, { type: rec.r.mimeType || 'video/webm' }); if (blob.size < 2000) return;
      const url = URL.createObjectURL(blob); replay.clips.unshift({ url, why, at: new Date() }); while (replay.clips.length > 5) URL.revokeObjectURL(replay.clips.pop().url);
      replayToast(why);
    };
    try { rec.r.stop(); } catch (e) {}
  }, 1500);
}
function replayToast(why) {
  let el = $('replayToast'); if (!el) { el = document.createElement('div'); el.id = 'replayToast'; document.body.appendChild(el); }
  el.innerHTML = `🎬 Replay saved: ${esc(why)} <button id="rtWatch">▶ Watch</button><button id="rtSave">💾 Save</button>`; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 7000);
  $('rtWatch').onclick = () => showReplay(0); $('rtSave').onclick = () => downloadReplay(0);
}
function downloadReplay(i) { const c = replay.clips[i]; if (!c) return; const a = document.createElement('a'); a.href = c.url; a.download = `dogdays-replay-${c.at.toISOString().replace(/[:.]/g, '-').slice(0, 19)}.webm`; document.body.appendChild(a); a.click(); a.remove(); }
function showReplay(i) {
  const c = replay.clips[i]; if (!c) return;
  let ov = $('replayView'); if (!ov) { ov = document.createElement('div'); ov.id = 'replayView'; ov.className = 'overlay'; document.body.appendChild(ov); }
  ov.innerHTML = `<div class="panel" style="width:min(900px,94vw)"><h2>🎬 ${esc(c.why)}</h2><video src="${c.url}" controls autoplay loop playsinline style="width:100%;border-radius:12px;background:#000"></video><div class="row" style="justify-content:center;margin-top:10px"><button id="rvSave">💾 Save clip</button>${navigator.share ? '<button id="rvShare">📤 Share</button>' : ''}<button id="rvClose">Close</button></div></div>`;
  ov.classList.remove('hidden');
  $('rvClose').onclick = () => { ov.classList.add('hidden'); ov.innerHTML = ''; }; $('rvSave').onclick = () => downloadReplay(i);
  const sh = $('rvShare'); if (sh) sh.onclick = async () => { try { const b = await (await fetch(c.url)).blob(); await navigator.share({ files: [new File([b], 'dogdays-replay.webm', { type: b.type })], title: 'DogDays replay' }); } catch (e) {} };
}
addEventListener('keydown', e => { if (e.code === 'KeyP' && state !== 'menu' && !(typeof chatOpen === 'function' && chatOpen())) saveReplay('Clip'); });
{ const bK = kill; kill = function (t, a, cause, ...r) {
  const wasAlive = t.alive; bK(t, a, cause, ...r);
  if (!wasAlive || t.alive || !a || a === t || !localHuman(a)) return;
  const why = a.multi >= 3 ? 'Triple knockout!' : a.multi >= 2 ? 'Double knockout!' : a.streak >= 3 ? `${a.streak} in a row!` : ['bomb', 'cluster', 'strike', 'charge'].includes(cause) || (a.specCd > 0 && cause !== 'bite' && !WEAPONS[cause]) ? 'Big knockout!' : null;
  if (why) saveReplay(why);
}; }

// ================= GAMEPADS: rumble, per-player panels, button prompts =================
