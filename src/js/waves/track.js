// =====================================================================
// CAT WAVES 5b. THE TRACK: things to hide behind, blow up, roll and bounce on, each map's own twist, and the silly set pieces.
//     The host decides everything here. Everybody's browser works out its own dog's bumps, bounces and slides.
// =====================================================================
// what happens to a thing. block: cover. boom: explodes. roll: shoot it and it flattens cats. pad: throws you in the air. spout: a fountain that washes cats away
// balls: bursts into tennis balls. loot, heal, pup: something inside. cuke: cats hate it. car: runs over everybody. ball: rolls at you until you shoot it back
const SCENE = {
  park: [['bench', 'block'], ['stump', 'block'], ['hydrant', 'spout'], ['log', 'roll'], ['ballcart', 'balls'], ['springer', 'pad'], ['balloons', 'loot'], ['popcorn', 'heal']],
  yard: [['bbq', 'boom'], ['trampoline', 'pad'], ['gnome', 'block'], ['doghouse', 'pup'], ['log', 'roll'], ['wheelbarrow', 'loot'], ['washtub', 'spout'], ['picnic', 'block'], ['mower', 'car']],
  beach: [['sandcastle', 'block'], ['cooler', 'loot'], ['coconuts', 'balls'], ['rowboat', 'block'], ['treasure', 'loot'], ['beachshower', 'spout'], ['icecream', 'heal'], ['springer', 'pad'], ['*beach', 'ball']],
  snow: [['snowfort', 'block'], ['snowman', 'block'], ['hotcocoa', 'heal'], ['sledpups', 'pup'], ['campfire', 'boom'], ['log', 'roll'], ['trampoline', 'pad'], ['snowmobile', 'boom'], ['*snow', 'ball']],
  night: [['barrel', 'boom'], ['gaspump', 'boom'], ['tires', 'pad'], ['pallets', 'block'], ['vending', 'loot'], ['cablereel', 'roll'], ['sofa', 'pad'], ['barrel', 'boom'], ['car', 'car']],
  vet: [['medcart', 'heal'], ['carriers', 'pup'], ['cages', 'block'], ['xray', 'block'], ['washtub', 'spout'], ['gurney', 'roll'], ['toybox', 'loot'], ['medfridge', 'boom'], ['trampoline', 'pad']],
  kitchen: [['kibblesacks', 'loot'], ['pizzaoven', 'boom'], ['vegcrates', 'block'], ['cakecart', 'boom'], ['mixer', 'balls'], ['table', 'block'], ['espresso', 'spout'], ['popcorn', 'heal'], ['*meat', 'ball']],
  rooftop: [['vent', 'pad'], ['acunit', 'pad'], ['generator', 'boom'], ['tank', 'spout'], ['solar', 'block'], ['beehives', 'boom'], ['pipes', 'roll'], ['roofgarden', 'loot']],
  show: [['tyrejump', 'pad'], ['aframe', 'pad'], ['hurdle', 'block'], ['trophycase', 'loot'], ['popcorn', 'heal'], ['ballcart', 'balls'], ['scoreboard', 'boom'], ['hydrant', 'spout'], ['log', 'roll'], ['car', 'car'], ['*snow', 'ball'], ['mower', 'car']],
};
const THING_R = { snowfort: 2.0, rowboat: 1.7, sandcastle: 1.8, hurdle: 2.0, trampoline: 1.8, aframe: 1.8, table: 1.5, barrel: 0.95, hydrant: 1.0, vent: 1.1, car: 1.9, '*beach': 1.9, '*snow': 2.1, '*meat': 1.7, '*tennis': 1.9, '*cuke': 1.6 };
const TKINDS = [['*cuke', 'cuke'], ['*tennis', 'ball']]; for (const k in SCENE) for (const e of SCENE[k]) if (!TKINDS.some(q => q[0] === e[0] && q[1] === e[1])) TKINDS.push(e);
const T_HP = { block: 150, boom: 26, roll: 60, pad: 0, spout: 40, balls: 45, loot: 60, heal: 60, pup: 60, cuke: 20, car: 0, ball: 130 }, SOLID = new Set(['block', 'boom', 'roll', 'spout', 'balls', 'loot', 'heal', 'pup']), T_COL = { block: 0, boom: 0xff5a3c, roll: 0xffb35c, pad: 0x7dff8a, spout: 0x4fc3f7, balls: 0xd4ff3a, loot: 0xffd54f, heal: 0xff7f95, pup: 0xb7ff7a, cuke: 0x5bbf6a, car: 0xff3a5a, ball: 0xff3a5a };
let things = [], nutfall = [];
const tkey = (p, a) => TKINDS.findIndex(q => q[0] === p && q[1] === a), tact = o => TKINDS[o.k][1], tr = o => THING_R[TKINDS[o.k][0]] || 1.35, tScale = () => (1 + cw.wave * 0.24) * packHp(players.length);
// the state of the world, eased by the host and sent to everybody. edge: how far in the tide is. big: how big the dogs are. belt: which way the floor runs
const TW0 = { edge: -40, wx: 0, slip: 0, dark: 0, big: 1, belt: 0, roll: 0, low: 0, party: 0 }, tw = { ...TW0, de: 0 }, tgo = { ...TW0 };
const twReset = () => { Object.assign(tw, TW0, { de: 0 }); Object.assign(tgo, TW0); cw.twT = 420; cw.ch = null; cw.chCd = 0; fz = []; cw.tide = -1; cw.gust = 0; cw.mo = null; cw.act = ''; };

