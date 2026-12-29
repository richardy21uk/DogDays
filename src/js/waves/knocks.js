// =====================================================================
// CAT WAVES 10. KNOCKS: what a hit does to a dog. One hit and it flinches away from it; several at once, or something heavy, and it stumbles.
//     Going down is a proper fall, being rescued is a proper get-up, and going out sends the dog up to the clouds.
//     Also: bosses, captains and the big ones shove away anybody who gets too close, and going down costs you some of your kit.
// =====================================================================
const STUMBLE = 46, KNOCK_GAP = 170, STUM_CD = 210;
// how many things are on top of this dog right now, counting whatever just hit it
function pileOn(p) { let n = 0; for (const b of eshots) if (Math.hypot(b.x - p.x, b.z - p.z) < 1.5 + b.r) n++; for (const f of foes) if (!f.en && !(f.st > 0) && !HARMLESS.has(f.k) && Math.hypot(f.x - p.x, f.z - p.z) < f.r + 1) n++; for (const d of danger) if (d.t >= d.warn && d.t < d.warn + d.on && inZone(d, p.x, p.z)) n++; return n; }
// (hx, hz): the way the hit was going. heavy: enough to stagger it by itself
function knock(c, hx, hz, heavy) {
  const l = Math.hypot(hx, hz) || 1, t = cw.time; hx = l > 0.001 ? hx / l : 0; hz = l > 0.001 ? hz / l : 1; c.kh = t - (c.kt ?? -999) < KNOCK_GAP && t >= c.kt ? (c.kh | 0) + 1 : 1; c.kt = t;
  const big = !(c.shield > 0) && !(c.giant > 0) && (heavy || ((c.kh > 1 || pileOn(c.p) > 1) && t - (c.ks ?? -999) > STUM_CD)); if (big) { c.kh = 0; c.ks = t; c.stum = STUMBLE; c.inv = Math.max(c.inv, 100); } if (!(c.giant > 0)) { const v = heavy ? 0.6 : big ? 0.36 : 0.15; c.kx = hx * v; c.kz = hz * v; } c.hitX = hx; c.hitZ = hz;
  const a = [c.p.id, r2(hx), r2(hz), big ? 1 : 0]; if (airHost()) tell('ouch', ...a); else CWE.ouch(...a);
}
{ const b = runDog; runDog = function (c, o, dt) {
  if (c.stum > 0) { c.stum -= dt; o = { ...o, mx: o.mx * 0.28, mz: o.mz * 0.28, fire: false, roll: false }; } b(c, o, dt); pushDog(c, dt); }; }
function pushDog(c, dt) { if (!c.kx && !c.kz) return; const p = c.p, q = Math.pow(0.87, dt); p.x = clamp(p.x + c.kx * dt, -CWF.x, CWF.x); p.z = clamp(p.z + c.kz * dt, CWF.top + 3, CWF.bot); c.kx *= q; c.kz *= q; if (Math.abs(c.kx) + Math.abs(c.kz) < 0.004) c.kx = c.kz = 0; }
const starsOver = (p, n, s = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + cw.time * 0.1; VX.put(VX.STAR, p.x + Math.cos(a) * 0.9, 3.4, p.z + Math.sin(a) * 0.6, { vx: Math.cos(a) * 0.03, vz: Math.sin(a) * 0.03, vy: 0.02, s: 0.55 * s, e: 0.2, life: 26, c: 0xffe27a, glow: 0.5, vr: 0.1, floor: false }); } };
const dustOff = (x, z, n, v, s) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; VX.put(VX.PUFF, x + Math.cos(a) * 0.6, 0.35, z + Math.sin(a) * 0.6, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.015, drag: 0.05, s: s * 0.5, e: s * 1.6, life: 30, in: 2, c: CWDUST(), a: 0.55, vr: 0.02 }); } };
const CWDUST = () => ({ park: 0xb7a67e, yard: 0xb7a67e, beach: 0xe2c98c, snow: 0xffffff, night: 0x9a8f80 }[themeKey] || 0xcbbba4);

// ---------- losing some of your kit when you go down ----------
// both weapons drop a level, a golden one goes back to ordinary, timed power-ups stop, and one puppy runs home. Upgrades picked between waves are yours to keep
function loseKit(c) {
  for (const i of [0, 1]) { if (!c.w[i]) continue; c.xp[i] = 0; const L = c.loan; if (L && L.i === i && L.w === c.w[i] && c.lv[i] >= CW_GOLD) { L.lv = Math.max(1, Math.min(CW_LV, L.lv) - 1); continue; } c.lv[i] = c.lv[i] >= CW_GOLD ? CW_LV : Math.max(1, c.lv[i] - 1); }      // borrowed gold stays, but the weapon underneath it still drops
  for (const k of CW_TIMED) c[k] = 0; c.pup = Math.max(0, c.pup - 1); c.pow = Math.floor(c.pow / 2);
}

