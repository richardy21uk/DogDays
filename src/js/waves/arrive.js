// =====================================================================
// CAT WAVES 5f. WAYS IN: nobody just appears at the top of the screen. Cats leap the fence, dig their way up, come down by parachute,
//     burst out of the scenery, stroll in from the side or run up from behind you.
//     Every way gives you a warning first, and nobody can hurt you until they've landed.
// =====================================================================
//   wait: how long they stay hidden (that's the warning)    T: when they're ready to fight    hit: when you can start hitting them
const WAYS = { hop: { wait: 44, T: 94, hit: 58 }, dig: { wait: 46, T: 84, hit: 54 }, chute: { wait: 0, T: 128, hit: 74 }, pass: { wait: 40, T: 146, hit: 60 }, prop: { wait: 32, T: 74, hit: 44 }, walk: { wait: 0, T: 132, hit: 30 } }, WAY_KEYS = Object.keys(WAYS);
const WAY_FOR = { kit: ['hop', 'dig', 'chute', 'pass', 'prop'], dart: ['hop', 'dig', 'pass'], fat: ['chute', 'walk', 'dig'], snip: ['walk', 'chute', 'prop'], umb: ['chute'], vac: ['walk'], yarn: ['hop', 'walk'], bub: ['dig', 'walk'], stack: ['dig', 'walk', 'chute'], piano: ['chute'], trojan: ['walk'], box: ['chute'], mouse: ['dig'], squirrel: ['prop', 'hop', 'dig', 'pass'], postman: ['hop', 'walk', 'prop'], goose: ['walk', 'chute', 'pass'], hoover: ['walk'], hog: ['dig', 'prop', 'walk'], blower: ['walk', 'hop'], door: ['dig'] };
const FROM_TOP = new Set(['stampede', 'conga']), HARD_FLOOR = new Set(['night', 'vet', 'kitchen', 'rooftop']);      // a stampede has to come down the track, or there'd be nothing to hide from
const wayHid = e => e.t < WAYS[e.k].wait && e.k !== 'pass' && e.k !== 'hop', wayHit = f => !f.en || f.en.t > WAYS[f.en.k].hit;
// how high off the ground they are
function wayY(e, z = 0) {
  const t = e.t, W = WAYS[e.k]; if (e.k === 'hop') { const u = clamp((t - 44) / 36, 0, 1); return Math.sin(u * Math.PI) * 4.2; } if (e.k === 'dig') { const u = clamp((t - 46) / 24, 0, 1); return u <= 0 ? -3 : Math.sin(u * Math.PI) * 3.4 - (1 - Math.min(1, u * 5)) * 1.6; }
  if (e.k === 'prop') { const u = clamp((t - W.wait) / 28, 0, 1); return Math.sin(u * Math.PI) * 3.6 + (1 - u) * 0.8; } if (e.k === 'chute') { const u = clamp(t / 112, 0, 1); return ((z - CWC.top) * Math.tan(Math.max(0.02, CWC.pitch - HFOV)) + 6) * (1 - u); } return 0;
}
const wayTilt = e => (e.k === 'hop' && e.t > 44 && e.t < 80 ? Math.sin((e.t - 44) / 36 * Math.PI * 2) * 0.4 : e.k === 'dig' && e.t < 70 ? -0.5 * (1 - (e.t - 46) / 24) : 0);
// on the roof they climb up over the edge
const roofDip = f => { if (themeKey !== 'rooftop' || f.k === 'bird' || f.k === 'glide') return 0; const o = Math.abs(f.x) - (cw.dock ? HALF : 24); return o > 0 ? -o * 3.4 : 0; };
// host: along the path. True when they've arrived
function stepWay(f, dt) {
  if (f.en.x0 === undefined) { f.en = null; f.x0 = f.x; return; }      // a friend's copy, just after they've taken over as host
  const e = f.en, was = e.t, W = WAYS[e.k]; e.t += dt; wayFX(f, was); if (e.t < 0) return; const t = e.t, sm = u => u * u * (3 - 2 * u);
  if (t < W.wait) { e.z0 += cw.v * dt; if (e.k !== 'pass') e.z1 = Math.min(e.z1 + cw.v * dt, 3); }
  if (e.k === 'hop' && t < W.wait) { const u = t / W.wait, S = Math.sign(e.x0) || 1; f.x = lerp(S * cwSide(), e.x0, 1 - (1 - u) ** 1.8); f.z = e.z0; f.ry = -S * 1.571; } else if (e.k === 'hop' || e.k === 'prop') { const u = clamp((t - W.wait) / (e.k === 'hop' ? 36 : 28), 0, 1); f.x = lerp(e.x0, e.x1, u); f.z = lerp(e.z0, e.z1, u); } else if (e.k === 'dig') { f.x = e.x1; f.z = e.z1; } else if (e.k === 'chute') { const q = 1 - clamp(t / 112, 0, 1); f.x = e.x1 + Math.sin(t * 0.05 + f.id) * 2.2 * q; f.z = e.z1; }
  else if (e.k === 'walk') { const u = clamp(t / 120, 0, 1); f.x = lerp(e.x0, e.x1, 1 - (1 - u) * (1 - u)); f.z = lerp(e.z0, e.z1, u); f.ry = Math.sign(e.x1 - e.x0) * 1.571 * (1 - u); } else { const u = clamp((t - W.wait) / 92, 0, 1); f.z = t < W.wait ? lerp(CW_GONE + 6, CWF.bot + 5, t / W.wait) : lerp(CWF.bot + 5, e.z1, 1 - (1 - u) ** 1.7); f.x = lerp(e.x0, e.x1, sm(clamp((u - 0.45) / 0.55, 0, 1))); f.ry = u < 0.8 ? Math.PI : f.ry * 0.8; }
  if (t < W.T) return; const amp = f.k === 'hoover' ? 5 : f.m === 'hover' ? f.amp ?? 4 : f.m === 'down' ? f.amp || 0 : 0; f.en = null; f.x0 = clamp(f.x - Math.sin(f.ph) * amp, -14, 14); f.t = f.m === 'dart' ? 46 : 0; f.cd = Math.max(f.cd, 24);
}
// dust, leaves, lids and thumps. Everybody's browser does its own as they pass each point
function wayFX(f, was) {
  const e = f.en, W = WAYS[e.k], at = q => was < q && e.t >= q, x = f.x, z = f.z, dust = (n, v, c, s = 1) => { if (FX_SCALE() < 1) n >>= 1; for (let i = 0; i < n; i++) { const a = r01() * 6.283; VX.put(VX.PUFF, x + rr(-0.5, 0.5), 0.3, z + rr(-0.4, 0.4), { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rr(0.02, 0.1), drag: 0.05, s: 0.6 * s, e: 2 * s, life: rr(18, 34), c, a: 0.6 }); } }, soil = WAY_SOIL[themeKey] || WAY_SOIL.park, hard = HARD_FLOOR.has(themeKey);
  if (e.k === 'hop') { if (at(1)) catSnd('in_paws', x, 0.4, 1.1, 20); if (at(30)) catSnd('in_rustle', x, 0.7, 1, 5); if (e.t > 28 && e.t < 44 && r01() < 0.5 && VX.n < 560) VX.put(VX.CHIP, x - Math.sign(x) * 1.2 + rr(-0.6, 0.6), rr(1, 2.4), z + rr(-0.8, 0.8), { vx: -Math.sign(x) * rr(0.03, 0.1), vy: rr(0.03, 0.09), g: 0.004, s: 0.28, life: 34, vr: 0.2, c: soil[2] }); if (at(44)) catSnd('in_leap', x, 0.6, 1, 5); if (at(80)) { catSnd('in_land', x, 0.6, 1, 4); dust(5, 0.1, soil[1]); } }
  else if (e.k === 'dig') { if (at(1)) catSnd('in_dig', x, 0.65, 1, 10); if (!hard && e.t > 0 && e.t < 46 && r01() < 0.3 && VX.n < 560) VX.put(VX.CHIP, x + rr(-0.8, 0.8), 0.5, z + rr(-0.6, 0.6), { vx: rr(-0.07, 0.07), vz: rr(-0.07, 0.07), vy: rr(0.06, 0.13), g: 0.009, s: 0.3, life: 30, vr: 0.3, c: soil[0] }); if (at(46)) { catSnd(hard ? 'in_lid' : 'in_pop', x, 0.75, 1, 5); dust(8, 0.14, soil[1], 1.2); if (!hard) vBits(VX.CHIP, 8, x, 0.6, z, { v0: 0.05, v1: 0.16, u0: 0.1, u1: 0.24, g: 0.011, c: [soil[0], soil[1]], s: 0.32, life: 46, vr: 0.4 }); } if (at(70)) catSnd('in_land', x, 0.5, 1, 4); }
  else if (e.k === 'chute') { if (at(1)) catSnd('in_chute', x, 0.6, 1, 14); if (at(112)) { const big = F_HEAVY.has(f.k); catSnd(big ? 'dz_spot' : 'in_land', x, big ? 0.7 : 0.6, 1, 4); if (f.k === 'piano') catSnd('ou_key', x, 0.9); dust(big ? 12 : 6, big ? 0.18 : 0.1, soil[1], big ? 1.6 : 1); if (big) addShake(0.25); } }
  else if (e.k === 'pass') { if (at(1)) catSnd('in_paws', x, 0.8, 1, 30); if (e.t > 40 && e.t < 120 && r01() < 0.2 && VX.n < 520) dust(1, 0.04, soil[1], 0.8); if (at(118)) catSnd('in_leap', x, 0.5, 1.1, 8); }
  else if (e.k === 'prop') { if (at(1)) catSnd('in_rustle', x, 0.8, 0.9, 5); if (e.t > 0 && e.t < W.wait) for (const o of things) if (Math.hypot(o.x - x, o.z - z) < 1.6) o.fl = Math.max(o.fl || 0, 0.7); if (at(W.wait)) { catSnd('in_pop', x, 0.7, 1.1, 5); dust(7, 0.12, soil[1]); } if (at(60)) catSnd('in_land', x, 0.6, 1, 4); }
  else if (at(1)) catSnd(['vac', 'hoover', 'fat', 'snip', 'trojan'].includes(f.k) ? 'in_drive' : f.k === 'goose' ? 'honk' : 'in_paws', x, 0.5, 1, 20);
}
const WAY_SOIL = { park: [0x7a5432, 0xb7a67e, 0x5d9a3c], yard: [0x7a5432, 0xb7a67e, 0x5d9a3c], beach: [0xd9b878, 0xe8d09a, 0x6aa84f], snow: [0xe4edf6, 0xffffff, 0x3f6b4a], night: [0x3a3a40, 0x9a8f80, 0x6b6257], vet: [0xc9d3da, 0xe6edf0, 0xbfe3ea], kitchen: [0xc9b79a, 0xeadfcb, 0xc8e07a], rooftop: [0x6a6a70, 0xb8b4ac, 0x9a9a92], show: [0x8a5a34, 0xd9c79a, 0xd9b04a] };

