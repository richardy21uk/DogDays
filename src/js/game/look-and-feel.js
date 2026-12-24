// 20d. LOOK & FEEL: bouncy movement, target crosshair, darker floors,
//      arena centrepieces and surroundings
// =====================================================================
// ---------- bouncy movement ----------
{
  const baseAnim = animateDog;
  animateDog = function (p, dt) {
    baseAnim(p, dt);
    const m = p.model; if (!m || p.lowT > 0) return;
    const mv = Math.min(1, p.speedAmt || 0), ph = p.walk * 1.6, s = Math.abs(Math.sin(ph));
    const b = m.baseScale * (p.sizeMul || 1);
    const hop = s * 0.2 * mv;                       // the whole dog leaves the ground each step
    const land = Math.pow(1 - s, 6) * mv;            // close to touching down
    let sy = 1 + 0.06 * s * mv - 0.11 * land, sxz = 1 - 0.03 * s * mv + 0.06 * land;
    if (mv < 0.12) { const br = Math.sin(performance.now() * 0.004 + p.id * 1.7) * 0.03; sy += br; sxz -= br * 0.5; }
    m.group.position.y += hop;
    m.group.scale.set(b * sxz, b * sy, b * sxz);
    m.ring.position.y = 0.04 - hop / b; m.ptr.position.y = 0.06 - hop / b;
    const c = Math.cos(ph);
    m.parts.ears.forEach((e, i) => { if (e.userData.rz === undefined) e.userData.rz = e.rotation.z; e.rotation.z = e.userData.rz + (i ? -1 : 1) * (c * 0.25 * mv + (land > 0.5 ? 0.12 : 0)); });
    if (land > 0.85 && mv > 0.6) { if (!p._landed) { p._landed = true; if (FX_SCALE() === 1 && dice() < 0.35) puff(p.x, p.z, 2); } } else if (land < 0.3) p._landed = false;
  };
}

// ---------- target crosshair ----------
let mouseCX = innerWidth / 2, mouseCY = innerHeight / 2, mouseSeen = false;
window.addEventListener('mousemove', e => { mouseCX = e.clientX; mouseCY = e.clientY; mouseSeen = true; });
const reticle = new THREE.Group();
{
  const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 40), rm); ring.rotation.x = -Math.PI / 2; reticle.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), rm); dot.rotation.x = -Math.PI / 2; reticle.add(dot);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.4), rm); t.rotation.x = -Math.PI / 2; t.rotation.z = i * Math.PI / 2; const a = i * Math.PI / 2; t.position.set(Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95); reticle.add(t); }
  reticle.renderOrder = 999; reticle.children.forEach(c => { c.renderOrder = 999; });
  reticle.position.y = 0.08; reticle.visible = false; scene.add(reticle);
  reticle.userData.mat = rm;
}
function updateCrosshair(dt) {
  const me = localDog(), el = $('xhair');
  const show = !!me && me.alive && (netRole === 'client' || ctlIdx(me) === 0) && !touchMode && mouseSeen && (state === 'playing' || state === 'countdown') && !paused && $('menu').classList.contains('hidden') && netRole !== 'spectate';
  document.body.classList.toggle('aiming', show);
  el.style.display = show ? 'block' : 'none';
  reticle.visible = show;
  if (!show) return;
  let over = false;
  for (const t of enemiesOf(me)) if (t.alive && Math.hypot(t.x - mouseWorld.x, t.z - mouseWorld.z) < 1.6) { over = true; break; }
  if (!over && typeof npcEnemies === 'function') for (const n of npcEnemies(me)) if (Math.hypot(n.x - mouseWorld.x, n.z - mouseWorld.z) < 1.5) { over = true; break; }
  const kick = Math.min(1, (me.recoil || 0) * 2.5), sc = 1 + kick * 0.45;
  el.style.transform = `translate(${mouseCX}px, ${mouseCY}px) scale(${sc.toFixed(3)})`;
  el.classList.toggle('on', over);
  el.style.setProperty('--pc', me.hex || '#ffd27a');
  reticle.position.x = mouseWorld.x; reticle.position.z = mouseWorld.z;
  reticle.rotation.y += 0.02 * dt;
  reticle.scale.setScalar(sc * (1 + Math.sin(performance.now() * 0.008) * 0.05));
  reticle.userData.mat.color.set(over ? 0xff3b3b : (me.hex || '#ffffff'));
}

