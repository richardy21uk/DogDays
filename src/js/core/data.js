// 4. DATA: DOGS, WEAPONS, THEMES, DIFFICULTY
// =====================================================================
const DOGS = [
  { name: 'Corgi', nick: 'Loaf', hex: '#f08a2c', patch: '#b85d10', color: 0xf08a2c, belly: 0xfff3e0, ears: 'tall', leg: 0.55, tail: 0.35, scale: 0.95, spawn: [-16, -16] },
  { name: 'Shiba', nick: 'Smirk', hex: '#e2553f', patch: '#9e2a1c', color: 0xe2553f, belly: 0xfdebd0, ears: 'pointy', leg: 0.8, tail: 0.5, scale: 1.0, spawn: [16, -16] },
  { name: 'Pug', nick: 'Snort', hex: '#d8b07e', patch: '#9e7246', color: 0xd8b07e, belly: 0xeedbbd, ears: 'button', leg: 0.65, tail: 0.25, scale: 0.97, mask: true, spawn: [-16, 16] },
  { name: 'Golden', nick: 'Nugget', hex: '#f2c14e', patch: '#c2932a', color: 0xf2c14e, belly: 0xfff4d6, ears: 'floppy', leg: 0.9, tail: 0.75, scale: 1.05, spawn: [16, 16] },
  { name: 'Dachshund', nick: 'Frank', hex: '#a0522d', patch: '#5c2e14', color: 0xa0522d, belly: 0xd9a066, ears: 'long', leg: 0.42, tail: 0.5, scale: 0.95, spawn: [0, -17] },
  { name: 'Husky', nick: 'Yowl', hex: '#8fa6c1', patch: '#3d4a5c', color: 0x8fa6c1, belly: 0xf4f7fb, ears: 'pointy', leg: 0.85, tail: 0.6, scale: 1.05, spawn: [0, 17] },
  { name: 'Bulldog', nick: 'Chonk', hex: '#c9a27e', patch: '#7d5a3c', color: 0xc9a27e, belly: 0xf3e6d6, ears: 'button', leg: 0.55, tail: 0.15, scale: 1.02, spawn: [-17, 0] },
  { name: 'Poodle', nick: 'Pouf', hex: '#f2a7c3', patch: '#c46f93', color: 0xf2a7c3, belly: 0xfde3ee, ears: 'long', leg: 0.9, tail: 0.35, scale: 1.0, spawn: [17, 0] },
];
const TEAM_COLORS = [0x3498db, 0xe74c3c], TEAM_NAMES = ['Blue', 'Red'];

const WEAPONS = {
  blaster: { name: 'Bark Blaster', icon: '📢', rate: 24, reload: 62, mag: 8, reserve: Infinity, speed: 0.64, dmg: 15, spread: 0.03, count: 1, life: 70, color: 0x4cc3ff },
  kibble: { name: 'Kibble Cannon', icon: '🥣', rate: 56, reload: 84, mag: 4, reserve: 12, speed: 0.58, dmg: 7.8, spread: 0.32, count: 7, life: 36, color: 0x8d5524 },
  tennis: { name: 'Tennis Launcher', icon: '🎾', rate: 22, reload: 70, mag: 6, reserve: 18, speed: 0.7, dmg: 21, spread: 0.05, count: 1, life: 115, bounces: 3, color: 0xd4ff3a },
  squeaky: { name: 'Squeaky Seeker', icon: '🦆', rate: 48, reload: 80, mag: 3, reserve: 9, speed: 0.42, dmg: 38, spread: 0, count: 1, life: 190, homing: 0.045, color: 0xffd23f },
  bone: { name: 'Bone-merang', icon: '🦴', rate: 38, reload: 56, mag: 2, reserve: 10, speed: 0.66, dmg: 30, spread: 0, count: 1, life: 130, color: 0xf5f0e1 },
};
const PROJ = [...Object.keys(WEAPONS), 'bomb'];
const PICKUP_INFO = {
  kibble: { label: '🥣 Kibble Cannon', color: 0x8d5524 },
  tennis: { label: '🎾 Tennis Launcher', color: 0xd4ff3a },
  squeaky: { label: '🦆 Squeaky Seeker', color: 0xffd23f },
  bone: { label: '🦴 Bone-merang', color: 0xf5f0e1 },
  treat: { label: '❤️ Health Treat', color: 0xff4d6d },
  bomb: { label: '💣 Chew-Toy Bombs', color: 0xe0303a },
};
const VERBS = { blaster: 'barked down', kibble: 'kibbled', tennis: 'fetched', squeaky: 'squeaked out', bone: 'bonked', bite: 'chomped', bomb: 'blew up', zone: 'got caught by the Dog Catcher' };

