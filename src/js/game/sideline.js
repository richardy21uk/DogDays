
// =====================================================================
// FROM THE SIDELINES: when you're knocked out you can lob a squeaky toy into the ring. It bonks whoever it lands on.
// It never takes health off anybody, so nobody loses a round to it, but a bonk at the wrong moment is a nuisance.
// =====================================================================
const TOY = { wait: 420, fly: 62, reach: 2.5, kinds: ['squeaky', 'bone', 'tennis'] }, toys = []; let toyCd = 0, toySeq = 0, toyHeld = false, toyMark = null;
const outOfIt = p => !!p && !p.alive && state === 'playing' && !!MODES[mode].rounds && !practice;
function toyFx(x, z, seat, k, live) {      // the same flight on everybody's screen
  const mesh = buildProjectile(TOY.kinds[k] || 'squeaky'), out = HALF + 4, side = Math.abs(x) * 0.8 > Math.abs(z), x0 = side ? Math.sign(x || 1) * out : x * 0.7, z0 = side ? z * 0.7 : Math.sign(z || 1) * out; mesh.scale.multiplyScalar(1.9); scene.add(mesh);
  const ring = new THREE.Mesh(cachedGeo('toyring', () => new THREE.RingGeometry(TOY.reach - 0.18, TOY.reach, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.75, depthWrite: false })); ring.position.set(x, 0.09, z); scene.add(ring); toys.push({ mesh, ring, x0, z0, x, z, t: 0, seat, live }); soundAt(x0, z0, () => sfx.whoosh());
}
function toyLand(o) {
  soundAt(o.x, o.z, () => sfx.squeak()); puff(o.x, o.z, 7); shockRing(o.x, o.z, 0xffe08a, TOY.reach, 14); if (!o.live) return; const by = players[o.seat];
  for (const p of players) { if (!p.alive || p === by || p.invuln > 0 || (isTeam() && by && p.team === by.team)) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d > TOY.reach + p.r * 0.5) continue; const L = d || 1; p.kx += dx / L * 0.45; p.kz += dz / L * 0.45; p.stunT = Math.max(p.stunT || 0, 24); p.hurtT = 12; p.bonkT = roundTime; }
}
function throwToy(p, x, z) {      // host only: check it's allowed, then tell everybody
  if (!outOfIt(p) || (p.toyAt !== undefined && p.toyRn === roundNum && roundTime - p.toyAt < TOY.wait - 40)) return; p.toyAt = roundTime; p.toyRn = roundNum; const m = HALF - 1.5; x = clamp(Number.isFinite(+x) ? +x : 0, -m, m); z = clamp(Number.isFinite(+z) ? +z : 0, -m, m); const k = Math.floor(dice() * TOY.kinds.length); toyFx(x, z, p.id, k, true); if (netRole === 'host') netEvents.push(['ty', r1(x), r1(z), p.id, k]);
}
{ const b = clientEvent; clientEvent = function (e) { if (Array.isArray(e) && e[0] === 'ty') { const f = i => (Number.isFinite(+e[i]) ? +e[i] : 0); if (toys.length < 12) toyFx(clamp(f(1), -HALF, HALF), clamp(f(2), -HALF, HALF), f(3) & 7, f(4) | 0, false); return; } return b(e); }; }
{ const b = syncRemotePlayers; syncRemotePlayers = function (...a) { const r = b.apply(this, a); if (groom && netRole === 'host') for (const pr of groom.peers()) { const v = pr.presence && pr.presence.ty, p = !pr.isMe && players.find(q => q.remotePeer === pr.peer); if (!p || !Array.isArray(v) || v[0] === p.toySeen) continue; if (p.toySeen !== undefined || v[0] === 1) throwToy(p, v[1], v[2]); p.toySeen = v[0]; } return r; }; }
{ const b = clearTransient; clearTransient = function () { for (const o of toys) { scene.remove(o.mesh); scene.remove(o.ring); o.ring.material.dispose(); } toys.length = 0; toyCd = 0; b(); }; }