// ---------- darker floors, centrepieces and surroundings ----------
const FLOOR_DIM = { park: 0.56, yard: 0.56, snow: 0.52, beach: 0.58, night: 0.9, vet: 0.56, kitchen: 0.66, show: 0.78, rooftop: 0.8 };
const backdropAnim = [];
function emblemTex(key) {
  return canvasTex('emblem_' + key, 512, 512, (c, w, h) => {
    const cx = w / 2, cy = h / 2;
    const paw = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y + s * 0.35, s * 0.55, s * 0.45, 0, 0, 7); c.fill(); for (const [dx, dy] of [[-0.55, -0.35], [-0.2, -0.7], [0.2, -0.7], [0.55, -0.35]]) { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, s * 0.2, s * 0.25, 0, 0, 7); c.fill(); } };
    c.clearRect(0, 0, w, h);
    if (key === 'park') { c.strokeStyle = 'rgba(120,85,50,0.55)'; c.lineWidth = 46; c.beginPath(); c.arc(cx, cy, 190, 0, 7); c.stroke(); c.lineWidth = 6; c.strokeStyle = 'rgba(80,55,30,0.35)'; c.beginPath(); c.arc(cx, cy, 214, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, 166, 0, 7); c.stroke(); for (let i = 0; i < 60; i++) { const a = dice() * 6.28, r = 170 + dice() * 40; c.fillStyle = 'rgba(90,70,50,0.45)'; c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 4); } }
    else if (key === 'yard') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; c.fillStyle = 'rgba(170,165,155,0.9)'; c.beginPath(); c.ellipse(cx + Math.cos(a) * 180, cy + Math.sin(a) * 180, 34, 26, a, 0, 7); c.fill(); c.strokeStyle = 'rgba(90,90,90,0.5)'; c.lineWidth = 4; c.stroke(); } }
    else if (key === 'snow') { const g = c.createRadialGradient(cx, cy, 20, cx, cy, 230); g.addColorStop(0, 'rgba(170,220,255,0.85)'); g.addColorStop(0.85, 'rgba(130,190,240,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 230, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); const a = dice() * 6.28; c.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); c.lineTo(cx + Math.cos(a + 0.3) * 200, cy + Math.sin(a + 0.3) * 200); c.stroke(); } }
    else if (key === 'beach') { c.strokeStyle = 'rgba(120,90,50,0.45)'; c.lineWidth = 10; for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, 90 + i * 110 + Math.sin(x * 0.03 + i) * 18); c.stroke(); } paw(cx, cy, 70, 'rgba(110,80,40,0.35)'); }
    else if (key === 'night') { c.strokeStyle = 'rgba(255,214,0,0.8)'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, 200, 0, 7); c.stroke(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; c.save(); c.translate(cx + Math.cos(a) * 225, cy + Math.sin(a) * 225); c.rotate(a); c.fillStyle = i % 2 ? '#ffd600' : '#222'; c.fillRect(-14, -10, 28, 20); c.restore(); } }
    else if (key === 'vet') { c.fillStyle = 'rgba(77,182,172,0.75)'; c.beginPath(); c.arc(cx, cy, 200, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fillRect(cx - 40, cy - 130, 80, 260); c.fillRect(cx - 130, cy - 40, 260, 80); }
    else if (key === 'kitchen') { c.fillStyle = 'rgba(183,28,28,0.85)'; c.beginPath(); c.ellipse(cx, cy, 236, 200, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,235,200,0.9)'; c.lineWidth = 10; c.beginPath(); c.ellipse(cx, cy, 210, 176, 0, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.ellipse(cx, cy, 160, 130, 0, 0, 7); c.stroke(); paw(cx, cy, 60, 'rgba(255,235,200,0.85)'); }
    else if (key === 'show') { c.strokeStyle = 'rgba(255,213,79,0.95)'; c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, 220, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 196, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,213,79,0.95)'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText('BEST IN SHOW', cx, cy + 150); paw(cx, cy - 10, 80, 'rgba(255,213,79,0.9)'); }
    else if (key === 'rooftop') { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, 210, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(cx - 100, cy - 120, 40, 240); c.fillRect(cx + 60, cy - 120, 40, 240); c.fillRect(cx - 60, cy - 20, 120, 40); }
  });
}
function outsideSpots(n, minD, maxD) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 4, t = rand(-HALF - maxD, HALF + maxD), d = HALF + rand(minD, maxD);
    out.push(side === 0 ? [t, -d] : side === 1 ? [t, d] : side === 2 ? [-d, t] : [d, t]);
  }
  return out;
}
function windowsTex() {
  return canvasTex('windows', 128, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 14) { c.fillStyle = dice() < 0.45 ? pick(['#ffe082', '#fff3c4', '#ffcc80']) : '#111'; c.fillRect(x, y, 8, 10); }
  });
}
var buildBackdrop;      // set up further down
let cheerT = 0;
{
  const baseBuild2 = buildArena;
  buildArena = function (key, layout = null) {
    const r = baseBuild2(key, layout);
    // darker floor so dogs, bullets and the crosshair stand out
    const dim = FLOOR_DIM[key] ?? 0.8;
    arenaGroup.traverse(o => {
      if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === ARENA && o.material && o.material.map) o.material.color.setScalar(dim);
    });
    // centre emblem
    const em = mk(new THREE.PlaneGeometry(14 * AS, 14 * AS), new THREE.MeshStandardMaterial({ map: emblemTex(key), transparent: true, roughness: key === 'snow' ? 0.15 : 0.85, metalness: key === 'snow' ? 0.2 : 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.025, 0, arenaGroup, false);
    em.rotation.x = -Math.PI / 2; em.position.y = 0.03; em.renderOrder = 5; em.receiveShadow = true; em.visible = !(cfg.hazards && (key === 'yard' || key === 'night'));
    buildBackdrop(key);
    return r;
  };
}
function updateBackdrop(dt, t) { if (cheerT > 0) cheerT -= dt; for (const f of backdropAnim) f(t); }


// =====================================================================