const DIFF = {
  sleepy: { turn: 0.028, jitter: 0.6, lead: 0, react: 55, cone: 0.42, dodge: 0.04, slow: 0.65, dumb: true },
  easy: { turn: 0.052, jitter: 0.28, lead: 0.4, react: 25, cone: 0.28, dodge: 0.35 },
  normal: { turn: 0.075, jitter: 0.14, lead: 0.7, react: 14, cone: 0.22, dodge: 0.65 },
  hard: { turn: 0.13, jitter: 0.05, lead: 1.0, react: 5, cone: 0.16, dodge: 1.0 },
};

const THEMES = {
  park: { name: '🌳 Dog Park', a: '#4f9d41', b: '#468f39', speck: ['rgba(160,225,110,0.35)', 'rgba(25,70,25,0.35)'], sky: 0x9fd3ff, hemiSky: 0xd6ecff, hemiGround: 0x3d5e2d, sun: 0xfff2d6, sunI: 2.6, hemiI: 1.1, wall: ['#8d6e63', '#6d4c41'], tuft: 0x63c24d, outer: 0x2f5f28, cover: ['pillar', 'hedge', 'tree', 'rock'], decor: ['flowers', 'flowers', 'puddle'] },
  yard: { name: '🏡 Backyard BBQ', a: '#6dbb52', b: '#62ad48', stripes: true, speck: ['rgba(190,240,130,0.3)', 'rgba(30,80,30,0.3)'], sky: 0xa8dcff, hemiSky: 0xdff1ff, hemiGround: 0x4a6b35, sun: 0xfff0cc, sunI: 2.7, hemiI: 1.1, wall: ['#f5f0e6', '#d8d0c0'], tuft: 0x7ccf5a, outer: 0x3c6e30, cover: ['doghouse', 'fence', 'hydrant', 'barrel', 'hedge'], decor: ['pool', 'flowers', 'flowers'] },
  snow: { name: '❄️ Snowy Kennels', a: '#d9e1ea', b: '#cdd8e4', speck: ['rgba(190,210,235,0.5)', 'rgba(255,255,255,0.8)'], sky: 0xc5d8ec, hemiSky: 0xeaf3ff, hemiGround: 0x8aa0b8, sun: 0xfff8f0, sunI: 1.6, hemiI: 0.85, wall: ['#9fb3c8', '#7f95ab'], tuft: 0xffffff, outer: 0xd5e2ef, cover: ['snowman', 'ice', 'pine', 'rock'], decor: ['snowpile', 'snowpile', 'puddleIce'] },
  beach: { name: '🏖️ Beach Day', a: '#ecd59e', b: '#e2c98c', speck: ['rgba(255,255,230,0.45)', 'rgba(170,130,70,0.3)'], sky: 0x8fd8ff, hemiSky: 0xe0f6ff, hemiGround: 0xb39a6b, sun: 0xfff1d0, sunI: 2.9, hemiI: 1.15, wall: ['#a1887f', '#8d6e63'], tuft: 0x9ccc65, outer: 0x4fc3f7, cover: ['sandcastle', 'palm', 'rock', 'barrel'], decor: ['towel', 'starfish', 'shell'] },
  night: { name: '🔧 Junkyard', a: '#4b5058', b: '#43484f', speck: ['rgba(120,125,135,0.4)', 'rgba(20,20,25,0.4)'], sky: 0x121829, hemiSky: 0x4a5a85, hemiGround: 0x1d1f26, sun: 0x9db4ff, sunI: 1.6, hemiI: 0.85, wall: ['#5d4037', '#4e342e'], tuft: 0x6b7280, outer: 0x14161c, lamps: true, cover: ['car', 'tires', 'barrel', 'pillar'], decor: ['oil', 'oil', 'bolts'] },
};
Object.assign(THEMES.park, { cover: ['pillar', 'hedge', 'tree', 'rock', 'bench'], decor: ['flowers', 'flowers', 'puddle', 'toys', 'leaves'], center: ['pillar', 'tree'] });
Object.assign(THEMES.yard, { cover: ['doghouse', 'fence', 'hydrant', 'barrel', 'hedge', 'picnic'], decor: ['pool', 'flowers', 'toys', 'toys'], center: ['doghouse', 'picnic'] });
Object.assign(THEMES.snow, { cover: ['snowman', 'ice', 'pine', 'rock', 'igloo'], decor: ['snowpile', 'snowpile', 'puddleIce', 'toys'], center: ['igloo', 'snowman'] });
Object.assign(THEMES.beach, { cover: ['sandcastle', 'palm', 'rock', 'barrel', 'cooler'], decor: ['towel', 'starfish', 'shell', 'toys'], center: ['sandcastle'] });
Object.assign(THEMES.night, { cover: ['car', 'tires', 'barrel', 'pillar', 'dumpster'], decor: ['oil', 'oil', 'bolts', 'toys'], center: ['car', 'tires'] });
const THEME_KEYS = Object.keys(THEMES);

