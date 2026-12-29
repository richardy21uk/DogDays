// 0. HELPERS & CACHES
// =====================================================================
// ---------- once a frame ----------
// Any file can ask to be run every frame: onFrame(function (dt, t) { ... }). They run in the order the files are listed.
// If one of them breaks, it says so once and the rest of the game carries on.
const FRAME = [], FRAME_FIRST = [], onFrame = f => { FRAME.push(f); }, onFrameFirst = f => { FRAME_FIRST.push(f); };
function runAll(list, ...a) { for (const f of list) { try { f(...a); } catch (e) { if (!f.broken) { f.broken = true; console.warn('frame', e); } } } }

// things the automatic tests need to get at. start.js throws them away on the real page
const testHook = o => Object.assign(window.__dbgX = window.__dbgX || {}, o);

let dice = () => Math.random();
// chance decided by a name: the same key gives the same rolls on every machine (three.js keeps the real Math.random for its ids)
function withDice(key, fn) {
  let h = 2166136261; for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = (h ^ (h >>> 16)) >>> 0;
  const was = dice; dice = mkRng(h); dice(); try { return fn(); } finally { dice = was; }
}
const rand = (a, b) => a + dice() * (b - a);
const pick = a => a[Math.floor(dice() * a.length)];
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const VARY_SIZE = new Set(['rock', 'crate', 'tree', 'bush', 'hedge', 'pine', 'palm', 'snowman', 'snowpile', 'barrel', 'tires', 'scrapcube', 'sandcastle', 'pillar', 'ice', 'plantpot', 'woodpile', 'statue', 'xmastree']);
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function store(k, v) { try { localStorage.setItem('bark_' + k, JSON.stringify(v)); } catch (e) {} }
// a damaged or hand-edited save must never stop the game loading: anything of the wrong type falls back to the default
const sameType = (d, v) => d === null || d === undefined ? true : typeof d === 'number' ? Number.isFinite(v) : Array.isArray(d) ? Array.isArray(v) : typeof d === 'object' ? !!v && typeof v === 'object' && !Array.isArray(v) : typeof v === typeof d;
function load(k, d) { try { const s = localStorage.getItem('bark_' + k); if (s === null) return d; const v = JSON.parse(s); return sameType(d, v) ? v : d; } catch (e) { return d; } }
function loadInto(base, k) { const v = load(k, {}); for (const f in v) if (!(f in base) || sameType(base[f], v[f])) base[f] = v[f]; return base; }

// caches that know when each entry was last asked for, so old arenas' textures can be dropped (see "letting go" in LOADING)
const useClock = { n: 0, build: false };
class UseMap extends Map { constructor() { super(); this.at = new Map(); } get(k) { const v = super.get(k); if (v !== undefined && this.at.get(k) !== Infinity) this.at.set(k, useClock.build ? useClock.n : Infinity); return v; } set(k, v) { this.at.set(k, useClock.build ? useClock.n : Infinity); return super.set(k, v); } delete(k) { this.at.delete(k); return super.delete(k); } }
const geoCache = new Map();
function cachedGeo(key, make) { if (!geoCache.has(key)) geoCache.set(key, withDice(key, make)); return geoCache.get(key); }
const boxG = (w, h, d) => cachedGeo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sphG = (r, s = 14) => cachedGeo(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(8, s - 4)));
const cylG = (rt, rb, h, s = 14, open = false) => cachedGeo(`c${rt},${rb},${h},${s},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open));
const coneG = (r, h, s = 12, rings = 1, open = false) => cachedGeo(`k${r},${h},${s},${rings},${open}`, () => new THREE.ConeGeometry(r, h, s, rings, open));
const torG = (r, t, s = 20) => cachedGeo(`t${r},${t},${s}`, () => new THREE.TorusGeometry(r, t, 8, s));

const matCache = new UseMap();
function stdM(color, opts = {}) {
  const k = 's' + color + JSON.stringify(opts);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }));
  return matCache.get(k);
}
function basicM(color, opts = {}) {
  const k = 'b' + color + JSON.stringify(opts);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshBasicMaterial({ color, ...opts }));
  return matCache.get(k);
}
function mk(geo, mat, x = 0, y = 0, z = 0, parent = null, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

const texCache = new UseMap();
function canvasTex(key, w, h, draw, repeat) {
  if (texCache.has(key)) return texCache.get(key);
  return withDice(key, () => drawTex(key, w, h, draw, repeat));
}
function drawTex(key, w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  texCache.set(key, t);
  return t;
}

// =====================================================================
// joins up points that are in the same place (and alike in every other way). three.js has one that does it by writing each point out as text, which is slow
function mergeVertices(geo, tol = 1e-4) {
  const names = Object.keys(geo.attributes), at = names.map(k => geo.attributes[k]), ix = geo.index, N = at[0].count, n = ix ? ix.count : N, w = at.reduce((q, a) => q + a.itemSize, 0), key = new Int32Array(N * w), m = Math.pow(10, Math.log10(1 / tol)), h = tol * 0.5 * m;
  { let c = 0; for (const a of at) for (let k = 0; k < a.itemSize; k++, c++) for (let i = 0; i < N; i++) key[i * w + c] = ~~(a.getComponent(i, k) * m + h); }
  let cap = 16; while (cap < N * 2) cap *= 2; const table = new Int32Array(cap).fill(-1), from = [], out = new Uint32Array(n), seen = new Int32Array(N).fill(-1);
  for (let i = 0; i < n; i++) { const v = ix ? ix.getX(i) : i; if (seen[v] >= 0) { out[i] = seen[v]; continue; } const o = v * w; let q = 17; for (let k = 0; k < w; k++) q = Math.imul(q ^ key[o + k], 0x9e3779b1) ^ (q >>> 15); let s = (q ^ (q >>> 13)) & (cap - 1);
    for (;;) { const e = table[s]; if (e < 0) { table[s] = from.length; seen[v] = from.length; from.push(v); break; } const p = from[e] * w; let same = true; for (let k = 0; k < w; k++) if (key[p + k] !== key[o + k]) { same = false; break; } if (same) { seen[v] = e; break; } s = (s + 1) & (cap - 1); }
    out[i] = seen[v]; }
  const g = geo.clone(); names.forEach((k, j) => { const a = at[j], s = a.itemSize, B = new a.array.constructor(from.length * s); for (let i = 0; i < from.length; i++) for (let c = 0; c < s; c++) B[i * s + c] = a.array[from[i] * s + c]; g.setAttribute(k, new THREE.BufferAttribute(B, s, a.normalized)); }); g.setIndex(new THREE.BufferAttribute(from.length < 65535 ? new Uint16Array(out) : out, 1)); return g;
}
