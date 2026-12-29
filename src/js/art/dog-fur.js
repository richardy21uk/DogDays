// =====================================================================
// REAL FUR FOR THE DOGS. Fine layers of it when a dog's big on the screen: the menu, the wardrobe, the podium, a victory pose.
// In a match there are fewer, chunkier layers that still read from high up. That one can be switched off, and goes first when a computer's struggling
// =====================================================================
const DOG_FUR = { short: [0.032, 0.6], medium: [0.075, 0.8], double: [0.095, 0.85], long: [0.12, 1], curly: [0.1, 0.15] };      // how long, how much it hangs
const dogFurOn = []; let dogFurTick = () => {}, dogFurShow = () => {}, dogFurPlay = () => false;
{
  // far: the same fur for a match, seen from high up: a few layers of fat tufts, longer, with hardly any contrast in them
  const FAR = { n: 5, H: new Float32Array([0.2, 0.4, 0.6, 0.8, 1]), len: 1.5 }, keptF = new WeakMap(), LAYERS = 11, H = new Float32Array(LAYERS).map((_, i) => (i + 1) / LAYERS), keptN = new WeakMap();
  // only the furry part of each piece, and none round the eyes, nose or mouth
  function furGeo(P, len, far) {
    const kept = far ? keptF : keptN; if (kept.has(P)) return kept.get(P); const g = P.geo, F = g.attributes.furMask, p = g.attributes.position; if (!F) { kept.set(P, null); return null; } const L = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { let k = F.getX(i) > 0.5 ? 1 : 0; for (const e of P.ex || []) { const d = Math.hypot(p.getX(i) - e[0], p.getY(i) - e[1], p.getZ(i) - e[2]) / Math.max(0.001, e[3]); k = Math.min(k, clamp((d - 1) * 2.2, 0, 1)); } L[i] = k * len; }
    const ix = g.index, I = [], n = ix ? ix.count : p.count, at = i => (ix ? ix.getX(i) : i); for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (L[a] + L[b] + L[c] > len * 0.1) I.push(a, b, c); } if (!I.length) { kept.set(P, null); return null; }
    const q = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color', 'fA', 'fB']) if (g.attributes[k]) q.setAttribute(k, g.attributes[k]); q.setAttribute('fl', new THREE.BufferAttribute(L, 1)); q.setAttribute('iH', new THREE.InstancedBufferAttribute(far ? FAR.H : H, 1)); q.setIndex(I); q.instanceCount = far ? FAR.n : LAYERS; q.boundingSphere = g.boundingSphere; kept.set(P, q); return q;
  }
  function furMatFor(d, len, hang, curl, face, far, body, hid = 0) {
    const m = far ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.6, 0.6, 0.6) }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.7 }), D = d.dogFur; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uLen: { value: len }, uHang: { value: hang }, uCurl: { value: curl }, uWet: D.wet, uDress: body ? D.dress : { value: 0 }, uHI: D.hatM[hid], uHK: hid ? D.hatK : { value: 0 }, uCell: { value: far ? 0.085 + len * 0.2 : 0.021 + len * 0.1 }, uSoft: { value: far ? 1 : 0 } }); if (face) s.uniforms.fU = { value: d.faceU };
      s.vertexShader = 'attribute float iH, fl; uniform float uHang, uWet, uDress, uHK; uniform mat4 uHI; varying float vH, vL; varying vec3 vO, vN2;\n' + (face ? 'attribute vec4 fA, fB; uniform float fU[16];\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = iH; vL = fl; vO = position; vN2 = normal; float fL = fl * (1.0 - 0.7 * uWet) * (1.0 - uDress); if (uHK > 0.5) { vec3 hq = (uHI * vec4(position, 1.0)).xyz; float cut = smoothstep(-0.16, 0.0, hq.y) * (1.0 - smoothstep(1.0, 1.25, length(hq.xz))); fL *= 1.0 - cut; vL *= 1.0 - cut; }' + (face ? ' transformed += fA.xyz * fU[int(fA.w + 0.5)] + fB.xyz * fU[int(fB.w + 0.5)];' : '') + ' transformed += normalize(normal) * fL * iH; transformed.y -= fL * iH * iH * uHang * 0.55; transformed.z -= fL * iH * iH * 0.18;');
      s.fragmentShader = (far ? 'uniform mat3 normalMatrix; vec3 tuft = vec3(0.0);\n' : '') + `uniform float uLen, uCurl, uCell, uSoft; varying float vH, vL; varying vec3 vO, vN2;
        float dh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { if (vL < uLen * 0.06) discard; vec3 n = normalize(vN2), q = vO; if (uCurl > 0.5) { float a = dn(vO * 9.0) * 6.28 + vH * 2.4; q += vec3(sin(a), cos(a * 1.3), cos(a)) * 0.022 * vH; } q += (vec3(dn(vO * 19.0), dn(vO.yzx * 19.0 + 3.1), dn(vO.zxy * 19.0 + 7.7)) - 0.5) * 0.07; if (uSoft > 0.5) { q += (vec3(dn(vO * 7.0 + 1.7), dn(vO.yzx * 7.0 + 5.2), dn(vO.zxy * 7.0 + 9.4)) - 0.5) * 0.3; q *= vec3(1.0, 0.45, 0.7); } q /= uCell; vec3 c = floor(q), l = fract(q) - 0.5; float h = dh(c); l -= vec3(h - 0.5, fract(h * 7.3) - 0.5, fract(h * 13.7) - 0.5) * 0.55; l -= n * dot(l, n);
          float cl = dn(vO * vec3(11.0, 5.0, 11.0)), tall = clamp(0.42 + 0.34 * h + 0.36 * cl, 0.0, 1.0) * clamp(vL / uLen, 0.0, 1.0); float rim = (1.0 - vH / tall) * 0.78 + 0.14 + uSoft * 0.2 - length(l) * 1.75;
          if (uSoft > 0.5) { if (vH > 0.25) { float e = max(fwidth(length(l)) * 1.75, 0.08); if (vH > tall || rim < -e) discard; diffuseColor.a *= smoothstep(-e, e, rim) * smoothstep(0.0, 0.18, tall - vH + 0.05); } } else if (vH > tall || rim < 0.0) discard;
          diffuseColor.rgb *= mix(mix(0.7, 1.14, vH / tall) * (0.9 + 0.2 * h) * (0.93 + 0.14 * cl), mix(0.74, 1.1, vH / tall) * (0.86 + 0.24 * h), uSoft); ${far ? 'tuft = l;' : ''} }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (far ? '\n normal = normalize(normal + normalMatrix * tuft * 0.5); { vec3 V = normalize(vViewPosition); normal = normalize(normal + V * max(0.0, 0.2 - dot(normal, V))); }' : ''));
    }; if (far) m.alphaToCoverage = true; m.customProgramCacheKey = () => 'dogfur' + (face ? 1 : 0) + (far ? 'f' : ''); return m;
  }
  const b = bdBuildDog; bdBuildDog = function (cfg, collar) {
    const d = b(cfg, collar); if (settings.quality === 'low' || window.__autoLow || touchMode) return d;
    const D = bdParts(cfg.name, cfg.coat | 0), S = D.S, [l, hang] = DOG_FUR[D.B.fur] || DOG_FUR.medium, by = new Map(Object.values(D.out).filter(o => o && o.geo).map(o => [o.geo, o])), base = []; d.group.traverse(o => { if (o.isMesh && o.material === d.mats[0] && by.has(o.geometry)) base.push([o, by.get(o.geometry)]); });
    d.dogFur = { trunk: [], wet: { value: 0 }, dress: { value: 0 }, hatK: { value: 0 }, hatM: [{ value: new THREE.Matrix4() }], base, len: l * S * 0.8, hang, curl: D.B.fur === 'curly' ? 1 : 0, M: null, on: 0, S: {} }; dogFurOn.push(new WeakRef(d)); return d;
  };
  // hats and headbands were made for a smoother head, so the fur's shorter there or it pokes through
  const furHead = { has(o, d) { const h = d.parts && d.parts.head; for (let q = o; q; q = q.parent) if (q === h) return true; return false; } };
  // on: 0 none, 1 close up, 2 in a match
  function show(d, on) {
    const F = d.dogFur; on = +on; if (F.on === on) return; F.on = on;
    if (on && !F.S[on]) { const far = on === 2, len = F.len * (far ? FAR.len : 1), M = [], mats = []; for (const [o, P] of F.base) { const hat = far && furHead.has(o, d), q = furGeo(P, hat ? F.len : len, far); if (!q) continue; const f = q.attributes.fA ? 1 : 0, bd = far && o.parent === d.parts.torso, onHead = furHead.has(o, d); let hid = 0; if (onHead) { hid = F.hatM.findIndex(h => h.of === o); if (hid < 0) { hid = F.hatM.length; F.hatM.push({ value: new THREE.Matrix4(), of: o }); } } const at = onHead ? 3 + hid : f + (bd ? 2 : 0), m = mats[at] || (mats[at] = furMatFor(d, len, F.hang, F.curl, f, far, bd, hid)), X = new THREE.Mesh(q, m); X.raycast = () => {}; X.receiveShadow = true; X.userData.fur = 1; if (bd) F.trunk.push(X); o.add(X); M.push(X); } const L = mats.filter(Boolean); F.S[on] = { M, mats: L }; d.mats[0].addEventListener('dispose', () => L.forEach(m => m.dispose())); }
    for (const k in F.S) for (const X of F.S[k].M) X.visible = +k === on; F.mats = on ? F.S[on].mats : null; hatFlat(d);
  }
  // where the hat is, as seen from each piece of the head: inside it, the fur's gone
  const hatFlat = d => { const F = d.dogFur, h = d.parts.hat; if (!F) return; const on = !!(h && FLATTENS.has(F.hat)); F.hatK.value = on ? 1 : 0; if (!on) return; d.group.updateMatrixWorld(true); _hi.copy(h.matrixWorld).invert(); for (const q of F.hatM) if (q.of) q.value.multiplyMatrices(_hi, q.of.matrixWorld); }, _hi = new THREE.Matrix4();
  { const b2 = applyCosmetics; applyCosmetics = function (m, cos) { b2(m, cos); if (m && m.dogFur) { m.dogFur.hat = cos && cos.hat; hatFlat(m); } }; }
  // how tall it is on the screen, in pixels, decides; it goes on a little later than it comes off so that it never flickers
  const w = new THREE.Vector3(); let n = 0; const tick = () => {
    const H = renderer.domElement.clientHeight || 720, k = H / (2 * Math.tan(camera.fov * Math.PI / 360)), off = settings.quality === 'low' || window.__autoLow; if (++n % 240 === 0) for (let i = dogFurOn.length - 1; i >= 0; i--) if (!dogFurOn[i].deref()) dogFurOn.splice(i, 1);
    for (const r of dogFurOn) { const d = r.deref(); if (!d) continue; const F = d.dogFur; let o = d.group, vis = true; while (o && o !== scene) { if (!o.visible) vis = false; o = o.parent; } if (!o || !vis || off) { if (F.on) show(d, false); continue; }
      d.group.getWorldPosition(w); const px = 2.6 * d.group.scale.y * k / Math.max(0.5, w.distanceTo(camera.position)); show(d, px > (F.on === 1 ? 200 : 225) ? 1 : perf.noFur || settings.fur === 'off' || px < 26 ? 0 : 2); if (!F.on || !F.mats) continue; F.dress.value = d.parts.neckCos && d.parts.neckCos.children.length ? 0.8 : 0; if (F.on === 2) for (const X of F.trunk) X.visible = d.parts.neckCos.userData.band !== 'cape';      // scarves and bandanas lie flat on it; a cape hides the lot
      const s = d.mats[0]; for (const m of F.mats) { m.color.copy(s.color); m.emissive.copy(s.emissive); m.emissiveIntensity = s.emissiveIntensity; if (m.transparent !== s.transparent) { m.transparent = s.transparent; m.needsUpdate = true; } m.opacity = s.opacity; } }
  };
  dogFurPlay = () => dogFurOn.some(r => { const d = r.deref(); return d && d.dogFur.on === 2; }); dogFurShow = show; dogFurTick = tick; onFrame(() => tick()); testHook({ dogFurTick: tick });
}
