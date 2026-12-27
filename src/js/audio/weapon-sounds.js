// 54. WEAPON SOUNDS: made once from layers (snap, body, character, moving parts, tail), three takes of each,
//     so no two shots are quite the same. Your own dog's bark still goes on top.
// =====================================================================
const WS_SR = Math.min(48000, audioCtx.sampleRate);
function wsynth(dur, seed, build) {
  const N = Math.ceil(dur * WS_SR), out = new Float32Array(N), r = mkRng(seed), T = Math.PI * 2, ex = Math.exp;
  const env = (t, a, k) => (t < a ? t / a : 1) * ex(-Math.max(0, t - a) * k);
  const L = {
    r, j: w => 1 + (r() * 2 - 1) * w,
    // filtered noise that sweeps from f0 to f1. type: lp, bp, hp. k: how fast it dies. am: flutter [rate, depth]
    nz(t0, len, f0, f1, v, { type = 'bp', q = 0.9, a = 0.0008, k = 5 / len, drive = 0, am = null } = {}) {
      const i0 = Math.floor(t0 * WS_SR), n = Math.min(N - i0, Math.floor(len * WS_SR)); let lo = 0, bd = 0; const kq = 1 / q;
      for (let i = 0; i < n; i++) { const t = i / WS_SR, f = f0 * Math.pow(f1 / f0, i / n), g = Math.tan(Math.PI * Math.min(0.45, f / WS_SR)), h = 1 / (1 + g * (g + kq)), x = r() * 2 - 1, hp = (x - (g + kq) * bd - lo) * h, b = g * hp + bd; bd = g * hp + b; const l = g * b + lo; lo = g * b + l;
        let y = (type === 'lp' ? l : type === 'hp' ? hp : b * kq) * env(t, a, k) * Math.min(1, (n - i) / 200); if (am) y *= 1 - am[1] * (0.5 + 0.5 * Math.cos(T * am[0] * t)); if (drive) y = Math.tanh(y * drive) / Math.tanh(drive); out[i0 + i] += y * v; }
    },
    // a tone that slides. shape: 0 sine, 1 rounder saw. c: how quickly it slides
    sw(t0, len, f0, f1, v, { a = 0.0015, k = 5 / len, c = 1, shape = 0, drive = 0, vib = null } = {}) {
      const i0 = Math.floor(t0 * WS_SR), n = Math.min(N - i0, Math.floor(len * WS_SR)); let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / WS_SR, u = 1 - Math.pow(1 - i / n, c), f = f0 * Math.pow(f1 / f0, u) * (vib ? 1 + vib[1] * Math.sin(T * vib[0] * t) : 1); ph += f / WS_SR; let y = Math.sin(T * ph); if (shape) y = 0.7 * y + 0.35 * Math.sin(T * ph * 2) + 0.2 * Math.sin(T * ph * 3) + 0.1 * Math.sin(T * ph * 5); y *= env(t, a, k) * Math.min(1, (n - i) / 200); if (drive) y = Math.tanh(y * drive) / Math.tanh(drive); out[i0 + i] += y * v; }
    },
    // something solid being knocked: [pitch, ring time, level] for each note it rings at
    kn(t0, modes, v) { const i0 = Math.floor(t0 * WS_SR); for (const [f, d, a] of modes) { const n = Math.min(N - i0, Math.floor(d * 5 * WS_SR)), w = T * f * L.j(0.02) / WS_SR; for (let i = 0; i < n; i++) out[i0 + i] += Math.sin(w * i) * ex(-i / WS_SR / d) * a * v * Math.min(1, i / 12); } L.nz(t0, 0.006, 3500, 2500, v * 0.5, { type: 'hp', k: 600 }); },
  };
  // a throat: buzzing cords through a mouth. f(t) pitch, a(t) loudness, F the mouth's resonances, rough: growl
  L.vox = (t0, len, f, a, F, rough = 0, v = 1) => { const i0 = Math.floor(t0 * WS_SR), n = Math.min(N - i0, Math.floor(len * WS_SR)), st = F.map(() => [0, 0]), co = F.map(([c, q]) => { const g = Math.tan(Math.PI * Math.min(0.45, c / WS_SR)), k = 1 / q; return [g, k, 1 / (1 + g * (g + k))]; }); let p = r(), jt = 0; for (let i = 0; i < n; i++) { const t = i / WS_SR, d = f(t) * (1 + jt) / WS_SR; p += d; if (p >= 1) { p -= 1; jt = (r() * 2 - 1) * (0.012 + rough * 0.16); } const u = p < d ? p / d : p > 1 - d ? (p - 1) / d : 0, bl = p < d ? u + u - u * u - 1 : p > 1 - d ? u * u + u + u + 1 : 0, x = ((2 * p - 1 - bl) * (1 - rough * 0.35) + (r() * 2 - 1) * (0.05 + rough * 0.7) * (p < 0.5 ? 1 : 0.35)) * a(t); let y = 0; for (let j = 0; j < F.length; j++) { const s = st[j], [g, k, h] = co[j], hp = (x - (g + k) * s[1] - s[0]) * h, b = g * hp + s[1]; s[1] = g * hp + b; const lw = g * b + s[0]; s[0] = g * b + lw; y += b * k * F[j][2]; } out[i0 + i] += y * v * Math.min(1, (n - i) / 200); } };
  build(L);
  // tidy: no rumble you can't hear, gentle squash, silent ends, same peak for every take
  let lo = 0, pk = 1e-6; const hc = 1 - ex(-T * 32 / WS_SR); for (let i = 0; i < N; i++) { lo += (out[i] - lo) * hc; out[i] = Math.tanh((out[i] - lo) * 1.1); pk = Math.max(pk, Math.abs(out[i])); }
  const fd = Math.min(N, Math.floor(0.02 * WS_SR)); for (let i = 0; i < N; i++) out[i] *= 0.9 / pk * (i > N - fd ? (N - i) / fd : 1);
  return out;
}
const WOOD = [[410, 0.022, 0.8], [980, 0.014, 0.5], [1720, 0.009, 0.35]], PLAS = [[1250, 0.012, 0.6], [2150, 0.009, 0.5], [3400, 0.006, 0.3]], TIN = [[1180, 0.05, 0.4], [2630, 0.04, 0.35], [4120, 0.026, 0.28], [5900, 0.016, 0.2]], CLK = [[2400, 0.004, 0.7], [3900, 0.003, 0.5]], BONE = [[720, 0.03, 0.7], [1580, 0.022, 0.55], [2710, 0.013, 0.4]];
// name: [length, loudness, takes, recipe]
const WREC = {
  // ---- firing ----
  blaster: [0.42, 0.66, 3, l => { l.nz(0, 0.012, 3200, 1500, 0.5, { k: 300 }); l.sw(0, 0.2, 265 * l.j(0.05), 52, 0.95, { k: 17, c: 2.2, drive: 1.6 }); l.nz(0, 0.15, 520, 2500, 0.55, { q: 1.6, a: 0.012, k: 20 }); l.sw(0.004, 0.13, 640, 210, 0.16, { shape: 1, k: 26 }); l.nz(0.03, 0.36, 900, 260, 0.2, { q: 0.7, a: 0.03, k: 11, am: [23, 0.55] }); }],
  kibble: [0.95, 0.74, 3, l => { l.nz(0, 0.02, 7000, 3000, 1.0, { type: 'hp', k: 240 }); l.nz(0, 0.32, 3600 * l.j(0.1), 260, 1.25, { type: 'lp', k: 15, drive: 2.4 }); l.sw(0, 0.26, 165, 36, 1.1, { k: 13, c: 2.5, drive: 2 }); for (let i = 0; i < 15; i++) l.kn(0.02 + l.r() * 0.2, [[1500 + l.r() * 2800, 0.006, 0.5], [900 + l.r() * 900, 0.009, 0.4]], 0.24 * (1 - i / 22)); l.nz(0.08, 0.5, 700, 180, 0.22, { type: 'lp', a: 0.05, k: 8 }); l.kn(0.44, PLAS, 0.2); l.nz(0.44, 0.09, 1500, 2600, 0.12, { q: 2, a: 0.01, k: 22 }); l.kn(0.6, [...WOOD, ...PLAS], 0.26); }],
  tennis: [0.42, 0.66, 3, l => { l.nz(0, 0.05, 2600, 700, 0.9, { q: 0.8, k: 60, drive: 1.5 }); l.sw(0, 0.11, 540 * l.j(0.05), 118, 1.0, { k: 26, c: 2 }); l.kn(0.002, [[186, 0.05, 0.6], [372, 0.036, 0.4], [561, 0.024, 0.3]], 0.6); l.nz(0.03, 0.3, 5200, 2200, 0.2, { type: 'hp', a: 0.01, k: 15 }); l.kn(0.2, PLAS, 0.1); }],
  squeaky: [0.5, 0.48, 3, l => { const f = 900 * l.j(0.08); l.nz(0, 0.03, 2400, 900, 0.7, { k: 120 }); l.sw(0, 0.07, 300, 90, 0.6, { k: 40 }); l.sw(0.006, 0.09, f, f * 1.95, 0.6, { shape: 1, a: 0.006, k: 8, vib: [55, 0.03] }); l.sw(0.095, 0.15, f * 1.95, f * 0.82, 0.5, { shape: 1, a: 0.004, k: 11, vib: [48, 0.04] }); l.nz(0.01, 0.2, 2600, 4200, 0.16, { q: 3, k: 14 }); l.nz(0.05, 0.42, 1100, 3000, 0.16, { q: 0.8, a: 0.05, k: 7 }); }],
  bone: [0.46, 0.76, 3, l => { l.kn(0, BONE, 0.32); l.nz(0, 0.42, 420, 1700 * l.j(0.1), 1.0, { q: 1.3, a: 0.045, k: 8, am: [15, 0.72] }); l.nz(0.01, 0.2, 2600, 5200, 0.16, { type: 'hp', a: 0.03, k: 14 }); l.sw(0, 0.16, 150, 66, 0.45, { k: 18 }); }],
  frisbee: [0.48, 0.72, 3, l => { l.kn(0, PLAS, 0.5); l.nz(0, 0.09, 1200, 4600, 0.9, { q: 1.4, a: 0.01, k: 26 }); l.nz(0.04, 0.42, 1900, 950, 0.55, { q: 2.2, a: 0.05, k: 8, am: [27, 0.6] }); l.sw(0.02, 0.36, 410 * l.j(0.05), 520, 0.13, { a: 0.03, k: 8, vib: [27, 0.05] }); }],
  flea: [0.09, 0.42, 5, l => { l.sw(0, 0.035, 2100 * l.j(0.16), 620, 0.7, { k: 90, shape: 1 }); l.nz(0, 0.025, 5200, 3000, 0.7, { k: 150 }); l.sw(0, 0.045, 260 * l.j(0.1), 110, 0.55, { k: 70 }); l.kn(0.012, [[1700 * l.j(0.1), 0.007, 0.5]], 0.3); }],
  sniper: [1.35, 0.88, 3, l => { l.nz(0, 0.01, 8000, 5000, 1.3, { type: 'hp', k: 420 }); l.nz(0, 0.22, 6500, 420, 1.4, { type: 'lp', k: 21, drive: 3 }); l.sw(0, 0.36, 230, 38, 1.2, { k: 10, c: 3, drive: 2.2 }); l.nz(0.05, 1.1, 1500, 240, 0.32, { type: 'lp', a: 0.03, k: 4.2 }); l.nz(0.16, 0.3, 1900, 600, 0.15, { q: 0.6, a: 0.02, k: 12 }); l.nz(0.31, 0.3, 1400, 420, 0.08, { q: 0.6, a: 0.02, k: 12 }); l.kn(0.62, [...CLK, ...WOOD], 0.17); l.nz(0.66, 0.08, 1800, 3200, 0.07, { q: 2.5, a: 0.015, k: 25 }); l.kn(0.82, [...WOOD, ...PLAS], 0.22); }],
  hoseOn: [0.3, 0.42, 2, l => { l.kn(0, TIN, 0.2); l.nz(0, 0.28, 700, 3000, 0.8, { a: 0.02, k: 9 }); l.sw(0, 0.1, 210, 90, 0.4, { k: 25 }); }],
  hoseOff: [0.42, 0.3, 2, l => { l.nz(0, 0.24, 2600, 500, 0.6, { a: 0.005, k: 14 }); for (let i = 0; i < 6; i++) l.sw(0.1 + i * 0.05 + l.r() * 0.02, 0.04, 500 + l.r() * 700, 1100 + l.r() * 900, 0.2, { k: 60 }); }],
  // ---- hitting something solid ----
  hit_blaster: [0.26, 0.34, 3, l => { l.sw(0, 0.12, 330 * l.j(0.08), 85, 0.8, { k: 24 }); l.nz(0, 0.2, 2200, 500, 0.6, { q: 1.2, k: 20, am: [38, 0.6] }); }],
  hit_kibble: [0.12, 0.20, 5, l => { l.kn(0, [[1400 + l.r() * 1600, 0.008, 0.6], [2900 + l.r() * 1500, 0.005, 0.4]], 0.7); l.nz(0.005, 0.07, 3600, 1800, 0.3, { k: 50 }); }],
  hit_tennis: [0.2, 0.34, 3, l => { l.sw(0, 0.08, 330 * l.j(0.06), 150, 0.9, { k: 34 }); l.kn(0, [[205, 0.03, 0.6], [640, 0.012, 0.4]], 0.6); l.nz(0, 0.05, 1600, 700, 0.4, { k: 70 }); }],
  hit_squeaky: [0.5, 0.52, 3, l => { l.nz(0, 0.2, 2600, 500, 0.9, { type: 'lp', k: 20, drive: 1.6 }); l.sw(0, 0.16, 190, 52, 0.8, { k: 18 }); const f = 1250 * l.j(0.08); l.sw(0.02, 0.2, f, f * 0.42, 0.5, { shape: 1, k: 9, vib: [34, 0.06] }); l.nz(0.05, 0.36, 5200, 3000, 0.12, { type: 'hp', k: 10 }); }],
  hit_bone: [0.24, 0.42, 3, l => { l.kn(0, BONE, 0.9); l.kn(0.055 + l.r() * 0.02, BONE.map(m => [m[0] * 1.12, m[1], m[2]]), 0.35); l.nz(0, 0.06, 1700, 700, 0.4, { k: 60 }); }],
  hit_frisbee: [0.24, 0.38, 3, l => { l.kn(0, [[930, 0.03, 0.6], ...PLAS], 0.9); l.nz(0, 0.05, 4200, 2200, 0.5, { k: 80 }); l.nz(0.03, 0.18, 2400, 1200, 0.18, { q: 2, k: 20, am: [40, 0.8] }); }],
  hit_flea: [0.06, 0.13, 4, l => { l.nz(0, 0.03, 4200 * l.j(0.2), 2200, 0.7, { k: 130 }); l.sw(0, 0.03, 900 * l.j(0.2), 340, 0.4, { k: 110 }); }],
  hit_hose: [0.16, 0.11, 4, l => { l.nz(0, 0.14, 2800 * l.j(0.2), 900, 0.7, { a: 0.004, k: 28 }); l.sw(0.02, 0.05, 480 + l.r() * 400, 1200, 0.18, { k: 50 }); }],
  hit_sniper: [0.55, 0.62, 3, l => { l.nz(0, 0.012, 7000, 4000, 1, { type: 'hp', k: 300 }); l.nz(0, 0.18, 3800, 500, 1, { type: 'lp', k: 24, drive: 2 }); l.kn(0, WOOD, 0.8); l.sw(0.01, 0.34, 2600 * l.j(0.12), 1200, 0.11, { a: 0.01, k: 9 }); for (let i = 0; i < 7; i++) l.kn(0.05 + l.r() * 0.26, [[1100 + l.r() * 1500, 0.008, 0.5]], 0.13); }],
  hit_hairball: [0.2, 0.3, 2, l => { l.nz(0, 0.12, 900, 300, 0.9, { type: 'lp', k: 26 }); l.sw(0, 0.08, 180, 80, 0.6, { k: 35 }); }],
  bounce_tennis: [0.18, 0.34, 4, l => { l.sw(0, 0.07, 290 * l.j(0.06), 175, 0.9, { k: 34 }); l.kn(0, [[420, 0.02, 0.5], [1130, 0.008, 0.3]], 0.6); l.nz(0, 0.03, 1500, 800, 0.35, { k: 110 }); }],
  bounce_frisbee: [0.18, 0.32, 3, l => { l.kn(0, [[1080, 0.026, 0.7], ...PLAS], 0.9); l.nz(0, 0.03, 4500, 2600, 0.4, { k: 120 }); }],
  // ---- reloading: open, then loaded and ready ----
  ro_blaster: [0.36, 0.30, 2, l => { l.kn(0, PLAS, 0.5); l.nz(0.02, 0.26, 700, 2100, 0.45, { q: 1.6, a: 0.06, k: 9 }); }], rc_blaster: [0.26, 0.36, 2, l => { l.kn(0, PLAS, 0.6); l.kn(0.07, [...WOOD, ...CLK], 0.6); l.sw(0.07, 0.09, 520, 780, 0.2, { k: 28 }); }],
  ro_kibble: [0.62, 0.34, 2, l => { l.kn(0, TIN, 0.4); for (let i = 0; i < 16; i++) l.kn(0.12 + i * 0.024 + l.r() * 0.02, [[1300 + l.r() * 2300, 0.007, 0.5]], 0.26); }], rc_kibble: [0.32, 0.42, 2, l => { l.kn(0, TIN, 0.4); l.nz(0.05, 0.07, 1500, 2700, 0.3, { q: 2, k: 25 }); l.kn(0.13, [...WOOD, ...PLAS], 0.8); }],
  ro_tennis: [0.5, 0.30, 2, l => { l.nz(0, 0.2, 3800, 1700, 0.5, { a: 0.004, k: 16 }); l.kn(0.02, PLAS, 0.4); [0.2, 0.3, 0.38].forEach(t => { l.sw(t, 0.05, 260, 170, 0.45, { k: 50 }); }); }], rc_tennis: [0.3, 0.36, 2, l => { l.kn(0, PLAS, 0.6); l.nz(0.05, 0.16, 1200, 3900, 0.35, { q: 1.6, a: 0.06, k: 9 }); l.kn(0.2, CLK, 0.5); }],
  ro_squeaky: [0.4, 0.28, 2, l => { l.kn(0, PLAS, 0.4); l.sw(0.12, 0.09, 700, 1150, 0.35, { shape: 1, a: 0.01, k: 12, vib: [40, 0.03] }); }], rc_squeaky: [0.32, 0.32, 2, l => { l.sw(0, 0.07, 1250, 820, 0.4, { shape: 1, k: 16 }); l.kn(0.1, [...WOOD, ...PLAS], 0.6); }],
  ro_bone: [0.3, 0.28, 2, l => { l.kn(0, BONE, 0.4); l.kn(0.11, BONE, 0.5); }], rc_bone: [0.24, 0.32, 2, l => { l.nz(0, 0.09, 900, 1900, 0.4, { a: 0.02, k: 20 }); l.kn(0.08, BONE, 0.8); }],
  ro_frisbee: [0.3, 0.28, 2, l => { l.kn(0, PLAS, 0.5); l.nz(0.05, 0.16, 2200, 3600, 0.35, { q: 2, a: 0.03, k: 14 }); }], rc_frisbee: [0.24, 0.32, 2, l => { l.nz(0, 0.08, 2800, 1600, 0.35, { q: 2, k: 24 }); l.kn(0.09, [[930, 0.02, 0.5], ...PLAS], 0.8); }],
  ro_flea: [0.55, 0.28, 2, l => { l.kn(0, PLAS, 0.4); for (let i = 0; i < 26; i++) l.nz(0.1 + i * 0.015, 0.012, 3000 + l.r() * 3500, 2500, 0.3 * l.r(), { k: 260 }); }], rc_flea: [0.22, 0.32, 2, l => { l.kn(0, CLK, 0.6); l.kn(0.07, PLAS, 0.8); }],
  ro_hose: [0.7, 0.28, 2, l => { l.kn(0, TIN, 0.3); l.nz(0.05, 0.6, 500, 1500, 0.4, { q: 1.4, a: 0.1, k: 3, am: [9, 0.5] }); for (let i = 0; i < 9; i++) l.sw(0.1 + i * 0.06, 0.05, 260 + i * 40, 520 + i * 70, 0.24, { k: 45 }); }], rc_hose: [0.28, 0.34, 2, l => { l.kn(0, TIN, 0.5); l.nz(0.05, 0.16, 2200, 4200, 0.35, { a: 0.01, k: 18 }); }],
  ro_sniper: [0.4, 0.34, 2, l => { l.kn(0, [...CLK, ...WOOD], 0.6); l.nz(0.05, 0.12, 1500, 2700, 0.35, { q: 2.4, a: 0.03, k: 16 }); l.kn(0.19, WOOD, 0.7); }], rc_sniper: [0.4, 0.42, 2, l => { l.nz(0, 0.1, 2700, 1500, 0.35, { q: 2.4, a: 0.02, k: 18 }); l.kn(0.12, [...WOOD, ...PLAS], 0.8); l.kn(0.21, CLK, 0.8); }],
  low: [0.05, 0.16, 1, l => l.kn(0, [[1900, 0.008, 0.8], [2900, 0.005, 0.5]], 1)], dry: [0.16, 0.34, 2, l => { l.kn(0, CLK, 0.8); l.kn(0.05, PLAS, 0.5); }],
  // ---- a dog taking a hit, and the big bang ----
  thud: [0.2, 0.58, 4, l => { l.sw(0, 0.12, 215 * l.j(0.1), 58, 1, { k: 24, c: 2, drive: 1.6 }); l.nz(0, 0.07, 1500, 350, 0.75, { type: 'lp', k: 55 }); l.nz(0, 0.012, 3200, 2400, 0.35, { k: 260 }); }],
  boom: [1.9, 0.95, 3, l => { l.nz(0, 0.015, 8000, 4000, 1.2, { type: 'hp', k: 280 }); l.sw(0, 1.0, 120, 27, 1.35, { k: 4.6, c: 3, drive: 2.4 }); l.nz(0, 1.1, 3400, 90, 1.35, { type: 'lp', k: 5.2, drive: 2.6 }); l.nz(0.05, 1.7, 420, 75, 0.7, { type: 'lp', a: 0.08, k: 2.8, am: [6.5, 0.4] }); for (let i = 0; i < 22; i++) l.kn(0.22 + Math.pow(l.r(), 1.6) * 1.2, [[420 + l.r() * 2300, 0.012, 0.5], [900 + l.r() * 2600, 0.007, 0.3]], 0.15 * (1 - i / 30)); }],
};
Object.assign(WREC, {
  munch: [0.75, 0.42, 3, l => { for (let i = 0; i < 4; i++) { const t = i * 0.17 + l.r() * 0.02; l.nz(t, 0.05, 1900 * l.j(0.2), 700, 0.9 - i * 0.12, { type: 'lp', k: 60 }); for (let q = 0; q < 5; q++) l.nz(t + l.r() * 0.05, 0.012, 2500 + l.r() * 3500, 2000, 0.4, { k: 260 }); l.sw(t, 0.06, 190 * l.j(0.1), 90, 0.35, { k: 45 }); } l.nz(0.62, 0.09, 700, 1500, 0.35, { q: 2, a: 0.02, k: 25 }); }],
  plop: [0.3, 0.34, 3, l => { l.kn(0, [[1650, 0.05, 0.5], [2900, 0.03, 0.35], [4300, 0.02, 0.2]], 0.5); l.sw(0, 0.1, 260, 90, 0.7, { k: 30 }); l.nz(0, 0.06, 1500, 600, 0.5, { type: 'lp', k: 50 }); }],
  bell: [0.9, 0.24, 1, l => { l.kn(0, [[2093, 0.17, 0.7], [4210, 0.1, 0.35], [6310, 0.06, 0.2], [2110, 0.16, 0.4]], 1); l.kn(0.13, [[2093, 0.17, 0.5], [4210, 0.1, 0.25]], 0.8); }],
  servo: [0.16, 0.2, 3, l => { l.sw(0, 0.12, 420 * l.j(0.2), 900 * l.j(0.2), 0.5, { shape: 1, a: 0.01, k: 12, vib: [70, 0.04] }); l.kn(0.12, [[2400, 0.004, 0.6]], 0.4); }],
  sizzle: [0.7, 0.28, 2, l => { l.nz(0, 0.16, 700, 2400, 0.8, { a: 0.02, k: 14 }); l.nz(0.02, 0.62, 5200, 4200, 0.55, { type: 'hp', a: 0.03, k: 6, am: [31, 0.5] }); for (let i = 0; i < 16; i++) l.nz(l.r() * 0.5, 0.01, 4500, 3000, 0.5 * l.r(), { k: 300 }); }],
});
const wbuf = {}, wlast = {}, wtodo = Object.keys(WREC).flatMap(k => Array.from({ length: WREC[k][2] }, (_, i) => [k, i])).sort((a, b) => a[1] - b[1]);
function wmake(k, i) { const s = wbuf[k] || (wbuf[k] = []); if (s[i]) return s[i]; const R = WREC[k], d = wsynth(R[0], 97 + k.length * 131 + k.charCodeAt(k.length - 1) * 17 + i * 7919, R[3]), b = audioCtx.createBuffer(1, d.length, WS_SR); b.copyToChannel(d, 0); return (s[i] = b); }
// the water loop: joins up with itself so it can run for as long as you hold the trigger
let hoseBuf = null;
function hoseLoop() { if (hoseBuf) return hoseBuf; const f = Math.floor(0.25 * WS_SR), d = wsynth(1.75, 5150, l => { l.nz(0, 1.75, 1900, 1900, 0.7, { q: 0.55, k: 0 }); l.nz(0, 1.75, 5600, 5600, 0.3, { type: 'hp', k: 0 }); l.nz(0, 1.75, 330, 330, 0.7, { q: 1.6, k: 0, am: [11, 0.7] }); for (let i = 0; i < 34; i++) l.sw(l.r() * 1.68, 0.04, 380 + l.r() * 600, 900 + l.r() * 900, 0.09, { k: 55 }); }), n = d.length - f - Math.floor(0.02 * WS_SR); hoseBuf = audioCtx.createBuffer(1, n, WS_SR); const o = hoseBuf.getChannelData(0); for (let i = 0; i < n; i++) o[i] = i < f ? d[i] * Math.sin(i / f * Math.PI / 2) + d[n + i] * Math.cos(i / f * Math.PI / 2) : d[i]; return hoseBuf; }
// a few milliseconds a frame while you're in the menu, or on the spot if a sound is needed first
function wprep() { const t = performance.now(), cap = state === 'menu' ? 5 : 2; while (wtodo.length && performance.now() - t < cap) wmake(...wtodo.shift()); if (!wtodo.length && !hoseBuf) hoseLoop(); }