// ---------- who comes in which way ----------
let wayNow = { at: -1, k: '', way: '', i: 0, last: '', side: 1, base: -12 };
function pickWay(k) {
  const L = WAY_FOR[k]; if (!L) return null; if (wayNow.at !== cw.time || wayNow.k !== k) {
    const flat = things.filter(o => { const a = tact(o); return SOLID.has(a) && !o.st && o.z > -17 && o.z < -2; }), ok = L.filter(w => w !== 'prop' || flat.length), all = ok.length > 1 ? ok.filter(w => w !== wayNow.last) : ok, top = L.length > 2 && wayNow.last !== 'top' && r01() < 0.17; const way = top ? 'top' : pick(all.length ? all : L.filter(w => w !== 'prop')) || 'walk';
    wayNow = { at: cw.time, k, way, last: way, i: 0, side: r01() < 0.5 ? -1 : 1, base: rr(-15, -8), props: shuffle(flat.slice()) };
  } return wayNow;
}
// a cat that was about to walk on from the top comes in like this instead
function arrive(f) {
  if (f.en) return; if (f.k === 'bike' || f.k === 'bird' || f.m === 'cross') { if (Math.abs(f.x) > CWF.x + 1) f.x += Math.sign(f.x) * ((f.k === 'bird' ? CW_SIDE : cwSide()) - CWF.x - 3); return; } const mo = cw.mo && cw.mo.k;
  if (f.m === 'swoop') { if (wayNow.at !== cw.time || wayNow.k !== 'swoop') { wayNow = { at: cw.time, k: 'swoop', way: 'swoop', last: wayNow.last, i: 0, side: 1, base: pick([-19, -13, -9]) }; } f.zz = wayNow.base; f.x0 = Math.sign(f.x0) * 21; f.x = Math.sign(f.x0) * CW_SIDE; f.t -= 70; f.z = f.zz; f.dep = Math.min(f.dep || 16, 9 - f.zz); return; }
  const onScreen = f.m === 'dance' || f.m === 'zig'; if (!onScreen && (f.z > CWF.top - 2.5 || FROM_TOP.has(mo) || f.m === 'cross')) return; const w = onScreen ? { way: 'dig', i: Math.floor(r01() * 6), side: 1, base: -9 } : pickWay(f.k); if (!w || w.way === 'top') return;
  const i = w.i++, W = WAYS[w.way], deep = f.z - (CWF.top - 4); let x = clamp(f.m === 'zig' ? 0 : f.x, -13.5, 13.5), z = onScreen ? (f.m === 'zig' ? -9 : f.z) : f.hz !== undefined ? f.hz : clamp(w.base + deep * 0.8, CWF.top + 2.5, 0);
  if (w.way === 'chute' && f.hz === undefined) z = clamp(z + 7, -10, -2);      // further down, so you can see them coming
  for (let q = 0; q < 6 && !onScreen; q++) { const near = players.some(p => cwUp(dogOf(p)) && Math.hypot(p.x - x, p.z - z) < 6); if (!near) break; z = Math.max(CWF.top + 3, z - 2.5); if (q > 3) x = clamp(x + rr(-6, 6), -13.5, 13.5); }
  if (f.m === 'down' && (f.amp || 0) > 3) x = clamp(x + Math.sin(f.ph) * f.amp, -13.5, 13.5); const gap = w.way === 'chute' ? 9 : w.way === 'pass' ? 6 : 5, e = { k: w.way, t: -Math.min(200, i * gap), x0: x, z0: z, x1: x, z1: z }, s = w.way === 'hop' ? (Math.abs(x) > 4 ? Math.sign(x) : w.side) : w.side;
  if (w.way === 'hop') { e.x0 = s * (CWF.x + 3.4); e.z0 = z - 1.5; } else if (w.way === 'walk') { e.x0 = (f.k === 'trojan' || Math.abs(x) > 6 ? Math.sign(x) || 1 : s) * cwSide(); e.z0 = z - 1; } else if (w.way === 'pass') { const q = i % 2 ? -s : s; e.x0 = q * (11 + (i % 4) * 1.4); e.z0 = CWF.bot + 5; } else if (w.way === 'prop') { const o = w.props[Math.floor(i / 3) % Math.max(1, Math.min(3, w.props.length))]; if (!o) e.k = 'dig'; else { e.x0 = o.x; e.z0 = o.z; e.x1 = clamp(o.x + ((i % 3) - 1) * 3.4 + rr(-0.6, 0.6), -14, 14); e.z1 = clamp(o.z + 2.6 + rr(0, 1.4), CWF.top + 3, 3); } }
  f.en = e; f.x = w.way === 'hop' || w.way === 'walk' ? Math.sign(e.x0) * cwSide() : e.x0; f.z = w.way === 'pass' ? CW_GONE + 6 : e.z0;
}
{ const b = spawnFoe; spawnFoe = function (k, x, z, o) { const f = b(k, x, z, o); if (f) { arrive(f); if (!f.en && f.z <= CWF.top - 2.5 && f.m !== 'swoop') f.z += CW_FAR - CWF.top + 4; } return f; }; }
// so the second half of a group picks its own way in
const nextWay = () => { wayNow.at = -1; };
const wayCode = e => (e ? (WAY_KEYS.indexOf(e.k) + 1) * 1000 + clamp(Math.round(e.t) + 300, 0, 999) : 0);

