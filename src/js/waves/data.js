// =====================================================================
// CAT WAVES 1. THE NUMBERS: nine waves (one per map), weapons, upgrades, cats and bosses
//     The mode is a vertical scrolling shooter. Times are in frames (60 a second), distances in the same metres as the arenas.
// =====================================================================
const AIR = 'air';      // this mode's own game state, so none of the arena's own events (squirrels, vans, weather) wake up while you run
const CWF = { x: 16, top: -21, bot: 11, y: 1.5, chunk: 48, mid: -5 };      // the run: how wide, how far up and down the screen, the height shots travel at, and the length of one piece of scenery
const CW_BZ = -9.5;      // where a boss likes to stand
// the tallest ones: how much they're shrunk and how far they come down the screen, so that you can see their faces
const BOSS_TALL = { grill: [0.8, 1.7], whiskers: [0.84, 1.8], mixer: [0.8, 1.6], chef: [0.84, 1.7], drpurr: [0.86, 1.4], judges: [0.92, 0.8], yeti: [0.9, 1.0], galleon: [0.93, 0.8], fork: [0.92, 0.8], gurney: [0.95, 0.8] }, bossBz = k => CW_BZ + (BOSS_TALL[k] || [1, 0])[1];

// ---------- the nine waves, easiest first. busy and fire: more or fewer cats and shots than usual, where a map's own mix came out too rough or too quiet ----------
const WAVES = [
  { map: 'park', mid: 'quacks', other: 'nutking', end: 'catnip', foes: ['kit', 'glide', 'dart'], hat: 'flower', furs: ['#f09a3c', '#9a9a9a', '#f3ece0'] },
  { map: 'yard', mid: 'mower', other: 'postmaster', end: 'grill', foes: ['kit', 'glide', 'box', 'dart'], hat: 'straw', furs: ['#8c8c94', '#e8b25a', '#4a4a52'] },
  { map: 'beach', mid: 'jetski', other: 'gander', end: 'galleon', foes: ['kit', 'glide', 'fat', 'bub', 'vac'], hat: 'shades', furs: ['#f3ece0', '#e58a3a', '#c9a27e'] },
  { map: 'snow', busy: 0.85, fire: 0.75, mid: 'snowmeow', other: 'postmaster', end: 'yeti', foes: ['kit', 'glide', 'umb', 'stack', 'yarn'], hat: 'santa', furs: ['#7f8ea3', '#d98a4a', '#55565e'] },
  { map: 'night', busy: 1.8, fire: 1.3, mid: 'fork', other: 'dustup', end: 'mech', foes: ['kit', 'dart', 'box', 'snip', 'stack', 'trojan'], hat: 'hard', furs: ['#c97b3a', '#8a8f98', '#e6d3b0'] },
  { map: 'vet', busy: 1.65, fire: 1.3, mid: 'gurney', other: 'dustup', end: 'drpurr', foes: ['kit', 'umb', 'bub', 'fat', 'vac', 'stack'], hat: 'cone', furs: ['#f3ece0', '#a9a9b2', '#e0964a'] },
  { map: 'kitchen', mid: 'mixer', other: 'nutking', end: 'chef', foes: ['glide', 'dart', 'yarn', 'stack', 'fat', 'piano'], hat: 'chef', furs: ['#55565e', '#f0a04a', '#cfc6b8'] },
  { map: 'rooftop', mid: 'heli', other: 'gander', end: 'blimp', foes: ['dart', 'glide', 'snip', 'umb', 'bub', 'trojan'], hat: 'mask', furs: ['#3f414a', '#8e8f9a', '#c0793a'] },
  { map: 'show', mid: 'judges', other: 'postmaster', end: 'whiskers', foes: ['kit', 'glide', 'dart', 'snip', 'stack', 'piano', 'trojan', 'bub', 'yarn'], hat: 'bow', furs: ['#f3ece0', '#d8b07e', '#4a4a52'] },
];
const waveMap = i => WAVES[i].map, waveOf = k => Math.max(0, WAVES.findIndex(w => w.map === k));

