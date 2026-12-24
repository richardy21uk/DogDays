function mergeStatic(group) {
  if (!group || group.userData.merged) return; group.userData.merged = true;
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), buckets = new Map(), kill = [];
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.userData.keep) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    const key = o.material.uuid + '|' + Object.keys(g.attributes).sort().join(',') + '|' + (g.index ? 'i' : 'n') + '|' + o.castShadow;
    (buckets.get(key) || buckets.set(key, []).get(key)).push(o);
  });
  let before = 0, after = 0;
  for (const list of buckets.values()) {
    before += list.length; if (list.length < 3) { after += list.length; continue; }
    const geos = list.map(o => { const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); for (const k of Object.keys(g.morphAttributes || {})) delete g.morphAttributes[k]; return g; });
    let merged = null; try { merged = mergeGeometries(geos, false); } catch (e) { merged = null; }
    geos.forEach(g => g.dispose());
    if (!merged) { after += list.length; continue; }
    const m = new THREE.Mesh(merged, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; group.add(m); after++;
    kill.push(...list);
  }
  kill.forEach(o => o.parent && o.parent.remove(o));
  mergeStatic.last = [before, after];
}
{ const bFO = fillOuter; fillOuter = function (key) { bFO(key); try { mergeStatic(fillGroup); } catch (e) { console.warn('merge', e); } }; }

// ================= one frame hook for all of it =================
onFrame(function (dt, t) { 
  for (const f of [() => { if (bevAuth() && !paused) bevUpdate(dt); }, () => bevRender(t), () => trails(dt), () => emoteAnims(dt, t), padWheelTick, replayTick, padPanels]) { try { f(); } catch (e) { if (!window.__warned) { window.__warned = 1; console.warn(e); } } }
});
window.__THREE = THREE;
window.__b3 = { audio: { ctx: audioCtx, get out() { return outTrim; }, solo: k => { musicOn = k === 'music'; if (k !== 'music') { mus.song = null; } }, track: k => { mus.pending = k; mus.song = null; musicOn = true; }, sfx: () => sfx,
  names: () => { const L = []; for (const w of Object.keys(WEAPONS)) L.push(`window.__b3.audio.sfx().shot(0,'${w}')`); for (const k of Object.keys(sfx)) if (!['shot', 'impact'].includes(k)) L.push(`window.__b3.audio.sfx().${k}(0,'blaster')`); for (const w of ['blaster', 'kibble', 'tennis', 'squeaky', 'bone']) L.push(`window.__b3.audio.sfx().impact('${w}')`); return L; } }, renderer, scene, camera, composer, get spr() { return spray && { vis: spray.pts.visible, inScene: !!spray.pts.parent, p: [...spray.pos.slice(spray.i * 3, spray.i * 3 + 3)], parentType: spray.pts.parent && spray.pts.parent.type, mat: spray.pts.material.opacity }; }, get ws() { return wStats; }, get rp() { return { ok: replay.ok, recs: replay.recs.length, mime: replay.ok ? recMime() : '', setting: settings.replays }; }, get bev() { return bev; }, set bevT(v) { if (bev) { bev.ph = 0; bev.t = v; } }, saveReplay, get clips() { return replay.clips.length; }, get merge() { return mergeStatic.last; } };


// ---------- safe pockets: tuck in right behind solid cover and the wave, snow or downdraft can't shove you ----------
function sheltered(p, dx, dz, depth = 4) {
  for (let k = 0.5; k <= depth; k += 0.35) {
    const px = p.x - dx * k, pz = p.z - dz * k;
    for (const o of obstacles) if (o.active !== false && o.hx >= 0.5 && o.hz >= 0.4 && Math.abs(px - o.x) < o.hx + 0.2 && Math.abs(pz - o.z) < o.hz + 0.2) return true;
  }
  return false;
}



// ================= phones and tablets =================
