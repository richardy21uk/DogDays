// 2. AUDIO: SFX + PER-STAGE SOUNDTRACK
// =====================================================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const master = audioCtx.createGain(); master.connect(audioCtx.destination);
const comp = audioCtx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
master.disconnect(); master.connect(comp); comp.connect(audioCtx.destination);
const sfxGain = audioCtx.createGain(); sfxGain.connect(master);
const musicGain = audioCtx.createGain(); musicGain.connect(master);
const musicBus = audioCtx.createGain(); musicBus.connect(musicGain);
function makeImpulse(sec) {
  const len = Math.floor(audioCtx.sampleRate * sec), b = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (dice() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  return b;
}
const reverb = audioCtx.createConvolver(); reverb.buffer = makeImpulse(2.3); reverb.connect(master);
const musicRev = audioCtx.createGain(); musicRev.gain.value = 0.22; musicGain.connect(musicRev); musicRev.connect(reverb);
const sfxRev = audioCtx.createGain(); sfxRev.gain.value = 0.1; sfxGain.connect(sfxRev); sfxRev.connect(reverb);
let musicVol = clamp(load('music', 45), 0, 100), sfxVol = clamp(load('sfx', 80), 0, 100);
function applyVolumes() { musicGain.gain.value = (musicVol / 100) * 0.5; sfxGain.gain.value = sfxVol / 100; }
applyVolumes();
function ensureAudio() { if (audioCtx.state === 'suspended') audioCtx.resume(); }

const noiseBuf = (() => {
  const b = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = dice() * 2 - 1;
  return b;
})();
let sfxOut = null;   // where the current sound effect should go (set by soundAt)

// Layered "wuh-ROOF" bark
const BREED_VOICE = [[255, 0.22, 1150], [285, 0.18, 1280], [210, 0.34, 920], [168, 0.25, 780], [300, 0.2, 1250], [215, 0.14, 880], [140, 0.42, 680], [330, 0.15, 1380]];
let playBark = () => {};
const SFX_NAMES = ['bark', 'shot', 'hit', 'impact', 'boom', 'throwB', 'yelp', 'chomp', 'squeak', 'boing', 'whoosh', 'splat', 'pickup', 'heal', 'reloadStart', 'reloadDone', 'shift', 'beep', 'go', 'fanfare', 'zone', 'wall', 'shieldHit', 'stinkS', 'hiss', 'howl', 'laugh', 'power'];
const sfx = Object.fromEntries(SFX_NAMES.map(n => [n, () => {}]));      // filled in by the sound sections further down
function fx(name, ...args) { sfx[name](...args); if (netRole === 'host') netEvents.push(['s', name, ...args]); }

// ---------------------------------------------------------------------
// Soundtrack: a small sequencer with synth instruments and one tune per stage
// ---------------------------------------------------------------------
function parseBar(str) {
  const tok = str.trim().split(/\s+/), notes = [];
  tok.forEach((t, i) => {
    if (t === '-') { if (notes.length) notes[notes.length - 1].len++; }
    else if (t !== '.') notes.push({ step: i, deg: +t, len: 1 });
  });
  return notes;
}
const TRACKS = new Set(['menu', 'victory', 'park', 'yard', 'snow', 'beach', 'night', 'vet', 'kitchen', 'show', 'rooftop']);

const mus = { key: null, song: null, next: 0, step: 0, pending: null };
let musicOn = false;
function setMusic(key) { if (TRACKS.has(key) && key !== mus.key && key !== mus.pending) mus.pending = key; }
function unlockMusic() { ensureAudio(); if (!musicOn) { musicOn = true; if (!mus.key && !mus.pending) setMusic(state === 'menu' ? 'menu' : (themeKey || 'menu')); } }
window.addEventListener('pointerdown', unlockMusic);
window.addEventListener('keydown', unlockMusic);

// =====================================================================
