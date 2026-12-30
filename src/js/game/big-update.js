// 20f. BIG UPDATE: commentator, retro soundtrack, weapon sounds, new
//      hazards, milk spills, golden weapons, breakable cover, football,
//      weather, XP, ready-up lobby, spectating, pings, intro, dances,
//      highlights, bots that dodge hazards
// =====================================================================

// ---------- commentator: an over-excited dog-show sports caster ----------
const CALLS = [
  [/^FIRST BLOOD!$/, () => pick(['FIRST BITE OF THE MATCH!', 'And we have FIRST BITE, folks!', 'Ooh! Somebody fetch a bandage!'])],
  [/^(.+): DOUBLE KILL!$/, m => pick([`${m[1]}: DOUBLE DOGGO!`, `${m[1]}: two for one treat!`, `${m[1]} is on the scent! DOUBLE!`])],
  [/^(.+): TRIPLE KILL!$/, m => pick([`${m[1]}: TRIPLE TREAT!`, `${m[1]}: HAT-TRICK HOUND!`, `${m[1]} is UNLEASHED!`])],
  [/^(.+): LAST DOG STANDING!$/, m => pick([`${m[1]} is TOP DOG!`, `Who's a good boy? ${m[1]} is!`, `${m[1]}: BEST IN SHOW!`])],
  [/^(.+): SQUIRREL STRIKE!$/, m => `${m[1]} called in the SQUIRREL STRIKE! Nuts incoming!`],
  [/^(.+) called THE MAILMAN!$/, m => `${m[1]} unleashed THE MAILMAN! Everybody bark!`],
  [/^GOAL! (.+)$/, m => pick([`GOOOAL! ${m[1]}`, `What a fetch! ${m[1]}`])],
  [/^Wave (\d+)\. BOSS INCOMING!$/, m => `Wave ${m[1]}: a BIG fat cat approaches! Hiss!`],
  [/^Wave (\d+)$/, m => pick([`Wave ${m[1]}. Here kitty kitty!`, `Wave ${m[1]}! Cats on the prowl!`])],
  [/^Wave (\d+) cleared!$/, m => pick([`Wave ${m[1]} cleared! Belly rubs all round!`, `Wave ${m[1]} sent packing!`])],
  [/^The hill has moved!$/, () => pick(['The hill has moved! Sniff it out!', 'New hill! Go go go!'])],
];
{

  announce = function (text, speak = true) {
    let t = String(text);
    for (const [re, f] of CALLS) { const m = re.exec(t); if (m) { t = f(m); break; } }
    if (netRole === 'host') netEvents.push(['an', t, speak ? 1 : 0]);
    const el = $('announce'); el.textContent = t; el.classList.remove('hidden');
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); annT = 130;
    wplay('uiAnn', speak ? 0.45 : 0.7, 1, 0);
    if (speak) casterSpeak(t);
  };
  // client: show the line exactly as the host's caster said it
}
function caster(lines, speak = true) { if (netRole !== 'client') announce(pick(lines), speak); }


// ---------- golden weapons: grab the same weapon you're holding to power it up ----------
{
  const baseSetW = Player.prototype.setWeapon;
  Player.prototype.setWeapon = function (type) {
    if (type !== this.weapon || type === 'blaster') { this.wStars = 0; this.golden = false; }
    return baseSetW.call(this, type);
  };
}
function weaponPickup(p, type) {
  // called when a dog grabs a weapon pickup
  if (type === p.weapon && type !== 'blaster') {
    if (p.golden) { const w = WEAPONS[type]; p.mag = Math.round(w.mag * 1.5); p.reserve = w.reserve === Infinity ? Infinity : w.reserve * 2; fx('pickup'); return true; }      // already golden: just fill it up
    p.wStars = (p.wStars || 0) + 1;
    if (p.wStars >= 2) {
      p.golden = true;
      const w = WEAPONS[type]; p.mag = Math.round(w.mag * 1.5); p.reserve = w.reserve === Infinity ? Infinity : w.reserve * 2;
      if (p.st) p.st.golden = (p.st.golden || 0) + 1;
      announce(`${p.name} has a GOLDEN ${w.name.toUpperCase()}!`, false);
      fx('fanfare');
      return true;
    }
    const w = WEAPONS[type]; p.mag = w.mag; p.reserve = w.reserve; fx('pickup');
    killFeed(`⭐ ${esc(p.name)}: ${'★'.repeat(p.wStars)}${'☆'.repeat(2 - p.wStars)} towards a golden ${esc(w.name)}`);
    return true;
  }
  return false;
}
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.9, roughness: 0.2, emissive: 0xff9800, emissiveIntensity: 0.25 });
function goldVisuals() {
  for (const p of players) {
    if (!p.model) continue;
    const gold = netRole === 'client' ? !!((p.netSf | 0) & 4) : !!p.golden;
    const h = p.model.parts.holder, key = gold ? (p.weapon || '') + h.children.length : '';
    if (gold && p._goldKey !== key) { h.traverse(o => { if (o.isMesh && !o.userData.trophy) { o.userData.origMat = o.userData.origMat || o.material; o.material = goldMat; } }); p._goldKey = key; }
    else if (!gold && p._goldKey) { h.traverse(o => { if (o.isMesh && o.userData.origMat) o.material = o.userData.origMat; }); p._goldKey = ''; }
    if (gold && dice() < 0.08) addSprite({ x: p.x + rand(-0.6, 0.6), y: rand(1.4, 2.2), z: p.z + rand(-0.6, 0.6), vy: 0.02, color: 0xffe082, size: 0.3, grow: -0.004, life: 24, add: true });
  }
}