// ---------- too close ----------
// a boss that's crowded winds up and throws everybody off. You can always see it coming, and it never does it while it's getting its breath back
const NO_SHOO = new Set(['enter', 'shoo', 'turn', 'beams', 'broadside', 'hop', 'ram', 'call', 'last']), shooR = b => Math.min(9.8, Math.max(...bossSpots(b).map(([x, z, r]) => Math.hypot(x, z) + r)) + 3.6);
function stepNear(dt) {
  const D = cwLive(), b = cwBoss; if (b && !b.gone) {
    b.shCd = (b.shCd ?? 120) - dt; const close = D.some(c => bossDist(c.p.x, c.p.z) < 3.4); b.nr = clamp((b.nr || 0) + (close ? dt : -dt * 0.5), 0, 40);
    if (b.nr > 24 && b.shCd <= 0 && !(b.inv > 0) && !(b.st > 0) && !(b.tired > 0) && !b.free && !NO_SHOO.has(b.mv) && !lastLife() && !(cw.fin && cw.fin.st === 6)) { b.nr = 0; b.shCd = 330 * cwDiff().rate; b.mv = 'shoo'; b.mt = 0; b.n = 0; b.si = -1; b.hold = b.free = 0; b.arm = 0; b.hx = b.x; tell('bmove', MOVE_KEYS.indexOf('shoo')); catZone('nova', b.x, b.z, 0, shooR(b), 58, 7, 0, -1); }
  }
  for (const f of foes) {
    if (!(f.cap || f.s) || f.en || f.dead || f.st > 0) continue; f.shCd = (f.shCd ?? 60) - dt; const close = D.some(c => Math.hypot(c.p.x - f.x, c.p.z - f.z) < f.r + 2.8); f.nr = clamp((f.nr || 0) + (close ? dt : -dt * 0.5), 0, 40);
    if (f.nr > 18 && f.shCd <= 0) { f.nr = 0; f.shCd = 260 * cwDiff().rate; if (f.cc !== undefined) f.cc = Math.max(f.cc, 90); catZone('nova', f.x, f.z, 0, f.r + 3.4, 50, 6, 0, f.id); }
  }
}
{ const b = stepWave; stepWave = function (dt) { b(dt); stepNear(dt); }; }
const novaOf = id => danger.find(d => d.k === 'nova' && d.owner === id);
// how far off the ground a captain is while it does it
const novaHop = f => { if (!(f.cap || f.s)) return 0; const d = novaOf(f.id); if (!d) return 0; const u = d.t / d.warn; return u < 0.55 ? 0 : u < 1 ? Math.sin((u - 0.55) / 0.45 * Math.PI) * 3.4 : 0; };