// ---------- putting things down ----------
function addThing(k, x, z, o = {}) { if (k < 0 || things.length > 34) return null; const a = TKINDS[k][1], h = T_HP[a] * (a === 'boom' || a === 'cuke' ? 1 : tScale()), q = { id: cw.id++, k, x, z, hp: h, max: h, st: 0, vx: 0, vz: 0, t: 0, fl: 0, ...o }; things.push(q); return q; }
const roomFor = (x, z, r) => !things.some(o => Math.hypot(o.x - x, o.z - z) < tr(o) + r + 2.2);
function putRandom(z, spread = 0) { const L = SCENE[waveMap(cw.m)].filter(e => e[1] !== 'car' && e[1] !== 'ball'); if (!cw.bag || !cw.bag.length) cw.bag = shuffle(L.slice()); let e = r01() < 0.09 ? ['*cuke', 'cuke'] : cw.bag.pop(); if (e[1] === 'heal' && r01() > CWG.snack) e = pick(L.filter(q => q[1] !== 'heal')); const nice = q => q[1] === 'loot' || q[1] === 'heal' || q[1] === 'pup'; if (nice(e) && (cw.niceN | 0) < CWG.gap) { const o = L.filter(q => !nice(q)); cw.bag.unshift(e); e = pick(o); } cw.niceN = nice(e) ? 0 : (cw.niceN | 0) + 1; const k = tkey(...e); for (let i = 0; i < 8; i++) { const x = rr(-12.5, 12.5), y = z + rr(-spread, spread); if (roomFor(x, y, 1.6)) return addThing(k, x, y); } }
function stepTrack(dt) {
  if (cwBusy() && cw.phase !== 'intro') return; const run = cw.phase === 'fly1' || cw.phase === 'fly2' || cw.phase === 'mid' || cw.phase === 'intro';
  if (run) { cw.thS = (cw.thS || 0) + cw.v * dt; const gap = (cw.phase === 'mid' ? 13 : 8) - Math.min(2, cw.wave * 0.25); if (cw.thS > gap) { cw.thS = 0; if (r01() < 0.16) { const L = SCENE[waveMap(cw.m)].filter(e => e[1] === 'block'), k = tkey(...pick(L)), hole = ri(5); for (let i = 0; i < 5; i++) if (i !== hole) addThing(k, (i - 2) * 6, CW_FAR); } else putRandom(CW_FAR); } }
  else if (cw.phase === 'end' && cw.dock) { cw.thS = (cw.thS || 0) + dt; if (cw.thS > 0 && things.length < 4) { cw.thS = -260; putRandom(0, 5); } }
  for (const o of things.slice()) {
    const a = tact(o), R = tr(o); o.t += dt; if (o.st === 1 && a === 'spout') { o.left -= dt; if (o.left <= 0) { dropThing(o); continue; } if ((o.tick = (o.tick || 0) + dt) > 9) { o.tick = 0; for (const f of foes.slice()) { const d = Math.hypot(f.x - o.x, f.z - o.z); if (d < 5 + f.r) { f.dot = 20; if (!f.s) f.z -= 0.6; hitFoe(f, 6 * tScale(), o.by); } } eshots = eshots.filter(b => Math.hypot(b.x - o.x, b.z - o.z) > 4); } }
    const moving = a === 'car' || a === 'ball' || (a === 'roll' && o.st === 1); if (moving) { o.x += o.vx * dt; o.z += o.vz * dt; if (a !== 'car' && Math.abs(o.x) > CWF.x - R && o.x * o.vx > 0) o.vx *= -1; const kind = a === 'car' || o.st === 1 || a === 'roll'; if (kind) { o.done = o.done || new Set(); for (const f of foes.slice()) if (!o.done.has(f.id) && Math.hypot(f.x - o.x, f.z - o.z) < f.r + R) { o.done.add(f.id); hitFoe(f, 200 * tScale(), o.by || null); } if (cwBoss && !o.done.has(-1) && bossTouch(o.x, o.z, R)) { o.done.add(-1); hitBoss(130 * tScale(), o.by || null); breakThing(o, o.by); continue; } } }
    if (!moving || a === 'roll' && !o.st) o.z += cw.v * dt; if (moving && a !== 'car' && o.z < CWF.top - 5 && o.vz > 0) o.z += 0.6 * dt; if (a === 'car') { if (o.vz > 0 && o.z < -45) o.z += 0.83 * dt; if (Math.abs(o.x) > 44) o.x += o.vx * 2 * dt; } if (o.z > CW_GONE || o.z < CW_FAR - 20 || Math.abs(o.x) > CW_SIDE + 6) { dropThing(o); continue; }
    if (SOLID.has(a) && cwBoss && !cwBoss.gone && cwBoss.mv !== 'enter' && bossTouch(o.x, o.z, R * 0.5)) breakThing(o, null);
  }
  for (let i = nutfall.length - 1; i >= 0; i--) { const n = nutfall[i]; if ((n.t -= dt) <= 0) { nutfall.splice(i, 1); if (n.small) { tell('crumb', r1(n.x), r1(n.z)); cwBlast(n.x, n.z, 2.3, n.d, n.c, 0.5); } else { tell('boom', r1(n.x), r1(n.z), 1.5); cwBlast(n.x, n.z, 3.6, n.d, n.c, 0.4); } } }
  for (const p of players) { const c = dogOf(p); if (c.landed) { c.landed = 0; cwBlast(p.x, p.z, 4.2, 45 * tScale(), c, 0.6); tell('stomp', r1(p.x), r1(p.z)); } }
}
// something to look at from the very first step
function seedTrack() { cw.thS = 0; for (let z = CW_FAR + 7; z < -37; z += 8) putRandom(z, 1.5); }
const dropThing = o => { things = things.filter(q => q !== o); };
// everything caught in it, bosses at a share
function cwBlast(x, z, r, d, c, boss = 0.6) { if (!airHost()) return; for (const f of foes.slice()) if (Math.hypot(f.x - x, f.z - z) < r + f.r) hitFoe(f, d, c); if (cwBoss && bossDist(x, z) < r) hitBoss(d * boss, c); for (const o of things.slice()) if (Math.hypot(o.x - x, o.z - z) < r + 0.5) hurtThing(o, 90 * tScale(), c, o.x - x, o.z - z); }
function hurtThing(o, d, c, dx = 0, dz = -1) {
  if (!airHost() || o.dead || !o.max) return; const a = tact(o); if (o.st === 1) { if (a === 'ball' && dz < 0) o.vz = Math.max(-0.6, o.vz - 0.004); return; } o.fl = 1; o.hp -= d; if (a === 'ball') o.z -= 0.05; if (o.hp > 0) return; o.by = c;
  if (a === 'roll' || a === 'ball') { const l = Math.hypot(dx, dz) || 1; o.st = 1; o.vx = dx / l * 0.32; o.vz = Math.min(-0.36, dz / l * 0.55); tell('kick', r1(o.x), r1(o.z)); return; } if (a === 'spout') { o.st = 1; o.left = 330; tell('kick', r1(o.x), r1(o.z)); return; } breakThing(o, c);
}
function breakThing(o, c) {
  if (o.dead) return; o.dead = true; dropThing(o); const a = tact(o), x = r1(o.x), z = r1(o.z); if (a === 'boom') { tell('boom', x, z, 2.6); clearShots(x, z, 6); cwBlast(o.x, o.z, 6.2, 170 * tScale() * (1 + 0.7 * (c ? perk(c, 'wreck') : 0)), c, 0.8); return; } tell('smash', x, z);
  if (a === 'balls') tell('spill', x, z, c ? c.p.id : 0); else if (a === 'cuke') cwScare(x, z); else if (a === 'loot') dropLoot(x, z, pick(['power', 'crate', 'crate', 'bomb'])); else if (a === 'heal') dropLoot(x, z, 'heal'); else if (a === 'pup') dropLoot(x, z, 'pup'); else if (a === 'block' && r01() < CWG.block) dropLoot(x, z, cwTreat());
}
function cwScare(x, z) { tell('cuke', x, z); for (const f of foes) { f.st = Math.max(f.st, 170); if (!f.s) if (f.z > CWF.top + 2.5) f.z -= 1.5; } if (cwBoss) cwBoss.st = Math.max(cwBoss.st || 0, 80); }

