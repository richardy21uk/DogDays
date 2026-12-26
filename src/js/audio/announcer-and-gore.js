// 20i. POLISH: natural-voice commentator, realistic blood, gore stays in
//      the arena, beach surroundings rebuilt, a proper breaking wave
// =====================================================================

// ---------- the announcer: 180 recorded lines, one small file each, fetched just before they're needed ----------
const VOX_DOGS = ['loaf', 'smirk', 'snort', 'nugget', 'frank', 'yowl', 'chonk', 'pouf'];
const VOX_EACH = '@-double-doggo @-two-for-one-treat @-is-on-the-scent-double @-triple-treat @-hattrick-hound @-is-unleashed @-is-top-dog whos-a-good-boy-@-is @-best-in-show @-called-in-the-squirrel-strike-nuts-incoming @-unleashed-the-mailman-everybody-bark @-wins-the-match @-is-king-of-the-hill'.split(' ');
const VOX_ANY = ('welcome-to-dogdays-let-the-fur-fly paws-at-the-ready-here-come-the-pups ladies-gentlemen-and-good-boys-it-is-match-time welcome-to-dogdays-and-that-is-a-triple-treat-for-the-corgi round-2 round-3 round-4 round-5 round-6 round-7 round-8 round-9 bark ' +
  'first-bite-of-the-match and-we-have-first-bite-folks ooh-somebody-fetch-a-bandage its-a-draw tie-at-the-top double-ko-nobody-scores the-dog-catcher-is-coming mr-whiskers-is-down training-complete daily-challenges-complete level-up').split(' ');