// ---------- what you see ----------
Object.assign(CWE, {
  ouch(id, x, z, big) {
    const p = players[id]; if (!p) return; const c = dogOf(p); if (netRole === 'client' && id === mySlot && c.kn && c.kn.t < 1 && c.kn.own) return; c.kn = { x, z, t: 0, big: !!big }; if (!cwMine(p)) { p.hurtT = 18; p.flash = 1; }
    if (big) { starsOver(p, 5); dustOff(p.x, p.z, 6, 0.09, 0.9); cwSnd('thud', p.x, 0.5, 1.2); }
  },
  down(id, lv, x, z, person) {
    const p = players[id]; if (!p) return; const c = dogOf(p), me = p === localDog(), g = CWW[c.w[c.cur]]; c.kn = null; c.stum = 0; c.fall = { t: 0, x: x || 0, z: x || z ? z : 1, land: 0 }; if (cwMine(p)) { c.kx = c.fall.x * 0.5; c.kz = c.fall.z * 0.5; }
    furFX(p.x, p.z, 0xfff0dc, 1.4); sfx.yelp(p.id); VX.put(VX.STAR, p.x, 1.8, p.z, { s: 2, e: 5, life: 9, c: 0xffffff, glow: 0.8, floor: false }); VX.put(VX.RING, p.x, 1.7, p.z, { s: 1, e: 7, life: 16, c: 0xffffff, a: 0.7, glow: 0.3, floor: false }); flingGun(c);
    if (person) cw.slowT = Math.max(cw.slowT || 0, players.length > 1 && !me ? 40 : 84); if (me) { addShake(0.8); cwSnd('boom', p.x, 0.5, 0.7); if (!p.isBot && cwAlone()) CWC.focus = { x: p.x, z: p.z, t: 118, k: 0.6, dog: c }; cine(110); setTimeout(() => { if (inAir() && c.down > 0) cwToast(`You’re down! ${g ? g.name + (lv >= CW_LV ? ' lost a step' : ' is back to level ' + Math.max(1, lv)) : 'Hold on'}`); }, 1100); } else { addShake(0.12); killFeed(`🛟 <b>${esc(dogLabel(p))}</b> needs rescuing`); }
  },
  out(id) { const p = players[id]; if (!p) return; killFeed(`💤 <b>${esc(dogLabel(p))}</b> is out until the boss is beaten`); const c = dogOf(p); c.ghost = { t: 0, x: p.x, z: p.z }; dropGun(c); if (p === localDog()) { cwSnd('cc_ping', p.x, 0.5, 0.6); cine(90); } },
});
// the bars top and bottom, and the colour draining away
const cineEl = mkEl('div', '', '<i></i><i></i>'); cineEl.id = 'cwCine'; cineEl.setAttribute('aria-hidden', 'true'); cwHud.prepend(cineEl); let cineT = 0;
function cine(n) { if (document.body.classList.contains('calm')) return; cineT = n; cineEl.className = 'on'; }
onFrame(function (dt) { if (cineT <= 0) return; cineT = inAir() ? cineT - dt : 0; if (cineT <= 0) cineEl.className = ''; });
{ const st = document.createElement('style'); st.textContent = `
  #cwCine { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .5s; background: radial-gradient(ellipse at center, rgba(8,6,24,0) 38%, rgba(8,6,24,.62) 100%); } #cwCine.on { opacity: 1; transition: opacity .12s; } body:not(.touch) #cwCine.on { backdrop-filter: saturate(.45); }
  #cwCine i { position: absolute; left: 0; right: 0; height: 9%; background: #07051a; transition: transform .35s cubic-bezier(.2,.8,.3,1); } #cwCine i:first-child { top: 0; transform: translateY(-101%); } #cwCine i:last-child { bottom: 0; transform: translateY(101%); } #cwCine.on i { transform: none; }
`; document.head.appendChild(st); }

// the gun leaves its paws, tumbles off and lies there until the dog's up again
function flingGun(c) { dropGun(c); const m = c.p.model, h = m && m.parts.holder, w = h && h.children[0]; if (!w) return; w.updateWorldMatrix(true, false); const g = w.clone(true); scene.add(g); w.matrixWorld.decompose(g.position, g.quaternion, g.scale); c.gunOff = { g, vx: c.fall.x * 0.09 + (dice() < 0.5 ? -1 : 1) * 0.11, vz: c.fall.z * 0.06 + 0.05, vy: 0.3, n: 0, r: rand(0.14, 0.24) }; }
function dropGun(c) { if (c.gunOff) { scene.remove(c.gunOff.g); c.gunOff = null; } }
function stepGun(c, dt) { const G = c.gunOff; if (!G) return; const g = G.g; if (G.n > 2) return; g.position.x = clamp(g.position.x + G.vx * dt, -CWF.x - 1, CWF.x + 1); g.position.z += G.vz * dt; g.position.y += G.vy * dt; G.vy -= 0.017 * dt; g.rotation.x += G.r * dt; g.rotation.y += G.r * 0.6 * dt; if (g.position.y < 0.3) { g.position.y = 0.3; G.n++; G.vy = Math.abs(G.vy) * 0.42; G.vx *= 0.55; G.vz *= 0.55; G.r *= 0.5; dustOff(g.position.x, g.position.z, 4, 0.05, 0.5); cwSnd('thud', g.position.x, 0.25, 1.7); if (G.n > 2) g.rotation.set(0, g.rotation.y, 1.4); } }