// ---------- drawing it: mounds, hatches, parachutes, shadows and paw prints ----------
const WAYV = (() => {
  let g = null, mound = null, lid = null, hole = null, chute = null, mark = null, paw = null; const after = [];
  const gore = () => CWM.cachedKeep('cwgore', () => new THREE.SphereGeometry(1, 4, 5, 0, Math.PI / 4, 0, 1.35));
  // a parachute. Its own middle is the pack on the cat's back, so however it swings, all eight lines still run from the edge of the canopy to the pack
  function chuteKit(gore) {
    const k = CWM.kit(), G = CWM.G, T = CWM.parts.tube, R = 2.05, H = 3.0;
    for (let i = 0; i < 8; i++) {
      const c = i % 2 ? '#fff4e0' : ['#ff4f6a', '#ff9a2e', '#4fb8ff', '#8a5cff'][(i >> 1) % 4], a = i * 0.7854, x = Math.cos(a) * R, z = Math.sin(a) * R, s = x >= 0 ? 1 : -1, b = a + 0.7854, m = a + 0.3927;
      k.add(gore(), c, 0, H - 0.33, 0, [2.1, 1.5, 2.1], a); k.add(T([[x, H, z], [Math.cos(m) * R * 0.95, H + 0.12, Math.sin(m) * R * 0.95], [Math.cos(b) * R, H, Math.sin(b) * R]], [0.05, 0.05, 0.05], 6), '#ffffff'); k.add(T([[x, H + 0.02, z], [x * 0.56, H * 0.54, z * 0.54], [s * 0.2, 0.5, 0]], [0.028, 0.026, 0.026], 5), '#fbf7ee');
    }
    for (const s of [-1, 1]) k.add(T([[s * 0.2, 0.52, 0], [s * 0.22, 0.3, 0.02], [s * 0.2, 0.06, 0.06]], [0.05, 0.055, 0.055], 6), '#3a4250'); k.add(G.box(), '#3f6fb5', 0, 0.02, -0.02, [0.62, 0.3, 0.66]).add(G.box(), '#2c4f86', 0, 0.18, -0.02, [0.46, 0.08, 0.5]); return k;
  }
  // where the pack sits on each of them: how high, how far back, and how big the parachute has to be
  const PACK = { kit: [1.5, -0.45, 1], stack: [1.5, -0.45, 1], fat: [2.55, -0.7, 1.45], snip: [2.1, -0.5, 1.25], goose: [1.9, -0.6, 1.1], box: [2.2, 0, 1.45], piano: [3.0, -0.6, 1.6] };
  function open() {
    close(); g = new THREE.Group(); g.name = 'cwTrack'; scene.add(g); const S = WAY_SOIL[themeKey] || WAY_SOIL.park, hx = c => '#' + new THREE.Color(c).getHexString(), G = CWM.G; let k = CWM.kit(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.35 + (i % 3) * 0.32 : 0; k.add(G.ball(8), hx(i % 3 ? S[0] : S[1]), Math.cos(a) * r, 0.14 + (i ? 0 : 0.3), Math.sin(a) * r, [0.55 - (i % 3) * 0.08, 0.38, 0.5]); } mound = new CWM.Flock(k.geo(), 40);
    k = CWM.kit(); k.add(G.cyl(1, 1, 20), '#4a4f58', 0, 0, 0, [1.25, 0.14, 1.25]).add(G.tor(0.1, 20), '#7d8590', 0, 0.07, 0, [1.05, 1.05, 0.6], 0, 1.571); for (let i = -2; i <= 2; i++) k.add(G.box(), '#6a717c', i * 0.34, 0.09, 0, [0.12, 0.06, 1.5 - Math.abs(i) * 0.3]); lid = new CWM.Flock(k.geo(), 30); k = CWM.kit(); k.add(G.cyl(1, 1, 20), '#0b0b10', 0, 0.03, 0, [1.15, 0.05, 1.15]).add(G.tor(0.08, 20), '#8a919c', 0, 0.06, 0, [1.2, 1.2, 0.7], 0, 1.571); hole = new CWM.Flock(k.geo(), 30);
    k = chuteKit(gore); chute = new CWM.Flock(k.geo(), 40); for (const f of [mound, lid, hole, chute]) g.add(f.m); hole.m.castShadow = false;
    const T = canvasTex('cwland', 128, 128, (c, w) => { c.translate(w / 2, w / 2); c.fillStyle = 'rgba(20,6,30,.5)'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.9)'; c.setLineDash([22, 14]); c.beginPath(); c.arc(0, 0, 54, 0, 7); c.stroke(); }), P = canvasTex('cwpaws', 128, 128, (c, w) => { c.translate(w / 2, w / 2 + 6); const pad = (x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }; for (const [f, d] of [['rgba(30,4,20,.9)', 7], ['#ff5a3c', 0]]) { c.fillStyle = f; pad(0, 18, 26 + d, 21 + d); pad(-33, -8, 9 + d, 13 + d, -0.4); pad(-12, -26, 9 + d, 14 + d, -0.12); pad(12, -26, 9 + d, 14 + d, 0.12); pad(33, -8, 9 + d, 13 + d, 0.4); } }); mark = new CWM.Bills(g, T, 50, 6, false, 1); paw = new CWM.Bills(g, P, 40, 28, false, 2);
  }
  function close() { if (!g) return; for (const f of [mound, lid, hole, chute, mark, paw]) f.free(); scene.remove(g); g = null; after.length = 0; }
  function draw(dt) {
    if (!g) return; for (const f of [mound, lid, hole, chute, mark, paw]) f.begin(); const hard = HARD_FLOOR.has(themeKey);
    for (const f of foes) {
      const e = f.en; if (!e || e.t < 0) continue; const s = Math.max(1, f.r * 0.85), t = e.t; if (e.k === 'dig') { if (t < 46) { const u = Math.min(1, t / 34); if (hard) { hole.put(f.x, 0.02, f.z, 0, 0, 0, s); lid.put(f.x, 0.12 + Math.abs(Math.sin(t * 0.55)) * 0.16 * u, f.z, 0, Math.sin(t * 0.7) * 0.05 * u, Math.cos(t * 0.6) * 0.05 * u, s); } else mound.put(f.x + rr(-0.05, 0.05), 0, f.z, f.id, 0, 0, s * (0.35 + 0.85 * u) * (1 + Math.sin(t * 0.8) * 0.05)); } else if (!e.done) { e.done = 1; after.push({ x: f.x, z: f.z, s, t: 0, id: f.id }); } }
      else if (e.k === 'chute') { if (f.k !== 'umb' && t < 128) { const q = PACK[f.k] || PACK.kit, fold = t > 112 ? 1 - (t - 112) / 16 : 1, up = f.k === 'stack' ? 3 : 0; chute.put(f.x + Math.sin(f.k === 'goose' ? f.ry : 0) * q[1], wayY(e, f.z) + q[0] + up, f.z + Math.cos(f.k === 'goose' ? f.ry : 0) * q[1], 0, (1 - fold) * -0.5, Math.sin(t * 0.05 + f.id) * 0.12 + (1 - fold) * 1.35, q[2] * (0.25 + 0.75 * fold)); } if (t < 112) mark.put(e.x1 ?? f.x, 0.19, e.z1 ?? f.z, t * 0.02, (3.6 - 1.6 * t / 112) * s); }
      else if (e.k === 'hop' && t < 80) mark.put(e.x1 ?? f.x, 0.19, e.z1 ?? f.z, t * 0.03, t > 8 && e.x1 !== undefined ? 2.4 * s : 0); else if (e.k === 'pass' && t < 58) { const b = 0.75 + 0.25 * Math.sin(t * 0.5); paw.put(clamp(f.x, -14, 14), 0.4, CWF.bot - 0.6 - (t % 14) * 0.13, 0, 1.9 * b); }
    }
    for (let i = after.length - 1; i >= 0; i--) { const a = after[i]; a.t += dt; a.z += cw.v * dt; if (a.t > 70) { after.splice(i, 1); continue; } if (hard) { const u = Math.min(1, a.t / 26); hole.put(a.x, 0.02, a.z, 0, 0, 0, a.s * Math.min(1, (70 - a.t) / 14)); if (a.t < 60) lid.put(a.x + u * 2.2, 0.12 + Math.sin(u * Math.PI) * 2.6, a.z + u * 0.6, 0, u * 6.283, 0, a.s); } else mound.put(a.x, -a.t * 0.004, a.z, a.id, 0, 0, a.s * 1.2 * (1 - a.t / 80)); }
    for (const f of [mound, lid, hole, chute, mark, paw]) f.end();
  }
  { const o = CWR.open, c = CWR.close, d = CWR.draw; CWR.open = w => { o(w); open(); }; CWR.close = () => { c(); close(); }; CWR.draw = (dt, t) => { d(dt, t); draw(dt); }; }
  return { get n() { return after.length; } };
})();
