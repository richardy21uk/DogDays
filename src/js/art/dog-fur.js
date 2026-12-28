// =====================================================================
// REAL FUR FOR THE DOGS. Layers of it, but only on a dog that's big on the screen: the menu, the wardrobe, the podium, a victory pose.
// From the height a match is played at you couldn't see it, so there it costs nothing
// =====================================================================
const DOG_FUR = { short: [0.032, 0.6], medium: [0.075, 0.8], double: [0.095, 0.85], long: [0.12, 1], curly: [0.1, 0.15] };      // how long, how much it hangs
const dogFurOn = []; let dogFurShow = () => {};
{
  const LAYERS = 11, H = new Float32Array(LAYERS).map((_, i) => (i + 1) / LAYERS), kept = new WeakMap();
  // only the furry part of each piece, and none round the eyes, nose or mouth
  function furGeo(P, len) {
    if (kept.has(P)) return kept.get(P); const g = P.geo, F = g.attributes.furMask, p = g.attributes.position; if (!F) { kept.set(P, null); return null; } const L = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { let k = F.getX(i) > 0.5 ? 1 : 0; for (const e of P.ex || []) { const d = Math.hypot(p.getX(i) - e[0], p.getY(i) - e[1], p.getZ(i) - e[2]) / Math.max(0.001, e[3]); k = Math.min(k, clamp((d - 1) * 2.2, 0, 1)); } L[i] = k * len; }
    const ix = g.index, I = [], n = ix ? ix.count : p.count, at = i => (ix ? ix.getX(i) : i); for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (L[a] + L[b] + L[c] > len * 0.1) I.push(a, b, c); } if (!I.length) { kept.set(P, null); return null; }
    const q = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color', 'fA', 'fB']) if (g.attributes[k]) q.setAttribute(k, g.attributes[k]); q.setAttribute('fl', new THREE.BufferAttribute(L, 1)); q.setAttribute('iH', new THREE.InstancedBufferAttribute(H, 1)); q.setIndex(I); q.instanceCount = LAYERS; q.boundingSphere = g.boundingSphere; kept.set(P, q); return q;
  }
  function furMatFor(d, len, hang, curl, face) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.7 }), D = d.dogFur; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uLen: { value: len }, uHang: { value: hang }, uCurl: { value: curl }, uWet: D.wet }); if (face) s.uniforms.fU = { value: d.faceU };
      s.vertexShader = 'attribute float iH, fl; uniform float uHang, uWet; varying float vH, vL; varying vec3 vO, vN2;\n' + (face ? 'attribute vec4 fA, fB; uniform float fU[16];\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = iH; vL = fl; vO = position; vN2 = normal; float fL = fl * (1.0 - 0.7 * uWet);' + (face ? ' transformed += fA.xyz * fU[int(fA.w + 0.5)] + fB.xyz * fU[int(fB.w + 0.5)];' : '') + ' transformed += normalize(normal) * fL * iH; transformed.y -= fL * iH * iH * uHang * 0.55; transformed.z -= fL * iH * iH * 0.18;');
      s.fragmentShader = `uniform float uLen, uCurl; varying float vH, vL; varying vec3 vO, vN2;
        float dh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { if (vL < uLen * 0.06) discard; vec3 n = normalize(vN2), q = vO; if (uCurl > 0.5) { float a = dn(vO * 9.0) * 6.28 + vH * 2.4; q += vec3(sin(a), cos(a * 1.3), cos(a)) * 0.022 * vH; } q += (vec3(dn(vO * 19.0), dn(vO.yzx * 19.0 + 3.1), dn(vO.zxy * 19.0 + 7.7)) - 0.5) * 0.07; q *= 1.0 / (0.021 + uLen * 0.1); vec3 c = floor(q), l = fract(q) - 0.5; float h = dh(c); l -= vec3(h - 0.5, fract(h * 7.3) - 0.5, fract(h * 13.7) - 0.5) * 0.55; l -= n * dot(l, n);
          float cl = dn(vO * vec3(11.0, 5.0, 11.0)), tall = clamp(0.42 + 0.34 * h + 0.36 * cl, 0.0, 1.0) * clamp(vL / uLen, 0.0, 1.0); if (vH > tall || length(l) * 1.75 > (1.0 - vH / tall) * 0.78 + 0.14) discard;
          diffuseColor.rgb *= mix(0.7, 1.14, vH / tall) * (0.9 + 0.2 * h) * (0.93 + 0.14 * cl); }`);
    }; m.customProgramCacheKey = () => 'dogfur' + (face ? 1 : 0); return m;
  }
  const b = bdBuildDog; bdBuildDog = function (cfg, collar) {
    const d = b(cfg, collar); if (settings.quality === 'low' || window.__autoLow || touchMode) return d;
    const D = bdParts(cfg.name, cfg.coat | 0), S = D.S, [l, hang] = DOG_FUR[D.B.fur] || DOG_FUR.medium, by = new Map(Object.values(D.out).filter(o => o && o.geo).map(o => [o.geo, o])), base = []; d.group.traverse(o => { if (o.isMesh && o.material === d.mats[0] && by.has(o.geometry)) base.push([o, by.get(o.geometry)]); });
    d.dogFur = { wet: { value: 0 }, base, len: l * S * 0.8, hang, curl: D.B.fur === 'curly' ? 1 : 0, M: null, on: false }; dogFurOn.push(new WeakRef(d)); return d;
  };
  function show(d, on) {
    const F = d.dogFur; if (F.on === on) return; F.on = on; if (on && !F.M) { F.M = []; const mats = []; for (const [o, P] of F.base) { const q = furGeo(P, F.len); if (!q) continue; const f = q.attributes.fA ? 1 : 0, m = mats[f] || (mats[f] = furMatFor(d, F.len, F.hang, F.curl, f)), M = new THREE.Mesh(q, m); M.raycast = () => {}; M.receiveShadow = true; M.userData.fur = 1; o.add(M); F.M.push(M); } F.mats = mats.filter(Boolean); d.mats[0].addEventListener('dispose', () => F.mats.forEach(m => m.dispose())); }
    for (const M of F.M || []) M.visible = on;
  }
  // how tall it is on the screen, in pixels, decides; it goes on a little later than it comes off so that it never flickers
  const w = new THREE.Vector3(); let n = 0; const tick = () => {
    const H = renderer.domElement.clientHeight || 720, k = H / (2 * Math.tan(camera.fov * Math.PI / 360)), off = settings.quality === 'low' || window.__autoLow; if (++n % 240 === 0) for (let i = dogFurOn.length - 1; i >= 0; i--) if (!dogFurOn[i].deref()) dogFurOn.splice(i, 1);
    for (const r of dogFurOn) { const d = r.deref(); if (!d) continue; const F = d.dogFur; let o = d.group, vis = true; while (o && o !== scene) { if (!o.visible) vis = false; o = o.parent; } if (!o || !vis || off) { if (F.on) show(d, false); continue; }
      d.group.getWorldPosition(w); const px = 2.6 * d.group.scale.y * k / Math.max(0.5, w.distanceTo(camera.position)); show(d, px > (F.on ? 200 : 225)); if (!F.on || !F.mats) continue; const s = d.mats[0]; for (const m of F.mats) { m.color.copy(s.color); m.emissive.copy(s.emissive); m.emissiveIntensity = s.emissiveIntensity; if (m.transparent !== s.transparent) { m.transparent = s.transparent; m.needsUpdate = true; } m.opacity = s.opacity; } }
  };
  dogFurShow = show; onFrame(() => tick()); Object.assign(window.__dbgX = window.__dbgX || {}, { dogFurTick: tick });
}
