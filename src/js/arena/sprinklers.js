const SPRAY_N = 4400;
let spray = null; const _spA = new THREE.Vector3(), _spB = new THREE.Vector3(), _spC = new THREE.Vector3();
function ensureSpray() {
  if (spray && spray.pts.parent) return spray;
  const pos = new Float32Array(SPRAY_N * 3).fill(-999);
  const mat = new THREE.MeshBasicMaterial({ color: 0xeefaff, transparent: true, opacity: 0.62, depthWrite: false });
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 5), mat, SPRAY_N); pts.frustumCulled = false; pts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SPRAY_N; i++) pts.setMatrixAt(i, z0); scene.add(pts);
  spray = { pts, pos, vel: new Float32Array(SPRAY_N * 3), life: new Float32Array(SPRAY_N), i: 0 };
  return spray;
}
function sprayEmit(x, y, z, vx, vy, vz) { const S = ensureSpray(), i = S.i = (S.i + 1) % SPRAY_N, k = i * 3; S.pos[k] = x; S.pos[k + 1] = y; S.pos[k + 2] = z; S.vel[k] = vx; S.vel[k + 1] = vy; S.vel[k + 2] = vz; S.life[i] = 70; }
function sprayTick(dt) {
  if (!spray) return; const S = spray; let any = false;
  const m4 = _m4, e = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < SPRAY_N; i++) {
    if (S.life[i] <= 0) { if (S.dead && S.dead[i]) continue; S.pts.setMatrixAt(i, e); (S.dead || (S.dead = new Uint8Array(SPRAY_N)))[i] = 1; any = true; continue; }
    any = true; if (S.dead) S.dead[i] = 0; const k = i * 3; S.life[i] -= dt; S.vel[k + 1] -= 0.011 * dt; S.pos[k] += S.vel[k] * dt; S.pos[k + 1] += S.vel[k + 1] * dt; S.pos[k + 2] += S.vel[k + 2] * dt;
    if (S.pos[k + 1] < 0.05) S.life[i] = 0;
    const sp = Math.hypot(S.vel[k], S.vel[k + 1], S.vel[k + 2]) * 13 + 1, fat = 0.7 + (i % 7) * 0.13;           // droplets stretch a little along their flight
    m4.makeScale(1, 1, 1); m4.lookAt(_spA.set(0, 0, 0), _spB.set(S.vel[k], S.vel[k + 1], S.vel[k + 2]), _spC.set(0, 1, 0)); m4.scale(_spB.set(fat, fat, sp)); m4.setPosition(S.pos[k], S.pos[k + 1], S.pos[k + 2]); S.pts.setMatrixAt(i, m4);
  }
  if (any) S.pts.instanceMatrix.needsUpdate = true;
}
let wetRings = [];

// ================= MORE DETAIL INSIDE EVERY ARENA =================
function extraDetail(key) {
  if (!arenaGroup || !theme || !theme.decor) return;
  const lite = settings.quality === 'low' || window.__autoLow, n = Math.round((lite ? 12 : 30) * AS);
  for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
    const x = rand(-HALF + 1.5, HALF - 1.5), z = rand(-HALF + 1.5, HALF - 1.5);
    if (isBlocked(x, z, 0.6) || hzBandAt(key, z)) continue;
    const kinds = theme.decor.filter(d => !['pool', 'puddle', 'puddleIce', 'oil'].includes(d)); if (!kinds.length) break; const o = DECOR[pick(kinds)](); o.position.x = x; o.position.z = z; o.rotation.y = rand(0, 6.28); const sc = rand(0.75, 1.2); o.scale.multiplyScalar(sc); if (!decorFits(o)) continue; arenaGroup.add(o); i++;
  }
  // scuffs and worn patches on the floor so it isn't one flat colour
  const scuffM = new THREE.MeshBasicMaterial({ color: theme.indoor ? 0x000000 : 0x2b1d0e, transparent: true, opacity: theme.indoor ? 0.05 : 0.08, depthWrite: false });
  for (let i = 0; i < (lite ? 8 : 18); i++) { const m = mk(new THREE.CircleGeometry(rand(0.8, 2.4), 18), scuffM, rand(-HALF + 2, HALF - 2), 0.012, rand(-HALF + 2, HALF - 2), arenaGroup, false); m.rotation.x = -Math.PI / 2; m.scale.set(1, rand(0.4, 1), 1); }
}
{ const bBA = buildArena; buildArena = function (key, layout) {
  const r = bBA(key, layout);
  try { dressWalls(key); } catch (e) { console.warn('walls', e); }
  try { extraDetail(key); } catch (e) { console.warn('detail', e); }
  return r;
}; }
{ const bFO2 = fillOuter; fillOuter = function (key) { try { for (let k = 0; k < 6; k++) { declutterPaths(); if (!untangle(key)) break; } } catch (e) { console.warn('paths', e); } return bFO2(key); }; }   // off the paths and out of the houses, until both are happy
onFrame(function (dt, t) { try { sprinklerLook(t, dt); } catch (e) {} });


// ================= KITCHEN AND VET CLINIC, REBUILT FROM REFERENCE PICTURES =================
