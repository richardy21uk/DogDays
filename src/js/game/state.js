// 8. GAME STATE
// =====================================================================
let state = 'menu';            // menu | countdown | playing | roundEnd | matchEnd
let paused = false;
let mode = 'lds', difficulty = load('diff', 'normal'); if (!['sleepy', 'easy', 'normal', 'hard'].includes(difficulty)) difficulty = 'normal'; let gore = load('gore', 'full');
let WIN_ROUNDS = 3, DM_TIME = 120 * 60;
let p_zoneWasShrinking = false, p_zoneTick = -1;
let ZONE_T = [35, 51, 67, 83, 99, 115];      // seconds: first shrink starts, ends, second starts, ends, last starts, ends
let ZONE_MAX = 32, ZONE_MIN = 6, zoneCX = 0, zoneCZ = 0, zoneDrift = [0, 0];
const zoneOut = (x, z, m = 0) => Math.hypot(x - zoneCX, z - zoneCZ) > zoneR - m;
// battle-royale style: hold, shrink, hold, shrink... (seconds from round start)
function zoneAt(rt) {
  if (practice) return { r: ZONE_MAX, shrinking: false, next: 0, last: false };      // no Dog Catcher in training
  const off = mode === 'dm' ? 20 : 0, H = HALF;
  const Z = ZONE_T.map(t => t * (1 - 0.07 * clamp(players.length - 4, 0, 4)));      // more dogs, sooner: the ring starts at 25 seconds with eight
  const K = [[0, ZONE_MAX], [Z[0], ZONE_MAX], [Z[1], H * 0.82], [Z[2], H * 0.82], [Z[3], H * 0.5], [Z[4], H * 0.5], [Z[5], ZONE_MIN]].map(([t, r]) => [t + off, r]);
  const sec = rt / 60;
  for (let i = 1; i < K.length; i++) if (sec < K[i][0]) { const [t0, r0] = K[i - 1], [t1, r1] = K[i]; const shrinking = r1 < r0; return { r: shrinking ? lerp(r0, r1, (sec - t0) / (t1 - t0)) : r0, shrinking, next: shrinking ? 0 : Math.ceil(t1 - sec), last: false }; }
  return { r: ZONE_MIN, shrinking: false, next: 0, last: true };
}
let zoneR = ZONE_MAX;
let bullets = [], bombs = [], pickups = [], particles = [], decals = [], gibs = [], flashes = [], confetti = [];
let roundNum = 0, teamScore = [0, 0], roundTime = 0, stateTimer = 0, shiftTimer = 0, pickupTimer = 0, shake = 0, centerT = 0;
let podium = null, lastTheme = null, menuAngle = 0;
const isBotSlot = [false, true, true, true, true, true, true, true];
let netRole = 'local', netEvents = [], arenaId = 1 + Math.floor(dice() * 1e6), currentLayout = [], bulletIdC = 1, pickupIdC = 1, mySlot = -1, lastSnapAt = 0;
const killDirs = {};

class Player {
  constructor(id) {
    this.id = id; this.cfg = DOGS[id]; this.name = this.cfg.nick; this.hex = this.cfg.hex;
    this.team = id % 2; this.isBot = isBotSlot[id];
    this.score = 0; this.frags = 0; this.deaths = 0;
    this.model = null; this.alive = false; this.r = 1.1;
    this.remotePeer = null; this.remoteCid = null; this.netName = null; this.netInp = null; this.life = 0;
    this.pw = { zoom: 0, double: 0, big: 0, shield: 0 }; this.hillT = 0;
  }
  spawn(x, z, invuln = 0) {
    this.removeModel(); this.life++;
    this.model = buildDog(this.cfg, isTeam() ? teamColor(this.team) : 0x2980b9);
    this.model.ring.material.color.set(ringColor(this));
    applyCosmetics(this.model, this.cos);
    scene.add(this.model.group);
    Object.assign(this, {
      x, z, vx: 0, vz: 0, kx: 0, kz: 0, hp: 100, alive: true, angle: Math.atan2(-x, -z),
      cooldown: 0, reloadT: 0, reloadDur: 0, dashCd: 0, dashT: 0, dashX: 0, dashZ: 0, biteCd: 0, biteAnim: 0,
      flash: 0, recoil: 0, invuln, walk: 0, yelpCd: 0, respawnT: 0, speedAmt: 0, hurtT: 0,
      bombs: cfg.startBombs, throwType: 'bomb', bombCharge: 0, bombDist: null, charging: false, throwAnim: 0, aiBombCd: rand(150, 320),
      pw: { zoom: 0, double: 0, big: 0, shield: 0 }, shield: 0, specCd: SPECIAL_CD * 0.4, stunT: 0, coneT: 0, shakeT: 0, dryT: 0, soak: 0, flatT: 0, dunkT: 0, coldT: 0, iceS: 0, slowT: 0, lowT: 0, chargeT: 0, chargeHit: new Set(), sizeMul: 1, r: 1.1,
      streak: 0, catStreak: 0, multi: 0, lastKillAt: -999, maimed: 0, hasPotato: false, carrying: false, onIce: false, mowT: 0, bubbleT: 0, emoteCd: 0, windT: 0, leapT: 0, slamT: 0, slideT: 0, tunnelT: 0, twirlT: 0, frenzyT: 0, spNet: 0, specHitAt: -99,
      aiState: 'ENGAGE', aiStrafe: dice() < 0.5 ? 1 : -1, aiDecision: rand(0, 30), aiJitter: 0, aiSee: 0, aiCover: null, aiCoverObs: null, aiCoverT: 0, aiSpecCd: rand(120, 300),
    });
    this.setWeapon('blaster');
    this.sync();
  }
  removeModel() { if (this.model) { scene.remove(this.model.group); this.model = null; } }
  setWeapon(type) {
    const w = WEAPONS[type];
    this.weapon = type; this.mag = w.mag; this.reserve = w.reserve; this.reloadT = 0;
    if (this.model) {
      const h = this.model.parts.holder;
      while (h.children.length) h.remove(h.children[0]);
      h.add(buildWeaponModel(type));
    }
  }
  sync() { if (this.model) { this.model.group.position.set(this.x, 0, this.z); this.model.group.rotation.y = this.angle; } }
}
const ALL_PLAYERS = DOGS.map((_, i) => new Player(i));
const players = ALL_PLAYERS.slice(0, clamp(cfg.players | 0 || 4, 4, 8));
const enemiesOf = p => mode === 'waves' ? [] : players.filter(o => o !== p && o.alive && !(isTeam() && o.team === p.team));

// =====================================================================