// ---------------------------------------------------------------------
// 4b. MORE DATA: extra weapons, throwables, power-ups, specials, modes,
//     cosmetics, match settings and local settings
// ---------------------------------------------------------------------
Object.assign(WEAPONS, {
  frisbee: { name: 'Frisbee Disc', icon: '🥏', rate: 36, reload: 70, mag: 3, reserve: 9, speed: 0.55, dmg: 31.5, spread: 0, count: 1, life: 120, bounces: 2, curve: 0.014, pierce: true, color: 0xff5252 },
  flea: { name: 'Flea Flicker', icon: '🪲', rate: 6, reload: 80, mag: 36, reserve: 72, speed: 0.95, dmg: 6.4, spread: 0.16, count: 1, life: 40, color: 0x8d6e63 },
  hose: { name: 'Hydrant Hose', icon: '💦', rate: 3, reload: 80, mag: 80, reserve: 160, speed: 0.6, dmg: 5, spread: 0.13, count: 1, life: 24, knock: 0.15, slow: true, color: 0x4fc3f7 },
  sniper: { name: 'Acorn Sniper', icon: '🌰', rate: 90, reload: 120, mag: 3, reserve: 6, speed: 1.6, dmg: 55, spread: 0, count: 1, life: 40, laser: true, color: 0xff7043 },
});
const THROWABLES = {
  bomb: { name: 'Chew-Toy Bomb', icon: '💣', radius: 5.2 },
  stink: { name: 'Stink Bomb', icon: '🦨', radius: 4.6 },
  cluster: { name: 'Ball Cluster', icon: '🎾', radius: 3.2 },
};
const POWERUPS = {
  zoom: { name: 'Zoomies', icon: '⚡', color: 0xffeb3b, time: 600 },
  shield: { name: 'Squeaky Shield', icon: '🛡️', color: 0x40c4ff, time: 900 },
  double: { name: 'Double Bark', icon: '✌️', color: 0xff6ec7, time: 480 },
  big: { name: 'Big Dog', icon: '🐘', color: 0x7cffb2, time: 450 },
};
Object.assign(PICKUP_INFO, {
  sausage: { label: '🌭 Quick paws', color: 0xe0633a }, steak: { label: '🥩 Big bark', color: 0xc8322e }, marrow: { label: '🦴 Tough dog', color: 0xf3e6c8 },      // only ever thrown in by the chef
  frisbee: { label: '🥏 Frisbee Disc', color: 0xff5252 },
  flea: { label: '🪲 Flea Flicker', color: 0x8d6e63 },
  hose: { label: '💦 Hydrant Hose', color: 0x4fc3f7 },
  sniper: { label: '🌰 Acorn Sniper', color: 0xff7043 },
  stink: { label: '🦨 Stink Bombs', color: 0x8bc34a },
  cluster: { label: '🎾 Ball Cluster Bombs', color: 0xd4ff3a },
  zoom: { label: '⚡ Zoomies', color: 0xffeb3b },
  shield: { label: '🛡️ Squeaky Shield', color: 0x40c4ff },
  double: { label: '✌️ Double Bark', color: 0xff6ec7 },
  big: { label: '🐘 Big Dog', color: 0x7cffb2 },
});
Object.assign(VERBS, { frisbee: 'sliced', flea: 'infested', hose: 'hosed down', sniper: 'sniped', stink: 'stank out', cluster: 'cluster-bombed', strike: 'called a squirrel strike on', mailman: 'sent the mailman after', potato: 'got cooked by the hot potato', cat: 'got scratched up by the cats', mower: 'got mown down', wave: 'got swept away', crane: 'got crushed', charge: 'bowled over', snort: 'snorted at' });
PROJ.length = 0;
PROJ.push(...Object.keys(WEAPONS), 'bomb', 'stink', 'cluster', 'bomblet', 'hairball');
const SPECIALS = [
  { id: 'slide', name: 'Loaf Slide', icon: '🍞', desc: 'belly-slide under fire and bowl dogs over', cd: 520 },
  { id: 'blink', name: 'Doge Blink', icon: '✨', desc: 'hop through space and leave a fake dog behind to draw fire. You land loaded and barking fast', cd: 440 },
  { id: 'snort', name: 'Snort Stun', icon: '💨', desc: 'stun dogs close by and blow shots and bombs back', cd: 390 },
  { id: 'charge', name: 'Fetch Charge', icon: '💥', desc: 'charge and bowl dogs over. Into a wall, they stay down longer', cd: 440 },
  { id: 'tunnel', name: 'Wiener Tunnel', icon: '🕳️', desc: 'burrow underground, then press again to pop up under a dog', cd: 880 },
  { id: 'frenzy', name: 'Howl Frenzy', icon: '🌕', desc: 'run and shoot faster for a few seconds, and heal with every hit', cd: 760 },
  { id: 'bounce', name: 'Belly Flop', icon: '💢', desc: 'leap where you’re aiming and flatten whoever is there', cd: 450 },
  { id: 'twirl', name: 'Fancy Twirl', icon: '🎀', desc: 'spin so nothing can hurt you, and bat shots back', cd: 750 },
];
const SPECIAL_CD = 480;
const MODES = {
  lds: { name: 'Last Dog Standing', icon: '🏆', rounds: true, zone: true },
  teams: { name: 'Teams', icon: '🤝', rounds: true, teams: true, zone: true },
  dm: { name: 'Deathmatch', icon: '💀', respawn: true, timed: true, zone: true },
  fetch: { name: 'Fetch', icon: '🎾', respawn: true, teams: true, timed: true },
  koth: { name: 'King of the Hill', icon: '👑', respawn: true, timed: true },
  potato: { name: 'Hot Potato', icon: '🥔', rounds: true },
  waves: { name: 'Cat Waves (co-op)', icon: '🐱', coop: true },
};
const isTeam = () => !!(MODES[mode] && MODES[mode].teams);
const COS = {
  hat: [
    { id: 'none', name: 'No hat' }, { id: 'party', name: 'Party hat' }, { id: 'beanie', name: 'Beanie', need: ['matches', 3] },
    { id: 'cowboy', name: 'Cowboy hat', need: ['wins', 3] }, { id: 'tophat', name: 'Top hat', need: ['kills', 25] },
    { id: 'propeller', name: 'Propeller cap', need: ['kills', 50] }, { id: 'crown', name: 'Crown', need: ['wins', 10] },
  ],
  glasses: [
    { id: 'none', name: 'No glasses' }, { id: 'shades', name: 'Shades', need: ['matches', 5] },
    { id: 'monocle', name: 'Monocle', need: ['wins', 5] }, { id: 'nerd', name: 'Nerd specs', need: ['kills', 100] },
  ],
  band: [
    { id: 'none', name: 'No bandana' }, { id: 'red', name: 'Red bandana' }, { id: 'blue', name: 'Blue bandana', need: ['kills', 10] },
    { id: 'camo', name: 'Camo bandana', need: ['wins', 3] }, { id: 'gold', name: 'Gold bandana', need: ['wins', 15] },
  ],
};
const COS_KEYS = ['hat', 'glasses', 'band'];
const HAT_COVERS = new Set(['beanie', 'cowboy', 'tophat', 'propeller', 'chef', 'viking', 'santa', 'cap', 'wizard']);      // pointy ears go underneath these
let lifetime = loadInto({ kills: 0, wins: 0, matches: 0, deaths: 0, bones: 0, dailies: 0 }, 'stats');
let myCos = loadInto({ hat: 'party', glasses: 'none', band: 'red' }, 'cos');
const cosUnlocked = item => !item.need || (lifetime.bought || []).includes(item.id) || (lifetime[item.need[0]] || 0) >= item.need[1];
const cosIdx = c => COS_KEYS.map(k => Math.max(0, COS[k].findIndex(i => i.id === (c && c[k]))));
const cosFromIdx = a => { const c = {}; COS_KEYS.forEach((k, i) => { c[k] = (COS[k][a && a[i] | 0] || COS[k][0]).id; }); return c; };
let randomCos = () => { const c = {}; COS_KEYS.forEach(k => { c[k] = pick(COS[k].filter(i => !i.only)).id; }); if (dice() < 0.4) c.back = 'none'; return c; };
const needText = n => n && n[0] === 'buy' ? 'showpiece' : n && n[0] === 'shows' ? 'finish the Road to Best in Show' : n && n[0] === 'dogTop' ? `get any dog to level ${n[1]}` : n && n[0] === 'dogs5' ? `get ${n[1]} dogs to level 5` : n && n[0] === 'runs' ? `finish Today’s run on ${n[1]} days` : n ? `${n[1]} ${({ kills: 'knockouts', dailies: 'daily sets', xp: 'XP' })[n[0]] || n[0]}` : '';