// ---------- a dog among it all. Runs for every dog on every machine, but only moves the ones that belong here ----------
function trackDog(c, dt) {
  const p = c.p, mine = cwMine(p); if (c.leapCd > 0) c.leapCd -= dt; if (c.leap > 0) { c.leap -= dt; if (c.leap <= 0) { c.leap = 0; c.leapCd = 20; if (!c.soft) c.landed = 1; } } if (c.out || c.down > 0) return;
  if (mine && !cwBusy()) { const deep = p.x < tw.edge && c.leap <= 0; p.x += (tw.wx * (c.leap > 0 ? 1.4 : 1) + (deep ? clamp(tw.de * 0.75, -0.13, 0.13) : 0)) * dt; if (tw.belt && Math.abs(p.x) > 5.3 && !(c.leap > 0)) p.z += tw.belt * Math.sign(p.x) * 0.085 * dt; }
  for (const o of things) { const a = tact(o), R = tr(o), dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d > R + 1) continue;
    if (a === 'pad') { if (d < R + 0.2 && !(c.leap > 0) && !(c.leapCd > 0)) leapDog(c, 0); continue; } if (c.leap > 0) continue; if (a === 'cuke') { if (airHost() && d < R + 0.5) hurtThing(o, 999, c); continue; }
    if (!mine) continue; const hits = (a === 'car' || (a === 'ball' && !o.st)); if (hits && d < R + 0.35) { if (TKINDS[o.k][0] !== '*beach' && c.inv <= 0) hurtDog(c, 26, dx, dz, true); const l = d || 1; c.vx = dx / l * 0.5; c.vz = dz / l * 0.3; } if ((SOLID.has(a) || hits) && o.z < CWF.bot - 1.6 && !(a === 'spout' && o.st) && !(a === 'roll' && o.st) && d < R + 0.55) { const l = d || 1; if (c.ramT > 0 || tw.big > 1.4) { if (airHost()) hurtThing(o, 999, c, -dx, -dz); continue; } p.x += dx / l * (R + 0.55 - d); p.z += dz / l * (R + 0.55 - d); } }
  p.x = clamp(p.x, -CWF.x, CWF.x); p.z = clamp(p.z, CWF.top + 3, CWF.bot);
}
function leapDog(c, soft) { c.leap = 52; c.soft = soft; if (cwMine(c.p)) { c.inv = Math.max(c.inv, 56); c.vz = Math.min(c.vz, -0.2); } if (c.p === localDog()) fxLocal('whoosh'); else cwSnd('bounce_tennis', c.p.x, 0.5); VX.put(VX.RING, c.p.x, 0.3, c.p.z, { m: VX.mode.flat, s: 1, e: 5, life: 18, c: 0x7dff8a, a: 0.9, glow: 1, floor: false }); }
const leapY = c => (c.leap > 0 ? Math.sin((1 - c.leap / 52) * Math.PI) * (tw.low ? 6 : 4.4) : 0);
// does a shot hit something on the way? True: it stops here
function shotThing(b, H) { for (const o of things) { const a = tact(o); if (a === 'pad' || a === 'car' || (o.st === 1 && a !== 'ball') || (b.hit && b.hit.has('t' + o.id))) continue; const R = tr(o) + b.r * 0.7; if ((o.x - b.x) ** 2 + (o.z - b.z) ** 2 > R * R) continue; if (H) hurtThing(o, b.dmg * (a === 'ball' ? 1.6 : 1), b.c, b.vx, b.vz); else o.fl = 1; if (b.hit) b.hit.set('t' + o.id, 1); if (r01() < 0.3) sparkFX(b.x, b.z, 0xffe0b0, 2); if (b.hop > 0) { b.hop--; b.vx = (b.x - o.x) * 0.4; b.vz = -Math.abs(b.vz); return false; } return !b.pierce; } return false; }
const coverAt = b => things.some(o => tact(o) !== 'pad' && tact(o) !== 'cuke' && tact(o) !== 'car' && (o.x - b.x) ** 2 + (o.z - b.z) ** 2 < (tr(o) + b.r * 0.4) ** 2);

