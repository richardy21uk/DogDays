// 52. CAMERA: six views, all driven by the same springs. Aiming uses a second, steady camera, so shake never moves your aim.
// =====================================================================
const VIEWS = { arena: ['🗺️', 'Whole arena'], follow: ['🐕', 'Follow my dog'], action: ['🎬', 'Action'], chase: ['🎮', 'Behind my dog'], top: ['🦅', 'Straight down'] };
settings.camZoom = clamp(+settings.camZoom || 1, 0.7, 1.35); settings.camTurn = settings.camTurn || '100'; if (!VIEWS[settings.camera]) settings.camera = 'arena';
const aimCam = camera.clone(), _camL = new THREE.Vector3(), _cv = new THREE.Vector3(), _cw = new THREE.Vector3(), _mid = new THREE.Vector2();
// a spring that settles without overshooting, at any frame rate. w: how quickly it catches up
const spr = () => ({ x: 0, v: 0, on: false });
function sTo(s, to, w, dt) { if (!s.on) { s.x = to; s.v = 0; s.on = true; return to; } const d = s.x - to, t = (s.v + w * d) * dt, e = Math.exp(-w * dt); s.v = (s.v - w * t) * e; s.x = to + (d + t) * e; return s.x; }
const cm = { fx: spr(), fz: spr(), lx: spr(), lz: spr(), z: spr(), fov: spr(), ax: spr(), az: spr(), px: spr(), py: spr(), pz: spr(), arm: 1, view: '', blend: 1, bP: new THREE.Vector3(), bL: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3(), kx: 0, kz: 0, q: 0, rec: 0, roll: 0, yaw: Math.PI, pitch: 0.3, born: false, wasLock: false, ours: false };
const soloHere = () => netRole === 'client' || players.filter(q => !q.isBot && !q.remotePeer).length <= 1;
const autoView = () => (players.length >= 6 ? 'follow' : 'arena');      // with six or more dogs the arena is so big that yours is hard to find from high up
const viewNow = () => { const v = settings.camPick ? settings.camera : autoView(); if (!soloHere()) return 'arena'; if (touchMode) return v === 'arena' || v === 'chase' ? 'follow' : v; return v; };      // two people at one keyboard both need to be in shot
const endWide = matchMedia('(min-width: 1000px) and (min-height: 561px), (max-height: 560px) and (min-aspect-ratio: 3/2)');      // room for the results beside the podium instead of in front of it
const inPlay = () => state === 'playing' || state === 'countdown' || state === 'roundEnd';
const chaseOn = () => { const me = localDog(); return !!me && me.alive && !killcam && inPlay() && viewNow() === 'chase'; };
const uiOpen = () => paused || chatOpen() || !$('settings').classList.contains('hidden') || !$('pause').classList.contains('hidden') || !$('wardrobe').classList.contains('hidden') || (typeof wheelOpen !== 'undefined' && wheelOpen);
const baseFov = () => { const a = innerWidth / innerHeight; return a < 1 ? Math.min(78, 50 + (1 - a) * 46) : 50; };

