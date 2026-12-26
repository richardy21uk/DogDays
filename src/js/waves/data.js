// =====================================================================
// CAT WAVES 1. THE NUMBERS: nine waves (one per map), weapons, upgrades, cats and bosses
//     The mode is a vertical scrolling shooter. Times are in frames (60 a second), distances in the same metres as the arenas.
// =====================================================================
const AIR = 'air';      // this mode's own game state, so none of the arena's own events (squirrels, vans, weather) wake up while you run
const CWF = { x: 16, top: -21, bot: 11, y: 1.5, chunk: 48, mid: -5 };      // the run: how wide, how far up and down the screen, the height shots travel at, and the length of one piece of scenery
const CW_BZ = -9.5;      // where a boss likes to stand

// ---------- the nine waves, easiest first ----------
const WAVES = [
  { map: 'park', mid: 'quacks', other: 'nutking', end: 'catnip', foes: ['kit', 'glide', 'dart'], hat: 'flower', furs: ['#f09a3c', '#9a9a9a', '#f3ece0'] },
  { map: 'yard', mid: 'mower', other: 'postmaster', end: 'grill', foes: ['kit', 'glide', 'box', 'dart'], hat: 'straw', furs: ['#8c8c94', '#e8b25a', '#4a4a52'] },
  { map: 'beach', mid: 'jetski', other: 'gander', end: 'galleon', foes: ['kit', 'glide', 'fat', 'bub', 'vac'], hat: 'shades', furs: ['#f3ece0', '#e58a3a', '#c9a27e'] },
  { map: 'snow', mid: 'snowmeow', other: 'postmaster', end: 'yeti', foes: ['kit', 'glide', 'umb', 'stack', 'yarn'], hat: 'santa', furs: ['#7f8ea3', '#d98a4a', '#55565e'] },
  { map: 'night', mid: 'fork', other: 'dustup', end: 'mech', foes: ['kit', 'dart', 'box', 'snip', 'stack', 'trojan'], hat: 'hard', furs: ['#c97b3a', '#8a8f98', '#e6d3b0'] },
  { map: 'vet', mid: 'gurney', other: 'dustup', end: 'drpurr', foes: ['kit', 'umb', 'bub', 'fat', 'vac', 'stack'], hat: 'cone', furs: ['#f3ece0', '#a9a9b2', '#e0964a'] },
  { map: 'kitchen', mid: 'mixer', other: 'nutking', end: 'chef', foes: ['glide', 'dart', 'yarn', 'stack', 'fat', 'piano'], hat: 'chef', furs: ['#55565e', '#f0a04a', '#cfc6b8'] },
  { map: 'rooftop', mid: 'heli', other: 'gander', end: 'blimp', foes: ['dart', 'glide', 'snip', 'umb', 'bub', 'trojan'], hat: 'mask', furs: ['#3f414a', '#8e8f9a', '#c0793a'] },
  { map: 'show', mid: 'judges', other: 'postmaster', end: 'whiskers', foes: ['kit', 'glide', 'dart', 'snip', 'stack', 'piano', 'trojan', 'bub', 'yarn'], hat: 'bow', furs: ['#f3ece0', '#d8b07e', '#4a4a52'] },
];
const waveMap = i => WAVES[i].map, waveOf = k => Math.max(0, WAVES.findIndex(w => w.map === k));

