// 1) relay keys can be pasted in Settings, kept in this browser
const BUILT_RELAY = { ...TURN_RELAY };
{ const r = load('relay', null); if (r && r.app && r.key) { TURN_RELAY.meteredApp = r.app; TURN_RELAY.apiKey = r.key; } }
(function relaySettings() {
  const grid = document.querySelector('#settings .sxGrid'); if (!grid) return;
  const box = document.createElement('div'); box.className = 'sxItem wide';
  box.innerHTML = `<div class="label">Online relay (helps friends on strict networks join)</div>
    <div class="row"><input class="txt" id="relayApp" placeholder="App name" style="flex:1;min-width:220px"><input class="txt" id="relayKey" placeholder="API key" style="flex:1;min-width:220px"><button id="relaySave">💾 Save</button><button id="relayTest">🔌 Test</button></div>
    <div class="tag" id="relayMsg" style="font-size:0.75rem;opacity:0.8">The game already has one, so leave these empty unless you want to use your own from metered.ca.</div>`;
  grid.insertBefore(box, grid.querySelector('.wide'));
  { const r = load('relay', null), mine = r && r.app && r.key; $('relayApp').value = mine ? r.app : ''; $('relayKey').value = mine ? r.key : ''; } const built = { ...BUILT_RELAY };
  const msg = t => { $('relayMsg').textContent = t; };
  $('relaySave').addEventListener('click', () => {
    const app = $('relayApp').value.trim().replace(/^https?:\/\//, '').replace(/\.metered\.live.*$/, ''), key = $('relayKey').value.trim();
    if (app && !/^[a-z0-9-]{1,63}$/i.test(app)) { msg('That app name doesn’t look right. It’s just the first part, before .metered.live.'); return; }
    if (!!app !== !!key) { msg('It needs both the app name and the key. Leave both empty to use the game’s own relay.'); return; }
    TURN_RELAY.meteredApp = app || built.meteredApp; TURN_RELAY.apiKey = key || built.apiKey; iceCache = null;
    store('relay', app && key ? { app, key } : null);
    msg(app && key ? '✅ Saved. New online games will use the relay.' : '✅ Using the game’s own relay.');
  });
  $('relayTest').addEventListener('click', async () => {
    msg('Testing…'); iceCache = null;
    const list = await getIceServers(); const turn = list.filter(s => String(s.urls).includes('turn'));
    msg(turn.length ? `✅ Relay working — ${turn.length} relay servers found.` : '❌ No relay servers came back. Check the app name and key.');
  });
})();

// 2) weapon damage stats per match
const wStats = {};
{ const baseDamage = damage; damage = function (t, amt, attacker, dx, dz, cause) {
  const before = t.hp, wasAlive = t.alive; baseDamage(t, amt, attacker, dx, dz, cause);
  if (wasAlive && attacker && attacker !== t && t.hp < before) { const w = wStats[cause] || (wStats[cause] = { dmg: 0, hits: 0, kills: 0 }); w.dmg += before - Math.max(0, t.hp); w.hits++; if (!t.alive) w.kills++; }
}; }
const CAUSE_NAME = { bite: '🦷 Bite', bomb: '💣 Bomb', charge: '💨 Charge', slide: '🍞 Loaf Slide', roll: '🌀 Barrel roll', stink: '🦨 Stink bomb', dig: '🕳️ Dig', slam: '💥 Slam', ball: '⚽ Ball', bolt: '⚡ Lightning', strike: '⚡ Lightning', nut: '🌰 Falling nut', mower: '🚜 Mower', car: '🚗 Car', cart: '🛺 Buggy', crane: '🏗️ Crane', potato: '🥔 Hot potato', zone: '⭕ Outside the ring', fire: '🔥 Fire' };
function showWStats() {
  let el = $('wstats');
  if (state !== 'matchEnd') { if (el) el.remove(); return; }
  if (el) return;
  const rows = Object.entries(wStats).sort((a, b) => b[1].dmg - a[1].dmg).slice(0, 8);
  if (!rows.length) return;
  el = document.createElement('div'); el.id = 'wstats';
  const icon = k => own(WEAPONS, k) ? WEAPONS[k].name : CAUSE_NAME[k] || '✨ Special move';
  el.innerHTML = '<h4>Weapon stats this match</h4>' + rows.map(([k, v]) => `<div><span>${own(WEAPONS, k) ? weaponTag(k) + ' ' : ''}${esc(icon(k))}</span><span>${Math.round(v.dmg)} dmg · ${v.kills} KO</span></div>`).join('');
  document.body.appendChild(el);
}
{ const baseStart = startMatch; startMatch = function (...a) { for (const k in wStats) delete wStats[k]; return baseStart.apply(this, a); }; }

// 3) off-screen arrows pointing at dogs you can't see
const eaBox = document.createElement('div'); eaBox.id = 'edgeArrows'; document.body.appendChild(eaBox);
function edgeArrows() {
  const on = state === 'playing' || state === 'countdown';
  const me = localDog();
  for (const p of players) {
    let el = p._ea;
    const want = on && p.alive && p.model && players.indexOf(p) < cfg.players && p !== me;
    if (!want) { if (el) el.style.display = 'none'; continue; }
    camV.set(p.x, 1, p.z).project(camera);
    const sx = (camV.x * 0.5 + 0.5) * innerWidth, sy = (-camV.y * 0.5 + 0.5) * innerHeight, m = 28, top = 70;
    const onScreen = camV.z < 1 && sx > 0 && sx < innerWidth && sy > top - 30 && sy < innerHeight;
    if (onScreen) { if (el) el.style.display = 'none'; continue; }
    if (!el) { el = p._ea = document.createElement('div'); el.className = 'ea'; el.innerHTML = '<b></b>'; eaBox.appendChild(el); }
    const cx = innerWidth / 2, cy = innerHeight / 2; let dx = sx - cx, dy = sy - cy; if (camV.z >= 1) { dx = -dx; dy = -dy; }
    const k = Math.min((cx - m) / Math.abs(dx || 1e-3), (cy - top) / Math.abs(dy || 1e-3));
    const ax = cx + dx * k, ay = cy + dy * k, ang = Math.atan2(dy, dx) + Math.PI / 2;
    el.style.setProperty('--c', ringHex(p)); el.style.display = '';
    el.style.transform = `translate(${ax - 9}px, ${ay - 8}px) rotate(${ang}rad)`;
    const b = el.firstChild, nm = tagName(p); if (b.textContent !== nm) b.textContent = nm; b.style.transform = `rotate(${-ang}rad)`;
  }
}

// 4) damage numbers in the attacker's colour
{ const baseHit = hitFb; hitFb = function (x, z, n, srcId, vicId, blocked, killed) {
  baseHit(x, z, n, srcId, vicId, blocked, killed);
  const d = dmgNums[dmgNums.length - 1], src = players[srcId];
  if (d && src && !blocked && vicId !== (localDog() || {}).id) { d.el.style.color = ringHex(src); }
}; }

// 5) next-ring outline + horn before each shrink
let nextRing = null, lastHornNext = -1;
function zoneTarget(rt) {
  let z = zoneAt(rt), t = rt;
  if (z.last) return null;
  if (!z.shrinking) { for (let i = 0; i < 40 && !zoneAt(t).shrinking && !zoneAt(t).last; i++) t += 60; }
  for (let i = 0; i < 40 && zoneAt(t).shrinking; i++) t += 60;
  return zoneAt(t).r;
}
function ringPreview(t) {
  if (!scene) return;
  if (!nextRing) {
    nextRing = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 128), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    nextRing.rotation.x = -Math.PI / 2; nextRing.position.y = 0.09; nextRing.renderOrder = 5;
  }
  if (!nextRing.parent) scene.add(nextRing);
  const on = MODES[mode] && MODES[mode].zone && state === 'playing';
  const r = on ? zoneTarget(roundTime) : null;
  nextRing.visible = !!(r && r < zoneR - 0.5);
  if (nextRing.visible) { nextRing.scale.set(r, r, 1); nextRing.position.x = zoneCX; nextRing.position.z = zoneCZ; nextRing.material.opacity = 0.35 + Math.sin(t * 0.006) * 0.2; }
  if (on) { const z = zoneAt(roundTime);
    if (!z.shrinking && !z.last && z.next <= 3 && z.next > 0 && z.next !== lastHornNext) { lastHornNext = z.next; wplay('tickH', 1, 1, 0.3); }
    if (z.shrinking && lastHornNext !== 0) { lastHornNext = 0; wplay('zone', 1, 1, 0.5); }
    if (!z.shrinking && z.next > 3) lastHornNext = -1;
  }
}