// ---------- each map's twist: they get stranger as you go ----------
const TWISTS = { park: ['Walkies', 'Shoot the scenery. Most of it does something'], yard: ['Mind the mower', 'It runs over cats as well'], beach: ['Tide’s in', 'The sea washes everyone sideways'], snow: ['Black ice', 'You’ll slide. Shoot the snowballs back up the hill'], night: ['Busy road', 'Look both ways. Cats don’t'], vet: ['Wrong dose', 'You may change size without warning'], kitchen: ['Fast food', 'The floor moves, and so do the meatballs'], rooftop: ['Bad weather', 'Gusts and lightning'], show: ['Judges’ choice', 'A new rule every few seconds'] };
const cwCar = (y, s) => { tell('warn', 'beam', -s * 21, y, s * 1.571, 3.4, 75); cw.q.push([3, () => addThing(tkey('car', 'car'), -s * CW_SIDE, y, { vx: s * 0.46 })]); }, cwMow = x => { tell('warn', 'lane', x, CWF.top - 6, 0, 3, 75); addThing(tkey('mower', 'car'), x, CW_FAR, { vz: 0.4 }); }, ballDown = (p, x = rr(-12, 12), v = 0.2) => addThing(tkey(p, 'ball'), x, CW_FAR + 4, { vz: v });
const CW_RULES = {      // what the judges can choose from
  size: ['Big dogs!', 'Trample everything', () => { tgo.big = 1.8; }], tiny: ['Tiny dogs!', 'Hard to hit, quick on your paws', () => { tgo.big = 0.55; }], ice: ['Polished floor', 'Wheee', () => { tgo.slip = 0.9; }], belt: ['Moving floor', 'One side goes up, the other comes down', () => { tgo.belt = r01() < 0.5 ? 1 : -1; }], wind: ['Hairdryers on', 'Lean into it', () => { tgo.wx = r01() < 0.5 ? 0.1 : -0.1; }], low: ['Low gravity', 'Every dash is a leap', () => { tgo.low = 1; }], tide: ['Who left the tap on?', 'Here comes the water', () => { cw.tide = 0; }], roll: ['The room is spinning', 'It’s not you', () => { tgo.roll = 0.16; }],
};
const cwBanner = (a, b) => tell('twist', a, b);
function stepTwist(dt) {
  if (cwBusy()) { if (cw.phase !== 'intro') Object.assign(tgo, TW0); } else {
    cw.q = cw.q || []; for (const j of cw.q.slice()) if ((j[0] -= dt) <= 0) { cw.q = cw.q.filter(q => q !== j); if (!cw.dock) j[1](); }
    const k = waveMap(cw.m), road = !cw.dock; if ((cw.twT -= dt) <= 0) {
      cw.twN = (cw.twN | 0) + 1; const n = cw.twN; cw.twT = 780;
      if (k === 'park') cw.twT = 9999; else if (k === 'yard') { if (road) { cwMow(rr(-12, 12)); if (n > 2) cwMow(target().x); } } else if (k === 'beach') { cw.tide = 0; cw.twT = 900; if (road && n % 2) ballDown('*beach', rr(-12, 12), 0.16); } else if (k === 'snow') { if (road) { ballDown('*snow'); if (n > 2) cw.q.push([90, () => ballDown('*snow')]); } cw.twT = 620; }
      else if (k === 'night') { if (road) { const s = n % 2 ? 1 : -1; cwCar(clamp(target().z + rr(-4, 1), -10, 9), s); if (n > 1) cw.q.push([50, () => cwCar(rr(-12, 6), -s)]); } cw.twT = 520; } else if (k === 'vet') { const b = [1.8, 1, 0.55, 1][(n - 1) % 4]; tgo.big = b; if (b !== 1) cwBanner(b > 1 ? 'Growth jab!' : 'Shrinking syrup!', b > 1 ? 'You’re huge. Trample them' : 'You’re tiny, quick and hard to hit'); cw.twT = 560; }
      else if (k === 'kitchen') { tgo.belt = n % 2 ? 1 : -1; if (road) { ballDown('*meat'); ballDown('*meat'); } cw.twT = 720; } else if (k === 'rooftop') { cw.gust = 190; tgo.wx = (n % 2 ? 1 : -1) * 0.115; for (let i = 0; i < 3 + (n > 3); i++) { const t = target(); catZone('spot', clamp(t.x + rr(-6, 6), -15, 15), clamp(t.z + rr(-5, 4), -14, 10), 0, 2.8, 66 + i * 14, 8); } cw.twT = 600; }
      else { Object.assign(tgo, TW0); cw.tide = -1; let r; do r = pick(Object.keys(CW_RULES)); while (r === cw.rule); cw.rule = r; const R = CW_RULES[r]; cwBanner(R[0], R[1]); R[2](); if (road && n % 2) (r01() < 0.5 ? cwCar(rr(-10, 6), 1) : cwMow(rr(-12, 12))); cw.twT = 840; }
    }
    if (k === 'snow') tgo.slip = 0.76; if (cw.gust > 0 && (cw.gust -= dt) <= 0) tgo.wx = 0; if (cw.tide >= 0) { cw.tide += dt; const u = cw.tide / 330; tgo.edge = tw.edge = u >= 1 ? -40 : -21 + Math.sin(u * Math.PI) * 27; if (u >= 1) cw.tide = -1; } else tgo.edge = tw.edge = -40;
  }
  const q = Math.min(1, 0.05 * dt); for (const k of ['wx', 'slip', 'dark', 'big', 'roll']) tw[k] += (tgo[k] - tw[k]) * q; tw.belt = tgo.belt; tw.low = tgo.low; tw.party = tgo.party;
  for (const f of foes) { if (f.x < tw.edge) f.x += clamp(tw.de, -0.15, 0.15) * dt; f.x0 += tw.wx * 0.4 * dt; if (tw.belt && Math.abs(f.x) > 5.3 && f.m === 'down') f.z += tw.belt * Math.sign(f.x) * 0.05 * dt; }
}
const twEase = dt => { const was = tw.was ?? tw.edge; tw.de = Math.abs(tw.edge - was) > 5 ? 0 : (tw.edge - was) / Math.max(dt, 0.1); tw.was = tw.edge; };