const _kq = new THREE.Quaternion(), _kv = new THREE.Vector3(), _ku = new THREE.Vector3(), AIRB = 36, SETTLE = 62;
// tip the whole dog over, a radians towards (x, z), about a point h up its body, with that point at height y
function tipDog(G, x, z, a, h, y) { _kv.set(z, 0, -x); if (_kv.lengthSq() < 1e-6) _kv.set(1, 0, 0); _kq.setFromAxisAngle(_kv.normalize(), a); G.quaternion.premultiply(_kq); _ku.set(0, h, 0).applyQuaternion(_kq); G.position.x -= _ku.x; G.position.z -= _ku.z; G.position.y += y - _ku.y; }
const limb = (a, x, z = 0) => { if (!a) return; a.rotation.set(x, 0, z); if (a.userData.elbow) a.userData.elbow.rotation.x = -0.25; };
// the coloured ring stays flat on the ground, whatever the dog's doing
function flatRing(m, p, on) { const R = m.ring, G = m.group; if (!R) return; if (!m.rq) { m.rq = R.quaternion.clone(); m.rp = R.position.clone(); } if (!on) { if (m.rt) { R.quaternion.copy(m.rq); R.position.copy(m.rp); m.rt = 0; } return; } m.rt = 1; _kq.copy(G.quaternion).invert(); R.quaternion.copy(_kq).multiply(m.rq); R.position.set(p.x - G.position.x, (m.gy || 0) + m.rp.y * G.scale.y + 0.05 - G.position.y, p.z - G.position.z).applyQuaternion(_kq).divide(G.scale); }
// called straight after the ordinary running pose, so it always starts from a clean one
function knockPose(c, dt, t) { const m = c.p.model; m.gy = c.down > 0 ? 0 : m.group.position.y; poseKnock(c, dt, t); flatRing(m, c.p, !!(c.down > 0 || c.kn || c.rise)); if (c.ghost) m.ring.visible = false; }
function poseKnock(c, dt, t) {
  const p = c.p, m = p.model, G = m.group, P = m.parts, sc = G.scale.y, K = c.kn;
  if (c.down > 0 || c.ghost) {
    const F = c.fall || (c.fall = { t: 999, x: 0, z: 1, land: 2 }), H = 1.55 * sc, low = 0.62 * sc; F.t += dt; P.holder.visible = false; stepGun(c, dt); if (m.ptr) m.ptr.visible = false; let a, y, arm = -2.6, arm2 = -2.4, leg = 0.5, head = 0.25; if (CWC.focus && CWC.focus.dog === c) { CWC.focus.x = p.x; CWC.focus.z = p.z; }
    G.rotation.x = 0; G.position.y = 0;
    if (F.t < AIRB) {      // off its feet: right over backwards, legs and all
      const u = F.t / AIRB; a = (Math.PI * 2.5) * (1 - (1 - u) ** 1.6); y = H + (low - H) * u + Math.sin(u * Math.PI) * 3.6 * sc; const w = Math.sin(F.t * 0.7); arm = -1.8 + w; arm2 = -1.8 - w; leg = 0.6 + w * 0.7;
    } else {
      if (F.land < 1) { F.land = 1; if (p === localDog()) addShake(0.55); dustOff(p.x, p.z, 11, 0.16, 1.5); ringFX(p.x, p.z, 0xffffff, 4, 14); cwSnd('thud', p.x, 0.9, 0.8); furFX(p.x, p.z, 0xfff0dc, 0.6); }
      const v = clamp((F.t - AIRB) / (SETTLE - AIRB), 0, 1); a = Math.PI * 2.5 + Math.sin(v * Math.PI) * 0.32; y = low + Math.sin(v * Math.PI) * 0.9 * sc * (v < 1 ? 1 : 0); if (v >= 1 && F.land < 2) { F.land = 2; dustOff(p.x, p.z, 6, 0.07, 0.9); cwSnd('thud', p.x, 0.45, 1.1); }
      // one paw up, reaching for help. It shakes. It drops
      const r = F.t - SETTLE, up = r < 14 ? 0 : r < 34 ? bease((r - 14) / 20) : r < 84 ? 1 : r < 92 ? 1 - ((r - 84) / 8) ** 2 : 0; arm = lerp(-2.7, -1.35, up) + (up > 0.6 ? Math.sin(F.t * 0.9) * 0.07 : 0); head = 0.15 - up * 0.55; leg = 0.42 + (r > 100 && r % 150 < 16 ? Math.sin(r * 1.1) * 0.25 : 0); if (r > 92 && F.land < 3) { F.land = 3; dustOff(p.x + F.x, p.z + F.z, 3, 0.04, 0.5); cwSnd('thud', p.x, 0.25, 1.5); }
      if (r > 20) { F.s = (F.s || 0) + dt; if (F.s > 34 && VX.n < 560 && !c.ghost) { F.s = 0; for (const q of [0, 2.1, 4.2]) VX.put(VX.STAR, p.x + F.x * 1.6 * sc + Math.cos(q + F.t * 0.05) * 0.8, 1.7, p.z + F.z * 1.6 * sc + Math.sin(q + F.t * 0.05) * 0.6, { vy: 0.008, s: 0.45, e: 0.3, life: 34, c: 0xffe27a, glow: 0.4, vr: 0.08, floor: false }); } }
    }
    if (c.ghost) {      // up it goes, in a shaft of light
      const Q = c.ghost; Q.t += dt; const u = Math.min(1, Q.t / 170), e = bease(clamp(Q.t / 60, 0, 1)); a = lerp(Math.PI * 2.5, Math.PI * 2, e); y = lerp(low, H, e) + Math.pow(u, 1.7) * 13; arm = lerp(-2.7, -0.5, e); arm2 = arm; leg = 0.15 * Math.sin(Q.t * 0.06); head = -0.25 * e; const k = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1; G.scale.multiplyScalar(Math.max(0.01, k)); y *= 1; if (VX.n < 760) { const al = Math.min(1, Q.t / 25) * k; VX.now(VX.BLOB, p.x, 5, p.z, 3.4, 0xfff3c4, 0.34 * al, { m: 2, dx: 0, dy: 1, dz: 0, st: 9, glow: 0.35 }); VX.now(VX.BLOB, p.x, 0.12, p.z, 5, 0xfff3c4, 0.5 * al, { m: 1, glow: 0.3 }); VX.now(VX.RING, p.x, y + 1.75 * sc * e + 0.2, p.z, 1.5 * k, 0xffe98a, al * e, { m: 1, glow: 0.6 }); if (dice() < 0.3 * dt) VX.put(VX.SPARK, p.x + rand(-1.5, 1.5), rand(0.3, 6), p.z + rand(-0.8, 0.8), { vy: 0.05, s: 0.5, e: 0.1, life: 34, c: 0xfff0b0, glow: 0.8, floor: false }); }
      if (Q.t < 172) G.rotation.y += Q.t * 0.035;
    }
    tipDog(G, F.x, F.z, a, H, y); limb(P.arms[0], arm, -0.25); limb(P.arms[1], arm2, 0.35); if (P.legs) P.legs.forEach((l, i) => { l.rotation.x = -leg * (i ? 0.8 : 1.15); }); P.head.rotation.x += head; return;
  }
  if (c.fall) { c.rise = { t: 0, x: c.fall.x, z: c.fall.z }; c.fall = null; c.kx = c.kz = 0; dropGun(c); P.holder.visible = true; dustOff(p.x, p.z, 7, 0.1, 1); ringFX(p.x, p.z, 0x7dff8a, 5, 18); }
  if (!P.holder.visible) P.holder.visible = true; if (c.rise) { const R = c.rise; R.t += dt; const u = R.t / 26; if (u >= 1) c.rise = null; else { const H = 1.55 * sc; tipDog(G, R.x, R.z, Math.PI * (2.5 - 0.5 * bease(u)), H, lerp(0.62 * sc, H, bease(u)) + Math.sin(u * Math.PI) * 2.1); if (P.legs) P.legs.forEach((l, i) => { l.rotation.x = Math.sin(u * 12 + i * 3) * 0.5 * (1 - u); }); } return; }
  if (!K) return; K.t += dt; const H = 0.3;
  if (!K.big) { if (K.t > 20) { c.kn = null; return; } const u = K.t / 20, k = u < 0.22 ? bease(u / 0.22) : 1 - bease((u - 0.22) / 0.78); G.scale.multiplyScalar(1 - 0.06 * k); tipDog(G, K.x, K.z, 0.58 * k, H, H + Math.sin(u * Math.PI) * 0.22); P.head.rotation.x -= 0.3 * k; return; }
  // a stumble: thrown back, windmilling, nearly over, a couple of drunken steps, then it finds its feet
  if (K.t > STUMBLE + 8) { c.kn = null; return; } const u = K.t / (STUMBLE + 8), d = 1 - u, s = K.t; tipDog(G, K.x, K.z, 0.95 * Math.cos(s * 0.19) * d * Math.min(1, s / 5), H, H + Math.abs(Math.sin(s * 0.27)) * 0.5 * d); tipDog(G, -K.z, K.x, 0.42 * Math.sin(s * 0.23) * d, H, H); G.rotation.y += Math.sin(s * 0.2) * 0.5 * d;
  if (P.legs) P.legs.forEach((l, i) => { l.rotation.x = Math.sin(s * 0.55 + i * 3.14) * 0.95 * d; }); if (P.arms[0]) limb(P.arms[0], -1.9 + Math.sin(s * 0.5) * 1.2 * d, -0.7 * d); P.head.rotation.x += Math.sin(s * 0.38) * 0.4 * d; if ((K.f = (K.f || 0) + dt) > 11) { K.f = 0; dustOff(p.x, p.z, 3, 0.05, 0.6); if (K.t < 26) starsOver(p, 2, 0.8); }
}