// ---------- the space you're in: tiled rooms ring, streets echo, fields hardly answer ----------
const shotRoom = audioCtx.createConvolver(), shotSend = audioCtx.createGain(); shotSend.connect(shotRoom); shotRoom.connect(sfxGain); let roomKey = '';
const ROOMS = { park: [0.7, 0.10, 3, 0.16, 2600], yard: [0.6, 0.13, 3, 0.09, 3400], snow: [0.5, 0.06, 2, 0.14, 1700], beach: [0.4, 0.05, 1, 0.2, 2400], night: [1.3, 0.2, 4, 0.17, 2900], rooftop: [1.7, 0.2, 5, 0.23, 2300], vet: [0.6, 0.24, 7, 0.018, 6500], kitchen: [0.55, 0.24, 7, 0.022, 6000], show: [1.3, 0.22, 6, 0.05, 3600] };      // length, wetness, echoes, gap, brightness
function setRoom() {
  if (roomKey === themeKey) return; roomKey = themeKey; const [len, wet, n, gap, br] = ROOMS[themeKey] || ROOMS.park, N = Math.floor(len * WS_SR), b = audioCtx.createBuffer(2, N, audioCtx.sampleRate), c = 1 - Math.exp(-6.283 * br / WS_SR); shotSend.gain.value = wet;
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), r = mkRng(77 + ch); let lp = 0, e = 0; const at = Array.from({ length: n }, (_, i) => Math.floor((gap * (i + 1) * (0.85 + r() * 0.3) + 0.008) * WS_SR)); for (let i = 0; i < N; i++) { let v = (r() * 2 - 1) * Math.exp(-i / N * 6.5) * 0.12; for (let q = 0; q < n; q++) { const u = i - at[q]; if (u >= 0 && u < 700) v += (r() * 2 - 1) * Math.exp(-u / 160) * Math.pow(0.6, q); } lp += (v - lp) * c; d[i] = lp; e += lp * lp; } e = 1 / Math.sqrt(e); for (let i = 0; i < N; i++) d[i] *= e; }
  shotRoom.buffer = b;
}
let wvoices = 0;
function wplay(k, v = 1, rate = 1, wet = 1, delay = 0) {
  const R = WREC[k]; if (!R || audioCtx.state !== 'running') return; const near = v >= 0.95; if (wvoices > (near ? 36 : 22)) return;      // your own shots always get through
  const have = wbuf[k] ? wbuf[k].filter(Boolean).length : 0, n = Math.max(1, have < R[2] ? have : R[2]); let i = Math.floor(dice() * n); if (n > 1 && i === wlast[k]) i = (i + 1) % n; wlast[k] = i;
  const s = audioCtx.createBufferSource(), g = audioCtx.createGain(); s.buffer = wmake(k, i); s.playbackRate.value = rate * (R[4] ? 1 : rand(0.96, 1.04)); g.gain.value = R[1] * v * rand(0.92, 1); s.connect(g); g.connect(sfxOut || sfxGain); if (wet) { const w = audioCtx.createGain(); w.gain.value = wet; g.connect(w); w.connect(shotSend); }
  wvoices++; s.onended = () => { wvoices--; g.disconnect(); }; s.start(delay ? audioCtx.currentTime + delay : 0); return g;
}
const hoseV = {};
function hoseOn(id) { const p = players[id]; if (!p || audioCtx.state !== 'running') return; let h = hoseV[id]; if (!h) { const s = audioCtx.createBufferSource(), g = audioCtx.createGain(), n = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null; s.buffer = hoseLoop(); s.loop = true; s.playbackRate.value = rand(0.97, 1.03); g.gain.value = 0; s.connect(g); if (n) { g.connect(n); n.connect(sfxGain); } else g.connect(sfxGain); s.start(0, dice()); h = hoseV[id] = { s, g, n, t: 0 }; wplay('hoseOn', p === localDog() ? 1 : 0.55); } h.t = audioCtx.currentTime + 0.36; }
function hoseTick() { for (const id in hoseV) { const h = hoseV[id], p = players[id], now = audioCtx.currentTime; if (!p || !p.alive || now > h.t || state === 'menu' || paused) { h.g.gain.setTargetAtTime(0, now, 0.03); h.s.stop(now + 0.2); delete hoseV[id]; if (p && p.alive && state !== 'menu') soundAt(p.x, p.z, () => wplay('hoseOff', p === localDog() ? 1 : 0.5)); continue; } const e = earAt(p.x, p.z); h.g.gain.setTargetAtTime((p === localDog() ? 0.3 : 0.17) * e.vol, now, 0.02); if (h.n) h.n.pan.setTargetAtTime(e.pan, now, 0.05); } }