// ---------- set pieces: two or three in every half, sillier ones later. from: the first wave each can turn up on ----------
const cwWide = (n, f) => { for (let i = 0; i < n; i++) f((i - (n - 1) / 2) * Math.min(3.2, 27 / n), i); }, nn = q => Math.max(1, Math.round(q * packMore(players.length)));
const MOMENTS = {
  stampede: { from: 0, name: 'Stampede!', say: 'Hide behind something', dur: 420, go() { for (let r = 0; r < 3; r++) cw.q.push([50 + r * 95, () => cwWide(nn(8), (x, i) => { if (i % 4 !== r) spawnFoe('kit', x, CWF.top - 5 - r01() * 2, { sp: 2 }); })]); } },
  mouse: { from: 0, name: 'Golden mouse!', say: 'Catch it before it gets away', dur: 540, go() { spawnFoe('mouse', rr(-8, 8), CWF.top - 3, { m: 'zig', gift: 'crate' }); } },
  conga: { from: 1, name: 'Conga line', say: 'Everybody grab a tail', dur: 620, go() { const n = nn(13), ph = rr(0, 6); for (let i = 0; i < n; i++) spawnFoe(i ? 'kit' : 'fat', 0, CWF.top - 4 - i * 1.9, { m: 'down', amp: 10, ph: ph - i * 0.2, sp: i ? 0.62 : 1.86 }); } },
  cukes: { from: 1, name: 'It’s raining cucumbers', say: 'Run one over. Cats can’t cope', dur: 520, go() { for (let i = 0; i < 4; i++) addThing(0, (i - 1.5) * 7.5 + rr(-1, 1), rr(-9, 3)); for (let i = 0; i < 3; i++) cw.q.push([40 + i * 110, () => GROUPS.rows('kit', nn(8))]); } },
  fetch: { from: 2, name: 'Fetch!', say: 'Shoot the giant balls back at them', dur: 620, go() { for (let i = 0; i < 5; i++) cw.q.push([20 + i * 90, () => { ballDown('*tennis', rr(-12, 12), 0.17); GROUPS.vee('kit', nn(4)); }]); } },
  party: { from: 2, name: 'Catnip party', say: 'They’ve stopped fighting. Triple points', dur: 560, go() { const n = nn(12); for (let i = 0; i < n; i++) { const a = i / n * 6.283; spawnFoe('kit', Math.cos(a) * 9, -8 + Math.sin(a) * 5, { m: 'dance', ph: a }); } spawnFoe('fat', 0, -8, { m: 'dance', ph: 0, still: 1 }); tgo.party = 1; }, end() { tgo.party = 0; for (const f of foes) if (f.m === 'dance') { f.m = 'down'; f.x0 = f.x; f.t = 0; } } },
  tower: { from: 3, name: 'Cat towers', say: 'Knock them down a cat at a time', dur: 560, go() { cwWide(nn(5), x => spawnFoe('stack', x * 2, CWF.top - 4 - r01() * 4)); cw.q.push([190, () => cwWide(nn(4), x => spawnFoe('stack', x * 2, CWF.top - 4))]); } },
  dark: { from: 4, name: 'Power cut', say: 'Watch for the eyes', dur: 720, go() { tgo.dark = 0.88; for (let i = 0; i < 4; i++) cw.q.push([60 + i * 130, () => (i % 2 ? GROUPS.pincer('glide', nn(4)) : GROUPS.rows('kit', nn(7)))]); }, end() { tgo.dark = 0; } },
  trojan: { from: 4, name: 'A lovely wooden dog', say: 'What could possibly be inside?', dur: 560, go() { spawnFoe('trojan', -7, CWF.top - 5, { gift: 'power' }); spawnFoe('trojan', 7, CWF.top - 9, { gift: 'heal' }); } },
  swap: { from: 5, name: 'Lucky dip', say: 'New weapon every few seconds', dur: 660, go() { cw.swap = players.map(p => { const c = dogOf(p); return [c.w[c.cur], c.cur]; }); for (let i = 0; i < 4; i++) cw.q.push([10 + i * 150, () => { if (!cw.swap) return; players.forEach((p, j) => { const c = dogOf(p); c.w[cw.swap[j][1]] = pick(CWW_KEYS); c.pow = Math.max(c.pow, 60); }); tell('snd', 'power'); GROUPS.rows('kit', nn(8)); }]); }, end() { if (cw.swap) players.forEach((p, j) => { const [w, i] = cw.swap[j]; dogOf(p).w[i] = w; }); cw.swap = null; } },
  bubbles: { from: 5, name: 'Bath time', say: 'Pop a bubble and a cross wet cat falls out', dur: 600, go() { for (let i = 0; i < 4; i++) cw.q.push([10 + i * 110, () => cwWide(nn(4), x => spawnFoe('bub', x * 2.2 + rr(-1, 1), CWF.top - 4 - r01() * 3, { amp: 3 }))]); } },
  giant: { from: 6, name: 'Who fed the kitten?', say: 'It’s just one kitten', dur: 720, go() { const f = spawnFoe('kit', 0, CWF.top - 7, { s: 4, sp: 0.42, gift: 'crate' }); if (f) { f.hp = f.max = foeHp('fat') * 3.2; f.r = 3.4; } } },
  moon: { from: 7, name: 'Gravity’s off', say: 'Every dash is a leap. Land on them', dur: 640, go() { tgo.low = 1; for (let i = 0; i < 4; i++) cw.q.push([20 + i * 120, () => GROUPS.rows('kit', nn(9))]); }, end() { tgo.low = 0; } },
  concert: { from: 7, name: 'Piano recital', say: 'Everyone’s a critic', dur: 620, go() { for (const x of [-9, 0, 9]) spawnFoe('piano', x, CWF.top - 5 - Math.abs(x) * 0.3, { m: 'hover', hz: -13, stay: 480 }); tgo.roll = 0.09; }, end() { tgo.roll = 0; } },
};
function cwMoment(k) { const M = MOMENTS[k]; cw.mo = { k, t: 0 }; cw.q = cw.q || []; (cw.seenMo = cw.seenMo || []).push(k); cwBanner(M.name, M.say); M.go(); }
function endMoment() { if (!cw.mo) return; const M = MOMENTS[cw.mo.k]; cw.mo = null; if (M.end) M.end(); }
// called while running. True: a set piece is on, so the ordinary groups wait
function stepMoment(dt, u) {
  if (cw.mo) { cw.mo.t += dt; if (cw.mo.t > MOMENTS[cw.mo.k].dur) endMoment(); return true; } const at = cw.wave < 3 ? [0.28, 0.7] : [0.18, 0.48, 0.8]; if (cw.moN < at.length && u > at[cw.moN]) { cw.moN++; const all = Object.keys(MOMENTS).filter(k => MOMENTS[k].from <= cw.wave), fresh = all.filter(k => !(cw.seenMo || []).includes(k)), L = (fresh.length ? fresh : (cw.seenMo = [], all)).sort((a, b) => MOMENTS[b].from - MOMENTS[a].from); cwMoment(L[ri(Math.min(3, L.length))]); return true; } return false;
}

