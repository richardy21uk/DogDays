// 5. TEXTURES: procedural colour + normal maps
// =====================================================================
// a dice with a memory. skip(n) jumps n throws ahead without throwing them
function mkRng(seed) { let s = seed % 2147483647 || 7; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f.skip = n => { const was = s; let q = 1n, b = 16807n, k = n; while (k > 0) { if (k & 1) q = q * b % 2147483647n; b = b * b % 2147483647n; k >>>= 1; } s = Number(BigInt(s) * q % 2147483647n); return was; }; return f; }
// ---------- the heavy sums, done by helpers in the background so that every core of the computer pitches in ----------
// Everything in texMaths has to stand on its own: the helpers get a copy of its source and nothing else
function texMaths() {
  // smooth noise, added to what's already in out. Each row of the grid is stretched across once, then every line is a blend of two of those
  const noise = (out, size, n, g, w) => {
    const sc = n / size, X0 = new Uint16Array(size), X1 = new Uint16Array(size), TX = new Float32Array(size); for (let x = 0; x < size; x++) { const f = x * sc, k = Math.floor(f), t = f - k; X0[x] = k % n; X1[x] = (X0[x] + 1) % n; TX[x] = t * t * (3 - 2 * t); }
    let A = new Float32Array(size), B = new Float32Array(size), ia = -1, ib = -1; const row = (R, k) => { const o = k * n; for (let x = 0; x < size; x++) { const p = g[o + X0[x]]; R[x] = p + (g[o + X1[x]] - p) * TX[x]; } };
    for (let y = 0, o = 0; y < size; y++) {
      const a = X0[y], b = X1[y], v = TX[y] * w, u = w - v; if (a !== ia) { if (a === ib) { const q = A; A = B; B = q; ib = -1; } else row(A, a); ia = a; } if (b !== ib) { row(B, b); ib = b; }
      for (let x = 0; x < size; x++, o++) out[o] += A[x] * u + B[x] * v;
    }
  };
  return {
    // L: layers of noise, each [cells across, weight, where its dice had got to]
    noise(size, L) { const out = new Float32Array(size * size); for (const [n, w, seed] of L) { let s = seed; const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = (s = (s * 16807) % 2147483647) / 2147483647; noise(out, size, n, g, w); } return out; },
    // the bumps: slope of the height in each direction
    bumps(size, h, strength) {
      const N = new Uint8ClampedArray(size * size * 4), m = size - 1;
      for (let y = 0; y < size; y++) { const r0 = y * size, up = (y ? y - 1 : m) * size, dn = (y < m ? y + 1 : 0) * size; for (let x = 0; x < size; x++) {
        const dx = (h[r0 + (x < m ? x + 1 : 0)] - h[r0 + (x ? x - 1 : m)]) * strength, dy = (h[dn + x] - h[up + x]) * strength, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (r0 + x) * 4;
        N[i] = (-dx * l * 0.5 + 0.5) * 255; N[i + 1] = (dy * l * 0.5 + 0.5) * 255; N[i + 2] = (l * 0.5 + 0.5) * 255; N[i + 3] = 255; } }
      return N;
    },
  };
}
const texSums = texMaths(), texCrew = { L: [], n: 0, jobs: new Map(), wait: [], later: null, now: false, early: 14 };
try {
  const url = URL.createObjectURL(new Blob([`const M=(${texMaths})();onmessage=e=>{const [id,k,a]=e.data,r=M[k](...a);postMessage([id,r],[r.buffer]);};`], { type: 'text/javascript' }));
  for (let i = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); i > 0; i--) { const w = new Worker(url), c = { w, busy: 0 }; w.onmessage = e => { c.busy--; texDeal(); const j = texCrew.jobs.get(e.data[0]); if (j) j.end(e.data[1]); }; w.onerror = () => { texCrew.L = texCrew.L.filter(q => q !== c); }; texCrew.L.push(c); }
} catch (e) { texCrew.L = []; }
// each helper has one sum on the go and one waiting; the rest are in a line that anybody can take from
function texDeal() { while (texCrew.wait.length && texCrew.L.length) { const c = texCrew.L.reduce((a, b) => (b.busy < a.busy ? b : a)); if (c.busy > 1) return; const j = texCrew.wait.shift(); if (j.done) continue; c.busy++; try { c.w.postMessage([j.id, j.kind, j.args]); } catch (e) { c.busy--; j.here(); } } }
// hands a sum over; end(result) is called when it comes back. here() does it on the spot instead, for when nobody can wait
function texAsk(kind, args, end) {
  const id = ++texCrew.n, j = { id, kind, args, done: false, end(r) { if (j.done) return; j.done = true; j.args = null; texCrew.jobs.delete(id); end(r); }, here() { if (!j.done) j.end(texSums[kind](...args)); } }; if (!texCrew.L.length) { j.here(); return j; }
  texCrew.jobs.set(id, j); texCrew.wait.push(j); texDeal(); return j;
}
// nothing to do but wait? then do one of those in the line
const texLend = () => { let j; while ((j = texCrew.wait.shift())) if (!j.done) { j.here(); return true; } return false; };
const TEX_WAIT = 1; function* texReady(L) { const t = performance.now(); while (L.some(j => !j.done)) { if (texCrew.now || performance.now() - t > 2500) L.forEach(j => j.here()); else yield TEX_WAIT; } }
// a painter asking for noise while its picture's in the queue gets an empty sheet at once, which is filled in before the painting starts
function noiseSheet(size, L, r) {
  const Q = L.map(([cell, w]) => { const n = Math.max(1, Math.round(size / cell)); return [n, w, r.skip(n * n)]; }); if (!texCrew.later) return texSums.noise(size, Q);
  const out = new Float32Array(size * size); texCrew.later.push(texAsk('noise', [size, Q], q => out.set(q))); return out;
}
const noiseField = (size, cell, r) => noiseSheet(size, [[cell, 1]], r);
const fbm = (size, r, cells = [128, 64, 32, 16, 8], w = [0.45, 0.25, 0.15, 0.1, 0.05]) => noiseSheet(size, cells.map((c, i) => [Math.max(2, c * size / 512), w[i]]), r);
function hexRGB(h) { const v = parseInt(h.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// painter(px(x,y)->[r,g,b,height]) fills a canvas; returns { map, normalMap }
let texStream = false;                      // while an arena is being built, textures are queued and painted in slices (see LOADING)
const texQ = [];
function texSet(key, size, painter, repeat, strength = 2, post) {
  if (texCache.has(key)) return texCache.get(key);
  return withDice(key, () => paintSet(key, size, painter, repeat, strength, post));
}
function paintSet(key, size, painter, repeat, strength, post) {
  noteTexMul(); const TM = size <= 256 && settings.quality !== 'low' ? 3 : texMul(); size = Math.min(2048, size * TM); strength *= TM;
  const mkC = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }, c = mkC(), nc = mkC(), map = new THREE.CanvasTexture(c), normalMap = new THREE.CanvasTexture(nc);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); if (repeat) t.repeat.set(repeat[0], repeat[1]); }
  const set = { map, normalMap }, job = paintTex(set, c, nc, key, size, painter, strength, post);
  job.set = set; job.quick = () => texQuick(set, c, nc, size, painter, post);
  texCache.set(key, set); if (texStream) { texQ.push(job); if (texCrew.early > 0 && texCrew.L.length) { texCrew.early--; job.next(); } } else { const was = texCrew.now; texCrew.now = true; try { while (!job.next().done); } finally { texCrew.now = was; } }
  return set;
}
// a small, soft version, ready in a blink. It stands in for something off screen until the real one's painted
function texQuick(set, c, nc, size, painter, post) {
  const s = Math.max(32, Math.round(size / 8)), px = painter(s), q = document.createElement('canvas'); q.width = q.height = s; const x = q.getContext('2d'), im = x.createImageData(s, s), D = im.data;
  for (let y = 0, o = 0; y < s; y++) for (let u = 0; u < s; u++, o += 4) { const v = px(u, y), k = 0.9 + 0.2 * (v[3] < 0 ? 0 : v[3] > 1 ? 1 : v[3]); D[o] = v[0] * k; D[o + 1] = v[1] * k; D[o + 2] = v[2] * k; D[o + 3] = 255; }
  x.putImageData(im, 0, 0); const g = c.getContext('2d'); g.drawImage(q, 0, 0, size, size); if (post) try { post(g, size, new Float32Array(size * size)); } catch (e) {} const n = nc.getContext('2d'); n.fillStyle = '#8080ff'; n.fillRect(0, 0, size, size); set.map.needsUpdate = set.normalMap.needsUpdate = true;
}
function* paintTex(set, c, nc, key, size, painter, strength, post) {
  let seed = key.length * 9301 + 49297; const sheets = []; let px; if (!texCrew.now) texCrew.later = sheets; try { px = painter(size); } finally { texCrew.later = null; } yield* texReady(sheets);
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size), D = img.data, h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = px(x, y), i = y * size + x, o = i * 4, z = v[3]; seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      const grain = 0.965 + (seed / 0x7fffffff) * 0.07, k = grain * (0.9 + 0.2 * (z < 0 ? 0 : z > 1 ? 1 : z)); D[o] = v[0] * k; D[o + 1] = v[1] * k; D[o + 2] = v[2] * k; D[o + 3] = 255; h[i] = z + (grain - 1) * 0.6;
    }
    if ((y & 31) === 31) yield;
  }
  ctx.putImageData(img, 0, 0); if (post) post(ctx, size, h); yield;
  let N = null; const ask = [h.length && !texCrew.now ? texAsk('bumps', [size, h, strength], q => { N = q; }) : { done: true }]; yield* texReady(ask); if (!N) N = texSums.bumps(size, h, strength);
  nc.getContext('2d').putImageData(new ImageData(N, size, size), 0, 0); set.map.needsUpdate = set.normalMap.needsUpdate = true;
}
const texMatCache = new UseMap();
function texMat(key, set, opts = {}) {
  if (texMatCache.has(key)) return texMatCache.get(key);
  const m = new THREE.MeshStandardMaterial({ map: set.map, normalMap: set.normalMap, normalScale: new THREE.Vector2(opts.ns || 1, opts.ns || 1), roughness: 0.85, ...opts.m });
  texMatCache.set(key, m);
  return m;
}

