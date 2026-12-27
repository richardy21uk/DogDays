// =====================================================================
// 61b. BOSS MUSIC in Cat Waves. A halfway boss gets the map's own tune turned nasty: minor key, faster, bigger drums.
//      An end boss gets one of three themes of its own, answered by the map's instrument. Mr. Whiskers has his own.
//      The band follows the fight: it holds back while the boss arrives, builds with every phase, drops out while the boss is worn out,
//      pushes on when it's nearly beaten, and stops dead for the fanfare
// =====================================================================
MODE_SCALE.harm = [0, 2, 3, 5, 7, 8, 11];
// levels: 0 his last life, 1 arriving or worn out, 2 fighting, 3 the end is near
Object.assign(KITS, {
  brawl: [{ timp: '9..6....9..6....' }, { kE: '9.......8.......', timp: '7.......5.......', hc: '5.4.5.4.5.4.5.4.', tomL: '............5.6.' }, { kE: '9..68..69..68..6', sA: '....9.......9...', clap: '....5.......5...', hc: '6464646464646464', tomL: '..............55' }, { kE: '9.689.689.689.68', sE: '....9.......9.56', clap: '....7.......7...', ho: '..6...6...6...6.', hc: '6464646464646464', tamb: '5.6.5.6.5.6.5.6.' }],
  stomp: [{ timp: '9.......7.......' }, { kA: '9.......9.......', tomL: '6..4..6.6..4..6.' }, { kA: '9.....6.9.......', sA: '....9.......9..5', tomL: '7..5..7.7..5..7.', anvil: '....4.......4...' }, { kE: '9..6..7.9..6..7.', sE: '....9..4....9.66', tomL: '7..6..7.7..6..77', tomH: '..5..5....5..5..', anvil: '..4...4...4...4.', crash: '5...............' }],
  chase: [{ timp: '9..6..6.9..6..6.' }, { kE: '9.......9.......', rim: '6..6..6.6..6..6.', shk: '5454545454545454' }, { kE: '9...9...9...9...', sE: '....8.......8...', rim: '7..7..7.7..7..7.', hc: '6364636463646364' }, { kE: '9...9...9...9.77', sE: '....9.......9.56', clap: '....7.......7...', rim: '7..7..7.7..7..7.', ho: '..6...6...6...6.', hc: '6464646464646464' }],
  epic: [{ timp: '9..7............', kA: '6..5............' }, { timp: '9...6...8...6.6.', kA: '8.......8.......', sA: '3.333.333.333.33' }, { kE: '9..6..8.9..6..8.', sA: '5.449.445.449.45', timp: '9.......8.......', crash: '4...............', tamb: '..4...4...4...4.' }, { kE: '9.689.689.689.68', sE: '4.449.444.449.77', timp: '9...7...9...7.77', crash: '6.......4.......', tamb: '5.5.5.5.5.5.5.5.', tomL: '..............77' }],
});
const BOSS_TUNES = {
  gallop: { bpm: 150, scale: 'harm', kit: 'brawl', A: [0, 0, 5, 4, 0, 3, 4, 0], B: [3, 0, 5, 4, 3, 0, 4, 4], bass: ['ebass', '0.000.000.000.5a', 0.56],
    a: ['7 . 7 7 . 7 9 . 7 . 6 . 4 . . .', '4 . 4 4 . 4 6 . 7 - - . 9 . 8 .', '9 . 9 9 . 9 11 . 9 . 7 . 5 . . .', '8 - - . 6 . 4 . 6 - - . . . 4 6', '7 . 7 7 . 7 9 . 11 . 9 . 7 . . .', '10 . 10 10 . 10 12 . 10 . 9 . 7 . . .', '11 . 10 . 8 . 6 . 8 . 6 . 4 . 3 .', '7 - - - . 7 . 7 7 - - - . . . .'],
    b: ['10 - - - 7 - - . 5 - - . 7 . 9 .', '11 - - - 9 - - . 7 - - - . . . .', '12 - - - 9 - - . 7 - - . 9 . 11 .', '13 - - - 11 - - - 8 - - - . . . .', '12 . 12 . 10 . 12 . 14 - - . 12 . 10 .', '11 . 11 . 9 . 11 . 14 - - - . . . .', '13 . 11 . 8 . 11 . 13 . 11 . 8 . 6 .', '8 - - . 11 - - . 13 - - - 15 - . .'] },
  stomp: { bpm: 132, scale: 'gypsy', kit: 'stomp', A: [0, 0, 0, 4, 0, 0, 5, 4], B: [5, 4, 0, 0, 3, 4, 0, 4], bass: ['tuba', '0..0..0.0..5..a.', 0.72],
    a: ['0 . . 0 2 . 0 . 4 - - . 3 . 2 .', '0 . . 0 2 . 4 . 7 - - . . . 6 .', '7 . . 7 9 . 7 . 4 . 5 . 4 . 3 .', '4 - - . 6 . 8 . 6 - - . . . . .', '0 . . 0 2 . 0 . 4 - - . 3 . 2 .', '7 . . 7 9 . 11 . 9 - - . 7 . . .', '9 . . 9 7 . 5 . 7 . 9 . 12 . 9 .', '11 - - . 8 - - . 6 - 4 - . . . .'],
    b: ['12 - - - - - 11 . 9 - - - . . . .', '11 - - - - - 10 . 8 - - - . . . .', '11 . 9 . 7 . 9 . 11 - - . 9 . 7 .', '4 . 7 . 9 . 7 . 4 - - - . . . .', '10 - - . 12 - - . 14 - - - . . . .', '13 - - . 11 - - . 8 - - - . . . .', '14 . 14 . 11 . 9 . 7 . 9 . 11 . . .', '13 - - - 11 - - - 8 . 6 . 4 . . .'] },
  chase: { bpm: 158, scale: 'minor', kit: 'chase', A: [0, 6, 5, 4, 0, 6, 5, 4], B: [3, 6, 0, 0, 3, 6, 4, 4], bass: ['sbass', '0..0..0.0..0..5a', 0.6],
    a: ['7 . . 9 . . 7 . 4 . . 7 . . 9 .', '6 . . 8 . . 10 . 8 . . 6 . . 8 .', '5 . . 7 . . 9 . 7 . . 5 . . 7 .', '4 . . 6 . . 8 . 6 - - . 4 . 6 .', '11 . . 9 . . 11 . 14 . . 11 . . 9 .', '10 . . 8 . . 10 . 13 . . 10 . . 8 .', '9 . . 7 . . 9 . 12 . . 9 . . 7 .', '8 . 8 . 6 . 8 . 11 - - - . . . .'],
    b: ['10 - - . 9 . 10 . 12 - - . 10 . . .', '10 - - . 8 . 10 . 13 - - . 10 . . .', '11 - - . 9 . 11 . 14 - - - . . . .', '9 . 7 . 4 . 7 . 9 . 11 . 9 . 7 .', '12 . . 10 . . 12 . 14 . . 12 . . 10 .', '13 . . 10 . . 13 . 15 . . 13 . . 10 .', '11 - - - 8 - - - 13 - - - . . . .', '15 . 13 . 11 . 13 . 15 - - - . . . .'] },
};
const WHISKERS_TUNE = { vol: 0.84, bpm: 152, swing: 0, root: 50, scale: 'harm', kit: 'epic', A: [0, 5, 3, 4, 0, 5, 4, 0], B: [5, 3, 0, 4, 5, 3, 4, 4], bass: ['ebass', '0.000.000.000.5a', 0.56],
  a: ['0 . 4 . 7 - - . 9 . 7 . 6 . 7 .', '5 . 7 . 9 - - . 12 . 11 . 9 . 7 .', '10 - - . 9 . 7 . 10 . 12 . 10 . 9 .', '11 - - - 8 - - . 6 - - . . . 4 6', '7 . 7 . 11 - - . 14 . 13 . 11 . 9 .', '12 . 12 . 9 - - . 12 . 14 . 12 . 9 .', '13 . 11 . 8 . 6 . 8 . 11 . 13 . 15 .', '14 - - - . 14 . 14 14 - - - . . . .'],
  b: ['12 - - - 9 - - - 14 - - - 12 - - .', '10 - - - 12 - - - 14 - - - . . . .', '11 - - - 9 - - - 7 - - . 9 . 11 .', '13 - - - 11 - - - 8 - - - . . . .', '16 - - - 14 - - - 12 - - - 9 - - .', '17 - - - 14 - - - 12 - - - . . . .', '15 . 13 . 11 . 13 . 15 . 13 . 11 . 8 .', '11 - - - 13 - - - 15 - - - - - . .'],
  lead: ['trumpet', 12, 0.44], lead2: ['strings', 12, 0.5], comp: ['mute', '5.7.5.7.5.7.57.7', 'strum', 0.24, 62], comp2: ['brass', '8.....7...8.....', 'stab', 0.28, 62], pad: ['choir', 0.26, 62], arp: ['harp', [0, 1, 2, 3, 2, 1], 2, 0.2, 74], ost: ['spic', 0.32], pick: 'celesta' };
