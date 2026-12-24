// Everything goes through a final limiter, so a pile-up of explosions gets squashed instead of crackling
const limiter = audioCtx.createDynamicsCompressor(); limiter.threshold.value = -5; limiter.knee.value = 3; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.12;
const outTrim = audioCtx.createGain(); outTrim.gain.value = 0.82; comp.disconnect(); comp.connect(limiter); limiter.connect(outTrim); outTrim.connect(audioCtx.destination);
// Sounds come from where they happen: left or right, and softer further away
const sfxBuses = new Map();
function busAt(x, z) {
  const e = earAt(x, z), pan = Math.round(e.pan * 5) / 5, vol = Math.round(e.vol * 6) / 6, k = pan + '|' + vol;
  if (!sfxBuses.has(k)) { const g = audioCtx.createGain(), air = audioCtx.createBiquadFilter(); g.gain.value = vol * vol; air.type = 'lowpass'; air.Q.value = 0.3; air.frequency.value = Math.min(20000, 1600 * Math.pow(12.5, vol)); g.connect(air); if (audioCtx.createStereoPanner) { const p = audioCtx.createStereoPanner(); p.pan.value = pan; air.connect(p); p.connect(sfxGain); } else air.connect(sfxGain); /* far away is duller as well as quieter */ sfxBuses.set(k, g); }
  return sfxBuses.get(k);
}
function speedMul(p) { return speedMul0(p); }
function soundAt(x, z, fn) { if (state === 'menu' || !Number.isFinite(x + z)) return fn(); const o = sfxOut; sfxOut = busAt(x, z); try { return fn(); } finally { sfxOut = o; } }
{ const b = explosionFx; explosionFx = function (x, z, s) { return soundAt(x, z, () => b(x, z, s)); }; }
// menu clicks, a heartbeat when you're nearly out, and a sting when you go down
const ui = {};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button, summary, input[type=checkbox]'); if (!b || audioCtx.state !== 'running') return;
  if (b.id === 'startBtn' || b.id === 'againBtn') ui.start(); else if (b.classList.contains('breedBtn')) { ui.pick(); sfx.bark(hostSlot, 'blaster'); } else if (b.closest('.row')) ui.pick(); else ui.tap(); }, true);
$('sfxVol').addEventListener('change', () => ui.pick());
let beatT = 0;
function playerCues(dt) {
  const me = localDog(); if (!me || audioCtx.state !== 'running') return;
    if (state === 'playing' && me.alive && me.hp < 30) { beatT -= dt; if (beatT <= 0) { beatT = 34 + me.hp; wplay('heart', 0.75, 1, 0); } } else beatT = 0;
}
// quiet background for each arena, so it isn't dead silent under the music
const ARENA_AMB = { park: { f: 520, v: 0.02, lfo: 0.09, say: 'birds' }, yard: { f: 480, v: 0.018, lfo: 0.07, say: 'birds' }, snow: { f: 430, q: 1.6, v: 0.06, lfo: 0.06 }, beach: { f: 620, v: 0.09, lfo: 0.11, say: 'gulls' }, night: { f: 210, v: 0.05, lfo: 0.05, say: 'crickets' },
  rooftop: { f: 240, v: 0.07, lfo: 0.05, say: 'city' }, show: { f: 760, q: 0.6, v: 0.035, lfo: 0.13 }, vet: { f: 170, v: 0.045, lfo: 0.03, say: 'vet' }, kitchen: { f: 190, v: 0.05, lfo: 0.03, say: 'kitchen' } };
const AMB_SAY = {};
let amb = null, ambT = 200;
function ambience(dt) {
  if (audioCtx.state !== 'running') return;
  const a = state === 'menu' ? null : ARENA_AMB[themeKey];
  if (!amb) { const len = audioCtx.sampleRate * 5, b = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { l = l * 0.97 + (dice() * 2 - 1) * 0.12; d[i] = l; } for (let i = 0; i < 8000; i++) { const k = i / 8000; d[i] = d[i] * k + d[len - 8000 + i] * (1 - k); }   // soft seam where it loops
    const s = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (len - 8000) / audioCtx.sampleRate; f.type = 'bandpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxGain); s.start(); amb = { f, g }; }
  const t = audioCtx.currentTime, wx = a && WX_AMB[weather], gk = 1 + GUST.v * 0.9; let v = a ? a.v * (0.65 + 0.35 * Math.sin(t * a.lfo * 6.28)) : 0;
  amb.g.gain.setTargetAtTime(wx ? wx[1] * gk : v * 1.4, t, 0.6); amb.f.frequency.setTargetAtTime(wx ? wx[0] * (0.8 + 0.2 * gk) : a ? a.f * (0.85 + 0.3 * Math.sin(t * a.lfo * 4.1)) : 400, t, 0.6); amb.f.Q.value = wx ? wx[2] : a && a.q ? a.q : 0.5;
  if (a && a.say && !paused && !isRain()) { ambT -= dt; if (ambT <= 0) { ambT = rand(180, 520); soundAt(camLook.x + rand(-24, 24), camLook.z - 10, AMB_SAY[isOut(themeKey) && tod === 'night' && a.say !== 'city' ? 'crickets' : a.say === 'crickets' ? 'city' : a.say]); } }
}

// ================= DOGDAYS: MUSIC =================
const musicLP = audioCtx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 19000; musicLP.Q.value = 0.4;
const musicDuck = audioCtx.createGain(); musicBus.disconnect(); musicBus.connect(musicLP); musicLP.connect(musicDuck); musicDuck.connect(musicGain);
const trackGain = audioCtx.createGain(); musicBus.disconnect(); musicBus.connect(trackGain); trackGain.connect(musicLP);
// "Dog Days": the new theme tune, a sunny neon synth number with the dogs on backing vocals
// the music reacts: muffled while paused or knocked out, more urgent when it's down to the last few
let duckUntil = 0;
let musicMood = () => {};
onFrame(function (dt, t) { try { playerCues(dt); ambience(dt); musicMood(); } catch (e) { if (!window.__warned) { window.__warned = 1; console.warn(e); } } });

// ================= HOLDING THE GUN =================