const VOX_MODE = {
  teams: ['team-blue-takes-the-round', 'team-red-takes-the-round', 'team-blue-wins', 'team-red-wins'], fetch: ['goooal-team-blue-scores', 'goooal-team-red-scores', 'what-a-fetch-team-blue-scores', 'what-a-fetch-team-red-scores', 'team-blue-wins', 'team-red-wins'],
  koth: ['the-hill-has-moved-sniff-it-out', 'new-hill-go-go-go'], waves: ['the-cats-won', 'next-wave', 'boss-wave', 'wave-cleared'],
};
for (let n = 1; n <= 10; n++) VOX_MODE.waves.push(...(n % 5 ? [`wave-${n}-here-kitty-kitty`, `wave-${n}-cats-on-the-prowl`] : [`wave-${n}-a-big-fat-cat-approaches-hiss`]), `wave-${n}-cleared-belly-rubs-all-round`, `wave-${n}-sent-packing`);
const VOX_ALL = new Set([...VOX_ANY, ...Object.values(VOX_MODE).flat(), ...VOX_DOGS.flatMap(d => VOX_EACH.map(l => l.replace('@', d)))]);
// what's written on the banner -> the clip that says it. Lines that vary too much to record fall back to a general version
const VOX_NEAR = [[/^wave-\d+-(here|cats)-/, 'next-wave'], [/^wave-\d+-a-big/, 'boss-wave'], [/^wave-\d+-(cleared|sent)/, 'wave-cleared'], [/^level-up/, 'level-up'], [/^everyone-went-down/, 'double-ko-nobody-scores'], [/^(tie-at|shared-crown)/, 'tie-at-the-top'], [/^the-cats-won/, 'the-cats-won'], [/^team-(blue|red)-takes-round/, m => `team-${m[1]}-takes-the-round`], [/^([a-z]+)-wins$/, m => `${m[1]}-wins-the-match`]];
function voxFind(text) {
  const k = String(text).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '-'); if (VOX_ALL.has(k)) return k;
  for (const [re, to] of VOX_NEAR) { const m = re.exec(k); if (m) { const f = typeof to === 'function' ? to(m) : to; return VOX_ALL.has(f) ? f : null; } }
  return null;
}
settings.annVol = clamp(Number.isFinite(+settings.annVol) && settings.annVol !== null && settings.annVol !== undefined ? +settings.annVol : 80, 0, 100);
const voxGain = audioCtx.createGain(); voxGain.connect(master); const voxLevel = () => { voxGain.gain.value = settings.annVol / 100 * 0.95; }; voxLevel();
const vox = { files: new Map(), now: null, until: 0, rank: 0, seq: 0, log: [] };
// keep the small compressed files, and only unpack one to play it
function voxFile(k) { let f = vox.files.get(k); if (!f) { f = fetch(`./voice/${k}.mp3`).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).catch(() => { vox.files.delete(k); return null; }); vox.files.set(k, f); } return f; }
// the lines this match could need, a couple at a time so they never hold anything else up
let voxQ = [], voxBusy = 0;
function voxWarm() { if (!settings.announcer) return; const want = [...VOX_ANY, ...(VOX_MODE[mode] || []), ...players.slice(0, cfg.players).flatMap(p => VOX_EACH.map(l => l.replace('@', p.name.toLowerCase())))]; voxQ = want.filter(k => VOX_ALL.has(k) && !vox.files.has(k)); voxStep(); voxStep(); }
function voxStep() { if (voxBusy >= 2 || !voxQ.length) return; voxBusy++; voxFile(voxQ.shift()).finally(() => { voxBusy--; setTimeout(voxStep, 30); }); }
// how much a line matters: a bigger moment cuts in, a smaller one lets the current line finish
const voxRank = k => /wins|won$|draw|tie-at|king-of/.test(k) ? 5 : /top-dog|good-boy|best-in-show|takes-the-round|nobody-scores/.test(k) ? 4 : /strike|mailman|boss|big-fat|goooal|fetch-team|cleared|packing/.test(k) ? 3 : /^bark$/.test(k) ? 1 : 2;
function casterSpeak(text) { const k = voxFind(text); return k ? voxPlay(k, voxRank(k)) : undefined; }
async function voxPlay(k, rank) {
  if (!settings.announcer || !settings.annVol || audioCtx.state !== 'running') return;
  const t0 = performance.now(), busy = () => vox.now && audioCtx.currentTime < vox.until - 0.25; if (busy() && rank < vox.rank) return;
  const me = ++vox.seq, raw = await voxFile(k); if (!raw || me !== vox.seq || performance.now() - t0 > 1200) return;      // too late to be worth saying
  let buf; try { buf = await audioCtx.decodeAudioData(raw.slice(0)); } catch (e) { return; }
  if (me !== vox.seq || (busy() && rank < vox.rank)) return;
  const now = audioCtx.currentTime; if (vox.now) { const o = vox.now; o.g.gain.setTargetAtTime(0, now, 0.03); try { o.s.stop(now + 0.2); } catch (e) {} }
  const s = audioCtx.createBufferSource(), g = audioCtx.createGain(); s.buffer = buf; s.connect(g); g.connect(voxGain); const n = { s, g }; s.onended = () => { g.disconnect(); if (vox.now === n) vox.now = null; }; s.start(now + 0.02);
  vox.now = n; vox.rank = rank; vox.until = now + buf.duration; duckUntil = Math.max(duckUntil, vox.until + 0.1); vox.log.push(k); if (vox.log.length > 60) vox.log.shift();      // the music dips underneath
}
function voxEnd(title) { casterSpeak(String(title).replace(/^[^\w]+/, '')); }
{ let last = '', at = 0; const say = t => { const n = performance.now(); if (t === last && n - at < 15000) return; last = t; at = n; casterSpeak(t); };
  const b = showCenter; showCenter = function (big, sub, frames) { b(big, sub, frames);
    if (big === '3' && /^Round \d+$/.test(sub)) say(sub + '!'); else if (big === 'BARK!') casterSpeak(big); else if ((big === '🏆' || big === '🐾') && /^(Team|Double|Everyone)/.test(sub)) casterSpeak(sub.replace(/ round \d+!$/, ' round!').replace(/^(Team \w+) takes round.*/, '$1 takes the round!')); }; }
{ const b = startMatch; startMatch = function (...a) { const r = b.apply(this, a); setTimeout(voxWarm, 400); return r; }; }
{ const b = clientEvent; clientEvent = function (e) { if (Array.isArray(e) && e[0] === 'in') setTimeout(voxWarm, 400); return b(e); }; }