// how tall is that prop? worked out once, from the model
function topOf(o) { if (o._top === undefined) { const b = new THREE.Box3().setFromObject(o.mesh); o._top = (Number.isFinite(b.max.y) ? b.max.y : 2) - o.mesh.position.y; } return o._top + o.mesh.position.y; }
// how far along a->b before something solid gets in the way (1 = clear)
function clearTo(a, b, pad) {
  let best = 1; const E = HALF - 0.55, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  if (Math.abs(b.x) > E) best = Math.min(best, Math.max(0, (Math.sign(b.x) * E - a.x) / dx)); if (Math.abs(b.z) > E) best = Math.min(best, Math.max(0, (Math.sign(b.z) * E - a.z) / dz));
  for (const o of obstacles) { if (!o.active) continue; let t0 = 0, t1 = 1; const B = [[a.x, dx, o.x - o.hx - pad, o.x + o.hx + pad], [a.z, dz, o.z - o.hz - pad, o.z + o.hz + pad], [a.y, dy, -1, topOf(o) + pad]]; let hit = true;
    for (const [s, d, lo, hi] of B) { if (Math.abs(d) < 1e-6) { if (s < lo || s > hi) { hit = false; break; } continue; } let p = (lo - s) / d, q = (hi - s) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) { hit = false; break; } }
    if (hit && t0 > 0) best = Math.min(best, t0); }
  return best;
}
function updateCamera(dt, t) {
  const me = localDog(), ov = (window.__bark && window.__bark.camOverride) || killcamOv(t) || introOv() || wardrobeOv() || menuOv(), P = cm.pos, K = cm.look, Z = settings.camZoom, soft = document.body.classList.contains('calm') ? 0.35 : 1;
  spectating = false; let view = 'fixed', near = 1, wantFov = baseFov();
  if (ov) { P.set(...ov[0]); K.set(...ov[1]); view = 'ov'; }
  else if (state === 'menu') { menuAngle += 0.0015 * dt; P.set(Math.sin(menuAngle) * 40, 30, Math.cos(menuAngle) * 40); K.set(0, 0, 0); view = 'menu'; }
  else if (state === 'matchEnd') { { const u = cm.endT = cm.view === 'end' ? Math.min(1, (cm.endT || 0) + dt / 190) : 0, e = u * u * (3 - 2 * u); P.set(Math.sin(t * 0.0003) * 4 * e + (1 - e) * 2.6, 4.6 + 3.6 * e, 7.2 + 6.4 * e); K.set(0, 3.4 - 0.5 * e, 0); if (podium && podium.sad) sadCam(P, K, e, t); else if (endWide.matches) { const s = P.z * 0.23; P.x += s; K.x += s; } } view = 'end'; }
  else {
    view = viewNow(); let who = me && me.alive ? me : null;
    if (me && !me.alive && state === 'playing') { const alive = players.filter(p => p.alive); if (alive.length) { who = alive[specIdx % alive.length]; spectating = true; view = view === 'chase' || view === 'arena' ? 'follow' : view; } }
    else if (view === 'chase' && !who) view = 'follow';
    if (view === 'chase') near = chaseCam(me, dt, Z, P, K); else { overCam(view, who, dt, Z, soft, P, K); cm.born = false; }
    if (view === 'chase') wantFov = 62 + 9 * (cm.short || 0);
    if (who === me && me) { if (me.dashT > 0) wantFov += 5 * soft; else if (me.pw.zoom > 0) wantFov += 3 * soft; }
  }
  { const sp = $('spectate'); if (spectating) { const f = players.filter(p => p.alive), w = f[specIdx % f.length], txt = `👀 Spectating ${dogLabel(w)}${touchMode ? '' : ' — click or Tab to switch'}`; if (sp.textContent !== txt) sp.textContent = txt; sp.classList.remove('hidden'); } else if (!sp.classList.contains('hidden')) sp.classList.add('hidden'); }
  // changing view glides over half a second instead of jumping (cut-scenes and the menu still cut)
  if (view !== cm.view) { const cut = ['ov', 'menu', 'end', ''].includes(view) || ['menu', ''].includes(cm.view); if (!cut) { cm.bP.copy(camPos); cm.bL.copy(_camL); cm.blend = 0; } else cm.blend = 1; if (view === 'end') cm.blend = 1; cm.view = view; }
  if (cm.blend < 1) { cm.blend = Math.min(1, cm.blend + dt / 30); const e = cm.blend * cm.blend * (3 - 2 * cm.blend); camPos.lerpVectors(cm.bP, P, e); _camL.lerpVectors(cm.bL, K, e); } else { camPos.copy(P); _camL.copy(K); }
  const fov = sTo(cm.fov, wantFov, 0.16, dt); if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // the steady one: this is what aiming goes by
  aimCam.position.copy(camPos); aimCam.up.set(0, 1, 0); aimCam.lookAt(_camL); aimCam.fov = camera.fov; aimCam.aspect = camera.aspect; aimCam.updateProjectionMatrix(); aimCam.updateMatrixWorld();
  camera.position.copy(camPos); camLook.copy(view === 'chase' && me ? _cv.set(me.x, 0, me.z) : _camL);
  // your gun shoves the view back a touch, then it springs home
  if (me && !ov) { const r = me.recoil || 0; if (r > cm.rec + 0.15) { const k = (KICK[me.weapon] || KICK.blaster)[0] * 0.16 * (+settings.shakeAmt || 0) / 100 * (view === 'chase' ? 0.5 : 1); cm.kx -= Math.sin(me.angle) * k; cm.kz -= Math.cos(me.angle) * k; } cm.rec = r; }
  const kq = damp(0.2, dt); cm.kx -= cm.kx * kq; cm.kz -= cm.kz * kq; camera.position.x += cm.kx; camera.position.z += cm.kz; _cw.copy(_camL); _cw.x += cm.kx * 0.6; _cw.z += cm.kz * 0.6;
  cm.roll = 0;
  if (shake > 0.004) {          // small knocks stay small, big ones really rattle, and it twists as well as slides
    cm.q += dt; const q = cm.q, a = shake * (0.35 + 0.65 * shake) * near, N = s => Math.sin(q * 0.83 + s) * 0.55 + Math.sin(q * 1.51 + s * 2.3) * 0.45;
    camera.position.x += N(0) * a * 0.55; camera.position.y += N(4) * a * 0.4; camera.position.z += N(9) * a * 0.55; _cw.x += N(2) * a * 0.3; cm.roll = N(6) * a * 0.022 * soft / Math.max(0.4, near); shake *= Math.pow(0.89, dt);
  } else shake = 0;
  camera.lookAt(_cw); if (cm.roll) camera.rotateZ(cm.roll);
  lockTick();
}
// the views from above. Looks the way you run and the way you aim, and won't waste screen on what's over the wall
function overCam(view, who, dt, Z, soft, P, K) {
  let ox = 0, oy = CAM_BASE.y, oz = CAM_BASE.z, lk = LOOK_BASE.z, zoom = Z, fx = 0, fz = 0;
  if (view === 'follow') { ox = 0; oy = 27; oz = 17; lk = 1.5; } else if (view === 'action') { oy = 20; oz = 16.5; lk = 0.8; } else if (view === 'top') { oy = 34; oz = 3; lk = 0; }
  const me = localDog(), roam = view !== 'arena' || spectating;
  if (who) {
    if (who.id !== cm.who) { cm.who = who.id; cm.lx.v = cm.lz.v = 0; }
    // the aim part of the lead: towards the pointer, the right stick or the thumb
    let nx = 0, nz = 0; if (who === me && inPlay() && !paused && soloHere()) { if (touch.active) { if (touch.aiming) { nx = touch.ax; nz = touch.az; } } else if (mouseSeen) { nx = mouseNDC.x; nz = -mouseNDC.y; } const g = !touch.active && navigator.getGamepads ? navigator.getGamepads()[0] : null; if (g && g.connected && Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.3) { nx = g.axes[2]; nz = g.axes[3]; } nx = clamp(nx, -1, 1); nz = clamp(nz, -1, 1); }
    if (roam) {
      const W = 0.24, vx = clamp(who.vx || 0, -0.4, 0.4), vz = clamp(who.vz || 0, -0.4, 0.4), run = 2 / W + 7;      // 2/W cancels the spring's own lag, the rest is looking ahead
      const lx = sTo(cm.lx, (vx * run + nx * 3) * soft, 0.085, dt), lz = sTo(cm.lz, (vz * run + nz * 2.4) * soft, 0.085, dt);
      fx = who.x; fz = who.z;
      if (view === 'action') {      // lean towards whoever is close and pull back just enough to fit them in
        let sx = 0, sz = 0, sw = 0, far = 0; for (const e of who === me ? enemiesOf(who) : players) if (e !== who && e.alive) { const d = Math.hypot(e.x - who.x, e.z - who.z); if (d > 22) continue; const w = (1 - d / 22) ** 1.5; sx += (e.x - who.x) * w; sz += (e.z - who.z) * w; sw += w; far = Math.max(far, d * Math.min(1, w * 2.2)); }
        const k = 0.42 / Math.max(1, sw); fx += sTo(cm.ax, clamp(sx * k, -5, 5), 0.045, dt); fz += sTo(cm.az, clamp(sz * k, -4, 4), 0.045, dt); zoom *= sTo(cm.z, clamp(0.74 + far * 0.026, 0.74, 1.12), 0.04, dt);
      }
      fx = sTo(cm.fx, fx, W, dt); fz = sTo(cm.fz, fz, W, dt); fx += lx; fz += lz;
      const hv = Math.hypot(oy, oz) * zoom * Math.tan(camera.fov * Math.PI / 360), hh = hv * camera.aspect, mx = Math.max(2.5, HALF + 3 - hh), mz = Math.max(2.5, HALF + 2 - hv); fx = softClamp(fx, mx); fz = softClamp(fz, mz);
    } else { cm.fx.on = cm.fz.on = false; const k = Math.max(0, 1 - Z) * 1.7 + 0.05; fx = sTo(cm.lx, who.x * k + nx * 0.7 * soft, 0.09, dt); fz = sTo(cm.lz, who.z * k + nz * 0.6 * soft, 0.09, dt); }
  } else { fx = sTo(cm.lx, 0, 0.06, dt); fz = sTo(cm.lz, 0, 0.06, dt); }
  P.set(fx + ox, oy * zoom, fz + oz * zoom); K.set(fx, 0, fz + lk);
}
const softClamp = (v, m) => { const a = Math.abs(v); if (a <= m) return v; const over = a - m; return Math.sign(v) * (m + 5 * (1 - Math.exp(-over / 9))); };      // eases into the limit instead of stopping dead
// over the shoulder: the mouse turns the dog, and the camera slides in rather than go through a wall
function chaseCam(me, dt, Z, P, K) {
  if (!cm.born) { cm.born = true; cm.yaw = state === 'countdown' || !Number.isFinite(me.angle) ? Math.atan2(-me.x, -me.z) : me.angle; cm.pitch = 0.3; cm.px.on = cm.py.on = cm.pz.on = false; cm.arm = 1; }
  if (!uiOpen()) { const g = navigator.getGamepads ? navigator.getGamepads()[0] : null; if (g && g.connected) { const cx = g.axes[2] || 0, cy = g.axes[3] || 0, T = +settings.camTurn / 100, curve = v => Math.abs(v) < 0.14 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.14) / 0.86, 1.7); cm.yaw -= curve(cx) * 0.062 * T * dt; cm.pitch = clamp(cm.pitch + curve(cy) * 0.026 * T * dt, 0.06, 0.8); } }
  const sy = Math.sin(cm.yaw), cy = Math.cos(cm.yaw), D = 6.8 * Z, cp = Math.cos(cm.pitch), sp = Math.sin(cm.pitch);
  _cv.set(sTo(cm.px, me.x, 0.5, dt), sTo(cm.py, 2.5 * Math.max(1, me.sizeMul), 0.2, dt), sTo(cm.pz, me.z, 0.5, dt));
  P.set(_cv.x - sy * cp * D - cy * 1.15, _cv.y + sp * D + 0.55, _cv.z - cy * cp * D + sy * 1.15);
  const f = clearTo(_cv, P, 0.35); cm.arm = f < cm.arm ? f : cm.arm + (f - cm.arm) * damp(0.09, dt);          // in at once, out gently
  P.lerpVectors(_cv, P, Math.max(0.12, cm.arm)); const sh = cm.short = clamp((0.6 - cm.arm) / 0.45, 0, 1); P.y += sh * 3.6;      // back against a wall: climb and tip forward, so you still see your own dog
  const dn = cm.pitch - 0.15 + sh * 0.5; K.set(P.x + sy * Math.cos(dn) * 10, P.y - Math.sin(dn) * 10, P.z + cy * Math.cos(dn) * 10);
  return 0.32;
}
// what's under the pointer (or the middle of the screen, from behind the dog)
function aimRay() {
  const me = localDog(); if (!chaseOn() || !me) { raycaster.setFromCamera(mouseNDC, aimCam); raycaster.ray.intersectPlane(aimPlane, mouseWorld); return; }
  raycaster.setFromCamera(_mid.set(0, 0), aimCam); const hit = raycaster.ray.intersectPlane(aimPlane, _cw), sy = Math.sin(cm.yaw), cy = Math.cos(cm.yaw), far = hit ? (_cw.x - me.x) * sy + (_cw.z - me.z) * cy : 99;
  if (hit && far > 4 && far < 30) mouseWorld.copy(_cw); else { const d = far <= 4 ? 4 : 30; mouseWorld.set(me.x + sy * d, 1.5, me.z + cy * d); }
}
// push the stick up and the dog runs into the screen, whichever way that is
function steerCam(mx, mz) { const s = Math.sin(cm.yaw), c = Math.cos(cm.yaw); return [-c * mx - s * mz, s * mx - c * mz]; }
const aimAng = me => Math.atan2(mouseWorld.x - me.x, mouseWorld.z - me.z);
{ const b = humanInput; humanInput = function (p, dt, pads) { const o = b(p, dt, pads); if (p === localDog() && chaseOn()) { [o.mx, o.mz] = steerCam(o.mx, o.mz); p.angle = aimAng(p); if (o.bomb) o.bombDist = Math.hypot(mouseWorld.x - p.x, mouseWorld.z - p.z); } return o; }; }
// ---------- mouse capture for the view from behind ----------
const canvasEl = renderer.domElement, locked = () => document.pointerLockElement === canvasEl;
function lockNow() { if (locked() || !canvasEl.requestPointerLock) return; try { const q = canvasEl.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (e) {} }
addEventListener('mousemove', e => { if (!chaseOn() || uiOpen()) return; const s = 0.0023 * (+settings.camTurn / 100), mx = clamp(e.movementX || 0, -220, 220), my = clamp(e.movementY || 0, -220, 220); cm.yaw -= mx * s; cm.pitch = clamp(cm.pitch + my * s * 0.7, 0.06, 0.8); });
canvasEl.addEventListener('mousedown', () => { if (chaseOn() && !uiOpen()) lockNow(); });
function lockTick() { const want = chaseOn() && !uiOpen(); if (!want && locked()) { cm.ours = inPlay(); document.exitPointerLock(); } else if (want && !locked() && cm.ours) { cm.ours = false; lockNow(); } }
document.addEventListener('pointerlockchange', () => { const on = locked(); if (!on && cm.wasLock && chaseOn() && !uiOpen()) { cm.ours = true; togglePause(); } cm.wasLock = on; });      // Esc frees the mouse, so treat it as pause
// ---------- switching: V, the View button on a pad, or Settings. The wheel zooms ----------
const camTag = document.createElement('div'); camTag.id = 'camTag'; document.body.appendChild(camTag);
function sayCam(txt) { camTag.textContent = txt; camTag.classList.add('on'); clearTimeout(camTag._t); camTag._t = setTimeout(() => camTag.classList.remove('on'), 1700); }
const viewKeys = () => Object.keys(VIEWS).filter(k => !(touchMode && (k === 'chase' || k === 'arena')));
function setView(k) { settings.camera = k; settings.camPick = true; saveSettings(); document.querySelectorAll('#setCamera button').forEach(b => b.classList.toggle('sel', b.dataset.v === k)); sayCam(`${VIEWS[k][0]} ${VIEWS[k][1]}`); if (chaseOn()) lockNow(); }
function nextView() { if (!inPlay() || !soloHere()) return; const L = viewKeys(); setView(L[(L.indexOf(viewNow()) + 1) % L.length]); }
addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !(e.target && e.target.tagName === 'INPUT') && !uiOpen()) nextView(); });
canvasEl.addEventListener('wheel', e => { if (!inPlay() || uiOpen() || e.ctrlKey) return; e.preventDefault(); settings.camZoom = Math.round(clamp(settings.camZoom * Math.exp(Math.sign(e.deltaY) * 0.05), 0.7, 1.35) * 100) / 100; sayCam(`🔎 Zoom ${Math.round(100 / settings.camZoom)}%`); clearTimeout(cm.sv); cm.sv = setTimeout(saveSettings, 500); }, { passive: false });
let padView = false;
onFrame(function (dt, t) { const g = navigator.getGamepads ? navigator.getGamepads()[0] : null, on = !!(g && g.connected && g.buttons[8] && g.buttons[8].pressed); if (on && !padView && !uiOpen()) nextView(); padView = on; hurtTick(dt); labelTick(); });
{ const b = updateCrosshair; updateCrosshair = function (dt) { b(dt); if (chaseOn() && $('xhair').style.display === 'block') $('xhair').style.transform = $('xhair').style.transform.replace(/translate\([^)]*\)/, `translate(${innerWidth / 2}px, ${innerHeight / 2}px)`); }; }
// ---------- where did that come from? a red arc round the middle, pointing at whoever hit you ----------
const hurtArc = document.createElement('div'); hurtArc.id = 'hurtArc'; document.body.appendChild(hurtArc); const hA = { t: 0, x: 0, z: 0 };
function hurtFrom(t, a) { if (!t || !a || t === a || t !== localDog()) return; hA.t = 55; hA.x = a.x; hA.z = a.z; }
function hurtTick(dt) { const me = localDog(); hA.t -= dt; const show = hA.t > 0 && me && me.alive && inPlay(); if (!show) { if (hurtArc.style.opacity !== '0') hurtArc.style.opacity = '0'; return; } const e = camera.matrixWorld.elements, dx = hA.x - me.x, dz = hA.z - me.z, r = dx * e[0] + dz * e[2], l = Math.hypot(e[0], e[2]) || 1, f = (dx * e[2] - dz * e[0]) / l, a = Math.atan2(r / l, f); let cx = innerWidth / 2, cy = innerHeight / 2; if (viewNow() !== 'chase') { const [sx, sy, vis] = project(me.x, 1, me.z); if (vis) { cx = sx; cy = sy; } } hurtArc.style.transform = `translate(${cx}px, ${cy}px) rotate(${a}rad)`; hurtArc.style.opacity = String(Math.min(1, hA.t / 25) * 0.9); }
// name tags on pickups shrink as you walk up to them, or they'd fill the screen from ground level
function labelTick() { const on = chaseOn(); if (!on && !labelTick.was) return; labelTick.was = on; for (const k of pickups) { const s = k._tag === undefined ? (k._tag = k.group.children.find(o => o.isSprite) || null) : k._tag; if (!s) continue; if (!k._ts) k._ts = [s.scale.x, s.scale.y]; const q = on ? clamp(Math.hypot(k.x - camera.position.x, k.z - camera.position.z) / 22, 0.2, 0.8) : 1; s.scale.set(k._ts[0] * q, k._ts[1] * q, 1); } }
// ---------- hearing: from where your dog stands, left and right as you see it ----------
const _ear = { x: 0, z: 0 };
function ear() { const me = localDog(); if (me && me.alive && inPlay()) { _ear.x = me.x; _ear.z = me.z; } else { _ear.x = camLook.x; _ear.z = camLook.z; } return _ear; }
function earAt(x, z) { const o = ear(), e = camera.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1, r = ((x - (viewNow() === 'chase' ? o.x : camLook.x)) * e[0] + (z - (viewNow() === 'chase' ? o.z : camLook.z)) * e[2]) / l, d = Math.hypot(x - o.x, z - o.z); return { pan: clamp(r / 26, -0.8, 0.8), vol: clamp(1.12 - d / 48, 0.3, 1) }; }
// blasts shake you by how near they are, and push the view away from them
function boomShake(x, z, sc) { const o = ear(), dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), k = clamp(1.15 - d / 30, 0.12, 1) * sc; addShake(0.95 * k); const s = 0.55 * k * (+settings.shakeAmt || 0) / 100; cm.kx += dx / (d + 1) * s; cm.kz += dz / (d + 1) * s; }
{ const st = document.createElement('style'); st.textContent = `
  #camTag { position: fixed; left: 50%; top: 74px; transform: translateX(-50%); background: rgba(12,16,24,.82); color: #fff; padding: 7px 16px; border-radius: 99px; font-weight: 800; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 26; } #camTag.on { opacity: 1; }
  #hurtArc { position: fixed; left: 0; top: 0; width: 0; height: 0; opacity: 0; pointer-events: none; z-index: 12; } #hurtArc::before { content: ''; position: absolute; left: -105px; top: -105px; width: 210px; height: 210px; border-radius: 50%; background: conic-gradient(from -26deg, transparent 0, #ff3b30 13deg, #ff3b30 39deg, transparent 52deg); -webkit-mask: radial-gradient(circle, transparent 92px, #000 94px, #000 103px, transparent 105px); mask: radial-gradient(circle, transparent 92px, #000 94px, #000 103px, transparent 105px); }
  body.touch #setCamera button[data-v=chase], body.touch #setCamera button[data-v=arena], body.touch #camTurnBox { display: none; } #setCamera { flex-wrap: wrap; }`; document.head.appendChild(st); }
{ const box = $('setCamera'); if (box) { const d = document.createElement('div'); d.id = 'camTurnBox'; d.innerHTML = '<div class="label">Turning speed (behind my dog)</div><div class="row" id="setTurn"><button data-v="60">Slow</button><button data-v="100">Normal</button><button data-v="150">Fast</button></div>'; box.after(d); const mark = () => d.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === String(settings.camTurn))); mark(); d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.camTurn = b.dataset.v; saveSettings(); mark(); }); } }
Object.assign(window.__dbgX = window.__dbgX || {}, { cm, chaseOn, setView, aimCam, mw: () => [mouseWorld.x, mouseWorld.z], steerCam, clearTo, camStep: n => { while (n-- > 0) updateCamera(1, performance.now()); }, hurt: (i, j) => hurtFrom(players[i], players[j]), shakeNow: () => shake, addShake: a => addShake(a), boom: (x, z, s) => explosionFx(x, z, s) });

// =====================================================================