// ---------- weapons: every one has five levels. gun: which model the dog holds ----------
const CWW = {      // the same nine weapons as every other mode, reworked for running and gunning. Five levels each, and a power shot of its own
  blaster: { col: 0x4cc3ff, say: 'Steady. Every sixth bark is a big one that goes straight through and swallows cat shots.', alt: ['Mega Bark', 'One enormous bark that flattens the track and eats every shot in its way'] },
  kibble: { col: 0xffb84a, say: 'Get close. Point blank, it bowls cats over and leaves them dizzy.', alt: ['Family Size', 'Kibble in every direction at once'] },
  tennis: { col: 0xc8ff2e, say: 'Every bounce hits harder. Use the edges and watch the balls heat up.', alt: ['Ball Machine', 'Sixteen balls that won’t stop bouncing'] },
  squeaky: { col: 0xffe14a, say: 'Ducks find their own way to a cat, then burst over its friends.', alt: ['Mother Duck', 'She rolls up the track and squashes everything'] },
  bone: { col: 0x35ecc8, say: 'Catch it on the way back. Each catch in a row makes the next throw bigger.', alt: ['Bone Cyclone', 'Ten bones whirl round you and widen'] },
  frisbee: { col: 0xb57bff, say: 'Slices through a line of cats and wipes out every cat shot it touches.', alt: ['Buzzsaw', 'A giant disc that parks itself and keeps sawing'] },
  flea: { col: 0x7dff5a, say: 'Speeds up as you hold it. When an itchy cat goes, its fleas jump to the next one.', alt: ['Flea Circus', 'Every cat on screen starts scratching'] },
  hose: { col: 0x35c4ff, say: 'Pushes everybody back, and soaked cats take a fifth more from the whole pack.', alt: ['Burst Main', 'A wall of water sweeps the whole track'] },
  sniper: { col: 0xffd76a, say: 'Hold to charge, let go to fire. A full charge hits harder with every cat it goes through.', alt: ['Nutfall', 'Giant acorns drop on the eight biggest cats'] },
};
// how hard one shot hits, at each of the five levels, and how much of that a boss feels. Set by playing every weapon out with four bots until they all came to about the same
const CWD = {
  blaster: [11.7, 7.7, 7.1, 7.2, 6.9], kibble: [6.8, 7.8, 9.4, 10.1, 12], tennis: [7.8, 7.1, 4.8, 6, 6.6], squeaky: [21.5, 24, 25.5, 28, 26], bone: [44, 55, 38.5, 44, 37], frisbee: [15.5, 19, 26.5, 16.6, 21.2], flea: [3.6, 5.3, 3.9, 4.8, 6.2], hose: [3.1, 3.8, 5.6, 6.6, 7.6], sniper: [19, 28, 41, 44, 59],
};
const ON_BOSS = { blaster: 0.8, kibble: 0.95, squeaky: 0.84, tennis: 2.6, bone: 0.66, frisbee: 1.85, flea: 0.95, hose: 1.25, sniper: 1.6 };
for (const k in CWW) Object.assign(CWW[k], { name: WEAPONS[k].name, icon: WEAPONS[k].icon });
const CWW_KEYS = Object.keys(CWW), CW_LV = 5, CW_GOLD = 6;      // a golden weapon is one step beyond level five

// ---------- things that roll down the run. Everybody can take one of each, so nobody steals ----------
const CWP = {
  crate: { icon: '🎁', col: 0x6fe0ff }, power: { icon: '🦴', name: 'Weapon up', col: 0xffd54f, say: 'Your weapon grows, and fires faster for a bit' }, heal: { icon: '❤️', name: 'Treat', col: 0xff5c7a, say: 'If you’re full up, it fills your power bar' }, bomb: { icon: '💣', name: 'Bark bomb', col: 0xff8a4b, say: 'Clears every cat shot' },
  pup: { icon: '🐶', name: 'Puppy pal', col: 0xb7ff7a, say: 'Carries a little one of whatever you’ve got' }, leash: { icon: '🔗', name: 'Leash link', col: 0x9f8bff, say: 'Lightning jumps between the pack, or to the nearest cats' }, shield: { icon: '🛡️', name: 'Shield', col: 0x40c4ff, say: 'Takes one hit, then bursts and clears the air' },
  // the big ones: each changes how you play for a few seconds
  tri: { icon: '🔱', name: 'Three-Headed Dog', col: 0xff9df0, say: 'Fires three ways at once', big: 1 }, giant: { icon: '🍖', name: 'Big Dinner', col: 0xffb07a, say: 'You’re huge. Nothing hurts. Run them over!', big: 1 }, nap: { icon: '😴', name: 'Nap Time', col: 0xa9b8ff, say: 'Cats and their shots go slow', big: 1 }, pop: { icon: '🍿', name: 'Popcorn', col: 0xfff3a8, say: 'Cats you beat go pop and take their friends with them', big: 1 },
};
const CWP_KEYS = Object.keys(CWP);
// ---------- how much there is to pick up ----------
//   need: Weapon ups to get from this level to the next. gold: from five to golden, once everybody's on five. kill: how often a small cat, a big cat and a smashed bit of cover drop something
//   gap: at least this many other things between two with something inside. heal, shield: what one is worth. guard: seconds between Guard Dog's shields
const CWG = { need: [0, 5, 9, 13, 17], gold: 14, kill: [0.006, 0.045], block: 0.08, gap: 6, heal: 24, snack: 0.35, shield: 1, guard: 30, drop: 860 };
// how long the timed ones last, in sixtieths of a second. hot: how long a Weapon up keeps you firing faster
const CWT = { tri: 600, giant: 480, pop: 660, nap: 340, hot: 270, leash: 780 }, CW_TIMED = ['tri', 'giant', 'pop', 'hot'], BIG_ONES = ['tri', 'giant', 'nap', 'pop'];
const bigOne = () => { const l = BIG_ONES.filter(k => k !== cw.lastBig); return (cw.lastBig = pick(l)); };      // never the same one twice running
// what turns up when nobody's chosen: treats when the pack's hurt, other things when it isn't
const cwTreat = () => { const l = cwLive(), hurt = l.length ? 1 - l.reduce((a, c) => a + c.hp / c.max, 0) / l.length : 0; return Math.random() < 0.06 + hurt * 0.8 ? 'heal' : pick(['power', 'power', 'power', 'pup', 'pup', 'leash', 'leash', 'bomb', 'bomb', 'shield', 'big', 'big', 'big'].map(k => (k === 'big' ? bigOne() : k))); };

