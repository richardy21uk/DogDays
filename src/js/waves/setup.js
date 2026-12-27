// =====================================================================
// CAT WAVES 8g. SETTING UP A RUN: what sort of run, who's in it, and what everybody starts with
//     catSet is what the menu says. cw.set is what the run in progress was started with, so changing the menu never changes a saved run.
//     The cats' toughness and the bots' skill used to be one switch. They're two now.
// =====================================================================
const RUN_TYPES = {
  full: ['Full run', 'Every map from where you start, up to the dog show on wave nine.'],
  short: ['Short run', 'Three waves, starting where you choose.'],
  rush: ['Boss rush', 'Hardly any cats in between, just one boss after another. Everybody starts with better weapons.'],
};
const CAT_TOUGH = {
  sleepy: ['Sleepy', 'Cats hit for less than half, move a third slower and shoot far less. Five spare lives.'], easy: ['Puppy', 'Cats hit about 40% softer, move slower and shoot less. Four spare lives.'],
  normal: ['Good Boy', 'How it’s meant to be played. Three spare lives, and one back after every wave.'], hard: ['Alpha', 'Tougher, faster cats, more of them, and two captains at a time. They start by hitting harder and end up hitting twice as hard. A spare life back only every third wave.'],
};
const LIFE_SETS = { std: ['Normal', 'As many as the cats’ difficulty gives you.'], nine: ['Nine lives', 'Nine spare lives. You don’t earn any more.'], none: ['None', 'One wipe-out and it’s over.'] };
const ROUTE_SETS = { vote: ['We vote', 'After each wave the pack picks: an easier map with a spare life, or a harder one with golden weapons.'], order: ['Easiest first', 'The same order every time, with no voting.'], random: ['Surprise', 'Any map, in any order. The dog show is still last.'] };
const PACK_SIZES = [1, 2, 3, 4, 6, 8], TWIST_KEYS = ['none', 'any', ...DAY_TWISTS.map((_, i) => 't' + i)], GUN_KEYS = [...CWW_KEYS, 'any'], TYPE_KEYS = Object.keys(RUN_TYPES), LIFE_KEYS = Object.keys(LIFE_SETS);
const oneOf = (v, L, d) => (L.includes(v) ? v : d);
const cleanSet = o => { o = o && typeof o === 'object' ? o : {}; return { type: oneOf(o.type, TYPE_KEYS, 'full'), diff: oneOf(o.diff, Object.keys(CAT_TOUGH), difficulty), pack: oneOf(+o.pack, PACK_SIZES, oneOf(cfg.players, PACK_SIZES, 4)), gun: oneOf(o.gun, GUN_KEYS, 'blaster'), twist: oneOf(o.twist, TWIST_KEYS, 'none'), lives: oneOf(o.lives, LIFE_KEYS, 'std'), order: oneOf(o.order, Object.keys(ROUTE_SETS), 'vote') }; };
let catSet = cleanSet(load('catset', null)); const saveCatSet = () => store('catset', catSet);
const twistOf = S => (S && /^t\d+$/.test(S.twist) ? DAY_TWISTS[+S.twist.slice(1)] : null);
// ---------- the questions the rest of the mode asks ----------
const cwType = () => (cw.set && !cw.day && !cwOnRoad() ? cw.set.type : 'full'), bossRush = () => cwType() === 'rush';
const cwLast = () => (cw.day ? DAY_AT + DAY_LEN - 1 : cwType() === 'short' ? Math.min(8, (cw.base | 0) + 2) : 8);      // the last wave of this run
const cwNo = w => (cw.day ? w - DAY_AT + 1 : cwType() === 'short' ? w - (cw.base | 0) + 1 : w + 1), cwOf = () => cwNo(cwLast()), cwCounted = () => !!cw.day || cwType() === 'short';
const flyLen = i => (bossRush() ? 540 : FLY[i]), cwBots = () => (cw.day ? 'normal' : difficulty), cwLifeSet = () => (cw.set && !cw.day && !cwOnRoad() ? cw.set.lives : 'std'), cwLives0 = () => ({ nine: 9, none: 0 })[cwLifeSet()] ?? ((cw.set && twistOf(cw.set) && !cw.day && !cwOnRoad() && (twistOf(cw.set)[3] || {}).lives) || cwDiff().lives[0]), cwLifeCap = () => ({ nine: 9, none: 0 })[cwLifeSet()] ?? cwDiff().lives[1];
const cwFair = () => !cw.set || (cw.set.lives !== 'nine' && cw.set.twist === 'none');      // a best score only counts without extra help
// how many dogs a match has. Everybody who's here gets a place, whatever the menu says
const seatFloor = n => { players.forEach((p, i) => { if (p.remotePeer || i === hostSlot || (i < 4 && !isBotSlot[i])) n = Math.max(n, i + 1); }); return n; };
function matchSize() {
  if (practice) return 4; if (cwResume) return players.length; if (cwOnRoad()) return cfg.players; if (mode !== 'waves') return Math.min(8, Math.ceil(seatFloor(cfg.players) / 2) * 2);
  if (performance.now() - (cw.dayGo || -9e9) < 60000 || (cw.day && cw.dayGo === -1)) return seatFloor(Math.max(4, catSet.pack)); const on = performance.now() - (cw.goOn || -9e9) < 60000 ? savedRun() : null; return seatFloor(on ? on.set.pack : cw.retry >= 0 && cw.set ? cw.set.pack : catSet.pack);
}
// called as a run is set up, before anybody has a dog
function cwRules(again, from) {
  if (cw.day || cwOnRoad() || practice) { cw.set = null; cw.base = 0; return; } const retry = cw.retry >= 0;
  if (cwResume) { cw.set = cleanSet(cw.set); cw.df = own(CAT_TOUGH, cwResume.df) ? cwResume.df : cw.set.diff; cw.set.diff = cw.df; cw.set.pack = oneOf(players.length, PACK_SIZES, 8); return; } if (again) { cw.set = cleanSet(again.set); cw.base = clamp(again.base | 0, 0, from); } else if (retry && cw.set) cw.base = clamp(cw.base | 0, 0, from); else { cw.set = { ...catSet }; cw.base = from; if (cw.set.twist === 'any') cw.set.twist = 't' + ri(DAY_TWISTS.length); } cw.df = cw.set.diff;
}
function cwKit(c) {
  const S = cw.set; if (!S) return; const T = twistOf(S), g = S.gun === 'any' ? pick(CWW_KEYS) : S.gun, kit = (T && T[3]) || {}; c.w[0] = g; if (S.type === 'rush' && !c.w[1]) { c.lv = [3, 3]; c.w[1] = pick(CWW_KEYS.slice(1)); } if (c.w[1] === g) c.w[1] = pick(CWW_KEYS.filter(k => k !== g));
  if (T) { for (const q in T[2]) if (T[2][q]) c.perks[q] = Math.max(perk(c, q), T[2][q]); if (c.perks.bag) c.bag = 3 + c.perks.bag; if (kit.max) c.max = kit.max + 25 * perk(c, 'fur'); if (kit.bombs) c.bombs = kit.bombs; } c.hp = c.max;
}
// in a boss rush there's nothing to feed a weapon on, so everybody's gets better as they go
{ const b = cwWave; cwWave = function (w) { if (bossRush() && w > (cw.base | 0) && cw.on && cw.wave === w - 1) players.forEach(p => { const c = dogOf(p); c.lv = c.lv.map((v, i) => (c.w[i] && v < CW_LV ? v + 1 : v)); }); b(w); const T = twistOf(cw.set); if (T && T[2].pal && cw.on) players.forEach(p => { dogOf(p).pup = 2; }); }; }
// friends are told what sort of run they're in
{ const b = buildSnap; buildSnap = function () { const s = b(); if (s && inAir() && cw.set && !cw.day) s.cwO = [TYPE_KEYS.indexOf(cw.set.type), cw.base | 0, LIFE_KEYS.indexOf(cw.set.lives), TWIST_KEYS.indexOf(cw.set.twist)]; return s; }; }
{ const b = applySnap; applySnap = function (s) { if (netRole === 'client' && s && Array.isArray(s.cwA)) { const O = Array.isArray(s.cwO) ? s.cwO.map(v => v | 0) : null; if (O) { cw.set = cleanSet({ ...(cw.set || {}), type: TYPE_KEYS[O[0]], lives: LIFE_KEYS[O[2]], twist: TWIST_KEYS[O[3]] }); cw.base = clamp(O[1], 0, 8); } else cw.set = null; } return b(s); }; }
// only now can a saved run be read: checking one needs everything above
drawRun();