// ---------- weapons: every one has five levels. gun: which model the dog holds ----------
const CWW = {      // the same nine weapons as every other mode, reworked for running and gunning. Five levels each, and a power shot of its own
  blaster: { col: 0x4cc3ff, say: 'Steady. Every sixth bark is a big one that goes straight through.', alt: ['Mega Bark', 'One enormous bark that flattens the track and eats every shot in its way'] },
  kibble: { col: 0xffb35c, say: 'Huge up close, and it shoves cats backwards.', alt: ['Family Size', 'Kibble in every direction at once'] },
  tennis: { col: 0xd4ff3a, say: 'Hits harder with every bounce, so aim for the edges.', alt: ['Ball Machine', 'Sixteen balls that won’t stop bouncing'] },
  squeaky: { col: 0xffd23f, say: 'Ducks find their own way to a cat, then burst.', alt: ['Mother Duck', 'She rolls up the track and squashes everything'] },
  bone: { col: 0xfff3d6, say: 'Run and catch it on the way back to throw again at once.', alt: ['Bone Cyclone', 'Ten bones whirl round you and widen'] },
  frisbee: { col: 0xff5252, say: 'Cuts through a line of cats and knocks their shots away.', alt: ['Buzzsaw', 'A giant disc that parks itself and keeps sawing'] },
  flea: { col: 0xc9a08c, say: 'Speeds up the longer you hold it. Cats keep itching.', alt: ['Flea Circus', 'Every cat on screen starts scratching'] },
  hose: { col: 0x4fc3f7, say: 'Goes through everybody and pushes them back.', alt: ['Burst Main', 'A wall of water sweeps the whole track'] },
  sniper: { col: 0xffa35c, say: 'Hold to charge, let go to fire. A full charge goes through everything.', alt: ['Nutfall', 'Giant acorns drop on the eight biggest cats'] },
};
for (const k in CWW) Object.assign(CWW[k], { name: WEAPONS[k].name, icon: WEAPONS[k].icon });
const CWW_KEYS = Object.keys(CWW), CW_LV = 5, CW_GOLD = 6;      // a golden weapon is one step beyond level five

// ---------- things that roll down the run. Everybody can take one of each, so nobody steals ----------
const CWP = {
  crate: { icon: '🎁', col: 0x6fe0ff }, power: { icon: '🦴', name: 'Weapon up', col: 0xffd54f }, heal: { icon: '❤️', name: 'Treat', col: 0xff5c7a }, bomb: { icon: '💣', name: 'Bark bomb', col: 0xff8a4b },
  pup: { icon: '🐶', name: 'Puppy pal', col: 0xb7ff7a }, leash: { icon: '🔗', name: 'Leash link', col: 0x9f8bff }, shield: { icon: '🛡️', name: 'Shield', col: 0x40c4ff },
};
const CWP_KEYS = Object.keys(CWP);

// ---------- upgrades: pick one of three after every wave ----------
const PERKS = {
  big: ['💥', 'Big Bark', '+15% damage'], quick: ['🐾', 'Quick Paws', 'Shoot 12% faster'], fur: ['🧥', 'Thick Fur', '+25 health'], bag: ['💣', 'Bomb Bag', 'Carry one more bomb, and get one now'],
  medic: ['🚑', 'Good Medic', 'Rescue twice as fast, and heal you both'], zoom: ['💨', 'Zoomies', 'Run 10% faster, dash more often'], show: ['⭐', 'Show-off', 'Special move ready 20% sooner'], magnet: ['🧲', 'Treat Magnet', 'Pickups come to you, treats heal more'],
  crit: ['🎯', 'Sharp Nose', '12% chance to hit for double'], pack: ['🐕', 'Pack Animal', '+5% damage for each dog close by'], guard: ['🛡️', 'Guard Dog', 'A shield grows back every 18 seconds'], vamp: ['🦷', 'Chew Toy', 'Heal a little with every few cats'],
  pal: ['🐶', 'Puppy Pal', 'Start every wave with a puppy that shoots'], wind: ['🍀', 'Second Wind', 'Survive one knock-out each wave'],
  juice: ['⚡', 'Pumped Up', 'Power shots charge 25% faster'], dare: ['😼', 'Daredevil', 'Close calls charge twice as much, and heal a little'], wreck: ['🧨', 'Demolition Dog', 'Exploding scenery hurts cats 35% more'],
};
const PERK_KEYS = Object.keys(PERKS), PERK_MAX = 3;