// ---------- realistic blood ----------
const dropGeo = new THREE.SphereGeometry(0.09, 10, 8);
const meatGeo2 = new THREE.IcosahedronGeometry(0.15, 1);
bloodMats.forEach(m => { m.roughness = 0.18; m.metalness = 0.05; });
const wetMeat = [stdM(0x9c1c1c, { roughness: 0.35 }), stdM(0x6e1010, { roughness: 0.3 }), stdM(0xb5534a, { roughness: 0.5 })];
const yAxis = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3();
{
  const baseSpawn = spawnParticle;
  spawnParticle = function (o) {
    const blood = bloodMats.includes(o.mat);
    if (blood && (!o.geo || o.geo === partGeo || o.geo === projGeo.trail)) {
      o.geo = dropGeo; o.size = Math.min(0.85, (o.size || 1) * rand(0.35, 0.6));   // small round droplets
      baseSpawn(o);
      const p = particles[particles.length - 1];
      if (p) { p.drop = true; p.spin = 0; orientDrop(p); }
      // a fine mist puff now and then
      if (dice() < 0.25 && typeof addSprite === 'function') addSprite({ x: o.x, y: o.y, z: o.z, vx: (o.vx || 0) * 0.3, vy: 0.01, vz: (o.vz || 0) * 0.3, color: 0x8e0000, size: 0.35, grow: 0.02, life: 18, opacity: 0.45 });
      return;
    }
    if (o.geo === meatGeo) { o.geo = meatGeo2; o.mat = pick(wetMeat); }
    return baseSpawn(o);
  };
}
function orientDrop(p) {
  const v = tmpV.set(p.vx, p.vy, p.vz), len = v.length();
  if (len < 1e-4) return;
  p.mesh.quaternion.setFromUnitVectors(yAxis, v.multiplyScalar(1 / len));
  const s = p.size || 1; p.mesh.scale.set(s * 0.85, s * (1 + Math.min(0.6, len * 2.5)), s * 0.85);   // only a slight teardrop, never a bar
}
// blood splats: irregular shapes with droplets instead of plain circles
const splatTex = canvasTex('bloodsplat', 256, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.fillStyle = '#fff';
  const cx = w / 2, cy = h / 2;
  c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 62 + Math.sin(a * 5) * 10 + Math.sin(a * 11) * 6 + rand(-6, 6); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill();
  for (let i = 0; i < 26; i++) { const a = rand(0, 6.28), d = rand(70, 118), r = rand(3, 11) * (1 - (d - 70) / 70); c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.max(1.5, r), 0, 7); c.fill(); }
  for (let i = 0; i < 6; i++) { const a = rand(0, 6.28); c.save(); c.translate(cx, cy); c.rotate(a); c.beginPath(); c.ellipse(80, 0, 26, 6, 0, 0, 7); c.fill(); c.restore(); }
});
decalMat.map = splatTex; decalMat.color.setHex(0x8a1010); decalMat.opacity = 0.9; decalMat.needsUpdate = true;
{
  const baseDecal = addDecal;
  addDecal = function (x, z, r, mat) {
    const before = decals.length;
    baseDecal(x, z, r * 1.25, mat);
    if (decals.length > before || decals.length >= 160) { const m = decals[decals.length - 1]; if (m) m.rotation.z = rand(0, 6.28); }
  };
}

// ---------- keep gore, body parts and corpses inside the arena ----------
function keepGoreInside() {
  const L = HALF - 0.35;
  for (const p of particles) {
    const m = p.mesh;
    if (p.drop && !p.resting && (p.vx || p.vy || p.vz)) orientDrop(p);
    if (!p.rest && !p.drop) continue;
    if (m.position.x > L) { m.position.x = L; p.vx = -Math.abs(p.vx) * 0.35; } else if (m.position.x < -L) { m.position.x = -L; p.vx = Math.abs(p.vx) * 0.35; }
    if (m.position.z > L) { m.position.z = L; p.vz = -Math.abs(p.vz) * 0.35; } else if (m.position.z < -L) { m.position.z = -L; p.vz = Math.abs(p.vz) * 0.35; }
  }
  const D = HALF - 0.9;
  for (const p of players) {
    if (p.alive || !p.model) continue;
    const g = p.model.group;
    g.position.x = clamp(g.position.x, -D, D); g.position.z = clamp(g.position.z, -D, D);
    p.x = clamp(p.x, -D, D); p.z = clamp(p.z, -D, D);
  }
}