// ---------- what everybody sees ----------
Object.assign(CWE, {
  twist(a, b) { cwTwist(String(a), String(b)); }, warn(k, x, z, a, w, t) { spawnDanger(k === 'lane' ? 'lane' : 'beam', x, z, a, w, t, 0); catSnd('in_drive', x, 0.9, 1, 10); },
  smash(x, z) { boomFX(x, z, 0.9, 0xd8b27a); vBits(VX.CHIP, 12, x, 1, z, { v0: 0.05, v1: 0.18, u0: 0.06, u1: 0.22, g: 0.011, c: [0xb98452, 0xe0c79a, 0x8a5a34], s: 0.3, life: 50, vr: 0.4 }); cwSnd('hit_bone', x, 0.8, 0.8); }, kick(x, z) { ringFX(x, z, 0xffffff, 4); cwSnd('bounce_tennis', x, 0.9, 0.6); }, crumb(x, z) { HIT.kibble(x, 1, z, 0, 0); if (r01() < 0.3) cwSnd('hit_kibble', x, 0.4); }, stomp(x, z) { ringFX(x, z, 0xffe08a, 5); addShake(0.2); cwSnd('thud', x, 0.8, 0.8); for (let i = 0; i < 8; i++) { const a = i * 0.785; VX.put(VX.PUFF, x, 0.4, z, { vx: Math.cos(a) * 0.13, vz: Math.sin(a) * 0.13, drag: 0.06, s: 0.7, e: 1.8, life: 24, c: 0xe8dcc4, a: 0.6 }); } },
  spill(x, z, id) { const c = dogOf(players[id] || players[0]); for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i / 13 - 0.5) * 3.6; pshots.push({ k: 'tennis', x, z, vx: Math.cos(a) * 0.7, vz: Math.sin(a) * 0.7, t: 0, life: 150, dmg: 16 * tScale(), r: 0.6, hop: 3, wall: 3, c, id: i }); } boomFX(x, z, 0.8, 0xd4ff3a); cwSnd('tennis', x, 0.8); },
  cuke(x, z) { ringFX(x, z, 0x5bbf6a, 26, 40); boomFX(x, z, 1.2, 0x5bbf6a); sfx.hiss(); fxLocal('squeak'); if (r01() < 0.6) cwToast('🥒 Cucumber! The cats are horrified'); }, nut(x, z) { spawnDanger('spot', x, z, 0, 3.2, 40, 0); nutsV.push({ x, z, t: 40 }); },
});
let nutsV = [];