const cfg = loadInto({ players: 4, rounds: 3, minutes: 2, pickups: true, startBombs: 2, ff: false, hazards: true, powerups: true, time: 'random', wx: 'random', map: 'random', rule: 'none' }, 'cfg');
cfg.players = clamp(cfg.players | 0 || 4, 4, 8); cfg.rounds = clamp(cfg.rounds | 0, 1, 10); cfg.minutes = clamp(cfg.minutes, 1, 10); cfg.startBombs = clamp(cfg.startBombs | 0, 0, 9);
const settings = loadInto({ quality: 'auto', cb: false, announcer: true, camera: 'arena', keys: null }, 'settings');
if (settings.keys && (typeof settings.keys !== 'object' || Object.values(settings.keys).some(v => typeof v !== 'string'))) settings.keys = null;
const DEFAULT_P1_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', reload: 'KeyR', dash: 'ShiftLeft', bite: 'KeyE', bomb: 'KeyQ', special: 'KeyF' };
const CB_RINGS = [0xe69f00, 0x56b4e9, 0x009e73, 0xcc79a7], CB_TEAMS = [0x0072b2, 0xe69f00];
const teamColor = t => settings.cb ? CB_TEAMS[t] : TEAM_COLORS[t];
const teamHex = t => '#' + teamColor(t).toString(16).padStart(6, '0');
const ringColor = p => isTeam() ? teamColor(p.team) : (settings.cb ? CB_RINGS[p.id] : DOGS[p.id].color);
const ringHex = p => '#' + ringColor(p).toString(16).padStart(6, '0');
const touchMode = (('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches));
const FX_SCALE = () => (settings.quality === 'low' || window.__autoLow) ? 0.5 : 1;



// =====================================================================