// ---------- beach: real shoreline, sea, dunes and proper palms ----------
THEMES.beach.tuft = 0xc9b27a; THEMES.beach.outer = 0xe6cf98;
function palm2(parent, x, z, s) {
  const t = TREE.palm(parent, x, z, s, Math.floor(dice() * 3), pick([6.2, 7, 7.8])); t.rotation.y = Math.hypot(x, z) > HALF ? Math.atan2(-z, x) + rand(-0.6, 0.6) : rand(0, 6);   // lean away from the arena, never over the wall
  return t;
}
const seaBumpTex = canvasTex('seabump', 256, 256, (c, w, h) => {
  const img = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = 0.5 + 0.18 * Math.sin(x / w * Math.PI * 8 + Math.sin(y / h * Math.PI * 6) * 1.5) + 0.14 * Math.sin(y / h * Math.PI * 10 + x / w * Math.PI * 4) + 0.08 * Math.sin((x + y) / w * Math.PI * 22);
    const k = (y * w + x) * 4, g = Math.max(0, Math.min(255, v * 255)); img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255;
  }
  c.putImageData(img, 0, 0);
});
seaBumpTex.wrapS = seaBumpTex.wrapT = THREE.RepeatWrapping; seaBumpTex.repeat.set(24, 10);
{
  const baseBackdrop = buildBackdrop;
  buildBackdrop = function (key) {
    if (key !== 'beach') return baseBackdrop(key);
    backdropAnim.length = 0;
    const bd = new THREE.Group(); arenaGroup.add(bd);
    const q = settings.quality === 'low' || window.__autoLow ? 0.5 : 1, D = HALF, shoreZ = -D - 12;
    // sand all around the arena, wet sand at the waterline
    const sandT = floorTex('beach');
    const sandMap = sandT.map.clone(); sandMap.wrapS = sandMap.wrapT = THREE.RepeatWrapping; sandMap.repeat.set(10, 10); sandMap.needsUpdate = true;
    const sand = mk(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ map: sandMap, color: 0xd9c08a, roughness: 1 }), 0, -0.04, shoreZ + 100, bd, false); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true;
    const wet = mk(new THREE.PlaneGeometry(780, 9), new THREE.MeshStandardMaterial({ color: 0x8f7347, roughness: 0.22, metalness: 0.05, transparent: true, depthWrite: false, alphaMap: canvasTex('wetfade', 4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(0.4, '#a0a0a0'); g.addColorStop(0.6, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) }), 0, 0.012, shoreZ + 1.2, bd, false); wet.rotation.x = -Math.PI / 2;
    // the sea: shallow turquoise fading to deep blue, rippling
    const seaG = new THREE.PlaneGeometry(900, 420, 90, 90); seaG.rotateX(-Math.PI / 2); seaG.translate(0, 0, -210);
    const sea = mk(seaG, seaMat, 0, 0.02, shoreZ, bd, false); sea.receiveShadow = false; sea.frustumCulled = false; seaMat.uniforms.top.value.set(SKIES.beach.top); seaMat.uniforms.hor.value.set(SKIES.beach.hor); seaMat.uniforms.sunDir.value.set(...SKIES.beach.sun).normalize();
    // foam lines that wash in and out
    const foamTex = canvasTex('foamline', 512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${rand(0.3, 0.9)})`; const x = rand(0, w), y = h / 2 + Math.sin(x * 0.05) * 6 + rand(-10, 10) * dice(); c.beginPath(); c.arc(x, y, rand(1, 4), 0, 7); c.fill(); } });
    foamTex.wrapS = THREE.RepeatWrapping; foamTex.repeat.set(12, 1);
    const foams = [0, 1, 2].map(i => { const f = mk(new THREE.PlaneGeometry(520, 2.2), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 0.8 }), 0, 0.05 + i * 0.005, shoreZ - 6 - i * 5, bd, false); f.rotation.x = -Math.PI / 2; return f; });
    // swash: thin sheets of water that run up the sand with a lacy foam lip, then slide back
    const washTex = canvasTex('washsheet', 512, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(70,200,210,0.0)'); gr.addColorStop(0.45, 'rgba(90,210,215,0.35)'); gr.addColorStop(0.86, 'rgba(150,230,230,0.55)'); gr.addColorStop(0.9, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const x = rand(0, w), y = h * 0.84 + Math.sin(x * 0.045) * 5 + rand(-9, 5); c.fillStyle = `rgba(255,255,255,${rand(0.4, 1)})`; c.beginPath(); c.arc(x, y, rand(0.8, 2.8), 0, 7); c.fill(); }
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${rand(0.15, 0.4)})`; c.beginPath(); c.arc(rand(0, w), rand(h * 0.3, h * 0.82), rand(0.6, 1.8), 0, 7); c.fill(); }
    });
    washTex.wrapS = THREE.RepeatWrapping; washTex.repeat.set(10, 1);
    const washes = [0, 1].map(i => { const m = mk(new THREE.PlaneGeometry(520, 7), new THREE.MeshBasicMaterial({ map: i ? washTex.clone() : washTex, transparent: true, depthWrite: false, opacity: 0.9 }), 0, 0.06 + i * 0.004, shoreZ, bd, false); m.rotation.x = -Math.PI / 2; if (i) { m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.set(10, 1); m.material.map.needsUpdate = true; } return m; });
    const wetBand = mk(new THREE.PlaneGeometry(520, 6), new THREE.MeshBasicMaterial({ color: 0x6b5330, transparent: true, opacity: 0.4, alphaMap: canvasTex('wetfade', 4, 64, () => {}), depthWrite: false }), 0, -0.025, shoreZ + 2, bd, false); wetBand.rotation.x = -Math.PI / 2;
    const boat = grp(bd, -20, 0, shoreZ - 45); mk(boxG(6, 1.2, 2.2), stdM(0xffffff), 0, 0.6, 0, boat, false); mk(cylG(0.08, 0.08, 6, 6), stdM(0x8d6e63), 0, 3.6, 0, boat, false); const sail = mk(coneG(1.6, 4.6, 3), stdM(0xfff8e1, { side: THREE.DoubleSide }), 0.9, 3.6, 0, boat, false); sail.scale.z = 0.1; mk(boxG(6.2, 0.2, 2.3), stdM(0x1565c0), 0, 0.15, 0, boat, false);
    for (let i = 0; i < 2; i++) { const isl = grp(bd, -60 + i * 110, 0, shoreZ - 110 - i * 20); const m = mk(sphG(14, 24), stdM(0x3f7f3a), 0, -2.5, 0, isl, false); m.scale.set(1.3, 0.75, 0.9); const m2 = mk(sphG(14, 24), stdM(0x4c8a43), 15, -3, 4, isl, false); m2.scale.set(0.8, 0.5, 0.7); const cl = mk(cylG(24, 27, 1.6, 32), stdM(0xcdb98a, { roughness: 1 }), 4, 0.1, 1, isl, false); cl.scale.z = 0.7; }
    backdropAnim.push(t => {
      seaBumpTex.offset.x = t * 0.000012; seaBumpTex.offset.y = t * 0.00002;
      foams.forEach((f, i) => { const w = Math.sin(t * 0.0009 + i * 2.1); f.position.z = shoreZ - 6 - i * 5 + w * 1.2; f.material.opacity = 0.25 + (w + 1) * 0.2; foamTex.offset.x = t * 0.00002; });
      let reach = 0;
      washes.forEach((m, i) => {
        const ph = ((t * 0.00011 + i * 0.5) % 1);                       // one wash every ~9 s, two out of step
        const up = ph < 0.35 ? Math.sin(ph / 0.35 * Math.PI / 2) : Math.cos((ph - 0.35) / 0.65 * Math.PI / 2); // quick run up, slow slide back
        m.position.z = shoreZ - 3.6 + up * 5.2; m.material.opacity = ph < 0.35 ? 0.95 : 0.95 * (1 - (ph - 0.35) / 0.65 * 0.85);
        m.material.map.offset.x = i * 0.37 + Math.sin(t * 0.0003 + i) * 0.02; reach = Math.max(reach, up);
      });
      wetBand.scale.y = 0.4 + reach * 0.9; wetBand.position.z = shoreZ + 0.2 + reach * 1.7;
      boat.position.x = -20 + Math.sin(t * 0.00015) * 40; boat.rotation.z = Math.sin(t * 0.002) * 0.06; boat.position.y = Math.sin(t * 0.0016) * 0.2;
    });
    // dunes with beach grass, palms, umbrellas, lifeguard tower, rocks, sandcastles
    const duneM = new THREE.MeshStandardMaterial({ map: sandMap, color: 0xd9c08a, roughness: 1 });
    { const t = outerTex('beach').clone(); t.repeat.set(5, 3); t.needsUpdate = true; duneM.map = t; duneM.color.setRGB(1.06, 0.97, 0.9); }
    dressBeach(bd, D, q, duneM);
  };
}