const BOSS_FOR = { park: 'gallop', yard: 'stomp', beach: 'chase', snow: 'stomp', night: 'stomp', vet: 'chase', kitchen: 'gallop', rooftop: 'chase', show: 'gallop' };
{ const add = (key, S) => { S.boss = 1; S._a = S.a.map(parseBar); S._b = S.b.map(parseBar); SONGS[key] = S; TRACKS.add(key); };
  const guitar = v => ['mute', '5.7.5.7.5.7.57.7', 'strum', v, 62], low = (L, root) => [L[0], root + L[1] > 72 ? L[1] - 12 : L[1], L[2]];
  for (const map in BOSS_FOR) {
    const M = SONGS[map], T = BOSS_TUNES[BOSS_FOR[map]], odd = [...M.A, ...M.B].some(c => c === 2 || c === 6);
    add('mid:' + map, { ...M, bpm: clamp(Math.round(M.bpm * 1.2), 136, 158), swing: Math.min(M.swing, 0.08), scale: M.scale === 'gypsy' ? 'gypsy' : odd ? 'minor' : 'harm', ext: 0, kit: map === 'night' || map === 'rooftop' ? 'chase' : 'brawl', bass: [M.bass[0], '0.0.0.050.0.0.5a', M.bass[2]], comp2: ['brass', '......8.......7.', 'stab', 0.26, 62], pad: ['strings', 0.2, 63], ost: ['spic', 0.3] });
    add('boss:' + map, { ...T, swing: 0, root: M.root, lead: ['trumpet', M.root < 56 ? 12 : 0, 0.46], lead2: low(M.lead, M.root), comp: guitar(0.24), comp2: ['brass', BOSS_FOR[map] === 'stomp' ? '8..8........8...' : '8.....7.......7.', 'stab', 0.28, 62], pad: [BOSS_FOR[map] === 'stomp' ? 'choir' : 'strings', 0.22, 62], arp: M.arp, ost: ['spic', 0.3], pick: M.pick });
  }
  add('whiskers', WHISKERS_TUNE); }