// ---------- special moves: the same breeds and names as the arenas, made for this mode ----------
const CWS = {
  slide: ['Hold up a loaf shield for the whole pack to hide behind', 900], blink: ['Hop out of trouble, leave a decoy and come out firing', 600], snort: ['Suck up cat shots nearby and sneeze them back', 780], charge: ['Ram everything ahead and fetch every pickup', 720],
  tunnel: ['Vanish, then come up with a bang', 900], frenzy: ['The whole pack fires faster', 1320], bounce: ['Belly flop: hurt and stun everything close', 900], twirl: ['Bat shots back and heal dogs near you', 960],
};

// ---------- cats. hp for the first wave with four dogs. fire: what it does ----------
const FOES = {
  kit: { hp: 24, r: 1.0, pts: 10, spd: 0.18 }, glide: { hp: 46, r: 1.15, pts: 20, spd: 0.17, shot: 'aim' }, dart: { hp: 44, r: 1.0, pts: 25, spd: 0.52 }, box: { hp: 120, r: 1.3, pts: 40, spd: 0, ground: true, shot: 'fan' },
  vac: { hp: 170, r: 1.4, pts: 45, spd: 0.08, shot: 'mine' }, umb: { hp: 150, r: 1.4, pts: 50, spd: 0.07, shot: 'ring' }, snip: { hp: 130, r: 1.2, pts: 50, spd: 0.12, shot: 'beam' }, fat: { hp: 340, r: 1.75, pts: 70, spd: 0.06, shot: 'spray' }, yarn: { hp: 260, r: 1.6, pts: 60, spd: 0.15, shot: 'pop' },
  stack: { hp: 130, r: 1.1, pts: 60, spd: 0.15 }, bub: { hp: 46, r: 1.5, pts: 25, spd: 0.1 }, piano: { hp: 420, r: 2.0, pts: 90, spd: 0.07, shot: 'notes' }, trojan: { hp: 540, r: 2.1, pts: 100, spd: 0.07 }, mouse: { hp: 190, r: 1.0, pts: 400, spd: 0.3 },
  // everything else a dog can't help barking at
  squirrel: { hp: 34, r: 0.95, pts: 30, spd: 0.2 }, postman: { hp: 170, r: 1.15, pts: 70, spd: 0.1 }, bird: { hp: 22, r: 1.05, pts: 20, spd: 0.2 }, goose: { hp: 130, r: 1.25, pts: 60, spd: 0.1 }, hoover: { hp: 330, r: 1.5, pts: 90, spd: 0.08 }, bike: { hp: 110, r: 1.5, pts: 60, spd: 0.3 }, door: { hp: 300, r: 1.6, pts: 90, spd: 0 }, hog: { hp: 120, r: 1.05, pts: 60, spd: 0.1 }, blower: { hp: 240, r: 1.2, pts: 80, spd: 0.08 },
};
const FOE_KEYS = Object.keys(FOES);

// ---------- cat shots: what they look like and how big they are ----------
const ESH = { orb: { r: 0.38, s: 1.25 }, fish: { r: 0.36, s: 1.7, dir: true }, yarn: { r: 0.62, s: 2.0 }, milk: { r: 0.36, s: 1.3, dir: true }, claw: { r: 0.42, s: 1.8, dir: true }, star: { r: 0.3, s: 1.15 }, mine: { r: 0.8, s: 2.3 }, nut: { r: 0.36, s: 1.35 }, mail: { r: 0.4, s: 1.6 }, honk: { r: 0.45, s: 1.8, dir: true } };
const ESH_KEYS = Object.keys(ESH);