// ---- texture painters ----
function floorTex(key) {
  const th = THEMES[key];
  return texSet('floor_' + key, 768, s => {
    const r = mkRng(11 + key.length * 97), big = fbm(s, r), fine = noiseField(s, 3, r), fine2 = noiseField(s, 1.5, r);
    const A = hexRGB(th.a), B = hexRGB(th.b);
    return (x, y) => {
      const i = y * s + x, tile = ((Math.floor(x / (s / 8)) + (th.stripes ? 0 : Math.floor(y / (s / 8)))) % 2);
      let c = mixC(A, B, tile * 0.6 + big[i] * 0.4), hgt = big[i] * 0.4;
      if (key === 'park' || key === 'yard') { const blade = fine2[i] * 0.6 + fine[i] * 0.4; c = mixC(c, blade > 0.55 ? [c[0] * 1.25, c[1] * 1.2, c[2] * 1.1] : [c[0] * 0.75, c[1] * 0.8, c[2] * 0.7], Math.abs(blade - 0.5) * 1.2); hgt += blade * 0.8; }
      else if (key === 'beach') { const rip = Math.sin(y * 0.09 + big[i] * 14) * 0.5 + 0.5; c = mixC(c, [c[0] * 0.88, c[1] * 0.85, c[2] * 0.78], rip * 0.5); c = mixC(c, [255, 250, 230], fine2[i] > 0.92 ? 0.6 : 0); hgt += rip * 0.6 + fine2[i] * 0.2; }
      else if (key === 'snow') { c = mixC(c, [205, 220, 240], big[i] * 0.5); if (fine2[i] > 0.94) c = [255, 255, 255]; hgt += big[i] * 0.5 + fine[i] * 0.15; }
      else if (FLOOR_EXTRA[key]) { const o = FLOOR_EXTRA[key](x, y, s, c, big[i], fine[i], fine2[i]); c = o[0]; hgt = o[1]; }
      else if (key === 'night') { const sl = s / 3, jx = Math.min(x % sl, sl - x % sl), jy = Math.min(y % sl, sl - y % sl), j = Math.min(jx, jy), id = Math.floor(x / sl) * 3 + Math.floor(y / sl), tone = 0.9 + ((id * 37) % 11) / 11 * 0.2, ag = fine2[i] > 0.86 ? 1.28 : fine2[i] < 0.12 ? 0.74 : 1, st = Math.max(0, big[i] - 0.52) * 1.5, W = s / 384; c = mixC([A[0] * tone * ag + 7, A[1] * tone * ag + 6, A[2] * tone * ag + 3], [38, 34, 31], Math.min(0.6, st + fine[i] * 0.14)); hgt = 0.7 + fine2[i] * 0.22 + fine[i] * 0.1; if (j < 1.6 * W) { c = [38, 37, 38]; hgt = 0; } else if (j < 5 * W) { const w2 = (j / W - 1.6) / 3.4; c = mixC([c[0] * 1.18, c[1] * 1.16, c[2] * 1.12], c, w2); hgt *= 0.6 + 0.4 * w2; } }
      return [c[0], c[1], c[2], hgt];
    };
  }, [3, 3], 3, key === 'night' ? (ctx, s) => {
    ctx.save(); ctx.scale(s / 512, s / 512); s = 512;
    const r = mkRng(5); ctx.lineCap = 'round';
    const crack = (x, y, a, n, w) => { for (let j = 0; j < n; j++) { const l = 5 + r() * 9, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; ctx.lineWidth = w * (1 - j / n * 0.7); ctx.strokeStyle = 'rgba(14,13,14,0.8)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke(); ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(190,190,190,0.16)'; ctx.beginPath(); ctx.moveTo(x + 1, y + 1.2); ctx.lineTo(nx + 1, ny + 1.2); ctx.stroke(); x = nx; y = ny; a += (r() - 0.5) * 0.9; if (r() < 0.13 && w > 0.8) crack(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), n * 0.45 | 0, w * 0.6); } };
    for (let k = 0; k < 5; k++) crack(90 + r() * 330, 90 + r() * 330, r() * 6.28, 14, 1.5);
    for (const [cx, cy, R, a0, a1] of [[120, 420, 150, -1.5, -0.3], [430, 130, 120, 1.6, 2.9]]) for (const d of [0, 15]) { ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(12,12,13,0.13)'; ctx.setLineDash([2.2, 1.1]); ctx.beginPath(); ctx.arc(cx, cy, R + d, a0, a1); ctx.stroke(); ctx.setLineDash([]); }
    for (let k = 0; k < 7; k++) { const x = 40 + r() * 430, y = 40 + r() * 430, q = 9 + r() * 24, g = ctx.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(8,8,10,0.2)'); g.addColorStop(0.7, 'rgba(8,8,10,0.12)'); g.addColorStop(1, 'rgba(8,8,10,0)'); ctx.fillStyle = g; ctx.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let x = 0; x < s; x += 64) { ctx.fillStyle = 'rgba(222,184,60,0.62)'; ctx.fillRect(x, 250, 34, 6); for (let j = 0; j < 26; j++) { ctx.fillStyle = 'rgba(62,62,66,0.75)'; ctx.fillRect(x + r() * 34, 249 + r() * 7, 1 + r() * 2.4, 1 + r() * 1.4); } }
    ctx.restore();
  } : null);
}
function brickTex(key, c1, c2, mortar = '#4a4a4a', bw = 64, bh = 32, rep = [10, 1]) {
  return texSet(key, 256, s => {
    const r = mkRng(key.length * 31), n = fbm(s, r), fine = noiseField(s, 2, r), C1 = hexRGB(c1), C2 = hexRGB(c2), M = hexRGB(mortar), K = s / 256;
    bw *= K; bh *= K;
    return (x, y) => {
      const row = Math.floor(y / bh), off = (row % 2) * bw / 2, bx = Math.floor((x + off) / bw), lx = (x + off) % bw, ly = y % bh;
      const edge = Math.min(lx, bw - lx, ly, bh - ly), i = y * s + x;
      if (edge < 3 * K) return [...mixC(M, [M[0] * 0.7, M[1] * 0.7, M[2] * 0.7], fine[i]), 0];
      const t = ((bx * 7 + row * 13) % 5) / 5;
      const c = mixC(mixC(C1, C2, t), [0, 0, 0], n[i] * 0.25 + fine[i] * 0.1);
      return [c[0], c[1], c[2], 0.6 + Math.min(edge / K, 8) / 20 + n[i] * 0.2];
    };
  }, rep, 3);
}
const stoneTex = () => brickTex('stone', '#8f9aa6', '#7a8591', '#55606b', 128, 64, [1, 1]);
const plankTex = (key, tint) => texSet('plank_' + key, 256, s => {
  const r = mkRng(77), n = fbm(s, r), T = hexRGB(tint);
  return (x, y) => {
    const K = s / 256, pl = Math.floor(x / (32 * K)), lx = x % (32 * K), i = y * s + x;
    const grain = Math.sin((y * 0.08 / K + n[i] * 9 + pl * 3)) * 0.5 + 0.5;
    if (lx < 2 * K) return [T[0] * 0.35, T[1] * 0.3, T[2] * 0.25, 0];
    const c = mixC(T, [T[0] * 0.65, T[1] * 0.6, T[2] * 0.55], grain * 0.5 + (pl % 3) * 0.08);
    return [c[0], c[1], c[2], 0.6 + grain * 0.3];
  };
}, null, 2.5);
const crateTex = () => texSet('crate', 256, s => {
  const r = mkRng(3), n = fbm(s, r);
  return (x, y) => {
    const K = s / 256, i = y * s + x, frame = x < 22 * K || x > s - 22 * K || y < 22 * K || y > s - 22 * K, diag = Math.abs(x - y) < 14 * K;
    const grain = Math.sin(y * 0.08 / K + n[i] * 9) * 0.5 + 0.5;
    if (frame || diag) return [125 - grain * 25, 72 - grain * 15, 30, 1];
    if (x % (42 * K) < 2 * K) return [70, 40, 18, 0.1];
    return [196 - grain * 40, 130 - grain * 30, 62 - grain * 15, 0.55 + grain * 0.2];
  };
}, null, 2.5, (ctx, s) => {
  ctx.setTransform(s / 256, 0, 0, s / 256, 0, 0);
  ctx.fillStyle = 'rgba(60,30,10,0.5)';
  const paw = (cx, cy, k) => { ctx.beginPath(); ctx.ellipse(cx, cy, 16 * k, 13 * k, 0, 0, 7); ctx.fill(); [[-15, -17], [-5, -24], [6, -24], [16, -17]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.ellipse(cx + dx * k, cy + dy * k, 5 * k, 6 * k, 0, 0, 7); ctx.fill(); }); };
  paw(175, 95, 1.4);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
});
const barkTex = () => texSet('bark', 256, s => {
  const r = mkRng(21), n = noiseField(s, 6, r), n2 = fbm(s, r);
  const K = s / 256; return (x, y) => { const v = n[(Math.floor(y / (8 * K)) % s) * s + x] * 0.6 + n2[y * s + x] * 0.4, ridge = Math.abs(Math.sin(x * 0.12 / K + v * 6)); const c = mixC([110, 72, 45], [62, 40, 25], ridge * 0.8); return [c[0], c[1], c[2], 1 - ridge]; };
}, [2, 1], 4);
const leafTex = (key, tint) => texSet('leaf_' + key, 256, s => {
  const r = mkRng(41 + key.length), n = noiseField(s, 10, r), n2 = noiseField(s, 4, r), T = hexRGB(tint);
  return (x, y) => { const i = y * s + x, v = n[i] * 0.6 + n2[i] * 0.4; const c = mixC([T[0] * 0.55, T[1] * 0.6, T[2] * 0.5], [Math.min(255, T[0] * 1.35), Math.min(255, T[1] * 1.3), Math.min(255, T[2] * 1.2)], v); return [c[0], c[1], c[2], v]; };
}, null, 4);
const metalTex = (key, tint, rust = 0) => texSet('metal_' + key, 256, s => {
  const r = mkRng(55 + key.length), streak = noiseField(s, 2, r), n = fbm(s, r), T = hexRGB(tint);
  return (x, y) => {
    const i = y * s + x, st = streak[(y % s) * s + ((x * 7) % s)] * 0.15;
    let c = mixC(T, [T[0] * 0.7, T[1] * 0.7, T[2] * 0.7], st + n[i] * 0.3);
    const rr = rust ? Math.max(0, n[i] - (1 - rust)) * 3 : 0;
    if (rr > 0) c = mixC(c, [150, 75, 30], Math.min(1, rr));
    return [c[0], c[1], c[2], 0.5 + st + rr * 0.4];
  };
}, null, 2);
const rubberTex = () => texSet('rubber', 128, s => {
  const r = mkRng(8), n = noiseField(s, 3, r);
  const K = s / 128; return (x, y) => { const tread = ((x + (y % (32 * K) < 16 * K ? 0 : 8 * K)) % (16 * K)) < 7 * K ? 1 : 0; const v = 30 + tread * 14 + n[y * s + x] * 12; return [v, v, v + 2, tread * 0.8]; };
}, [6, 1], 3);
const sandTex = () => texSet('sandstone', 256, s => {
  const r = mkRng(91), n = fbm(s, r), f = noiseField(s, 1.5, r);
  return (x, y) => { const i = y * s + x; const c = mixC([228, 200, 140], [190, 160, 105], n[i] * 0.6 + f[i] * 0.4); return [c[0], c[1], c[2], n[i] + f[i] * 0.5]; };
}, null, 3);
const snowTex = () => texSet('snowball', 256, s => {
  const r = mkRng(13), n = fbm(s, r), f = noiseField(s, 1.5, r);
  return (x, y) => { const i = y * s + x; let c = mixC([250, 252, 255], [205, 220, 240], n[i] * 0.5); if (f[i] > 0.93) c = [255, 255, 255]; return [c[0], c[1], c[2], n[i] * 0.7]; };
}, null, 2);
function furTex(cfg) {
  return texSet('fur_' + cfg.name, 256, s => {
    const r = mkRng(cfg.name.length * 131), strands = noiseField(s, 1.2, r), patch = fbm(s, r), B = hexRGB(cfg.hex), P = hexRGB(cfg.patch);
    return (x, y) => {
      const i = y * s + x, st = strands[(Math.floor(y / (s / 64)) % s) * s + x] * 0.7 + strands[i] * 0.3;
      let c = mixC(B, P, Math.max(0, patch[i] - 0.45) * 1.8);
      c = mixC(c, st > 0.5 ? [Math.min(255, c[0] * 1.18), Math.min(255, c[1] * 1.15), Math.min(255, c[2] * 1.1)] : [c[0] * 0.78, c[1] * 0.76, c[2] * 0.74], Math.abs(st - 0.5) * 1.4);
      return [c[0], c[1], c[2], st];
    };
  }, null, 2.2);
}
const tennisTex = () => texSet('tennis', 256, s => {
  const r = mkRng(17), f = noiseField(s, 1.3, r);
  return (x, y) => {
    const u = x / s * Math.PI * 2, v = y / s, seam = Math.abs(v - 0.5 - Math.sin(u * 2) * 0.22) < 0.018;
    if (seam) return [250, 250, 245, 0.2];
    const c = mixC([214, 240, 70], [180, 215, 40], f[y * s + x]); return [c[0], c[1], c[2], 0.5 + f[y * s + x] * 0.5];
  };
}, null, 1.5);
function labelTex(text, color) {
  return canvasTex('label_' + text, 512, 96, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(10,12,24,0.78)';
    ctx.beginPath(); ctx.roundRect(8, 10, w - 16, h - 20, 36); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
    ctx.font = '700 44px Segoe UI, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}
function signTex(text, bg, fg) {
  return canvasTex('sign_' + text, 256, 96, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.font = '800 52px Segoe UI, sans-serif'; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2 + 3);
  });
}
const hazardTex = () => canvasTex('hazard', 256, 64, (ctx, w, h) => {
  ctx.fillStyle = '#f5c518'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#1b1b1b';
  for (let x = -h; x < w + h; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(x + 20 - h, h); ctx.lineTo(x - h, h); ctx.fill(); }
});

// =====================================================================
