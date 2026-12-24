
// =====================================================================
// BIG MATCHES ON SCREEN: panels fade when a dog is behind them, and the best pickups by the walls get a gold ring
// =====================================================================
{ let n = 0; const v = new THREE.Vector3(), hides = (el, only) => { if (!el || el.classList.contains('hidden')) return false; const b = el.getBoundingClientRect(); if (!b.width) return false; for (const p of players) { if (!p.alive || !p.model || (only && p !== only)) continue; v.set(p.x, 1.4, p.z).project(camera); if (v.z > 1) continue; const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (x > b.left - 14 && x < b.right + 14 && y > b.top - 22 && y < b.bottom + 16) return true; } return false; };
  onFrame(function () { if (++n % 8) return; const on = state === 'playing' && !killcam && !paused; meBox.classList.toggle('see', on && hides(meBox)); $('cards').classList.toggle('see', on && hides($('cards'), localDog())); }); }
const goldRing = () => cachedGeo('pkgold', () => new THREE.RingGeometry(1.5, 1.68, 40).rotateX(-Math.PI / 2));
onFrame(function (dt, t) { if (state === 'menu') return; for (const pk of pickups) { if (pk._gold === undefined) { pk._gold = null; if (atEdge(pk) && pk.group) { const r = pk._gold = new THREE.Mesh(goldRing(), matCacheGet('pkgold', () => new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.9, depthWrite: false }))); r.position.y = 0.11; pk.group.add(r); } } if (pk._gold) pk._gold.scale.setScalar(1 + Math.sin(t * 0.005) * 0.08); } });
// say once that the view has changed and how to change it back
{ const b = startMatch; startMatch = function (...a) { const r = b.apply(this, a); if (!settings.camPick && !settings.camTold && !touchMode && soloHere() && autoView() === 'follow') { settings.camTold = true; saveSettings(); setTimeout(() => sayCam('🐕 Following your dog. Press V for other views'), 5200); } return r; }; }
{ const st = document.createElement('style'); st.textContent = `#me, #cards { transition: opacity .2s; } #me.see { opacity: .28; } #cards.see { opacity: .4; }`; document.head.appendChild(st); }