const mapOfBoss = k => { const w = WAVES.find(x => x.end === k); return w ? w.map : ''; };
const bossSong = q => (q.k === 'whiskers' ? 'whiskers' : q.end && mapOfBoss(q.k) ? 'boss:' + mapOfBoss(q.k) : 'mid:' + themeKey);
// ---------- following the fight ----------
const bm = { q: null, in: 0, ph: 0, gone: false, near: false, last: false, arena: -1 };
{ const b = musicMood; musicMood = function () {
  b(); if (!inAir()) { mus.push = 1; mus.rest = 0; mus.keep = null; bm.q = null; bm.near = bm.last = false; return; } const t = audioCtx.currentTime, q = cwBoss, home = themeKey, last = cw.finT >= 1000; mus.push = 1;
  if (bm.arena !== arenaId) { bm.arena = arenaId; bm.q = null; bm.near = bm.last = false; mus.rest = 0; } const end = WAVES[cw.m].end, tune = end === 'whiskers' ? 'whiskers' : 'boss:' + home, friends = tune === 'whiskers' && cw.phase === 'end' ? ['boss:' + (q && !q.gone && q.k !== 'whiskers' ? mapOfBoss(q.k) : cw.fin ? mapOfBoss(cw.fin.back[cw.fin.st > 1 ? 1 : 0]) : '')] : [];
  // learn what's coming while the wave is still going, one song at a time
  mus.keep = [home, cw.phase === 'fly1' || cw.phase === 'mid' || cw.phase === 'intro' ? 'mid:' + home : '', tune, ...friends]; if (!BAND.want.size && !mus.pending && (mus.key === home || mus.song && mus.song.boss)) { const k = mus.keep.find(x => x && SONGS[x] && !SONGS[x].ready); if (k) prepSong(k); }
  if (cw.phase === 'near' && !bm.near) { bm.near = true; sting('last'); } if (cw.phase !== 'near') bm.near = false;      // a rise that lands as the boss does
  if (q && q !== bm.q && !q.gone) { bm.q = q; bm.in = t; bm.ph = q.ph | 0; bm.gone = false; mus.rest = 0; setMusic(bossSong(q)); }
  if (q && q === bm.q && q.gone && !bm.gone) { bm.gone = true; bm.over = t; mus.pending = null; mus.rest = t + 1.7; }
  if (q && !q.gone) {
    const n = BOSSES[q.k] ? BOSSES[q.k].phases.length : 2, ph = q.ph | 0, hp = q.max ? q.hp / q.max : 1, late = ph >= n - 1 || hp < 0.3; if (ph > bm.ph) { bm.ph = ph; sting('ring'); }
    mus.want = last ? 0 : t - bm.in < 1.6 || q.tired > 0 ? 1 : late ? 3 : 2; if (last && !bm.last) mus.step = 0; bm.last = last; if (!last && hp < 0.15 && !(q.tired > 0)) mus.push = 1.05; mus.heat = 1;
  } else if (cw.phase === 'end' && !(bm.gone && t < bm.over + 1.7)) mus.want = 1;      // he's slipped off, or there's an old friend on the way
  else if (mus.song && mus.song.boss && !q && cw.phase !== 'end' || q && q.gone && t > bm.over + 1.5 && !(cw.phase === 'end' && tune === 'whiskers' && q.k !== 'whiskers')) setMusic(home);
}; }