// ---------- bosses. hp is in seconds of a four-dog team's fire. phases: the moves it picks from, by how hurt it is ----------
const BOSSES = {
  quacks: { name: 'Sir Quacksalot', line: 'He borrowed the pedalo. He is not giving it back.', hp: 30, r: [[0, 0, 3.4]], shot: 'milk', phases: [['fan', 'ring'], ['spiral', 'fan', 'dive']] },
  catnip: { name: 'Captain Catnip', line: 'Full of hot air, and it all smells of catnip.', hp: 48, r: [[0, -0.5, 4.6]], shot: 'orb', phases: [['ring', 'fan', 'rain'], ['spiral', 'mines', 'ring'], ['flower', 'wall', 'fan']] },
  mower: { name: 'The Lawn Meower', line: 'Keep off the grass. All of it.', hp: 34, r: [[0, 0, 3.3]], shot: 'star', phases: [['dive', 'spray'], ['dive', 'lanes', 'ring']] },
  grill: { name: 'The Grillfather', line: 'He’ll make you an offer you can’t refuse. It’s sausages.', hp: 54, r: [[0, 0, 4.2]], shot: 'orb', phases: [['fan', 'lanes', 'spray'], ['mines', 'spiral', 'lanes'], ['flower', 'spots', 'fan']] },
  jetski: { name: 'Jawsica', line: 'Fast, wet and furious about both.', hp: 36, r: [[0, 0, 3.0]], shot: 'fish', phases: [['sweep', 'fan'], ['dive', 'sweep', 'ring']] },
  galleon: { name: 'Admiral Fluffbeard', line: 'Every cat has nine cannons.', hp: 60, r: [[0, 0, 3.6], [0, -3.8, 3.0]], shot: 'yarn', phases: [['volley', 'fan', 'help'], ['volley', 'rain', 'mines'], ['flower', 'volley', 'beams']] },
  snowmeow: { name: 'Snowmeow', line: 'Do you want to build a… oh. Oh no.', hp: 38, r: [[0, 0, 3.4]], shot: 'orb', phases: [['spots', 'ring'], ['spots', 'spiral', 'wall']] },
  yeti: { name: 'The Abominable Snowcat', line: 'Nobody has ever got a photo. Nobody has ever got away.', hp: 64, r: [[0, 0, 4.6]], shot: 'claw', phases: [['swipe', 'ring', 'spots'], ['swipe', 'wall', 'help'], ['flower', 'spots', 'swipe']] },
  fork: { name: 'Lift-Off Larry', line: 'Certified to operate absolutely nothing.', hp: 40, r: [[0, 0, 3.4]], shot: 'star', phases: [['dive', 'volley'], ['mines', 'dive', 'spray']] },
  mech: { name: 'Scraptacular', line: 'Built from everything you ever chased.', hp: 68, r: [[0, 0, 4.4], [-4.6, 0.4, 1.8], [4.6, 0.4, 1.8]], shot: 'star', phases: [['beams', 'spray', 'volley'], ['turn', 'mines', 'fan'], ['flower', 'turn', 'lanes']] },
  gurney: { name: 'Nurse Scratchett', line: 'This won’t hurt a bit. It will hurt a lot.', hp: 42, r: [[0, 0, 3.2]], shot: 'milk', phases: [['lanes', 'fan'], ['dive', 'lanes', 'ring']] },
  drpurr: { name: 'Dr Purrnicious', line: 'He has your chart. It just says “cone”.', hp: 70, r: [[0, 0, 4.0]], shot: 'milk', phases: [['lanes', 'spiral', 'fan'], ['spots', 'help', 'curl'], ['turn', 'flower', 'lanes']] },
  mixer: { name: 'Whisk Taker', line: 'On the highest setting since 1987.', hp: 44, r: [[0, 0, 3.4]], shot: 'star', phases: [['spiral', 'spray'], ['curl', 'spots', 'spiral']] },
  chef: { name: 'Chef Clawdette', line: 'You’re today’s special.', hp: 74, r: [[0, 0, 4.4]], shot: 'fish', phases: [['swipe', 'fan', 'rain'], ['spots', 'volley', 'curl'], ['flower', 'swipe', 'wall']] },
  heli: { name: 'Channel Nine Lives', line: 'Live from directly above you.', hp: 46, r: [[0, 0, 3.4]], shot: 'star', phases: [['sweep', 'volley'], ['beams', 'sweep', 'help']] },
  blimp: { name: 'The Fur-Zeppelin', line: 'Oh, the hu-meow-nity.', hp: 78, r: [[0, -2, 4.6], [0, 3, 3.4]], shot: 'orb', phases: [['ring', 'rain', 'help'], ['beams', 'curl', 'mines'], ['flower', 'turn', 'wall']] },
  judges: { name: 'The Judges', line: 'Three votes. All of them no.', hp: 50, r: [[0, 0, 2.8], [-3.2, 0, 2.2], [3.2, 0, 2.2]], shot: 'claw', phases: [['volley', 'fan', 'lanes'], ['curl', 'spots', 'volley']] },
  // the ones who aren't cats, and might turn up halfway instead
  nutking: { name: 'King Chestnut', line: 'Buried your bone. Forgot where. Not sorry.', hp: 38, r: [[0, 0, 3.0]], shot: 'nut', phases: [['fan', 'rain', 'spray'], ['spiral', 'dive', 'mines']] },
  postmaster: { name: 'The Postmaster General', line: 'He knows you’re home. He can see you through the door.', hp: 40, r: [[0, 0, 2.8]], shot: 'mail', phases: [['fan', 'volley', 'lanes'], ['rain', 'mines', 'curl']] },
  gander: { name: 'Gander the Terrible', line: 'Honk.', hp: 40, r: [[0, 0, 3.0]], shot: 'honk', phases: [['dive', 'ring', 'fan'], ['dive', 'curl', 'volley']] },
  dustup: { name: 'The Dust Devourer', line: 'It lives in the cupboard under the stairs. It has been waiting.', hp: 44, r: [[0, 0, 3.0]], shot: 'orb', phases: [['ring', 'lanes', 'spiral'], ['curl', 'flower', 'mines']] },
  whiskers: { name: 'Mr. Whiskers', line: 'Nine lives. Best in Show in all of them.', hp: 82, r: [[0, 0, 4.8]], shot: 'fish', phases: [['fan', 'ring', 'swipe'], ['turn', 'spots', 'volley'], ['curl', 'lanes', 'help'], ['flower', 'wall', 'beams', 'swipe']] },
};
const BOSS_KEYS = Object.keys(BOSSES);
const CW_PACE = { spd: 0.9, rate: 1.14, run: 0.8 };      // how fast everything goes: cats and their shots, how long between shots, and the ground
const CW_DIFF = { sleepy: { dmg: 0.45, hp: 0.6, spd: 0.68, rate: 1.7 }, easy: { dmg: 0.7, hp: 0.8, spd: 0.84, rate: 1.3 }, normal: { dmg: 1, hp: 1, spd: 1, rate: 1 }, hard: { dmg: 1.65, hp: 1.25, spd: 1.14, rate: 0.72 } };
const packHp = n => 0.5 + 0.125 * n + Math.max(0, n - 4) * 0.15, packMore = n => Math.sqrt(n / 4);      // more dogs: tougher cats, and more of them
for (const k in CW_DIFF) { CW_DIFF[k].spd *= CW_PACE.spd; CW_DIFF[k].rate *= CW_PACE.rate; } for (const k in FOES) FOES[k].spd *= CW_PACE.spd;
// nothing may appear or vanish where anybody can see it. Tall phones see furthest up the track, wide screens furthest to the sides
const CW_FAR = -82, CW_SIDE = 84, CW_GONE = 38, cwRush = x => (Math.abs(x) > 44 ? 3 : 1), cwSide = () => (themeKey === 'rooftop' ? (cw.dock ? HALF + 3 : 27) : CW_SIDE);