// ---------- breakable cover ----------
const COVER_HP = { crate: 90, barrel: 70, fence: 60, doghouse: 140, counter: 160, hoop: 60, planter: 120, cabinet: 140, judges: 140, vent: 120, acunit: 160 };
{
  const baseAdd = addObstacle;
  addObstacle = function (type, x, z, rot) { baseAdd(type, x, z, rot); const o = obstacles[obstacles.length - 1]; o.type = type; o.hp = o.maxHp = COVER_HP[type] || 0; };
}
function hitCover(o, amt, x, z) {
  if (netRole === 'client' || !o || !o.maxHp || o.dead || !o.active || state !== 'playing') return;
  o.hp -= amt;
  o.mesh.position.x = o.x + rand(-0.06, 0.06); o.wob = 8;
  if (o.hp <= 0) breakCover(o);
}
function breakCover(o) {
  o.dead = true; o.active = false; o.targetY = -3;
  coverFx(o.x, o.z, o.type);
  if (netRole === 'host') netEvents.push(['cb', obstacles.indexOf(o)]);
}
function coverFx(x, z, type) {
  const col = type === 'barrel' ? 0x1565c0 : type === 'planter' ? 0x9e9e9e : 0xa1754f;
  for (let i = 0; i < 22 * FX_SCALE(); i++) { const a = rand(0, 6.28), s = rand(0.08, 0.3); spawnParticle({ geo: boxG(0.18, 0.08, 0.5), x: x + rand(-0.8, 0.8), y: rand(0.5, 1.8), z: z + rand(-0.8, 0.8), vx: Math.cos(a) * s, vy: rand(0.15, 0.4), vz: Math.sin(a) * s, mat: stdM(col), size: rand(0.7, 1.4), life: 160, spin: 0.3, rest: true }); }
  puff(x, z, 16); fx('boom');
}
{
  // a broken crate stays down even when the crates shift
  const baseUpdC = update;
  update = function (dt, t) {
    baseUpdC(dt, t);
    for (const o of obstacles) {
      if (o.dead) { o.active = false; o.targetY = -3; o.mesh.visible = o.mesh.position.y > -2.5; }
      if (o.wob > 0) { o.wob -= dt; if (o.wob <= 0) o.mesh.position.x = o.x; }
    }
  };
}

// ---------- football (beach ball on the beach, snowball in the snow) ----------
let fball = null, fballNet = null, fballMesh = null;
const BALL_THEMES = { park: 'football', yard: 'football', beach: 'beachball', snow: 'snowball', vet: 'football', kitchen: 'football' };
function ballMesh(kind) {
  const g = new THREE.Group();
  if (kind === 'beachball') { const tex = canvasTex('beachball', 256, 128, (c, w, h) => { const cols = ['#e53935', '#ffffff', '#1e88e5', '#ffffff', '#fdd835', '#ffffff']; cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w / 6, 0, w / 6 + 1, h); }); }); mk(sphG(0.75, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), 0, 0, 0, g); }
  else if (kind === 'snowball') mk(sphG(0.75, 28), stdM(0xffffff, { roughness: 0.85 }), 0, 0, 0, g);
  else { const tex = canvasTex('football', 256, 128, (c, w, h) => { c.fillStyle = '#fafafa'; c.fillRect(0, 0, w, h); c.fillStyle = '#212121'; for (let i = 0; i < 10; i++) { const x = (i % 5) * 52 + (i > 4 ? 26 : 0) + 10, y = i > 4 ? 82 : 28; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 - 1.57; c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } c.fill(); } }); mk(sphG(0.7, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), 0, 0, 0, g); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function initBall() {
  if (fballMesh) { scene.remove(fballMesh); fballMesh = null; }
  fball = null;
  const kind = BALL_THEMES[themeKey];
  if (!kind || mode === 'fetch' || mode === 'waves') return;
  if (netRole !== 'client') { let x = 0, z = 0; for (let i = 0; i < 40; i++) { x = rand(-6, 6); z = rand(-6, 6); if (!isBlocked(x, z, 1.2)) break; } fball = { x, z, vx: 0, vz: 0, r: kind === 'snowball' ? 0.75 : 0.7, kick: -1, kickT: 0, kind }; }
}
function updateBall(dt) {
  if (!fball || state !== 'playing') return;
  const b = fball;
  for (const p of players) {
    if (!p.alive || p.tunnelT > 0) continue;
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), min = b.r + p.r * 0.8;
    if (d < min && d > 1e-4) {
      const sp = Math.hypot(p.vx, p.vz) + (p.dashT > 0 ? 0.3 : 0) + (p.lowT > 0 ? 0.25 : 0);
      const k = 0.18 + sp * 1.6;
      b.vx = dx / d * k; b.vz = dz / d * k; b.x = p.x + dx / d * min; b.z = p.z + dz / d * min; b.kick = p.id; b.kickT = 20;
      if (sp > 0.1) soundAt(b.x, b.z, () => wplay('ballkick', Math.min(1, 0.35 + sp * 1.4)));
    }
  }
  // a fast ball bowls dogs over
  const spd = Math.hypot(b.vx, b.vz);
  if (spd > 0.3) for (const p of players) {
    if (!p.alive || p.id === b.kick && b.kickT > 0) continue;
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz);
    if (d < b.r + p.r) { const by = players[b.kick]; damage(p, 8, by && by !== p ? by : null, dx || 0.1, dz, 'ball'); p.stunT = Math.max(p.stunT, 30); p.kx += b.vx * 0.8; p.kz += b.vz * 0.8; b.vx *= -0.4; b.vz *= -0.4; fx('boing'); }
  }
  b.kickT -= dt;
  b.x += b.vx * dt; b.z += b.vz * dt;
  const fr = Math.pow(themeKey === 'snow' ? 0.985 : 0.975, dt); b.vx *= fr; b.vz *= fr;
  const bx = b.x, bz = b.z; resolveBody(b);
  if (b.x !== bx) b.vx *= -0.7; if (b.z !== bz) b.vz *= -0.7;
  if (Math.abs(b.x) >= HALF - b.r - 0.01) b.vx = -Math.sign(b.x) * Math.abs(b.vx) * 0.7;
  if (Math.abs(b.z) >= HALF - b.r - 0.01) b.vz = -Math.sign(b.z) * Math.abs(b.vz) * 0.7;
}
function renderBall(dt) {
  const src = netRole === 'client' ? fballNet : fball;
  if (!src) { if (fballMesh) fballMesh.visible = false; return; }
  const kind = src.kind || BALL_THEMES[themeKey] || 'football';
  if (!fballMesh || fballMesh.userData.kind !== kind || fballMesh.parent !== scene) { if (fballMesh) scene.remove(fballMesh); fballMesh = ballMesh(kind); fballMesh.userData.kind = kind; scene.add(fballMesh); }
  const m = fballMesh, px = m.position.x, pz = m.position.z;
  const tx = +src.x || 0, tz = +src.z || 0;
  if (netRole === 'client') { m.position.x += (tx - m.position.x) * Math.min(1, 0.4 * dt); m.position.z += (tz - m.position.z) * Math.min(1, 0.4 * dt); }
  else { m.position.x = tx; m.position.z = tz; }
  m.position.y = kind === 'snowball' ? 0.75 : 0.7; m.visible = true;
  const mx = m.position.x - px, mz = m.position.z - pz, d = Math.hypot(mx, mz);
  if (d > 1e-4 && d < 3) { const axis = new THREE.Vector3(mz, 0, -mx).normalize(); m.rotateOnWorldAxis(axis, d / 0.7); }
}

