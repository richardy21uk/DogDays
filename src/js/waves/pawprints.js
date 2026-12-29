// =====================================================================
// CAT WAVES: PAW PRINTS. Every dog leaves a trail, and the ground carries it away down the screen
// =====================================================================
const CWPAW = (() => {
  const N = 480, INK = PAW_INK; let M = null, at = null, now = 0, n = 0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), clk = { value: 0 };
  function open() {
    close(); const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); at = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1e5), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('born', at); const [c, a] = INK[themeKey] || INK.park, m = new THREE.MeshBasicMaterial({ map: pawTex, color: c, opacity: a, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = s => { s.uniforms.clk = clk; s.vertexShader = 'attribute float born; uniform float clk; varying float vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float age = clk - born; vA = clamp(age / 3.0, 0.0, 1.0) * (1.0 - smoothstep(130.0, 330.0, age));'); s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vA; if (diffuseColor.a < 0.01) discard;'); }; m.customProgramCacheKey = () => 'cwpaw';
    M = new THREE.InstancedMesh(g, m, N); M.name = 'cwTrack'; M.frustumCulled = false; M.renderOrder = 1; _m.makeScale(0, 0, 0); for (let i = 0; i < N; i++) M.setMatrixAt(i, _m); scene.add(M); M.userData.map = themeKey; now = clk.value = 0; n = 0;
  }
  function close() { if (!M) return; scene.remove(M); M.geometry.dispose(); M.material.dispose(); M.dispose(); M = null; }
  function tick(dt) {
    if (!CWV.on) { close(); return; } if (!M || M.userData.map !== themeKey || M.parent !== scene) open(); const v = cw.v * dt; now += dt; clk.value = now; M.position.z += v; if (M.position.z > 4000) M.position.z = 0;
    for (const c of cwLive()) {
      const p = c.p, L = c.paw || (c.paw = { x: p.x, z: p.z, d: 0, side: 1 }), dx = p.x - L.x, dz = p.z - L.z - v, l = Math.hypot(dx, dz); L.x = p.x; L.z = p.z; if (l > 3 || c.leap > 0 || c.down > 0 || c.out || c.digT > 0) { L.d = 0; continue; } if (l > 0.02) { const k = Math.min(1, 0.25 * dt); L.a = L.a === undefined ? Math.atan2(dx, dz) : L.a + wrapAngle(Math.atan2(dx, dz) - L.a) * k; } L.d += l; if (L.d < 0.95) continue; L.d = 0; L.side = -L.side;
      // a front paw and the opposite back one, the way a trot lands
      for (const [side, back, s] of [[L.side, 0.25, 0.62], [-L.side, 0.78, 0.54]]) { const fx = Math.sin(L.a), fz = Math.cos(L.a); _p.set(p.x + fz * 0.33 * side - fx * back, 0.185, p.z - fx * 0.33 * side - fz * back - M.position.z); if (p.cos && p.cos.step && p.cos.step !== 'none') { if (back < 0.5) STEPS.lay(p, _p.x, 0.19, _p.z + M.position.z, L.a + Math.PI, 0.74); continue; } const i = n = (n + 1) % N; _q.setFromAxisAngle(UP, L.a + Math.PI + side * -0.12); M.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(s * (tw.big || 1)))); at.array[i] = now; }
      M.instanceMatrix.needsUpdate = true; at.needsUpdate = true;
    }
  }
  return { tick, close, get mesh() { return M; } };
})();
onFrame(function (dt) { CWPAW.tick(paused ? 0 : dt); });
