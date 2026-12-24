// 'wall' pieces stand with their backs to a wall; 'in' pieces face the middle; everything else can face any way
const PLACE = {
  wall: new Set(['cabinet', 'waitchairs', 'fridge', 'stove', 'sink', 'pantry', 'trophycase', 'cages', 'xray', 'reception', 'shed', 'noticeboard', 'skirack', 'hotcocoa', 'icecream', 'washers', 'stairhut', 'pigeonloft', 'surfrack', 'washtub', 'bin', 'woodpile', 'dumpster']),
  inward: new Set(['bench', 'doghouse', 'bbq', 'judges', 'tikihut', 'lifeguard', 'loungers', 'igloo', 'snowman', 'statue', 'gnome', 'tvcamera', 'gaspump', 'medcart', 'exam', 'skeleton', 'mixer', 'winnersteps', 'roofgarden', 'dish', 'solar']),
  one: new Set(['fountain', 'statue', 'tikihut', 'xmastree', 'forklift', 'playslide', 'judges', 'lifeguard', 'icecream', 'hotcocoa', 'shed', 'reception', 'skeleton', 'xray', 'gaspump', 'stairhut', 'winnersteps', 'snowmobile', 'campfire', 'mixer', 'gnome', 'swings', 'noticeboard', 'bbq', 'washline', 'pigeonloft', 'aframe', 'tvcamera', 'igloo', 'seesaw', 'cakecart', 'washtub', 'cages', 'bin', 'tank', 'skirack', 'reception']),
};
const DOG_GAP = 2.5;                                   // room for any dog to run between two pieces
function propBox(t, r, sc) { const [hx, hz] = propDims(t), k = sc; return r % 2 ? [hz * k, hx * k] : [hx * k, hz * k]; }
function layoutSpawns() {
  const out = DOGS.map(d => d.spawn.slice()), n = players.length; if (n > 4) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; out.push([Math.sin(a) * HALF * 0.78, Math.cos(a) * HALF * 0.78]); }
  return out;
}
function makeLayout(key) {
  const th = THEMES[key], cov = [...new Set(th.cover)].filter(t => own(PROPS, t)), basic = ['night', 'rooftop', 'yard'].includes(key) ? 'crate' : null, spawns = layoutSpawns(), P = [], list = [];
  const band = cfg.hazards && HZ_BAND[key] ? HZ_BAND[key] * AS + 0.7 : 0, lane = key === 'show' && cfg.hazards, edge = lane ? HALF - 5.8 : HALF;   // the lawn, the road and the judge's lap stay clear
  const mid = band ? 3 : ({ park: 5.3, rooftop: 5.6, snow: 5.2, show: 5.2 }[key] || 4.3) * AS;   // the painted middle (helipad, pond, path, ring) stays clear apart from its own centrepiece
  const lampMid = th.lamps && key !== 'night', used = {};
  const free = (x, z, hx, hz, g) => P.every(q => Math.max(Math.abs(q.x - x) - q.hx - hx, Math.abs(q.z - z) - q.hz - hz) >= g);
  const okSpawn = (x, z, hx, hz) => spawns.every(([sx, sz]) => Math.hypot(Math.max(0, Math.abs(sx - x) - hx), Math.max(0, Math.abs(sz - z) - hz)) > 2.4);
  const put = (t, x, z, r, sc, hx, hz, wall) => { P.push({ t, x, z, hx, hz, wall }); used[t] = (used[t] || 0) + 1; list.push([t, r2(x), r2(z), r, sc]); };
  const size = pieceSize;
  if ((key === 'park' || dice() < 0.6) && !band && key !== 'rooftop') { const c = key === 'park' ? pick(['fountain', 'fountain', 'statue', 'tree']) : pick((th.center || cov).filter(t => own(PROPS, t))), [hx, hz] = propBox(c, 0, 1); put(c, 0, 0, 0, 1, hx, hz); }
  // does the line from a to b cross this box?
  const cuts = (q, ax, az, bx, bz) => { let t0 = 0, t1 = 1; for (const [s, d, lo, hi] of [[ax, bx - ax, q.x - q.hx, q.x + q.hx], [az, bz - az, q.z - q.hz, q.z + q.hz]]) { if (Math.abs(d) < 1e-6) { if (s < lo || s > hi) return false; continue; } let u = (lo - s) / d, v = (hi - s) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } return true; };
  const big = bigPieces(key, cov), crowd = players.length > 4, room = (x, z, hx, hz, g) => Math.abs(x) + hx <= edge - (lane ? 0 : DOG_GAP) && Math.abs(z) + hz <= edge - (lane ? 0 : DOG_GAP) && Math.hypot(Math.max(0, Math.abs(x) - hx), Math.max(0, Math.abs(z) - hz)) >= mid && !(band && Math.abs(z) - hz < band) && okSpawn(x, z, hx, hz) && free(x, z, hx, hz, g);
  if (crowd && big.length) {                            // big matches: something solid between each starting place and the next
    const n = players.length, ring = spawns.slice(-n); let k0 = Math.floor(dice() * big.length);
    for (let i = 0; i < n; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n]; if (P.some(q => cuts(q, ax, az, bx, bz))) continue;
      for (let k = 0; k < 70; k++) { const t = big[(k0 + Math.floor(k / 5)) % big.length], sc = size(t), r = k % 5 < 3 ? (Math.abs(bx - ax) > Math.abs(bz - az) ? 1 : 0) : 1 - (Math.abs(bx - ax) > Math.abs(bz - az) ? 1 : 0), [hx, hz] = propBox(t, r, sc), u = 0.5 + rand(-0.004, 0.004) * k, j = rand(-0.02, 0.02) * k, L = Math.hypot(bx - ax, bz - az), x = ax + (bx - ax) * u - (bz - az) / L * j, z = az + (bz - az) * u + (bx - ax) / L * j; if (!room(x, z, hx, hz, DOG_GAP) || !cuts({ x, z, hx, hz }, ax, az, bx, bz)) continue; put(t, x, z, r, sc, hx, hz, false); k0++; break; } }
  }
  const target = Math.round(rand(16, 21) * AS * (band ? 0.85 : lane ? 0.8 : 1)); let miss = 0, tall = 0;
  while (list.length < target && miss < 14) {
    const t = basic && list.length < 2 ? basic : (tall < 2 && tall++ < 2 && landmark(key, cov, used)) || drawProp(key, cov, used), sc = size(t), wall = PLACE.wall.has(t) && !lane; let done = false;
    const fill = [0, 0, 0, 0]; P.forEach(q => { fill[(q.x > 0 ? 1 : 0) + (q.z > 0 ? 2 : 0)]++; }); const low = Math.min(...fill), quad = pick([0, 1, 2, 3].filter(q => fill[q] === low));   // the emptiest corner gets the next piece
    for (let k = 0; k < 90 && !done; k++) {
      let x, z, r, hx, hz;
      if (wall) {                                       // back against a wall, square on, clear of the corners (the near wall last, or you'd only ever see its back)
        r = k < 60 ? pick([0, 0, 1, 3]) : Math.floor(dice() * 4); [hx, hz] = propBox(t, r, sc); const lim = HALF - 3.2;
        if (r % 2) { z = rand(-lim, lim); x = (r === 1 ? -1 : 1) * (HALF - hx - 0.12); if (Math.abs(z) + hz > lim) continue; } else { x = rand(-lim, lim); z = (r === 0 ? -1 : 1) * (HALF - hz - 0.12); if (Math.abs(x) + hx > lim) continue; }
        if (k < 45 && (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0) !== quad) continue;
        if (lampMid && (r % 2 ? Math.abs(z) - hz : Math.abs(x) - hx) < 1.3) continue;
      } else {                                          // out on the floor: so it never bunches up
        const q = k < 45 ? quad : k % 4, m = edge - (lane ? 0 : DOG_GAP); x = rand(0, m) * (q % 2 ? 1 : -1); z = rand(0, m) * (q > 1 ? 1 : -1);
        r = PLACE.inward.has(t) ? (Math.abs(x) > Math.abs(z) ? (x < 0 ? 1 : 3) : (z < 0 ? 0 : 2)) : Math.floor(dice() * 4); [hx, hz] = propBox(t, r, sc);
        if (Math.abs(x) + hx > m || Math.abs(z) + hz > m || Math.hypot(Math.max(0, Math.abs(x) - hx), Math.max(0, Math.abs(z) - hz)) < mid) continue;
      }
      if (band && Math.abs(z) - hz < band) continue;
      if (!okSpawn(x, z, hx, hz) || !free(x, z, hx, hz, DOG_GAP + (k < 40 ? 0.7 : 0))) continue;
      put(t, x, z, r, sc, hx, hz, wall); done = true;
    }
    miss = done ? 0 : miss + 1;
  }
  // too much open floor? keep adding big pieces where they block the most, until two random places see each other less than half the time
  if (big.length) { const S = []; for (let i = 0; i < 220; i++) S.push([rand(-edge + 2, edge - 2), rand(-edge + 2, edge - 2), rand(-edge + 2, edge - 2), rand(-edge + 2, edge - 2)]); let open = S.filter(l => !P.some(q => cuts(q, ...l)));
    for (let n = 0; n < (crowd ? 11 : 5) && open.length > S.length * (crowd ? 0.44 : 0.5); n++) { let best = null, bs = 3; for (let k = 0; k < 90; k++) { const t = pick(big), sc = size(t), r = Math.floor(dice() * 2), [hx, hz] = propBox(t, r, sc), x = rand(-edge + 4, edge - 4), z = rand(-edge + 4, edge - 4); if (!room(x, z, hx, hz, DOG_GAP + 0.3)) continue; const s = open.filter(l => cuts({ x, z, hx, hz }, ...l)).length - (used[t] || 0) * 0.8; if (s > bs) { bs = s; best = [t, x, z, r, sc, hx, hz]; } } if (!best) break; put(...best, false); open = open.filter(l => !cuts(P[P.length - 1], ...l)); } }
  return list;
}
// small floor dressing gets the same care: nothing pokes under a piece, sits on a sprinkler or overlaps another bit
let decorAt = { g: null, l: [] };
function decorFits(o) {
  if (decorAt.g !== arenaGroup) decorAt = { g: arenaGroup, l: [] };
  o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  if (isBlocked(x, z, r + 0.25) || decorAt.l.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.4)) return false;
  if (r > 0.75 && layoutSpawns().some(q => Math.hypot(q[0] - x, q[1] - z) < r + 1.2)) return false;   // no paddling pools under a starting dog
  decorAt.l.push([x, z, r]); return true;
}
// older pieces whose bodies stuck out past the shape that blocks you: re-centre them and size the block to match  [shift x, shift z, half width, half depth]
for (const [t, [ox, oz, hx, hz]] of Object.entries({ bbq: [-0.32, 0, 1.3, 0.63], dumpster: [-0.35, 0, 2.0, 0.95], forklift: [-0.5, 0, 1.85, 0.82], doghouse: [0, -0.25, 1.32, 1.5], pine: [0, 0, 1.2, 1.2], rock: [0, 0, 1.42, 1.32] })) {
  const make = PROPS[t]; PROPS[t] = () => { const p = make(); if (ox || oz) for (const c of p.g.children) { c.position.x += ox; c.position.z += oz; } p.hx = hx; p.hz = hz; return p; };
}
// names for the arena editor's buttons
const PROP_NAME = { acunit: 'air con', agtunnel: 'tunnel', bbq: 'BBQ', plantpot: 'plant', playslide: 'slide', scrapcube: 'scrap', snowfort: 'snow wall', surfrack: 'surfboards', tikihut: 'tiki bar', trophycase: 'trophies', waitchairs: 'chairs', woodpile: 'logs', xmastree: 'xmas tree', exam: 'exam table', noticeboard: 'notice board', washline: 'washing line', skirack: 'ski rack', hotcocoa: 'cocoa stall', icecream: 'ice cream', lifeguard: 'lifeguard', washers: 'washing machines', roadblock: 'road block', cablereel: 'cable reel', gaspump: 'fuel pump', xray: 'X-ray', washtub: 'dog bath', medcart: 'medicine cart', kibblesacks: 'kibble sacks', cakecart: 'cake cart', aframe: 'A-frame', winnersteps: 'winner steps', groomtable: 'groom table', tvcamera: 'TV camera', pigeonloft: 'pigeon loft', roofgarden: 'veg bed', stairhut: 'stair hut', campfire: 'camp fire', log: 'fallen log', rowboat: 'rowing boat', cages: 'kennels', dish: 'satellite dish', solar: 'solar panel', tank: 'water tank', vent: 'vent', weave: 'weave poles', judges: 'judges' };