const toyHint = mkEl('div', 'hidden'); toyHint.id = 'toyHint'; $('hud').appendChild(toyHint);
onFrame(function (dt) {
  if (!paused || netRole === 'client') for (let i = toys.length - 1; i >= 0; i--) { const o = toys[i], was = o.t; o.t += dt * timeScale; const u = Math.min(1, o.t / TOY.fly); if (u < 1) { o.mesh.position.set(lerp(o.x0, o.x, u), 5 * (1 - u) + 0.4 + Math.sin(u * Math.PI) * 9, lerp(o.z0, o.z, u)); o.mesh.rotation.x += 0.13 * dt; o.mesh.rotation.z += 0.08 * dt; o.ring.scale.setScalar(1.7 - 0.7 * u); } else { if (was < TOY.fly) toyLand(o); const v = (o.t - TOY.fly) / 70; o.mesh.position.set(o.x, 0.4 + Math.abs(Math.sin(v * 9)) * 1.6 * Math.max(0, 1 - v * 1.6), o.z); o.ring.visible = false; if (v > 0.7) o.mesh.scale.multiplyScalar(0.86); if (v >= 1) { scene.remove(o.mesh); scene.remove(o.ring); o.ring.material.dispose(); toys.splice(i, 1); } } }
  const me = localDog(), can = outOfIt(me) && !killcam; toyCd = Math.max(0, toyCd - dt); toyHint.classList.toggle('hidden', !can); if (!can) { toyHeld = true; if (toyMark) toyMark.visible = false; return; }
  const gp = padFor(me) || (netRole === 'client' && navigator.getGamepads ? navigator.getGamepads()[0] : null), K = KEYMAP[0], press = !chatOpen() && !paused && (keys[K.bomb] || touch.bomb || !!(gp && gp.connected && gp.buttons[6] && gp.buttons[6].pressed)), byMouse = mouseSeen && !touchMode && !(gp && gp.connected && gp.buttons[6] && gp.buttons[6].pressed), alive = players.filter(p => p.alive), who = alive[specIdx % Math.max(1, alive.length)], m = HALF - 1.5;
  const x = clamp(byMouse ? mouseWorld.x : who ? who.x + (who.vx || 0) * 40 : 0, -m, m), z = clamp(byMouse ? mouseWorld.z : who ? who.z + (who.vz || 0) * 40 : 0, -m, m);
  if (!toyMark) { toyMark = new THREE.Mesh(cachedGeo('toyring', () => new THREE.RingGeometry(TOY.reach - 0.18, TOY.reach, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })); } if (toyMark.parent !== scene) scene.add(toyMark); toyMark.visible = toyCd <= 0; toyMark.position.set(x, 0.1, z);
  const txt = toyCd > 0 ? `Next toy in ${Math.ceil(toyCd / 60)}s` : `${kbd(touchMode ? '💣' : gp && gp.connected ? PAD_STYLES[padStyle(gp)].bomb : nice(K.bomb))}Throw a toy`; if (toyHint._t !== txt) { toyHint._t = txt; toyHint.innerHTML = txt; }
  if (press && !toyHeld && toyCd <= 0) { toyCd = TOY.wait; if (netRole === 'client') { if (groom) groom.presence({ ty: [++toySeq, r1(x), r1(z)] }); } else throwToy(me, x, z); } toyHeld = press;
});
{ const st = document.createElement('style'); st.textContent = `#toyHint { position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%); background: rgba(24,20,56,.88); padding: 7px 14px; border-radius: 10px; font-size: .9rem; font-weight: 700; white-space: nowrap; }`; document.head.appendChild(st); }
Object.assign(window.__dbgX = window.__dbgX || {}, { toys: () => toys, throwToy: (i, x, z) => throwToy(players[i], x, z), vote, voteFor: i => voteFor(i), voteCount: () => voteCount(), road, onRoad: () => onRoad(), roadStart: () => roadStart(), cfgNow: () => ({ ...cfg, mode, difficulty }), endMatch: () => endMatch(), ko: (i, a = 1) => kill(players[i], players[a], 'blaster', 1, 0), wave: n => { waveState.wave = n; } });