// ---------- the breaking wave ----------
const W_FLOOD = 160;
function waveGeo(W) {
  const s = new THREE.Shape();
  s.moveTo(-7, 0); s.lineTo(-7, 0.18); s.quadraticCurveTo(-3, 0.35, -1.6, 0.9); s.quadraticCurveTo(-0.4, 1.7, 0.2, 2.5);
  s.quadraticCurveTo(0.9, 2.95, 1.55, 2.45); s.quadraticCurveTo(1.75, 2.0, 1.25, 1.85); s.quadraticCurveTo(0.75, 1.75, 0.6, 1.25);
  s.quadraticCurveTo(0.55, 0.5, 1.4, 0); s.lineTo(-7, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 18, steps: 1 });
  g.rotateY(-Math.PI / 2); g.translate(W / 2, 0, 0);
  const p = g.attributes.position, cols = [], lo = new THREE.Color(0x0c7aa3), mid = new THREE.Color(0x2fb7d6), hi = new THREE.Color(0xbff3ff);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 2.9; const c = y < 0.5 ? lo.clone().lerp(mid, y * 2) : mid.clone().lerp(hi, (y - 0.5) * 2); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  return g;
}
{
  // the wave starts and ends just outside the walls, whatever the arena size
  const baseUpdW = updateHazard;
  updateHazard = function (dt) {
    if (hz && hz.k === 'beach') {
      if (hz.ph === 0) { hz.t -= dt; if (hz.t <= 0) { hz.ph = 1; hz.t = 110; hz.z = -(HALF + 6); hz.hit = []; announce('🌊 Big wave!', false); } return; }
      if (hz.ph === 1) { hz.t -= dt; if (hz.t <= 0) hz.ph = 2; return; }
      hz.z += 0.3 * dt;
      for (const p of players) if (p.alive && Math.abs(p.z - (hz.z + 0.3)) < 2.2 && !sheltered(p, 0, 1)) { p.kz += 0.06 * dt; if (!hz.hit.includes(p.id)) { hz.hit.push(p.id); bowlOver(p, 0, 1, 0.45); } }
      for (const n of npcs) if (n.alive && Math.abs(n.z - hz.z) < 2.2) n.vz += 0.05 * dt;
      if (fball && Math.abs(fball.z - hz.z) < 2) fball.vz += 0.06 * dt;
      if (hz.z > HALF + 8) { hz.ph = 0; hz.t = rand(700, 1000); }
      return;
    }
    return baseUpdW(dt);
  };
  const baseRenderW = renderHazard;
  renderHazard = function (S, statics, t) {
    if (!statics || statics.k !== 'beach') return baseRenderW(S, statics, t);
    if (!hzVis || hzVis.arena !== arenaGroup || hzVis.k !== 'beach4') {
      const g = new THREE.Group(); arenaGroup.add(g); hzVis = { arena: arenaGroup, k: 'beach4', group: g };
      const W = ARENA + 90;
      const wave = new THREE.Group(); g.add(wave); hzVis.wave = wave;
      // flood water covering the arena behind the wave, rippling, then draining away
      const floodM = new THREE.MeshPhysicalMaterial({ color: 0x3fbfd6, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.05, clearcoat: 1, bumpMap: seaBumpTex.clone(), bumpScale: 0.5, depthWrite: false }); floodM.bumpMap.wrapS = floodM.bumpMap.wrapT = THREE.RepeatWrapping; floodM.bumpMap.needsUpdate = true;
      const flood = mk(new THREE.PlaneGeometry(W, 1), floodM, 0, 0.1, 0, g, false); flood.rotation.x = -Math.PI / 2; flood.visible = false; hzVis.flood = flood; hzVis.floodA = 0; hzVis.floodEnd = -HALF;
      mk(waveGeo(W), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9, side: THREE.DoubleSide }), 0, 0, 0, wave, false);
      // foam along the crest and at the foot of the wave
      const n = 90, fg = new THREE.IcosahedronGeometry(0.32, 1), fm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.92 });
      const crest = new THREE.InstancedMesh(fg, fm, n), foot = new THREE.InstancedMesh(fg, fm, n), m4 = new THREE.Matrix4();
      const fd = Array.from({ length: n }, (_, i) => ({ x: -W / 2 + (i + dice()) * W / n, ph: rand(0, 6.28), s: rand(0.7, 1.4) }));
      wave.add(crest); wave.add(foot); hzVis.foam = { crest, foot, fd, m4 };
      // the sheet of water dragging behind the wave
      const sheetTex = canvasTex('wavesheet', 64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,190,220,0.85)'); gr.addColorStop(0.35, 'rgba(90,200,225,0.55)'); gr.addColorStop(1, 'rgba(120,210,230,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${rand(0.15, 0.5)})`; c.fillRect(rand(0, w), rand(0, h * 0.6), rand(2, 8), 2); } });
      const sheet = mk(new THREE.PlaneGeometry(W, 16), new THREE.MeshStandardMaterial({ map: sheetTex, transparent: true, depthWrite: false, roughness: 0.1, metalness: 0.1 }), 0, 0.07, -8.5, wave, false); sheet.rotation.x = -Math.PI / 2;
      // wet sand left behind, drying off after the wave passes
      const wetM = new THREE.MeshBasicMaterial({ color: 0x5a4220, transparent: true, opacity: 0, depthWrite: false });
      const wetP = mk(new THREE.PlaneGeometry(ARENA, 1), wetM, 0, 0.018, 0, g, false); wetP.rotation.x = -Math.PI / 2; hzVis.wet = wetP; hzVis.wetA = 0; hzVis.wetEnd = -HALF;
      const warn = mk(new THREE.PlaneGeometry(ARENA, 3), basicM(0x29b6f6, { transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.06, -HALF + 1.5, g, false); warn.rotation.x = -Math.PI / 2; hzVis.warn = warn;
    }
    const st = S || {}, ph = st.ph | 0, z = Number.isFinite(+st.z) ? +st.z : -(HALF + 6);
    hzVis.group.visible = true;
    const wave = hzVis.wave;
    // during the warning the wave swells up just behind the top wall
    if (ph === 1) { wave.visible = true; wave.position.z = -HALF - 5; const k = 1 - ((+st.t || 0) / 110); wave.scale.set(1, 0.5 + k * 1.7, 1.3); }
    else if (ph === 2) { wave.visible = true; wave.position.z = z; const fade = Math.min(1, Math.max(0, (HALF + 8 - z) / 6)); wave.scale.set(1, (2.2 + Math.sin(t * 0.004) * 0.1) * (0.35 + 0.65 * fade), 1.3); }
    else wave.visible = false;
    // flood: fills from the top wall to the wave front, then drains back out after it passes
    { const fl = hzVis.flood;
      if (ph === 2) { hzVis.floodA = Math.min(0.5, hzVis.floodA + 0.02); hzVis.floodEnd = Math.min(HALF + 2, z + 0.5); hzVis.floodStart = -HALF - 6; }
      else if (hzVis.floodA > 0) { hzVis.floodA = Math.max(0, hzVis.floodA - 0.004); hzVis.floodStart = Math.min(hzVis.floodEnd - 0.5, (hzVis.floodStart || -HALF) + 0.12); }
      fl.visible = hzVis.floodA > 0.01;
      if (fl.visible) { const a = hzVis.floodStart, b = hzVis.floodEnd; fl.scale.y = Math.max(0.01, b - a); fl.position.z = (a + b) / 2; fl.material.opacity = hzVis.floodA; fl.material.bumpMap.repeat.set(W_FLOOD / 12, fl.scale.y / 12); fl.material.bumpMap.offset.set(t * 0.00002, -t * 0.00012); fl.position.y = 0.1 + Math.sin(t * 0.003) * 0.03; }
      if (ph === 2 && dice() < 0.5) addSprite({ x: rand(-HALF, HALF), y: 0.2, z: rand(-HALF, z), vx: rand(-0.01, 0.01), vy: rand(0.01, 0.03), vz: 0.02, grav: 0.002, color: 0xffffff, size: rand(0.3, 0.6), grow: 0.02, life: 25, opacity: 0.5 }); }
    hzVis.warn.visible = ph === 1; hzVis.warn.material.opacity = 0.15 + Math.abs(Math.sin(t * 0.012)) * 0.25;
    if (wave.visible) {
      const { crest, foot, fd, m4 } = hzVis.foam, q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
      fd.forEach((d, i) => {
        const w = Math.sin(t * 0.008 + d.ph);
        pv.set(d.x, 2.55 + w * 0.12, 1.0 + Math.sin(t * 0.006 + d.ph) * 0.2); sv.setScalar(d.s * (1 + w * 0.15)); m4.compose(pv, q, sv); crest.setMatrixAt(i, m4);
        pv.set(d.x, 0.15, 1.35 + w * 0.15); sv.set(d.s * 1.3, d.s * 0.5, d.s); m4.compose(pv, q, sv); foot.setMatrixAt(i, m4);
      });
      crest.instanceMatrix.needsUpdate = true; foot.instanceMatrix.needsUpdate = true;
      if (ph === 2) for (let k = 0; k < 4; k++) addSprite({ x: rand(-HALF - 6, HALF + 6), y: rand(4.5, 6.2), z: z + 1.4, vx: rand(-0.02, 0.02), vy: rand(0.03, 0.07), vz: rand(0.04, 0.1), grav: 0.004, color: 0xe8fbff, size: rand(0.4, 0.8), grow: 0.01, life: 30, opacity: 0.75 });
    }
    // wet sand: grows behind the wave, then dries
    if (ph === 2) { hzVis.wetA = 0.32; hzVis.wetEnd = Math.min(HALF, z); }
    else if (hzVis.wetA > 0) hzVis.wetA = Math.max(0, hzVis.wetA - 0.0012);
    const len = Math.max(0.01, hzVis.wetEnd + HALF);
    hzVis.wet.visible = hzVis.wetA > 0.005; hzVis.wet.scale.y = len; hzVis.wet.position.z = -HALF + len / 2; hzVis.wet.material.opacity = hzVis.wetA;
  };
}

onFrame(function (dt, t) { keepGoreInside(); });
function wireVoice() {
  $('testVoice').addEventListener('click', () => { ensureAudio(); vox.now = null; casterSpeak(pick(['Welcome to DogDays! And that is a TRIPLE TREAT for the Corgi!', 'Welcome to DogDays! Let the fur fly!', 'Ladies, gentlemen and good boys, it is MATCH TIME!'])); });
}


// =====================================================================