// ---------- the calls the game makes ----------
const BARK_ON = { blaster: 0.95, kibble: 0.5, tennis: 0.35, squeaky: 0.28, bone: 0.45, frisbee: 0.35, sniper: 0.35 };
function shotAudio(id, w) {
  const p = players[id], me = p === localDog(), v = me ? 1 : 0.6; if (w === 'hose') { hoseOn(id); if (dice() < 0.06) playBark(id, w, 0.25); return; }
  wplay(w, v); if (BARK_ON[w]) playBark(id, w, BARK_ON[w] * (me ? 1 : 0.75)); else if (dice() < 0.12) playBark(id, w, 0.22);
  if (me && p.mag !== undefined && WEAPONS[w].mag >= 3) { const left = p.mag / WEAPONS[w].mag; if (left <= 0.34) wplay('low', 1, 1 + (0.34 - left) * 1.6, 0); }      // a rising tick as the magazine runs down
}
sfx.shot = (id, w) => { const p = players[id]; if (!p || !WEAPONS[w]) return; soundAt(p.x, p.z, () => shotAudio(id, w)); muzzleFX(p, w); };
sfx.impact = w => wplay('hit_' + (WREC['hit_' + w] ? w : 'blaster'));
const gunFoley = (pre, id, w) => { const p = players[id], me = p && p === localDog(); if (p && !me && Math.hypot(p.x - ear().x, p.z - ear().z) > 16) return; const go = () => wplay(pre + (WEAPONS[w] ? w : 'blaster'), me || !p ? 1 : 0.4, 1, 0.4); p ? soundAt(p.x, p.z, go) : go(); };
sfx.reloadStart = (id, w) => gunFoley('ro_', id, w); sfx.reloadDone = (id, w) => gunFoley('rc_', id, w);
sfx.dry = id => { const p = players[id]; if (p && p === localDog()) wplay('dry', 1, 1, 0.3); }; SFX_OK.add('dry');
{ const g = {}; const lim = (n, gap, f) => { sfx[n] = (...a) => { const t = audioCtx.currentTime; if (t - (g[n] ?? -1) < gap) return; g[n] = t; f(...a); }; }; lim('hit', 0.03, () => wplay('thud')); lim('boom', 0.06, () => wplay('boom')); }
onFrame(function (dt, t) { try { wprep(); setRoom(); hoseTick(); } catch (e) { if (!wprep.w) { wprep.w = 1; console.warn('weapon sounds', e); } } });
Object.assign(window.__dbgX = window.__dbgX || {}, { imp: (...a) => impactFx(...a), vx: VX, bare: () => { pickups.forEach(k => { k.group.visible = false; }); obstacles.forEach(o => { o.active = false; o.mesh.visible = false; }); }, fxTick: n => { trailFX(n); VX.tick(n); }, synthAll: () => Object.fromEntries(Object.keys(WREC).map(k => [k, [WREC[k][1], Array.from(wmake(k, 0).getChannelData(0))]])), hoseB: () => Array.from(hoseLoop().getChannelData(0)), sr: WS_SR, wleft: () => wtodo.length });


// =====================================================================
