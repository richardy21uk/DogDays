
// =====================================================================
// SILLY RULES: one twist for the whole match, picked in Match settings. The host picks, friends get it in the snapshot.
// =====================================================================
const RULES = {
  none: { icon: '🐾', name: 'Normal', tip: 'No twist.' },
  bites: { icon: '🦷', name: 'Bites only', tip: 'No weapons, no bombs. Teeth and special moves.' },
  giant: { icon: '🦣', name: 'Giant dogs', tip: 'Everybody is huge, tougher and easy to hit.' },
  tiny: { icon: '🐁', name: 'Tiny dogs', tip: 'Small, quick and hard to hit.' },
  moon: { icon: '🌙', name: 'Moon gravity', tip: 'Knocks send dogs flying and bombs float.' },
  ice: { icon: '🧊', name: 'Slippery floor', tip: 'The whole arena is ice.' },
  quick: { icon: '⭐', name: 'Special frenzy', tip: 'Special moves come back three times as fast.' },
  same: { icon: '👯', name: 'Same special', tip: 'Every dog gets the same special move, a new one each round.' },
};
const RULE_KEYS = Object.keys(RULES); let rule = 'none', sameSp = 0;
function spIdx(p) { return rule === 'same' && state !== 'menu' ? sameSp : bIdx(p); }      // whose special this dog has right now
const dogSize = p => Math.min(1.9, (rule === 'giant' ? 1.5 : rule === 'tiny' ? 0.62 : 1) * (p.pw.big > 0 ? (rule === 'giant' ? 1.25 : 1.5) : 1));
const pushKeep = p => (rule === 'moon' ? 0.915 : p.onIce ? 0.95 : p.wet ? 0.9 : 0.82);      // how much of a knock is left after each step
{ const b = speedMul0; speedMul0 = p => b(p) * (rule === 'tiny' ? 1.14 : rule === 'giant' ? 0.94 : rule === 'bites' ? 1.08 : 1); }
{ const b = damage; damage = function (t, amt, by, dx, dz, why) { return b(t, amt * (rule === 'giant' ? 0.75 : rule === 'bites' && why === 'bite' ? 1.7 : 1), by, dx, dz, why); }; }
{ const b = spawnPickup; spawnPickup = function (type) { if (rule !== 'bites' || type || !cfg.pickups) return b(type); return b(!cfg.powerups || dice() < 0.45 ? 'treat' : pick(Object.keys(POWERUPS))); }; }
function ruleGate(inp) { if (rule !== 'bites') return; inp.shoot = inp.bomb = inp.reload = false; inp.throwDist = undefined; }
function setRule(k, sp) { const was = rule; rule = own(RULES, k) ? k : 'none'; sameSp = clamp(sp | 0, 0, SPECIALS.length - 1); gThrow = rule === 'moon' ? 0.0075 : 0.018; if (was === 'ice' && rule !== 'ice') for (const p of players) p.onIce = false; if (was !== rule) lastCardSig = ''; }
{ const b = startRound; startRound = function (...a) { const want = practice || onRoad() ? 'none' : cfg.rule; setRule(want === 'random' ? pick(RULE_KEYS.slice(1)) : want, Math.floor(dice() * SPECIALS.length)); const r = b.apply(this, a); if (rule !== 'none') { const R = RULES[rule]; showCenter('3', `${R.name}. ${rule === 'same' ? `Everybody has ${SPECIALS[sameSp].name}` : R.tip}`, 0); } return r; }; }
{ const b = goMenu; goMenu = function (...a) { setRule('none', 0); return b.apply(this, a); }; }
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s) s.ru = [RULE_KEYS.indexOf(rule), sameSp]; return s; }; }
{ const b = applySnap; applySnap = function (s) { if (netRole === 'client' && s && Array.isArray(s.ru)) setRule(RULE_KEYS[s.ru[0] | 0], s.ru[1]); return b(s); }; }
{ const b = update; update = function (dt, t) { if (rule === 'ice') for (const p of players) p.onIce = p.alive; b(dt, t); if (rule === 'ice') for (const p of players) p.onIce = p.alive; }; }
onFrame(() => { if (rule === 'ice' && netRole === 'client') for (const p of players) p.onIce = p.alive; });
const ruleName = () => (rule === 'none' ? '' : `${RULES[rule].icon} ${RULES[rule].name}${rule === 'same' ? ': ' + SPECIALS[sameSp].name : ''}`);

// ---------- in Match settings ----------
{ const box = mkEl('div', 'sGroup ruleBox', '<h3>Silly rules</h3>'), row = mkEl('div', 'ruleRow'), tip = mkEl('p', 'sHint'); box.append(tip, row); document.querySelector('#matchSet .sCols').before(box);
  for (const k of [...RULE_KEYS, 'random']) { const b = mkEl('button', '', k === 'random' ? '🎲 Surprise me' : `${RULES[k].icon} ${RULES[k].name}`); b.dataset.rule = k; row.appendChild(b); }
  const mark = () => { const v = cfg.rule === 'random' || own(RULES, cfg.rule) ? cfg.rule : 'none'; row.querySelectorAll('button').forEach(b => { const on = b.dataset.rule === v; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); tip.textContent = v === 'random' ? 'A different twist every round.' : RULES[v].tip; };
  row.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || netRole === 'client') return; cfg.rule = b.dataset.rule; store('cfg', cfg); renderMatchSettings(); }); { const b = renderMatchSettings; renderMatchSettings = function () { b(); mark(); }; } mark(); }
{ const st = document.createElement('style'); st.textContent = `.ruleRow { display: flex; flex-wrap: wrap; gap: 7px; margin: 0 4px 10px; } .ruleRow button { padding: 9px 13px; font-size: .86rem; }`; document.head.appendChild(st); }
