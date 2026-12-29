// what a paw leaves behind on each kind of ground: colour, strength
const PAW_INK = { park: [0x241c0c, 0.62], yard: [0x241c0c, 0.62], beach: [0x7a5228, 0.6], snow: [0x54759c, 0.62], night: [0xc9bda2, 0.4], vet: [0x4f8496, 0.42], kitchen: [0xfffaf0, 0.75], rooftop: [0x16181e, 0.5], show: [0xf4dc9a, 0.42] };
const PRINT_N = 420;
let prints = null, printI = 0; const printLife = new Float32Array(PRINT_N), printSc = new Float32Array(PRINT_N);
const pawTex = canvasTex('pawprint', 64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(32, 40, 13, 11, 0, 0, 7); c.fill(); for (const [x, y] of [[16, 22], [27, 14], [38, 14], [49, 22]]) { c.beginPath(); c.ellipse(x, y, 5.5, 7, 0, 0, 7); c.fill(); } });
function ensurePrints() {
  if (prints && prints.parent) return;
  prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.66, 0.66).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pawTex, transparent: true, opacity: 0.32, depthWrite: false, color: 0x3a2a14 }), PRINT_N);
  prints.frustumCulled = false; prints.renderOrder = 1; scene.add(prints);
  for (let i = 0; i < PRINT_N; i++) { printLife[i] = 0; _m4.makeScale(0, 0, 0); prints.setMatrixAt(i, _m4); }
}
function addPrint(x, z, ang, side) {
  ensurePrints(); const i = printI = (printI + 1) % PRINT_N;
  const ox = Math.cos(ang) * 0.25 * side, oz = -Math.sin(ang) * 0.25 * side;
  printLife[i] = themeKey === 'beach' || themeKey === 'snow' ? 900 : 420; printSc[i] = 1;
  _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang); _pv.set(x + ox, 0.035, z + oz); _sv.setScalar(1); _m4.compose(_pv, _q, _sv); prints.setMatrixAt(i, _m4); prints.instanceMatrix.needsUpdate = true;
}
function tickPrints(dt) {
  if (!prints) return; let ch = false;
  for (let i = 0; i < PRINT_N; i++) if (printLife[i] > 0) { printLife[i] -= dt; if (printLife[i] < 200) { prints.getMatrixAt(i, _m4); _m4.decompose(_pv, _q, _sv); _sv.setScalar(Math.max(0, printLife[i] / 200)); _m4.compose(_pv, _q, _sv); prints.setMatrixAt(i, _m4); ch = true; } }
  if (ch) prints.instanceMatrix.needsUpdate = true;
}
function trails(dt) {
  const soft = themeKey === 'beach' || themeKey === 'snow', dusty = ['night', 'rooftop', 'park', 'yard'].includes(themeKey);
  if (prints) { const K = PAW_INK[themeKey] || PAW_INK.park; prints.material.color.set(K[0]); prints.material.opacity = K[1]; }
  const flood = hzVis && hzVis.floodA > 0.08 && hzVis.flood && hzVis.flood.visible;
  for (const p of players) {
    if (!p.alive || !p.model) { p._tp = null; continue; }
    const last = p._tp || (p._tp = { x: p.x, z: p.z, side: 1, d: 0 });
    const step = Math.hypot(p.x - last.x, p.z - last.z); last.d += step; last.x = p.x; last.z = p.z;
    const speed = step / Math.max(0.5, dt);
    if (step > 2) { last.d = 0; continue; }       // teleport / respawn
    if (last.d > 0.9 && !(p.y > 0.3)) { last.d = 0; last.side = -last.side; const a = p.angle || 0; if (!STEPS.lay(p, p.x + Math.cos(a) * 0.25 * last.side, 0.045, p.z - Math.sin(a) * 0.25 * last.side, a, 0.76)) addPrint(p.x, p.z, a, last.side); }
    if (flood && speed > 0.05 && dice() < 0.5) for (let k = 0; k < 2; k++) addSprite({ x: p.x + rand(-0.4, 0.4), y: 0.25, z: p.z + rand(-0.4, 0.4), vx: rand(-0.05, 0.05), vy: rand(0.06, 0.14), vz: rand(-0.05, 0.05), grav: 0.01, color: 0xe1f5fe, size: rand(0.18, 0.32), grow: 0.004, life: 22, opacity: 0.85 });
    if ((dusty || soft) && speed > (p.dashT > 0 ? 0 : 0.17) && dice() < (p.dashT > 0 ? 0.9 : 0.25) * dt) addSprite({ x: p.x + rand(-0.3, 0.3), y: 0.2, z: p.z + rand(-0.3, 0.3), vx: rand(-0.02, 0.02), vy: rand(0.01, 0.03), vz: rand(-0.02, 0.02), grav: 0, color: themeKey === 'snow' ? 0xffffff : themeKey === 'beach' ? 0xe8d3a0 : themeKey === 'park' || themeKey === 'yard' ? 0xa1887f : 0x9e9e9e, size: rand(0.3, 0.6), grow: 0.02, life: 26, opacity: 0.35 });
  }
  tickPrints(dt);
}
{ const bS2 = startMatch; startMatch = function (...a) { if (prints) for (let i = 0; i < PRINT_N; i++) { printLife[i] = Math.min(printLife[i], 1); } return bS2.apply(this, a); }; }

// ================= EMOTE WHEEL + ANIMATED EMOTES =================