// 6) kill feed uses the same short names as the tags
killMsg = (function (baseKM) { return function (t, a, cause) {
  const name = q => `<b style="color:${ringHex(q)}">${esc(tagName(q))}</b>`;
  const envIcon = { zone: '🚐', cat: '🐱', mower: '🚜', wave: '🌊', crane: '🏗️', potato: '🥔', nut: '🐿️' };
  if (!t) return baseKM(t, a, cause);
  if (!a) return `${name(t)} ${own(VERBS, cause) ? VERBS[cause] : VERBS.zone} ${envIcon[cause] || '🚐'}`;
  if (a === t) return `${name(t)} blew themselves up 💣`;
  const icon = cause === 'bite' ? '🦷' : ['bomb', 'cluster'].includes(cause) ? '💣' : cause === 'stink' ? '🦨' : cause === 'strike' ? '🐿️' : cause === 'mailman' ? '📮' : own(WEAPONS, cause) ? weaponTag(cause) : '';
  return `${name(a)} ${icon} ${name(t)}`;
}; })(killMsg);

// 8) quick host: one click hosts and copies the invite link
{ const hb = $('hostBtn'); if (hb) hb.textContent = 'Host a game';
  hb && hb.addEventListener('click', () => {
    let n = 0; const iv = setInterval(() => {
      const v = $('linkBox').value; n++;
      if (v && v.includes('#')) { clearInterval(iv); (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => netMsg('✅ Invite link copied — paste it to your friends.'), () => netMsg('Link ready — press 📋 Copy.')); }
      if (n > 60) clearInterval(iv);
    }, 250);
  }); }

// 9) spectate whoever knocked you out first
let specPref = -1;
{ const baseKill = kill; kill = function (t, attacker, ...r) {
  const me = localDog(); baseKill(t, attacker, ...r);
  if (me && t === me && attacker && attacker !== t) specPref = attacker.id;
}; }
renderer.domElement.addEventListener('mousedown', () => { specPref = -1; });
window.addEventListener('keydown', e => { if (e.code === 'Tab') specPref = -1; });
function specFollow() {
  const me = localDog();
  if (!me || me.alive) { specPref = -1; return; }
  if (specPref < 0) return;
  const alive = players.filter(p => p.alive), i = alive.findIndex(p => p.id === specPref);
  if (i < 0) { specPref = -1; return; }
  specIdx = i;
  const sp = $('spectate'); if (sp && !sp.classList.contains('hidden') && !sp.textContent.includes('knocked')) { /* label updated by camera */ }
}

onFrame(function (dt, t) { 
  for (const f of [edgeArrows, () => ringPreview(t), specFollow, showWStats]) { try { f(); } catch (e) { if (!window.__warned) { window.__warned = 1; console.warn(e); } } }
});


// ================= BIG ARENA EVENTS: park sprinklers, snow avalanche, junkyard magnet, rooftop helicopter =================