// ================= SPRINKLERS: two long jets that sweep round, and only the water pushes you =================
const SPR_R = 9.5, SPR_SPIN = 0.034, SPR_V = 0.235;
const sprAng = i => roundTime * SPR_SPIN + i * 1.7;
// is this spot under a jet right now? the water takes time to fly, so the jets trail behind the nozzle in a curve
function sprHit(ang, dx, dz, d, reach = SPR_R) {
  if (d > reach || d < 0.4) return 0; const at = Math.atan2(dx, dz), a = ang - (d / SPR_V) * SPR_SPIN; let w = Math.abs(((at - a) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); w = w * d;   // how far to the side of the jet, in metres
  return w < 0.95 ? 1 - 0.45 * d / reach : 0;
}
let sprCarry = 0;
function sprJets(x, y, z, ang, dt, n, k = 1) {          // k: size of the sprinkler (1 = the big ones)
  for (const o of [0, Math.PI]) for (let i = 0; i < n; i++) {
    const back = dice() * dt, a = ang + o - back * SPR_SPIN + rand(-0.022, 0.022), main = dice() < 0.68, sp = SPR_V * Math.sqrt(k) * (main ? rand(0.93, 1.03) : rand(0.35, 0.95)), up = 0.185 * Math.sqrt(k) * (main ? rand(0.95, 1.05) : rand(0.6, 1)), s = Math.sin(a), c = Math.cos(a);
    sprayEmit(x + s * (0.75 * k + sp * back), y + up * back, z + c * (0.75 * k + sp * back), s * sp, up, c * sp);
  }
}
function sprinklerModel(k = 1) {
  const g = new THREE.Group(), stl = M.metal('sprk', '#5b6a72'), br = M.metal('brass', '#c9a227'), head = new THREE.Group(); g.add(head);
  mk(cylG(0.5, 0.6, 0.12, 20), stl, 0, 0.06, 0, g); mk(cylG(0.14, 0.2, 0.75, 14), stl, 0, 0.45, 0, g); mk(cylG(0.2, 0.2, 0.12, 16), stdM(0x2e9e5b, { roughness: 0.5 }), 0, 0.86, 0, g);
  head.position.y = 1.0; mk(sphG(0.17, 16), br, 0, 0, 0, head);
  for (const s of [1, -1]) { const arm = mk(cylG(0.06, 0.08, 0.68, 12), br, 0, 0.09, s * 0.38, head); arm.rotation.x = s * (Math.PI / 2 - 0.25); const nz = mk(cylG(0.055, 0.1, 0.2, 12), stdM(0x2e9e5b, { roughness: 0.5 }), 0, 0.23, s * 0.74, head); nz.rotation.x = s * (Math.PI / 2 - 0.62); }
  g.scale.setScalar(k); g.userData.head = head; return g;
}
const wetTex = () => canvasTex('wetsoft', 128, 128, (c, w) => { c.clearRect(0, 0, w, w); const g = c.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(20,45,20,0.75)'); g.addColorStop(0.55, 'rgba(20,45,20,0.5)'); g.addColorStop(1, 'rgba(20,45,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
function sprinklerLook(t, dt) {
  sprayTick(dt); const live = state === 'playing' || state === 'roundEnd', lite = settings.quality === 'low' || window.__autoLow;
  sprCarry = Math.min(3, sprCarry + dt); const st = live && !paused ? sprCarry : 0; sprCarry = 0;
  // the three little lawn sprinklers that are always there
  if (hzVis && hzVis.spr && hzVis.arena === arenaGroup) hzVis.spr.forEach((s, i) => { const on = s.userData.on; if (on) s.userData.head.rotation.y = sprAng(i + 9); if (on && st) sprJets(s.position.x, 0.75, s.position.z, sprAng(i + 9), st, lite ? 1 : 3, 0.5); });
  const on = live && bev && bev.k === 'spr' && bev.ph === 2 && Array.isArray(bev.spr);
  if (!on) { wetRings.forEach(r => { r.material.opacity = Math.max(0, r.material.opacity - 0.004 * dt); r.visible = r.material.opacity > 0.01; }); return; }
  bev.spr.forEach((s, i) => {
    const h = bevVis && bevVis.heads[i], a = sprAng(i); if (h) h.userData.head.rotation.y = a;
    if (st) { sprJets(s[0], 1.75, s[1], a, st, lite ? 3 : 8); if (dice() < 0.35 * st) { const b = a - 40 * SPR_SPIN + (dice() < 0.5 ? Math.PI : 0), d = rand(SPR_R * 0.7, SPR_R); addSprite({ x: s[0] + Math.sin(b) * d, y: 0.15, z: s[1] + Math.cos(b) * d, vx: 0, vy: 0.015, vz: 0, color: 0xe8f7ff, size: 0.5, grow: 0.03, life: 18, opacity: 0.4 }); } }
    let r = wetRings[i];
    if (!r || !r.parent) { r = wetRings[i] = mk(new THREE.PlaneGeometry(SPR_R * 2.2, SPR_R * 2.2), new THREE.MeshBasicMaterial({ map: wetTex(), transparent: true, opacity: 0, depthWrite: false }), 0, 0.035, 0, scene, false); r.rotation.x = -Math.PI / 2; }
    r.visible = true; r.position.set(s[0], 0.035, s[1]); r.material.opacity = Math.min(0.42, r.material.opacity + 0.0012 * dt);
  });
}

// ================= THE WINNER HOLDS THE GOLDEN BONE OUT TO THE SIDE, CLEAR OF THE HEAD, EARS AND HAT =================
