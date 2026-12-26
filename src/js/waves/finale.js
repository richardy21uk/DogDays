// =====================================================================
// CAT WAVES 8c. THE LAST FIGHT: Mr. Whiskers keeps slipping away and sending in somebody you've already beaten.
//     When he's down to his last life, only a pack attack from everybody still standing will finish it.
// =====================================================================
//   st 0 Whiskers, 1 an old friend, 2 Whiskers again, 3 another old friend, 4 Whiskers, angry, 5 his last life, 6 the big finish, 7 done
const inFinale = () => cw.wave === 8 && cw.m === 8 && !cwOnRoad(), lastLife = () => !!cw.fin && cw.fin.st === 5;
function finStart() { const old = (cw.route || []).slice(0, 8).filter(m => m < 8).map(m => WAVES[m].end), half = Math.ceil(old.length / 2), one = pick(old.slice(0, half)) || 'catnip', two = pick(old.slice(half)) || 'yeti'; const b = cwBoss; b.max = b.hp = b.max * 0.74; cw.fin = { st: 0, back: [one, two], hp: 0, max: b.max, wait: 0, tries: 0, t: 0 }; }
function finSwap() { const F = cw.fin, b = cwBoss; F.hp = b.hp; F.ph = b.ph; F.st++; F.wait = 96; tell('slip', r1(b.x), r1(b.z), F.st === 1 ? 0 : 1); cwBoss = null; }
function finNext() {
  const F = cw.fin; if (F.st === 1 || F.st === 3) { bossEnter(F.back[F.st >> 1], true); const b = cwBoss; b.max = b.hp = b.max * 0.3; b.ret = 1; } else { bossEnter('whiskers', true); const b = cwBoss; b.max = F.max; b.hp = F.hp; b.ph = F.ph; b.inv = 60; }
}
function finLast() { const F = cw.fin, b = cwBoss; F.st = 5; F.t = 0; F.tries = 0; b.hp = 1; b.mv = 'last'; b.mt = 0; b.n = 0; b.free = 0; b.hold = 0; b.arm = 0; b.inv = 0; cw.ch = null; cw.chCd = 0; for (const f of foes.slice()) killFoe(f, null); tell('wipeShots', 0, 0, 99); players.map(dogOf).forEach(c => { if (c.out || c.down > 0) getUp(c, c.max); c.hp = Math.max(c.hp, c.max * 0.75); }); tell('lastLife', r1(b.x), r1(b.z)); }
MOVES.last = [1e9, (b, s, dt) => { b.hx = Math.sin(b.t * 0.01) * 4; if (every(b, 95 * cwDiff().rate, dt)) catFire('ring', b.x, b.z, b.n++ * 0.2, 12, 0.11, 'fish'); }];
// how many have to be in it. If it doesn't come off, he gets easier to finish, so nobody's ever stuck here
const finNeed = () => { const n = Math.max(1, cwLive().length), t = cw.fin ? cw.fin.tries : 0; return t === 0 ? n : t === 1 ? Math.max(1, Math.ceil(n * 0.6)) : 1; };
function stepFin(dt) {
  const F = cw.fin; if (!F) return; F.t += dt; if (F.wait > 0) { F.wait -= dt; if (F.wait <= 0) finNext(); }
  if (F.st === 5) {
    if (!cwBoss) { F.st = 7; return; } for (const c of cwLive()) { if (!joined(c, false)) c.pow = 100; if (!joined(c, true)) c.sp = 0; } const n = cw.ch ? new Set(chainOf(cw.ch.s).map(q => q[0])).size : 0; cw.finT = 1000 + finNeed() * 10 + n;
    if (F.t > 3000 && !cw.ch && !(cw.chCd > 0)) { F.tries = 2; const c = cwLive()[0]; if (c) joinChain(c, CWW_KEYS.indexOf(c.w[c.cur])); }
  } else { cw.finT = 0; if (F.st === 6 && F.t > 130 && cwBoss) { F.st = 7; bossFall(); } }
}
{ const b = hitBoss; hitBoss = function (d, c) { const F = cw.fin; if (!F || !cwBoss || F.st === 5 || F.st === 6) return F ? undefined : b(d, c); const was = cwBoss.ph; b(d, c); if (cw.fin && cwBoss && !cwBoss.gone && cwBoss.k === 'whiskers' && cwBoss.ph !== was && ((F.st === 0 && cwBoss.ph >= 1) || (F.st === 2 && cwBoss.ph >= 3))) finSwap(); }; }
{ const b = bossFall; bossFall = function () { const F = cw.fin, q = cwBoss; if (F && q && q.k === 'whiskers' && F.st < 5) return finLast(); const ret = F && q && q.ret, at = q && { x: q.x, z: q.z }; b(); if (ret) { F.st++; F.wait = 190; F.hold = 1; for (const [dx, k] of [[-5, 'power'], [0, 'heal'], [5, 'bomb']]) dropLoot(at.x + dx, at.z + 3, k); } }; }
{ const b = stepChain; stepChain = function (dt) {
  if (!lastLife()) return b(dt); if (cw.chCd > 0) cw.chCd -= dt; if (!cw.ch || (cw.ch.t -= dt) > 0) return; const F = cw.fin; let s = cw.ch.s; const L = chainOf(s), n = new Set(L.map(q => q[0])).size; cw.ch = null; if (!L.length) return;
  if (n >= finNeed()) { if (L.length < 2) s += `,${L[0][0]}:${10 + spIdx(players[L[0][0]])}`; cw.fuses = (cw.fuses | 0) + 1; F.st = 6; F.t = 0; cw.finT = 0; tell('fuse', s); } else { F.tries++; cw.chCd = 110; tell('tip', `So close! ${n} of ${n + (cwLive().length - n)} joined in. Again, all together`); } }; }
{ const b = joinChain; joinChain = function (c, code) { b(c, code); if (lastLife() && cw.ch && cw.ch.s) { const n = new Set(chainOf(cw.ch.s).map(q => q[0])).size; if (n < finNeed() && !cw.ch.long) { cw.ch.long = 1; cw.ch.t = 480; } if (n >= cwLive().length) cw.ch.t = Math.min(cw.ch.t, 45); } }; }
Object.assign(CWE, {
  slip(x, z, i) { boomFX(x, z, 3, 0xffd54f); ringFX(x, z, 0xffd54f, 16, 40); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; VX.put(VX.PUFF, x + Math.cos(a) * 2, 1, z + Math.sin(a) * 2, { vx: Math.cos(a) * 0.14, vz: Math.sin(a) * 0.14, vy: 0.05, drag: 0.04, s: 1.6, e: 3.8, life: 46, c: 0xf6ead2, a: 0.7 }); } catSnd('vb_toff', x, 1, 1.15, 1); fxLocal('whoosh'); cwTwist('He’s slipped off!', i ? 'And he’s sent in another old friend' : 'You didn’t think he’d fight fair?'); },
  lastLife(x, z) { cw.slowT = 50; CWC.focus = { x, z, t: 80, k: 0.74 }; ringFX(x, z, 0xff3fa4, 20, 50); catSnd('fi_heart', x, 1, 1, 1); catSnd('vb_hurt', x, 1, 0.9, 1); sting('ring'); cwTwist('Eight lives down, one to go', 'It’ll take every one of you, all at once'); },
});
{ let beat = 0; onFrame(dt => { if (!inAir() || !(cw.finT > 0)) return; if ((beat -= dt) <= 0) { beat = 62; cwSnd('fi_heart', 0, 0.8); } }); }
