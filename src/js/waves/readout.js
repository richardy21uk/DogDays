// =====================================================================
// CAT WAVES 8d. READING THE FIGHT: health bars on the bigger cats, crowns, points that pop up, and one message at a time
// =====================================================================
// ---------- words that pop up in the world ----------
const cwPops = [], cwPopBox = mkEl('div', ''); cwPopBox.id = 'cwPops'; cwHud.prepend(cwPopBox);
function cwPop(x, z, text, cls = '') { let q = cwPops.find(p => p.t <= 0) || (cwPops.length < 12 ? null : cwPops.reduce((a, b) => (a.t < b.t ? a : b))); if (!q) { q = { el: mkEl('span', ''), t: 0 }; cwPopBox.appendChild(q.el); cwPops.push(q); } Object.assign(q, { x, z, t: cls === 'big' ? 90 : 56, n: 0 }); q.el.textContent = text; q.el.className = 'on ' + cls; }
{ const b = CWE.die; CWE.die = function (x, z, t, v) { b(x, z, t, v); const F = FOES[FOE_KEYS[t]]; if (F && F.hp >= 120) cwPop(x, z, '+' + F.pts * cwMult()); }; }
{ const b = CWE.saved; CWE.saved = function (id, by) { b(id, by); const p = players[id]; if (p) cwPop(p.x, p.z - 2, 'Rescued!', 'close'); }; }

