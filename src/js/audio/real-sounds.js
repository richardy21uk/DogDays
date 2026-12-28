
// =====================================================================
// 90. REAL RECORDINGS AND THE FINAL MIX
//     Any file in /sfx called <sound>-<take>.mp3 (or .wav, .ogg) takes over from the made-up sound of that name: bark0-1.mp3, vb_cat-2.mp3.
//     build.mjs lists what's there, so adding a file and building is all it takes. Each is trimmed and brought to the loudness of the sound it replaces.
//     Until it has loaded, or if it can't, the made-up one plays. What's still wanted is in tools/sound-maker/sounds.json
// =====================================================================
const SFX_FILES = {/*SFX*/};
// how loud each sound is against the rest, after measuring all of them the way an ear hears them
const LEVEL = { bark0: 1.11, bark1: 1.07, bark2: 1.29, bark3: 1.35, bark4: 1.07, bark5: 1.23, bark6: 1.59, es_tyre: 1.81, es_card: 1.79, es_clod: 1.3, es_dough: 1.68, es_mic: 1.57, es_ring: 1.53, es_yarn: 1.5, es_fish: 1.32, es_nut: 1.37, es_hair: 1.28, es_egg: 1.18, es_jab: 1.17, es_mail: 1.48, es_snow: 1.41, es_leaf: 1.13, es_honk: 0.71, dz_plop: 1.7, dz_beam: 0.89, vb_honk: 0.83, wn_spot: 0.65, wn_lane: 3.07, wn_beam: 1.12, wn_lock: 1.17, lk_shot: 0.77, by_kit: 0.61, by_cat: 0.73, by_man: 0.87, by_bike: 0.76, by_sputter: 2.45, by_flap: 1.07, by_bub: 1.17, vb_whistle: 0.68, mv_call: 0.69, vb_squeak: 0.77, vb_toff: 0.9, vb_cat: 0.92, vb_yeti: 1.32, vb_robot: 1.77, vb_engine: 2.6, vb_rotor: 1.69, vb_ship: 1.47, mv_whirl: 1.87, mv_crouch: 1.62, mv_gag: 1.46, mv_heave: 1.27, mv_swipe: 1.3, mv_charge: 1.15, mv_creak: 1.31, bs_goo: 1.4, bs_hurk: 1.28, bs_heavy: 1.16, in_drive: 2.54, in_land: 2.45, in_dig: 1.68, in_paws: 1.54, in_leap: 0.69, ou_box: 1.66, ou_wood: 1.22, ou_tin: 1.15, ou_man: 1.22, ou_key: 0.92, dingdong: 0.7, honk: 0.76, hit_hairball: 2.89, hit_tennis: 1.52, hit_blaster: 1.29, thud: 1.19, hit_squeaky: 0.84, bodyfall: 1.57, squelch: 1.93, chomp: 1.1, munch: 1.81, crackle: 0.85, flashwhine: 0.7, nutwarn: 0.8, st_carpet: 1.71, st_gravel: 1.21, st_tile: 1.19, ballkick: 1.73, shift: 1.31, boing: 1.34 };
for (const k in LEVEL) if (own(WREC, k)) WREC[k][1] = Math.round(WREC[k][1] * LEVEL[k] * 1000) / 1000;
// these were nearly all bass, which a phone or a laptop can't play at all: add the overtones that make a small speaker sound as if it could
const FULLER = new Set('bs_heavy dz_lane squash vb_robot fi_heart chomp grumble thud stinkS shift es_clod es_tyre bodyfall vb_engine in_land by_sputter in_drive heart st_carpet'.split(' '));
{ const b = wmake; wmake = function (k, i) {
  const had = wbuf[k] && wbuf[k][i], o = b(k, i); if (had || !FULLER.has(k)) return o; const d = o.getChannelData(0), c = 1 - Math.exp(-6.283 * 170 / WS_SR), e = 1 - Math.exp(-6.283 * 1500 / WS_SR); let lo = 0, hi = 0, pk = 1e-6;
  for (let n = 0; n < d.length; n++) { const x = Math.tanh(d[n] * 4.5) + 0.35 * Math.abs(d[n]); lo += (x - lo) * c; hi += (x - lo - hi) * e; d[n] += hi * 0.5; const a = Math.abs(d[n]); if (a > pk) pk = a; }
  for (let n = 0; n < d.length; n++) d[n] *= 0.9 / pk; return o;
}; }
// the loudest 80 milliseconds, without the bass an ear mostly ignores
function earLevel(d, sr) { const h = Math.max(1, Math.floor(sr * 0.08)), c = 1 - Math.exp(-6.283 * 420 / sr), q = new Float32Array(d.length); let lo = 0, s = 0, m = 0; for (let i = 0; i < d.length; i++) { lo += (d[i] - lo) * c; q[i] = (d[i] - lo) ** 2; s += q[i]; if (i >= h) s -= q[i - h]; if (s > m) m = s; } return Math.sqrt(m / h); }
// trim the silence off the front, don't let it run on, and match the loudness
function fitTake(k, buf) {
  const R = WREC[k], sr = buf.sampleRate, N = buf.length, x = new Float32Array(N), C = buf.numberOfChannels; for (let c = 0; c < C; c++) { const s = buf.getChannelData(c); for (let i = 0; i < N; i++) x[i] += s[i] / C; }
  let pk = 0; for (let i = 0; i < N; i++) { const a = Math.abs(x[i]); if (!Number.isFinite(a)) return null; if (a > pk) pk = a; } if (pk < 0.002) return null; let a = 0, z = N - 1; while (a < N && Math.abs(x[a]) < pk * 0.03) a++; while (z > a && Math.abs(x[z]) < pk * 0.012) z--; a = Math.max(0, a - Math.floor(sr * 0.003));
  const n = Math.min(z - a + 1, Math.floor(sr * (R[0] * 1.8 + 0.35))); if (n < sr * 0.02) return null; const o = audioCtx.createBuffer(1, n, sr), d = o.getChannelData(0), fi = Math.floor(sr * 0.002), fo = Math.min(n >> 1, Math.floor(sr * 0.04)); for (let i = 0; i < n; i++) d[i] = x[a + i] * Math.min(1, i / fi) * Math.min(1, (n - i) / fo);
  const was = wmake(k, 0), g = clamp(earLevel(was.getChannelData(0), was.sampleRate) / Math.max(1e-4, earLevel(d, sr)), 0.05, 30); for (let i = 0; i < n; i++) { const v = d[i] * g, m = Math.abs(v); d[i] = m > 0.75 ? Math.sign(v) * (0.75 + 0.23 * Math.tanh((m - 0.75) / 0.23)) : v; } return o;
}
const realTakes = {};
async function loadReal(k) {
  if (realTakes[k] !== undefined || !own(WREC, k)) return; realTakes[k] = 0; const got = [];
  for (const f of SFX_FILES[k]) try { const r = await fetch(`./sfx/${f}`); if (!r.ok) continue; const b = fitTake(k, await audioCtx.decodeAudioData(await r.arrayBuffer())); if (b) got.push(b); } catch (e) {}
  if (got.length) { wbuf[k] = got; WREC[k][2] = got.length; realTakes[k] = got.length; }
}
// your own dog first, then the rest one at a time so they never get in the way of anything
{ let on = false; onFrame(function () { if (on || audioCtx.state !== 'running') return; on = true; const mine = 'bark' + bIdx(localDog() || players[0]) % BREED_VOICE.length, L = Object.keys(SFX_FILES).sort((a, b) => (b === mine) - (a === mine) || b.startsWith('bark') - a.startsWith('bark')); (async () => { for (const k of L) await loadReal(k); })(); }); }
// a dog has one throat: a new bark cuts the last one short, and nobody barks faster than a real dog can
const throat = {};
playBark = (id, w, v = 1) => {
  const b = (players[id] ? bIdx(players[id]) : +id || 0) % BREED_VOICE.length, k = 'bark' + b, t = audioCtx.currentTime, was = throat[id], real = realTakes[k] > 0; if (was && t - was.t < (real ? 0.23 : 0.12) && t >= was.t) return;
  const m = { kibble: 0.86, tennis: 1.1, squeaky: 1.18, bone: 0.95 }[w] || 1, h = wplay(k, v, real ? 1 + (m - 1) * 0.45 : m, v); if (was && was.g) try { was.g.gain.setTargetAtTime(0, t, 0.02); } catch (e) {} throat[id] = { t, g: h };
};
// a howl or a yelp is a real dog's too: a big dog's is lower, but not so low that it turns into a slowed-down tape. When one dog howls, the others can't help joining in
{ const size = (id, real) => Math.pow(BREED_VOICE[(players[id] ? bIdx(players[id]) : +id || 0) % BREED_VOICE.length][0] / 235, real ? 0.32 : 0.6), at = (id, f) => { const p = players[id]; return p ? soundAt(p.x, p.z, f) : f(); }; let last = -9;
  sfx.yelp = id => at(id, () => wplay('yelp', 1, size(id, realTakes.yelp > 0)));
  sfx.howl = id => { const t = audioCtx.currentTime, real = realTakes.howl > 0, again = t - last < 1.6 && t >= last; at(id, () => wplay('howl', again ? 0.45 : 1, size(id, real), 1.6)); if (again) return; last = t; if (!real || state === 'menu') return; const L = players.map((p, i) => i).filter(i => i !== id && players[i].alive !== false).slice(0, 2); L.forEach((i, n) => at(i, () => wplay('howl', 0.3 - n * 0.09, size(i, true) * (n ? 0.94 : 1.05), 2.2, 0.55 + n * 0.5 + dice() * 0.25))); };
  const cheer = sfx.crowd; let was = -9; sfx.crowd = k => { const t = audioCtx.currentTime; if (realTakes.crowd > 0 && t - was < 1.3 && t >= was) { cheerT = 90; return; } was = t; cheer(k); };
}