// ---------- weather ----------
let weather = null, wxFx = null;
var rollWeather, applyWeather, updateWeather;      // set up further down

// ---------- hazards: judge's golf cart (Dog Show), pigeon swarm (Rooftop) ----------
THEMES.show.noHazard = false; THEMES.rooftop.noHazard = false;
HZ_BAND.show = 0; HZ_BAND.rooftop = 0;
function cartPos(s, L) {
  const side = Math.floor(s / (2 * L)) % 4, u = s % (2 * L) - L;
  return side === 0 ? [u, -L, 0] : side === 1 ? [L, u, -Math.PI / 2] : side === 2 ? [-u, L, Math.PI] : [-L, -u, Math.PI / 2];
}
{
  const baseInit4 = initHazard;
  initHazard = function () {
    if (themeKey === 'show' || themeKey === 'rooftop') {
      hz = null; hzStatic = null; if (!cfg.hazards) return;
      if (themeKey === 'show') { hzStatic = { k: 'show', L: r1(HALF - 3.4) }; hz = { k: 'show', ph: 0, t: rand(420, 700), s: 0, x: 0, z: 0, dir: 0 }; }
      else { hzStatic = { k: 'rooftop' }; hz = { k: 'rooftop', ph: 0, t: rand(380, 620), x: -HALF - 6, z: 0, dir: 1 }; }
      return;
    }
    return baseInit4();
  };
  const baseUpd4 = updateHazard;
  updateHazard = function (dt) {
    if (!hz || (hz.k !== 'show' && hz.k !== 'rooftop')) return baseUpd4(dt);
    if (hz.k === 'show') {
      const L = HALF - 3.4;
      if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 110; hz.s = rand(0, 8 * L); const [x, z, a] = cartPos(hz.s, L); hz.x = r1(x); hz.z = r1(z); hz.dir = a; hz.go = 0; announce('🛺 Judge on the move! Mind the photographer\'s flash!', false); } }
      else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
      else {
        hz.s = (hz.s + 0.5 * dt) % (8 * L); hz.go += 0.5 * dt;
        const [x, z, a] = cartPos(hz.s, L); hz.x = x; hz.z = z; hz.dir = a;
        for (const p of players) if (p.alive && Math.hypot(p.x - x, p.z - z) < 2.35 && !(p.mowT > 0)) { p.mowT = 40; damage(p, 45, null, p.x - x || 0.1, p.z - z, 'cart'); p.kx += (p.x - x) * 0.4; p.kz += (p.z - z) * 0.4; }
        for (const n of npcs.slice()) if (n.alive && Math.hypot(n.x - x, n.z - z) < 2.35) hitNpc(n, 60, null, n.x - x, n.z - z);
        if (hz.go > 16 * L) { hz.ph = 0; hz.t = rand(700, 1000); }
      }
    } else {
      if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 90; hz.dir = dice() < 0.5 ? 1 : -1; hz.z = r1(rand(-HALF + 5, HALF - 5)); hz.x = -(HALF + 6) * hz.dir; announce('🐦 PIGEONS! Duck!', false); } }
      else if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; }
      else {
        hz.x += 0.55 * hz.dir * dt;
        for (const p of players) if (p.alive && Math.abs(p.x - hz.x) < 2.4 && Math.abs(p.z - hz.z) < 2.2 && !(p.mowT > 0)) { p.mowT = 45; bowlOver(p, hz.dir, Math.sign(p.z - hz.z || 1) * 0.3, 0.6); }
        if (Math.abs(hz.x) > HALF + 7) { hz.ph = 0; hz.t = rand(500, 800); }
      }
    }
  };
  Object.assign(VERBS, { cart: 'got run over by the judge', pigeons: 'got pecked by pigeons', ball: 'got bowled over by the ball' });
  const baseRender4 = renderHazard;
  renderHazard = function (S, statics, t) {
    // kitchen spills look like milk, not ice
    const own4 = statics && (statics.k === 'show' || statics.k === 'rooftop');
    const r = own4 ? undefined : baseRender4(S, statics, t);
    if (statics && statics.k === 'snow' && themeKey === 'kitchen' && hzVis && !hzVis.milk) {
      hzVis.milk = true;
      const milk = new THREE.MeshPhysicalMaterial({ color: 0xb9b3a4, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2 }), pools = [], TAU2 = Math.PI * 2;
      hzVis.group.traverse(o => { if (o.isMesh && o.geometry.type === 'CircleGeometry') {
        const R = o.geometry.parameters.radius, n = 72, m = 9, ph = [rand(0, 6), rand(0, 6), rand(0, 6)], V = [], I = [];      // one puddle with a rounded lip that runs out in fingers, and drips flung clear of it
        const rim = a => R * (0.98 + 0.07 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 5 + ph[1]) + 0.045 * Math.max(0, Math.sin(a * 11 + ph[2])) ** 2); for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU2, k = j / m, q = 1 - (1 - k) ** 2; V.push(Math.sin(a) * rim(a) * q, 0.012 + 0.085 * Math.sqrt(Math.max(0, 1 - q ** 14)) + 0.008 * Math.sin(a * 4 + q * 7), Math.cos(a) * rim(a) * q); }
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = j * n + i, y = j * n + (i + 1) % n; I.push(x, x + n, y, y, x + n, y + n); } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g2.setIndex(I); g2.computeVertexNormals(); const pud = new THREE.Mesh(g2, milk); pud.position.set(o.position.x, 0, o.position.z); pud.receiveShadow = true; pools.push(pud); o.visible = false;
        for (let i = 0; i < 11; i++) { const a = rand(0, 6.28), d = R * rand(1.08, 1.4), r2 = rand(0.06, 0.24) * (1.5 - d / R + 0.4), b = new THREE.Mesh(cachedGeo('milkdrop', () => new THREE.SphereGeometry(1, 14, 8)), milk); b.position.set(o.position.x + Math.sin(a) * d, 0.02, o.position.z + Math.cos(a) * d); b.scale.set(r2, 0.045, r2 * rand(1, 1.7)); b.rotation.y = a; pools.push(b); }
        const carton = grp(hzVis.group, o.position.x + R * 0.8, 0, o.position.z - R * 0.6, rand(0, 6)); mk(boxG(0.6, 1.0, 0.6), stdM(0xffffff), 0.3, 0.3, 0, carton, false).rotation.z = Math.PI / 2 - 0.1; mk(boxG(0.62, 0.3, 0.62), stdM(0x1e88e5), 0.9, 0.3, 0, carton, false).rotation.z = Math.PI / 2 - 0.1;
      } }); hzVis.group.add(...pools);
    }
    if (!statics || (statics.k !== 'show' && statics.k !== 'rooftop')) return r;
    if (!hzVis || hzVis.arena !== arenaGroup || hzVis.k !== statics.k + '3') {
      const g = new THREE.Group(); arenaGroup.add(g); hzVis = { arena: arenaGroup, k: statics.k + '3', group: g };
      if (statics.k === 'show') {
        const L = clamp(+statics.L || HALF - 3.4, 8, 40);
        const track = new THREE.Mesh(new THREE.RingGeometry(0, 1, 4), basicM(0xff1744)); // placeholder replaced below
        const lines = new THREE.Group(); g.add(lines);
        for (const [x, z, w, d] of [[0, -L, L * 2 + 3, 3], [0, L, L * 2 + 3, 3], [-L, 0, 3, L * 2 + 3], [L, 0, 3, L * 2 + 3]]) { const m = mk(new THREE.PlaneGeometry(w, d), basicM(0xffd54f, { transparent: true, opacity: 0.18, depthWrite: false }), x, 0.04, z, lines, false); m.rotation.x = -Math.PI / 2; }
        hzVis.lines = lines;
        const cart = FIN.buggy();
        g.add(cart); hzVis.cart = cart;
      } else {
        const flock = new THREE.Group(); g.add(flock); hzVis.birds = [];
        const grey = stdM(0x8a8f99, { roughness: 0.8 }), dk = stdM(0x4a4f59), neck = stdM(0x5e8c6a, { metalness: 0.3 });
        for (let i = 0; i < 16; i++) {
          const b = grp(flock, rand(-2.2, 2.2), rand(1.2, 3.2), rand(-1.8, 1.8)); const body = mk(sphG(0.28, 16), grey, 0, 0, 0, b, false); body.scale.set(1.4, 0.9, 0.9);
          mk(sphG(0.17, 14), neck, 0.35, 0.15, 0, b, false); mk(coneG(0.05, 0.14, 8), stdM(0xffb300), 0.52, 0.14, 0, b, false).rotation.z = -Math.PI / 2;
          const wl = grp(b, 0, 0.1, 0.18), wr = grp(b, 0, 0.1, -0.18); mk(boxG(0.45, 0.04, 0.55), dk, 0, 0, 0.27, wl, false); mk(boxG(0.45, 0.04, 0.55), dk, 0, 0, -0.27, wr, false);
          b.userData = { wl, wr, ph: rand(0, 6.28) }; hzVis.birds.push(b);
        }
        hzVis.flock = flock;
        const lane = new THREE.Mesh(new THREE.PlaneGeometry(ARENA, 4.4), basicM(0xff1744, { transparent: true, opacity: 0.22, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.position.y = 0.07; g.add(lane); hzVis.lane = lane;
      }
    }
    const st = S || {}, ph = st.ph | 0;
    hzVis.group.visible = true;
    if (statics.k === 'show') {
      hzVis.cart.visible = ph === 2; hzVis.cart.position.set(+st.x || 0, 0, +st.z || 0); { const c = hzVis.cart, d = Math.hypot(c.position.x - (c.px ?? c.position.x), c.position.z - (c.pz ?? c.position.z)); c.go = (c.go || 0) + (d < 8 ? d : 0); c.px = c.position.x; c.pz = c.position.z; c.yaw = c.yaw === undefined || ph !== 2 ? +st.dir || 0 : c.yaw + wrapAngle((+st.dir || 0) - c.yaw) * 0.18; c.rotation.y = c.yaw; if (c.visible) c.tick(t, c.go); }
      hzVis.lines.visible = ph >= 1; hzVis.lines.children.forEach(m => { m.material.opacity = ph === 1 ? 0.15 + Math.abs(Math.sin(t * 0.012)) * 0.25 : 0.12; });
    } else {
      hzVis.flock.visible = ph === 2; hzVis.flock.position.set(+st.x || 0, 0, +st.z || 0); hzVis.flock.rotation.y = (st.dir || 1) > 0 ? 0 : Math.PI;
      hzVis.birds.forEach(b => { const f = Math.sin(t * 0.04 + b.userData.ph); b.userData.wl.rotation.x = f * 0.9; b.userData.wr.rotation.x = -f * 0.9; b.position.y += Math.sin(t * 0.01 + b.userData.ph) * 0.01; });
      hzVis.lane.visible = ph >= 1; hzVis.lane.position.z = +st.z || 0; hzVis.lane.material.opacity = ph === 1 ? 0.2 + Math.abs(Math.sin(t * 0.015)) * 0.3 : 0.1;
      if (ph === 2 && dice() < 0.3) addSprite({ x: (+st.x || 0) + rand(-2, 2), y: rand(0.5, 2.5), z: (+st.z || 0) + rand(-2, 2), vx: rand(-0.03, 0.03), vy: -0.01, vz: rand(-0.03, 0.03), color: 0xb0bec5, size: 0.25, life: 40 });
    }
    return r;
  };
}

// ---------- bots get out of the way of hazards ----------
function hazardPush(p) {
  if (!hz || !(hz.ph >= 1)) return null;
  if (hz.k === 'yard' || hz.k === 'night' || hz.k === 'rooftop') {
    const w = hz.k === 'yard' ? 2.6 : hz.k === 'night' ? 2.4 : 3.2;
    if (Math.abs(p.z - hz.z) < w) { const ahead = hz.k === 'yard' ? true : (p.x - hz.x) * hz.dir > -3; if (ahead) return [0, Math.sign(p.z - hz.z || (dice() - 0.5))]; }
  } else if (hz.k === 'show') {
    const L = HALF - 3.4;
    if (Math.abs(p.x) > L - 2.4 || Math.abs(p.z) > L - 2.4) return [-Math.sign(p.x) * (Math.abs(p.x) > L - 2.4 ? 1 : 0), -Math.sign(p.z) * (Math.abs(p.z) > L - 2.4 ? 1 : 0)];
  } else if (hz.k === 'beach' && hz.ph === 1) return null;
  return null;
}
{
  const baseBot2 = botInput;
  botInput = function (p, dt) {
    const out = baseBot2(p, dt);
    const push = hazardPush(p);
    if (push && !practice) { out.mx = out.mx * 0.25 + push[0]; out.mz = out.mz * 0.25 + push[1]; const l = Math.hypot(out.mx, out.mz) || 1; out.mx /= l; out.mz /= l; if (hz && hz.ph === 2 && dice() < 0.05) out.dash = true; }
    return out;
  };
}

// ---------- editor: keep the lawn and the road clear ----------
{
  const baseEdBlocked = edBlocked;
  edBlocked = function (x, z, hx, hzz) {
    if (baseEdBlocked(x, z, hx, hzz)) return true;
    const band = HZ_BAND[ed.th]; if (band && Math.abs(z) - hzz < band + 0.4) return true;
    if (ed.th === 'show') { const L = 22 - 3.4; if (Math.abs(x) + hx > L - 2 || Math.abs(z) + hzz > L - 2) return true; }
    return false;
  };
  const baseEdDraw = edDraw;
  edDraw = function () {
    baseEdDraw();
    const g = $('edCanvas').getContext('2d'), band = HZ_BAND[ed.th];
    if (band) { g.fillStyle = ed.th === 'yard' ? 'rgba(80,160,60,0.45)' : 'rgba(40,40,50,0.6)'; g.fillRect(0, (22 - band) * 10, 440, band * 20); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'left'; g.fillText(ed.th === 'yard' ? 'LAWN (the mower drives here)' : 'ROAD (cars drive here)', 8, 222); }
    if (ed.th === 'show') { g.strokeStyle = 'rgba(255,213,79,0.8)'; g.lineWidth = 30; g.strokeRect((22 - 18.6) * 10, (22 - 18.6) * 10, 37.2 * 10, 37.2 * 10); }
  };
  const baseCustom = customLayout;
  customLayout = function () {
    const l = baseCustom(); if (!l || !customArena) return l;
    const band = HZ_BAND[customArena.th];
    return l.filter(([t, x, z, r]) => { const hzz = propBox(t, r | 0, 1)[1]; if (band && Math.abs(z) - hzz < band * AS + 0.4) return false; return true; });
  };
}

// ---------- pings ----------
EMOTES.push(
  { txt: '🆘 Help!', snd: () => wplay('qHelp') },
  { txt: '📍 Over here!', snd: () => wplay('qHere') },
  { txt: '👍 Nice!', snd: () => wplay('qNice') },
);
{
  const baseEmote = emote;
  emote = function (p, n) {
    const ok = EMOTES[n] && !(p.emoteCd > 0);
    baseEmote(p, n);
    if (ok && n >= 4) {
      const col = [0xff1744, 0x00e5ff, 0x76ff03][n - 4] || 0xffffff;
      const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
      r.rotation.x = -Math.PI / 2; r.position.set(p.x, 0.09, p.z); scene.add(r);
      let k = 0; const tick = () => { k++; r.scale.setScalar(1 + k * 0.04); r.material.opacity = 0.9 * (1 - k / 90); if (k < 90) requestAnimationFrame(tick); else { scene.remove(r); r.geometry.dispose(); r.material.dispose(); } }; tick();
      killFeed(`<span style="color:${ringHex(p)}">${esc(dogLabel(p))}</span>: ${EMOTES[n].txt}`);
    }
  };
}

// ---------- XP, levels and a profile card ----------
const xpLevel = xp => Math.floor(Math.sqrt((xp || 0) / 120)) + 1;
const xpFor = lv => 120 * (lv - 1) * (lv - 1);
function awardXP(kills, won) {
  const before = xpLevel(lifetime.xp || 0);
  const gain = 30 + kills * 12 + (won ? 120 : 0);
  lifetime.xp = (lifetime.xp || 0) + gain;
  const me = localDog(); if (me) { lifetime.breeds = lifetime.breeds || {}; lifetime.breeds[me.name] = (lifetime.breeds[me.name] || 0) + 1; }
  store('stats', lifetime);
  const after = xpLevel(lifetime.xp);
  const el = $('unlocks');
  if (el) { const d = document.createElement('div'); d.className = 'xpGain'; d.textContent = `+${gain} XP${after > before ? `  •  🎉 LEVEL UP! You're level ${after}` : ''}`; el.prepend(d); }
  if (after > before) setTimeout(() => { if (state !== 'matchEnd') announce(`Level up! You're now level ${after}!`, true); }, 1800);   // the results panel already says so, and the banner hid the Champion sign
}
{
  const baseRec2 = recordLifetime;
  recordLifetime = function (kills, deaths, won) { const r = baseRec2(kills, deaths, won); if (!practice) awardXP(kills | 0, !!won); return r; };
}
function renderProfile() {
  const el = $('profileCard'); if (!el) return;
  const xp = lifetime.xp || 0, lv = xpLevel(xp), a = xpFor(lv), b = xpFor(lv + 1);
  const fav = Object.entries(lifetime.breeds || {}).sort((x, y) => y[1] - x[1])[0];
  const title = lv >= 30 ? 'Legendary Good Boy' : lv >= 20 ? 'Alpha' : lv >= 12 ? 'Top Dog' : lv >= 6 ? 'Good Boy' : lv >= 3 ? 'Pup' : 'Newborn Pup';
  el.innerHTML = `<div class="pcTop"><b>Level ${lv}</b> <span>${title}</span><span class="pcXp">${xp - a}/${b - a} XP</span></div><div class="pb"><div style="width:${Math.round((xp - a) / (b - a) * 100)}%"></div></div>
    <div class="pcStats">${lifetime.wins || 0} wins · ${lifetime.kills || 0} knockouts · 🦴 ${lifetime.bones || 0}</div>`;
}

// ---------- highlights ----------
let highlights = [];
{
  const baseKill3 = kill;
  kill = function (t, attacker, cause, dx = 0, dz = 0) {
    if (!t.alive) return;
    const ax = attacker && attacker.x, az = attacker && attacker.z;
    baseKill3(t, attacker, cause, dx, dz);
    if (!attacker || !players.includes(attacker) || netRole === 'client' || practice) return;
    const mm = Math.floor((roundTime || 0) / 3600), ss = Math.floor((roundTime || 0) / 60) % 60, when = `round ${roundNum || 1}, ${mm}:${String(ss).padStart(2, '0')}`;
    const dist = Math.hypot(ax - t.x, az - t.z), wn = (WEAPONS[cause] && WEAPONS[cause].name) || cause;
    const who = dogLabel(attacker), vic = dogLabel(t);
    if (attacker.multi >= 3) highlights.push({ s: 100, txt: `🔥 ${who} got a TRIPLE knockout (${when})` });
    else if (attacker.multi === 2) highlights.push({ s: 60, txt: `⚡ ${who} got a double knockout (${when})` });
    if (attacker.streak === 5 || attacker.streak === 8) highlights.push({ s: 70 + attacker.streak, txt: `😤 ${who} went on a ${attacker.streak}-knockout streak (${when})` });
    if (dist > 22 && WEAPONS[cause]) highlights.push({ s: 55 + dist, txt: `🎯 ${who} sniped ${vic} from ${Math.round(dist)}m with the ${wn} (${when})` });
    if (['bomb', 'cluster', 'stink'].includes(cause)) highlights.push({ s: 40, txt: `💣 ${who} blew up ${vic} (${when})` });
    if (['slide', 'tunnel', 'bounce', 'twirl', 'snort', 'charge', 'blink'].includes(cause)) highlights.push({ s: 50, txt: `⭐ ${who} finished ${vic} with a special move (${when})` });
    if (attacker.golden) highlights.push({ s: 45, txt: `✨ ${who} knocked out ${vic} with a golden ${wn} (${when})` });
    if (attacker.hp > 0 && attacker.hp < 12) highlights.push({ s: 65, txt: `😅 ${who} got ${vic} with ${Math.ceil(attacker.hp)} health left (${when})` });
  };
}
function showHighlights(list) {
  const el = $('awards'); if (!el) return;
  const old = document.getElementById('hlBox'); if (old) old.remove();
  if (!list || !list.length) return;
  const box = document.createElement('div'); box.id = 'hlBox';
  box.innerHTML = '<div class="hlT">🎬 Match highlights</div>' + list.map(t => `<div class="hl">${esc(String(t).slice(0, 120))}</div>`).join('');
  el.after(box);
}

// ---------- intro fly-through ----------
let intro = null;
function startIntro() {
  const list = players.map(p => ({ n: p.name, who: p.netName || (localHuman(p) ? 'You' : (p.isBot ? (PERSONAS[p.persona] ? PERSONAS[p.persona].name + ' bot' : 'Bot') : 'Player')), hex: p.hex, sp: SPECIALS[spIdx(p)] ? SPECIALS[spIdx(p)].icon + ' ' + SPECIALS[spIdx(p)].name : '' }));
  if (netRole === 'host') netEvents.push(['in', list.map(x => [x.n, x.who, x.sp])]);
  showIntro(list);
}
function showIntro(list) {
  intro = { t: 0, dur: 230 };
  const el = $('intro'); el.textContent = '';
  const h = document.createElement('div'); h.className = 'inTitle'; h.textContent = THEMES[themeKey] ? THEMES[themeKey].name : ''; el.appendChild(h);
  const row = document.createElement('div'); row.className = 'inRow'; el.appendChild(row);
  list.forEach((d, i) => {
    const c = document.createElement('div'); c.className = 'inCard'; c.style.animationDelay = (i * 0.12) + 's'; c.style.borderColor = d.hex || DOGS[i].hex;
    c.innerHTML = `<b style="color:${d.hex || DOGS[i].hex}">${esc(d.n)}</b><span>${esc(String(d.who).slice(0, 16))}</span><i>${esc(d.sp || '')}</i>`;
    row.appendChild(c);
  });
  el.classList.remove('hidden');
  caster(['Welcome to DogDays! Let the fur fly!', 'Paws at the ready, here come the pups!', 'Ladies, gentlemen and good boys, it is MATCH TIME!']);
}
function introOv() {
  if (!intro) return null;
  const k = intro.t / intro.dur, a = -0.8 + k * 2.2, d = HALF * 1.25;
  return [[Math.sin(a) * d, 10 + (1 - k) * 14, Math.cos(a) * d], [0, 0, 0]];
}

// ---------- podium dances ----------
{
  const basePod = buildPodium;
  buildPodium = function (winners) { basePod(winners); if (podium) podium.dogs.forEach((d, i) => { d.breed = winners[i] && winners[i].cfg ? winners[i].cfg.name : 'Corgi'; }); };
  const baseUpdPod = updatePodium;
  updatePodium = function (dt, t) {
    baseUpdPod(dt, t);
    if (!podium) return;
    podium.dogs.forEach((d, i) => {
      const g = d.group, b = d.baseScale, s = t * 0.001;
      g.scale.setScalar(b);
      switch (d.breed) {
        case 'Corgi': g.rotation.y = s * 3; g.position.y = 1.55 + Math.abs(Math.sin(s * 6)) * 0.6; break;
        case 'Shiba': g.position.x += Math.sin(s * 5) * 0.01; g.rotation.z = Math.sin(s * 5) * 0.25; d.parts.head.rotation.z = Math.sin(s * 2.5) * 0.4; break;
        case 'Pug': g.rotation.z = Math.sin(s * 14) * 0.18; g.scale.set(b * (1 + Math.sin(s * 14) * 0.05), b * (1 - Math.sin(s * 14) * 0.05), b); break;
        case 'Golden': g.position.y = 1.55 + Math.abs(Math.sin(s * 4)) * 0.75; g.rotation.x = Math.sin(s * 4) * 0.15; break;
        case 'Dachshund': g.rotation.z = Math.sin(s * 6) * 0.2; g.rotation.x = Math.sin(s * 6 + 1) * 0.2; break;
        case 'Husky': d.parts.head.rotation.x = Math.sin(s * 1.5) > 0.3 ? -0.7 : 0; g.rotation.y = Math.sin(s) * 0.5; if (Math.sin(s * 1.5) > 0.3 && dice() < 0.01) sfx.howl(5); break;
        case 'Bulldog': g.scale.set(b * (1 + Math.abs(Math.sin(s * 5)) * 0.12), b * (1 - Math.abs(Math.sin(s * 5)) * 0.1), b * (1 + Math.abs(Math.sin(s * 5)) * 0.12)); g.position.y = 1.55; break;
        case 'Poodle': g.rotation.y = s * 2; g.position.y = 1.55 + Math.sin(s * 4) * 0.2; d.parts.arms.forEach((a, k) => { a.rotation.z = (k ? -1 : 1) * (1.2 + Math.sin(s * 4) * 0.4); }); break;
      }
    });
  };
}

// ---------- lobby: ready-up and spectating ----------
let myReady = false, watchMode = /-watch/.test(location.hash);
function friendReady(p) { if (!groom || !p.remotePeer) return false; const pr = groom.peers().find(x => x.peer === p.remotePeer); return !!(pr && pr.presence && pr.presence.rdy); }
let lobbyTick = 0;
function updateLobby(dt) {
  lobbyTick -= dt; if (lobbyTick > 0) return; lobbyTick = 30;
  if (netRole === 'host' && state === 'menu') {
    const rem = players.filter(p => p.remotePeer), watchers = groom ? groom.peers().filter(pr => !pr.isMe && pr.presence && pr.presence.role === 'watch').length : 0;
    const el = $('lobbyList');
    const html = rem.length ? `<b>Friends in the lobby</b>` + rem.map(p => `<div class="lob"><span style="color:${p.hex}">●</span> ${esc(p.netName || 'Pup')} <i>as ${p.name}</i> ${friendReady(p) ? '<span class="rdy">✅ ready</span>' : '<span class="nrdy">⏳ not ready</span>'}${canSwap(p) ? `<button class="mkHost" data-p="${p.id}" title="Let them run the game instead of you">Make host</button>` : ''}<button class="kick" data-p="${p.id}" title="Remove from the party">Remove</button></div>`).join('') + (watchers ? `<div class="lob">👀 ${watchers} watching</div>` : '') : 'Waiting for players… bots fill the empty slots.' + (watchers ? ` 👀 ${watchers} watching` : '');
    if (el.innerHTML !== html) el.innerHTML = html;
    const r = rem.filter(friendReady).length, sb = $('startBtn');
    const txt = rem.length ? `START (${r}/${rem.length} ready)` : 'START MATCH';
    if (sb && sb.textContent !== txt) sb.textContent = txt;
    const wl = $('watchBox'); if (wl && $('linkBox').value && !wl.value.endsWith('-watch')) wl.value = $('linkBox').value + '-watch';
  } else if (netRole !== 'host') { const sb = $('startBtn'); if (sb && /ready\)|▶/.test(sb.textContent)) sb.textContent = 'START MATCH'; }
  const rb = $('readyBtn');
  if (rb) { const show = netRole === 'client' && !watchMode && state === 'menu'; rb.classList.toggle('hidden', !show); rb.textContent = myReady ? '✅ Ready! (click to cancel)' : '✋ I\'m ready!'; }
  if (netRole === 'client' && mySlot < 0 && state !== 'menu') { const sp = $('spectate'); const txt = watchMode ? '👀 Watching the game' : '👀 Game is full, so you’re watching'; if (sp.textContent !== txt) sp.textContent = txt; sp.classList.remove('hidden'); }
}

// ---------- extra frame work ----------
{
  const baseUpd5 = update;
  update = function (dt, t) {
    const prevState = state;
    baseUpd5(dt, t);
    if (netRole !== 'client') updateBall(dt);
    if (intro) { intro.t += dt; if (intro.t >= intro.dur) { intro = null; $('intro').classList.add('hidden'); } }
    if (prevState === 'playing' && state === 'matchEnd' && netRole !== 'client') {
      const top = highlights.sort((a, b) => b.s - a.s).slice(0, 3).map(h => h.txt);
      showHighlights(top); if (netRole === 'host') netEvents.push(['hl', top]);
    }
  };
}

// ---------- hooks into match start, snapshots and client events ----------
{
  const baseStart3 = startMatch;
  startMatch = function () {
    highlights = [];
    baseStart3();
    players.forEach(p => { p.golden = false; p.wStars = 0; p.wet = false; });
    initBall();
    if (!practice && netRole !== 'client') { startIntro(); stateTimer = Math.max(stateTimer, 240); }
    myReady = false;
  };
  const baseGoMenu3 = goMenu;
  goMenu = function () { baseGoMenu3(); applyWeather(null); initBall(); intro = null; $('intro').classList.add('hidden'); renderProfile(); };
  sendArena = function () { if (netRole === 'host' && groom) groom.emit('arena', { ai: arenaId, th: themeKey, ob: currentLayout, hzs: hzStatic, sz: ARENA, wx: weather, td: tod }); };
  const baseClientArena = buildClientArena;
  buildClientArena = function (msg) { todNext = msg && TODS.includes(msg.td) ? msg.td : null; const r = baseClientArena(msg); applyWeather(msg && WX_ALL.includes(msg.wx) ? msg.wx : null); return r; };
  const baseSnap = buildSnap;
  buildSnap = function () {
    const s = baseSnap();
    if (s && Array.isArray(s.sf)) s.sf = s.sf.map((f, i) => f | (players[i] && players[i].golden ? 4 : 0));
    if (s && fball) s.fb = [r1(fball.x), r1(fball.z), fball.kind];
    if (s) { s.wx = weather; if (GUST.net > 0.01) s.wg = r2(GUST.net); }
    return s;
  };
  const baseApply2 = applySnap;
  applySnap = function (s) {
    if (s && typeof s === 'object') {
      if (Array.isArray(s.sf)) players.forEach((p, i) => { p.netSf = (s.sf[i] | 0) & 7; });
      const wx = WX_ALL.includes(s.wx) ? s.wx : null; GUST.net = clamp(+s.wg || 0, 0, 1); if (wx !== weather && state !== 'menu') applyWeather(wx);
      fballNet = Array.isArray(s.fb) ? { x: clamp(+s.fb[0] || 0, -HALF, HALF), z: clamp(+s.fb[1] || 0, -HALF, HALF), kind: BALL_THEMES[themeKey] ? (['football', 'beachball', 'snowball'].includes(s.fb[2]) ? s.fb[2] : 'football') : null } : null;
    }
    return baseApply2(s);
  };
  const baseCE = clientEvent;
  clientEvent = function (e) {
    if (Array.isArray(e)) {
      if (e[0] === 'cb') { const o = obstacles[e[1] | 0]; if (o && !o.dead) { o.dead = true; o.active = false; coverFx(o.x, o.z, o.type); } return; }
      if (e[0] === 'hl') { showHighlights(Array.isArray(e[1]) ? e[1].slice(0, 3) : []); return; }
      if (e[0] === 'in') { if (Array.isArray(e[1])) showIntro(e[1].slice(0, 8).map((x, i) => ({ n: String(x[0] || '').slice(0, 12), who: String(x[1] || '').slice(0, 16), sp: String(x[2] || '').slice(0, 30), hex: DOGS[i] && DOGS[i].hex }))); return; }
      if (e[0] === 'an') { const el = $('announce'); el.textContent = String(e[1]).slice(0, 80); el.classList.remove('hidden'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); annT = 130; if (e[2]) casterSpeak(e[1]); return; }
    }
    return baseCE(e);
  };
}
function extrasFrame(dt, t) { runAll(FRAME_FIRST, dt, t); goldVisuals(); renderBall(dt); updateWeather(dt, t); updateLobby(dt); runAll(FRAME, dt, t); }

// ---------- wiring ----------
function wireBig() {
  $('readyBtn').addEventListener('click', () => { myReady = !myReady; if (groom && netRole === 'client') groom.presence({ rdy: myReady }); lobbyTick = 0; updateLobby(0); });
  $('watchCopy').addEventListener('click', () => { const v = $('watchBox').value; try { navigator.clipboard.writeText(v); } catch (e) {} $('watchBox').select(); });
  if (watchMode) { const jb = $('joinBtn'); if (jb) jb.textContent = '👀 Watch game'; const jt = $('joinTitle'); if (jt) jt.textContent = 'You’ve been invited to watch an online game'; }
  renderProfile();
}


// =====================================================================