// ---------- upgrades: pick one of three after every wave ----------
const PERKS = {
  big: ['💥', 'Big Bark', '+15% damage'], quick: ['🐾', 'Quick Paws', 'Shoot 12% faster'], fur: ['🧥', 'Thick Fur', '+25 health'], bag: ['💣', 'Bomb Bag', 'Carry one more bomb, and get one now'],
  medic: ['🚑', 'Good Medic', 'Rescue twice as fast, and heal you both'], zoom: ['💨', 'Zoomies', 'Run 10% faster, dash more often'], show: ['⭐', 'Show-off', 'Special move ready 20% sooner'], magnet: ['🧲', 'Treat Magnet', 'Pickups come to you, treats heal more'],
  crit: ['🎯', 'Sharp Nose', '12% chance to hit for double'], pack: ['🐕', 'Pack Animal', '+6% damage for each dog close by, up to four'], guard: ['🛡️', 'Guard Dog', 'A shield grows back every 30 seconds. More of these make it quicker'], vamp: ['🦷', 'Chew Toy', 'Heal a little with every few cats'],
  pal: ['🐶', 'Puppy Pal', 'Start every wave with a puppy that shoots'], wind: ['🍀', 'Second Wind', 'Survive one knock-out each wave'],
  juice: ['⚡', 'Pumped Up', 'Power shots charge 25% faster'], dare: ['😼', 'Daredevil', 'Close calls charge twice as much, and heal a little'], wreck: ['🧨', 'Demolition Dog', 'Exploding scenery hurts cats 70% more'],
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
const ESH = { orb: { r: 0.38, s: 1.25 }, fish: { r: 0.36, s: 1.7, dir: true }, yarn: { r: 0.62, s: 2.0 }, milk: { r: 0.36, s: 1.3, dir: true }, claw: { r: 0.42, s: 1.8, dir: true }, star: { r: 0.3, s: 1.15 }, mine: { r: 0.8, s: 2.3 }, nut: { r: 0.36, s: 1.35 }, mail: { r: 0.4, s: 1.6 }, honk: { r: 0.45, s: 1.8, dir: true },
  // what the bosses throw
  hair: { r: 0.5 }, snow: { r: 0.44 }, saus: { r: 0.4 }, egg: { r: 0.42 }, leaf: { r: 0.4 }, jab: { r: 0.36 }, card: { r: 0.42 }, tyre: { r: 0.5 }, dust: { r: 0.42 }, dough: { r: 0.4 }, clod: { r: 0.38 }, fire: { r: 0.4 }, mic: { r: 0.36 }, cup: { r: 0.42 } };
const ESH_KEYS = Object.keys(ESH);

// ---------- bosses. hp is in seconds of a four-dog team's fire. phases: the moves it picks from, by how hurt it is ----------
const BOSSES = {
  quacks: { name: 'Sir Quacksalot', line: 'He borrowed the pedalo. He is not giving it back.', hp: 30, r: [[0, 0, 3.4]], shot: 'milk', phases: [['spew', 'lob'], ['spin', 'spew', 'ram']] },
  catnip: { name: 'Captain Catnip', line: 'Full of hot air, and it all smells of catnip.', hp: 48, r: [[0, -0.5, 4.6]], shot: 'leaf', phases: [['drop', 'lob', 'spew'], ['whirl', 'drop', 'bombs'], ['spew', 'whirl', 'drop', 'lob']] },
  mower: { name: 'The Lawn Meower', line: 'Keep off the grass. All of it.', hp: 34, r: [[0, 0, 3.3]], shot: 'clod', phases: [['ram', 'spew'], ['ram', 'roll', 'spew']] },
  grill: { name: 'The Grillfather', line: 'He’ll make you an offer you can’t refuse. It’s sausages.', hp: 54, r: [[0, 0, 4.2]], shot: 'saus', phases: [['lob', 'flare', 'slam'], ['roll', 'flare', 'toss'], ['flare', 'lob', 'slam', 'roll']] },
  jetski: { name: 'Jawsica', line: 'Fast, wet and furious about both.', hp: 36, r: [[0, 0, 3.0]], shot: 'milk', phases: [['strafe', 'pitch'], ['ram', 'strafe', 'roll']] },
  galleon: { name: 'Admiral Fluffbeard', line: 'Every cat has nine cannons.', hp: 60, r: [[0, 0, 3.6], [0, -3.8, 3.0]], shot: 'yarn', phases: [['broadside', 'lob', 'call'], ['broadside', 'ram', 'lob'], ['broadside', 'lob', 'ram', 'call']] },
  snowmeow: { name: 'Snowmeow', line: 'Do you want to build a… oh. Oh no.', hp: 38, r: [[0, 0, 3.4]], shot: 'snow', phases: [['lob', 'roll'], ['hop', 'spin', 'lob']] },
  yeti: { name: 'The Abominable Snowcat', line: 'Nobody has ever got a photo. Nobody has ever got away.', hp: 64, r: [[0, 0, 4.6]], shot: 'hair', phases: [['cough', 'swipe'], ['cough', 'slam', 'swipe'], ['cough', 'hop', 'slam', 'swipe']] },
  fork: { name: 'Lift-Off Larry', line: 'Certified to operate absolutely nothing.', hp: 40, r: [[0, 0, 3.4]], shot: 'tyre', phases: [['ram', 'toss'], ['roll', 'ram', 'toss', 'lob']] },
  mech: { name: 'Scraptacular', line: 'Built from everything you ever chased.', hp: 68, r: [[0, 0, 4.4], [-4.6, 0.4, 1.8], [4.6, 0.4, 1.8]], shot: 'tyre', phases: [['beams', 'pitch', 'swipe'], ['turn', 'slam', 'spew'], ['turn', 'pitch', 'spew', 'swipe']] },
  gurney: { name: 'Nurse Scratchett', line: 'This won’t hurt a bit. It will hurt a lot.', hp: 42, r: [[0, 0, 3.2]], shot: 'jab', phases: [['pitch', 'lob'], ['ram', 'roll', 'pitch']] },
  drpurr: { name: 'Dr Purrnicious', line: 'He has your chart. It just says “cone”.', hp: 70, r: [[0, 0, 4.0]], shot: 'jab', phases: [['jabs', 'beams', 'swipe'], ['toss', 'call', 'jabs'], ['turn', 'jabs', 'toss', 'roll']] },
  mixer: { name: 'Whisk Taker', line: 'On the highest setting since 1987.', hp: 44, r: [[0, 0, 3.4]], shot: 'dough', phases: [['whisk', 'lob'], ['whisk', 'toss', 'spin']] },
  chef: { name: 'Chef Clawdette', line: 'You’re today’s special.', hp: 74, r: [[0, 0, 4.4]], shot: 'egg', phases: [['lob', 'swipe', 'toss'], ['flare', 'lob', 'swipe'], ['toss', 'flare', 'lob', 'swipe']] },
  heli: { name: 'Channel Nine Lives', line: 'Live from directly above you.', hp: 46, r: [[0, 0, 3.4]], shot: 'mic', phases: [['strafe', 'drop'], ['strafe', 'drop', 'lob', 'call']] },
  blimp: { name: 'The Fur-Zeppelin', line: 'Oh, the hu-meow-nity.', hp: 78, r: [[0, -2, 4.6], [0, 3, 3.4]], shot: 'cup', phases: [['drop', 'lob', 'beams'], ['drop', 'spew', 'beams'], ['turn', 'drop', 'spew', 'call']] },
  judges: { name: 'The Judges', line: 'Three votes. All of them no.', hp: 50, r: [[0, 0, 2.8], [-3.2, 0, 2.2], [3.2, 0, 2.2]], shot: 'card', phases: [['score', 'slam'], ['score', 'toss', 'slam']] },
  // the ones who aren't cats, and might turn up halfway instead
  nutking: { name: 'King Chestnut', line: 'Buried your bone. Forgot where. Not sorry.', hp: 38, r: [[0, 0, 3.0]], shot: 'nut', phases: [['spew', 'toss'], ['spin', 'hop', 'bombs', 'spew']] },
  postmaster: { name: 'The Postmaster General', line: 'He knows you’re home. He can see you through the door.', hp: 40, r: [[0, 0, 2.8]], shot: 'mail', phases: [['lob', 'stamp'], ['stamp', 'whirl', 'roll', 'lob']] },
  gander: { name: 'Gander the Terrible', line: 'Honk.', hp: 40, r: [[0, 0, 3.0]], shot: 'honk', phases: [['honk', 'ram'], ['honk', 'hop', 'ram']] },
  dustup: { name: 'The Dust Devourer', line: 'It lives in the cupboard under the stairs. It has been waiting.', hp: 44, r: [[0, 0, 3.0]], shot: 'dust', phases: [['spew', 'bombs'], ['whirl', 'spew', 'roll', 'bombs']] },
  whiskers: { name: 'Mr. Whiskers', line: 'Nine lives. Best in Show in all of them.', hp: 82, r: [[0, 0, 4.8]], shot: 'cup', phases: [['swipe', 'lob'], ['beams', 'call', 'swipe'], ['slam', 'lob', 'roll'], ['turn', 'swipe', 'slam', 'lob']] },
};
const BOSS_KEYS = Object.keys(BOSSES);
const CW_TOUGH = [0.31, 0.26];      // how much tougher cats and bosses get with every wave
const CW_HURT = 0.12;      // how much more a hit hurts with every wave
// how busy the track is. want: cats about at the start of a wave, how much that grows through a section and per wave. beat: frames between groups. rate: how quickly they shoot
const CWB = { want: [3.0, 1.4, 0.48], beat: 64, rate: 0.8 };
const CW_PACE = { spd: 0.9, rate: 1.14, run: 0.8 };      // how fast everything goes: cats and their shots, how long between shots, and the ground
const CW_DIFF = {      // lives: how many spares you start with, how many you can carry, and whether clearing a wave earns one
  sleepy: { dmg: 0.45, hp: 0.6, spd: 0.68, rate: 1.7, lives: [5, 6, 1] }, easy: { dmg: 0.7, hp: 0.8, spd: 0.84, rate: 1.3, lives: [4, 6, 1] }, normal: { dmg: 1.15, hp: 1, spd: 1, rate: 1, lives: [3, 4, 1] }, hard: { dmg: 2.4, hp: 1.35, spd: 1.14, rate: 0.64, lives: [3, 4, 0], ramp: [0.66, 8], ease: [0.18, 0.5], third: 1 },
};
// Hard used to be a wall for anybody who wasn't already good. ramp: it starts at this much of its full bite and reaches all of it by that wave. ease: each spare life lost in a wave takes this much off, down to that much, until the next wave. third: a spare life after every third wave
const cwBite = () => { const D = cwDiff(); return D.dmg * packBite(players.length) * (D.ramp ? lerp(D.ramp[0], 1, Math.min(1, cw.wave / D.ramp[1])) : 1) * (D.ease ? 1 - Math.min(D.ease[1], D.ease[0] * (cw.lost | 0)) : 1); };
const packHp = n => [1, 0.35, 0.56, 0.76][n] ?? 0.5 + 0.125 * n + Math.max(0, n - 4) * 0.21 + Math.max(0, n - 6) * 0.12, packMore = n => (n / 4) ** (n > 4 ? 0.66 : 0.5);      // more dogs: tougher cats, and more of them. On your own or in a pair there's a lot less shooting back, so bosses have to have a lot less in them
const packBite = n => [1, 0.64, 0.84, 0.95][n] ?? 1;      // and nobody (or only one friend) to pick you up
for (const k in CW_DIFF) { CW_DIFF[k].spd *= CW_PACE.spd; CW_DIFF[k].rate *= CW_PACE.rate; } for (const k in FOES) FOES[k].spd *= CW_PACE.spd;
// nothing may appear or vanish where anybody can see it. Tall phones see furthest up the track, wide screens furthest to the sides
const CW_FAR = -82, CW_SIDE = 84, CW_GONE = 38, cwRush = x => (Math.abs(x) > 44 ? 3 : 1), cwSide = () => (themeKey === 'rooftop' ? (cw.dock ? HALF + 3 : 27) : CW_SIDE);