// ---------- bars and crowns ----------
{
  let B = null, crowns = []; const tag = []; const white = () => CWM.pic('bar', c => { c.fillStyle = '#fff'; c.fillRect(-64, -64, 128, 128); });
  const gold = () => matCacheGet('cwcrown', () => { const m = new THREE.MeshStandardMaterial({ color: 0xffc935, roughness: 0.28, metalness: 0.75, emissive: 0x7a4a00, emissiveIntensity: 0.55 }); m.userData.fold = null; return m; });
  const crownGeo = () => { const L = [new THREE.CylinderGeometry(0.62, 0.54, 0.4, 20, 1, true)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, c = new THREE.ConeGeometry(0.2, 0.5, 6); c.translate(Math.cos(a) * 0.58, 0.42, Math.sin(a) * 0.58); L.push(c); const s = new THREE.SphereGeometry(0.1, 8, 6); s.translate(Math.cos(a) * 0.58, 0.72, Math.sin(a) * 0.58); L.push(s); } const g = mergeGeometries(L.map(q => (q.index ? q.toNonIndexed() : q))); L.forEach(q => q.dispose()); return g; };
  const shut = () => { if (!B) return; for (const k of ['back', 'red', 'gold', 'ring']) B[k].free(); for (const m of crowns) { m.parent && m.parent.remove(m); m.geometry.dispose(); } crowns = []; tag.forEach(e => { e.style.opacity = 0; }); B = null; };
  const open = CWR.open, close = CWR.close, draw = CWR.draw;
  CWR.close = function () { shut(); close(); };
  CWR.open = function (w) { shut(); open(w); const r = CWR.root; if (!r) return; const mk = (c, o) => { const b = new CWM.Bills(r, white(), 48, o); b.m.material.color.setHex(c); return b; }; B = { back: mk(0x14091f, 28), red: mk(0xff5a5f, 29), gold: mk(0xffd54f, 29), ring: new CWM.Bills(r, CWM.ringTex(), 6, 5, false, 1) }; B.ring.m.material.color.setHex(0xffd54f); };
  const big = f => f.cap || f.s || FOES[f.k].hp >= 170;
  CWR.draw = function (dt, t) {
    draw(dt, t); if (!B || !CWR.root) return; for (const k in B) B[k].begin(); let n = 0;
    for (const f of foes) {
      if (!f.max || f.dead || (f.en && (f.en.t < 0 || wayHid(f.en) || !wayHit(f)))) continue; const y = f.en ? wayY(f.en, f.z) : 0;
      if (f.cap) { let m = crowns[n]; if (!m) { m = crowns[n] = new THREE.Mesh(crownGeo(), gold()); m.castShadow = true; m.scale.setScalar(1.45); CWR.root.add(m); } m.visible = true; m.position.set(f.x, 6.0 + y + Math.sin(t * 0.004 + f.id) * 0.14, f.z); m.rotation.set(0.12, t * 0.0016, 0); B.ring.put(f.x, 0.2, f.z, 0, CAP_R * 2 * (0.97 + Math.sin(t * 0.005) * 0.03)); let e = tag[n]; if (!e) { e = tag[n] = mkEl('span', 'cap'); cwPopBox.appendChild(e); } const nm = capName(f); if (e.textContent !== nm) e.textContent = nm; const [sx, sy, ok] = project(f.x, 8.7 + y, f.z); e.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`; e.style.opacity = ok && Math.abs(f.x) < CWF.x + 3 ? 1 : 0; n++; }
      if (!big(f) || (f.hp >= f.max && !f.cap)) continue; const w = f.cap ? 3.6 : clamp(f.r * 1.5, 2, 3.4), u = clamp(f.hp / f.max, 0, 1), Y = (f.cap ? 7.9 : f.s ? 9 : f.r * 1.7 + 1.5) + y; B.back.put(f.x, Y, f.z, 0, w + 0.22, 0.52); if (u > 0.01) B[f.cap ? 'gold' : 'red'].put(f.x - w * (1 - u) / 2, Y, f.z + 0.02, 0, w * u, 0.3);
    }
    for (let i = n; i < tag.length; i++) { tag[i].style.opacity = 0; if (crowns[i]) crowns[i].visible = false; } for (const k in B) B[k].end();
  };
}

// ---------- one thing at a time ----------
//   A pack attack has the middle of the screen to itself: cards and banners wait for it, and banners wait while one is being put together. Two in a row take turns
let twQ = []; const chainUp = () => !!(cw.ch && cw.ch.s) && !(cw.finT > 0);
{ const b = cwTwist; cwTwist = function (a, c) { if (cwFuseT > 0 || cwTwT > 95 || chainUp()) { twQ.push([a, c]); if (twQ.length > 2) twQ.shift(); return; } b(a, c); }; }
$('cwBoss').querySelector('div').insertBefore(mkEl('em', ''), $('cwBoss').querySelector('i')); let chip = 1, chipK = '', comboS = { n: 0, t: 0, m: 1 }, heart = 0;
onFrame(function (dt) {
  if (!inAir()) { twQ = []; if (cwPops.some(q => q.t > 0)) cwPops.forEach(q => { q.t = 0; q.el.className = ''; }); return; } const calm = document.body.classList.contains('calm');
  const fuse = cwFuseT > 0, wait = chainUp(); if (cwHud._w !== wait) { cwHud._w = wait; cwHud.classList.toggle('chainOn', wait); } if (wait && !fuse && cwTwT > 0) cwTwT += dt; if (cwHud._f !== fuse) { cwHud._f = fuse; cwHud.classList.toggle('fuseOn', fuse); } if (fuse) { if (cwCardT > 0) cwCardT += dt; if (cwTwT > 0) cwTwT += dt; } else if (twQ.length && cwTwT <= 95 && !wait) { const [a, c] = twQ.shift(); cwTwT = 0; cwTwist(a, c); }
  if (cwToastT > 0 && (cwHud._t = (cwHud._t | 0) + 1) % 5 === 0) { let y = $('cwTop').getBoundingClientRect().bottom; for (const e of [$('cwTw').classList.contains('on') && $('cwTw'), !$('cwChain').classList.contains('hidden') && $('cwChain'), $('cwLesson').firstChild && $('cwLesson'), !$('cwBoss').classList.contains('hidden') && $('cwBoss')]) if (e) { const r = e.getBoundingClientRect(); if (r.height && r.top < innerHeight * 0.45) y = Math.max(y, r.bottom); } const s = Math.round(y + 10) + 'px'; if ($('cwToast').style.top !== s) $('cwToast').style.top = s; }
  for (const q of cwPops) { if (q.t <= 0) continue; q.t -= dt; q.n += dt; if (q.t <= 0) { q.el.className = ''; continue; } const [x, y, ok] = project(q.x, 2.6 + q.n * 0.035, q.z), hw = Math.min(innerWidth / 2, q.el.offsetWidth / 2 + 6); q.el.style.transform = `translate(${Math.round(clamp(x, hw, innerWidth - hw))}px, ${Math.round(Math.max(y, 90))}px) translate(-50%, -100%) scale(${calm ? 1 : q.n < 7 ? (1.5 - q.n * 0.0714).toFixed(3) : 1})`; q.el.style.opacity = ok ? Math.min(1, q.t / 16).toFixed(2) : 0; }
  // the boss's bar leaves a pale trail behind each hit
  const b = cwBoss && !cwBoss.gone ? cwBoss : null; if (b) { const u = clamp(b.hp / b.max, 0, 1), e = $('cwBoss').querySelector('em'); if (chipK !== b.k || chip < u) { chipK = b.k; chip = u; } chip += (u - chip) * Math.min(1, 0.035 * dt); const w = (chip * 100).toFixed(1) + '%'; if (e.style.width !== w) e.style.width = w; $('cwBoss').classList.toggle('tired', b.tired > 0); } else chipK = '';
  // how long until your run of cats is lost, and a kick when the score multiplier goes up
  { const n = Math.floor(cw.combo), m = cwMult(), e = $('cwCombo'); if (n > comboS.n) comboS.t = 170; comboS.n = n; comboS.t = b ? Math.max(comboS.t - dt, 90) : Math.max(0, comboS.t - dt); const s = (comboS.t / 170).toFixed(2); if (e._t !== s) { e._t = s; e.style.setProperty('--t', s); } if (m > comboS.m && n >= 20) { if (!calm && e.animate) e.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); cwSnd('cc_ping', 0, 0.6, 0.6 + m * 0.06); } comboS.m = m; }
  // nearly out: the edges go red and you can hear your heart
  const me = localDog(), c = me && dogOf(me); if (c && cwUp(c) && !paused && !cwBusy() && c.hp / c.max < 0.3 && c.hp > 0) { hurtV = Math.max(hurtV, 0.17 + Math.abs(Math.sin(performance.now() * 0.004)) * 0.13); if ((heart -= dt) <= 0) { heart = 64; cwSnd('fi_heart', me.x, 0.35); } } else heart = 10;
});

// ---------- the controller shakes ----------
{ const b = hurtDog; hurtDog = function (c, n) { const was = c.inv; b(c, n); if (was <= 0 && c.inv > 0 && localHuman(c.p)) rumble(c.p, 0.6, 0.6, 170); }; }
{ const b = powerShot; powerShot = function (c, a) { b(c, a); if (localHuman(c.p)) rumble(c.p, 0.3, 0.5, 140); }; }
for (const [k, s, w, ms] of [['fuse', 0.6, 0.6, 320], ['capDown', 0.4, 0.4, 180], ['phase', 0.6, 0.4, 260], ['bossDown', 0.9, 0.7, 520]]) { const b = CWE[k]; CWE[k] = function (...a) { const r = b(...a); for (const p of players) if (localHuman(p)) rumble(p, s, w, ms); return r; }; }

{ const st = document.createElement('style'); st.textContent = `
  #cwPops { position: absolute; inset: 0; overflow: hidden; } #cwPops span { position: absolute; left: 0; top: 0; opacity: 0; white-space: nowrap; font-weight: 900; font-style: italic; font-size: 1.05rem; color: #ffe9a8; -webkit-text-stroke: 4px rgba(16,8,34,.85); paint-order: stroke fill; }
  #cwPops .close { color: #9ff0ff; font-size: 1.15rem; } #cwPops .warn { color: #ff9a9a; } #cwPops .big { color: #ffd54f; font-size: 1.55rem; -webkit-text-stroke-width: 5px; } #cwPops .cap { font-style: normal; font-size: .86rem; color: #ffd54f; }
  #cwHud #cwToast { bottom: auto; top: 66px; } #cwCard, #cwTw { transition: opacity .2s; } #cwHud.fuseOn #cwCard, #cwHud.fuseOn #cwTw, #cwHud.chainOn #cwTw, #cwHud.fuseOn #cwPops, #cwHud.fuseOn #cwToast { opacity: 0; }
  #cwCombo::after { content: ''; display: block; height: 4px; border-radius: 4px; margin: 4px 0 0 auto; width: calc(var(--t, 0) * 92px); background: #ffe08a; box-shadow: 0 1px 4px #0008; } #cwCombo:empty::after { display: none; } #cwCombo { transform-origin: 100% 0; }
  #cwBoss em { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: rgba(255,255,255,.82); } #cwBoss > div i { position: relative; z-index: 1; } #cwBoss u { position: absolute; inset: 0; z-index: 2; } #cwBoss.tired > div { border-color: var(--gold); box-shadow: 0 0 16px #ffd54f; } #cwBoss.tired i { background: linear-gradient(90deg, #ff8a3c, #ffe27a); }
  @media (max-width: 760px), (max-height: 520px) { #cwPops span { font-size: .85rem; } #cwPops .big { font-size: 1.1rem; } #cwPops .cap { font-size: .7rem; } #cwCombo::after { width: calc(var(--t, 0) * 60px); } }
  @media (max-width: 760px) and (orientation: portrait) { #cwHud #cwTop { left: 126px; right: 84px; width: auto; transform: none; } body.touch #cwHud #cwBoss { left: 126px; right: 84px; width: auto; transform: none; top: 64px; } #cwHud #cwBoss span { font-size: .8rem; } }
  @media (max-height: 520px) { body.touch #cwHud #cwBoss:not(.hidden) ~ #cwChain { top: 84px; } }
`; document.head.appendChild(st); }
