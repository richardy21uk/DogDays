// 20k. BREED CHOICE: your slot keeps its colour and spawn, you pick the dog
// =====================================================================
function bIdx(p) { return p && Number.isInteger(p.breedIdx) ? p.breedIdx : (p ? p.id : 0); }
let myBreed = clamp(load('breed', 0) | 0, 0, DOGS.length - 1);
let myCoat = clamp(load('coat', 0) | 0, 0, 2);
const coatNames = bi => { const k = BD_KEY[DOGS[bi].name]; return k && BAD.BREEDS[k] ? BAD.BREEDS[k].variants.map(v => v.name) : ['Coat 1', 'Coat 2', 'Coat 3']; };
function breedCfg(p, bi) {
  const c = Object.create(DOGS[bi]);
  Object.defineProperty(c, 'spawn', { get: () => DOGS[p.id].spawn });
  return c;
}
function setBreed(p, bi, rebuild = true, coat = null) {
  bi = clamp(bi | 0, 0, DOGS.length - 1); coat = coat === null ? (p.coatIdx | 0) : clamp(coat | 0, 0, 2);
  if (bIdx(p) === bi && p.cfg && p.cfg.name === DOGS[bi].name && (p.coatIdx | 0) === coat) return false;
  p.breedIdx = bi; p.coatIdx = coat; p.cfg = breedCfg(p, bi); p.cfg.coat = coat; p.name = DOGS[bi].nick;
  if (rebuild && p.model) {
    const old = p.model, w = p.weapon, mag = p.mag, res = p.reserve;
    p.model = buildDog(p.cfg, isTeam() ? teamColor(p.team) : 0x2980b9);
    p.model.ring.material.color.set(ringColor(p)); applyCosmetics(p.model, p.cos);
    scene.add(p.model.group); scene.remove(old.group);
    if (w) { p.setWeapon(w); p.mag = mag; p.reserve = res; }
    p.model.group.visible = p.alive || state === 'menu';
    p.sync();
  }
  lastCardSig = '';
  return true;
}
// who wants which breed: you, your friends (from their join screen), and bots fill in with dogs nobody picked
function friendCoat(p) { if (!groom || !p.remotePeer) return 0; const pr = groom.peers().find(x => x.peer === p.remotePeer); const c = pr && pr.presence ? pr.presence.co : 0; return Number.isInteger(c) ? clamp(c, 0, 2) : 0; }
function friendBreed(p) { if (!groom || !p.remotePeer) return null; const pr = groom.peers().find(x => x.peer === p.remotePeer); const b = pr && pr.presence ? pr.presence.br : null; return Number.isInteger(b) && b >= 0 && b < DOGS.length ? b : null; }
function applyChosenBreeds(rebuild = true) {
  if (netRole === 'client') return;
  const want = new Map();
  for (const p of players) {
    if (p.id === hostSlot && !isBotSlot[p.id] && !p.remotePeer) want.set(p, myBreed);
    else if (p.remotePeer) { const b = friendBreed(p); if (b !== null) want.set(p, b); }
  }
  const taken = new Set(want.values());
  for (const p of players) {
    if (want.has(p)) continue;
    let b = p.id;
    if (taken.has(b)) { for (let k = 0; k < DOGS.length; k++) { const c = (p.id + k) % DOGS.length; if (!taken.has(c)) { b = c; break; } } }
    taken.add(b); want.set(p, b);
  }
  for (const [p, b] of want) { const c = (p.id === hostSlot && !isBotSlot[p.id] && !p.remotePeer) ? myCoat : p.remotePeer ? friendCoat(p) : (p.id * 2 + 1) % 3 === 2 ? 1 : 0; setBreed(p, b, rebuild, c); }
}
{
  const baseStartB = startMatch;
  startMatch = function () { if (netRole !== 'client') applyChosenBreeds(false); const r = baseStartB(); if (netRole !== 'client') applyChosenBreeds(true); return r; };
  const baseSnapB = buildSnap;
  buildSnap = function () { const s = baseSnapB(); if (s) { s.bi = players.map(bIdx); s.co = players.map(p => p.coatIdx | 0); } return s; };
  const baseApplyB = applySnap;
  applySnap = function (s) {
    const r = baseApplyB(s);
    if (s && Array.isArray(s.bi)) players.forEach((p, i) => { const b = s.bi[i], c = Array.isArray(s.co) ? s.co[i] | 0 : 0; if (Number.isInteger(b) && b >= 0 && b < DOGS.length && (bIdx(p) !== b || (p.coatIdx | 0) !== c)) setBreed(p, b, true, c); });
    return r;
  };
}
let breedTick = 0;
function breedLobbyTick(dt) {
  breedTick -= dt; if (breedTick > 0) return; breedTick = 30;
  if (state === 'menu' && netRole !== 'client') applyChosenBreeds(true);
}
onFrame(function (dt, t) { breedLobbyTick(dt); });
function renderBreedPickers() {
  for (const id of ['breedRow', 'joinBreeds']) {
    const row = $(id); if (!row) continue;
    row.textContent = '';
    DOGS.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'breedBtn' + (i === myBreed ? ' sel' : '');
      const sp = SPECIALS[i];
      b.innerHTML = `<span class="bdot" style="background:${d.hex}"></span>${esc(d.nick)}<small>${esc(d.name)}</small>`;
      b.title = sp ? `${d.nick} the ${d.name}. ${sp.name}: ${sp.desc}` : `${d.nick} the ${d.name}`;
      b.addEventListener('click', () => { if (myBreed !== i) { myCoat = 0; store('coat', 0); } myBreed = i; store('breed', i); renderBreedPickers(); if (netRole === 'client' && groom) groom.presence({ br: i, co: myCoat }); if (state === 'menu') applyChosenBreeds(true); });
      row.appendChild(b);
    });
    // coat choice for the picked breed
    const cr = document.createElement('div'); cr.className = 'coatRow';
    coatNames(myBreed).forEach((nm, ci) => {
      const cb = document.createElement('button'); cb.className = 'coatBtn' + (ci === myCoat ? ' sel' : ''); cb.textContent = nm;
      cb.addEventListener('click', () => { myCoat = ci; store('coat', ci); renderBreedPickers(); if (netRole === 'client' && groom) groom.presence({ co: ci }); if (state === 'menu') applyChosenBreeds(true); });
      cr.appendChild(cb);
    });
    row.appendChild(cr);
  }
}
{ const st = document.createElement('style'); st.textContent = '.coatRow{flex-basis:100%;display:flex;justify-content:center;gap:6px;margin-top:6px}.coatBtn{background:#2a2540;color:#ddd;border:1px solid #4a4466;border-radius:8px;padding:4px 10px;font:600 12px system-ui;cursor:pointer}.coatBtn.sel{background:#f0a030;color:#1a1420;border-color:#f0a030}'; document.head.appendChild(st); }


// ---------------------------------------------------------------------
// Breed dogs from the husky base mesh.
// The mesh is cut into hinged parts (head, torso, tail, thighs, shins,
// upper arms, forearms), reshaped per breed, recoloured per breed from
// the husky's own fur texture, then given breed features (ears, tails,
// muzzles, pom-poms, masks) that the husky doesn't have.
// ---------------------------------------------------------------------

// --- breed recipes ---------------------------------------------------
// coat: [dark fur, light fur]; eye: iris colour; snout: muzzle length; snoutW: muzzle width; ears: 'prick' | 'big' | 'small' | 'floppy' | 'long' | 'button' | 'rose'


// cut triangles into parts by where their centre sits on the husky

// --- recolour the husky's fur texture to a breed coat -----------------

// --- per-breed reshaping of the husky vertices ------------------------
// mirror-average across the centre line, soften the surface (Taubin, so it doesn't shrink), then close every opening
// clean breed markings painted by body region (same both sides), plus mouth/tongue/inner-ear from the original art
// a smooth limb segment: rounded at both ends, tapering from r1 to r2, pointing along dir
// a smooth tapering tail along a curve

// --- rounded joints: a soft ball in each joint, sized to the limb and coloured from the fur around it ---
// --- assemble a breed --------------------------------------------------

// --- loading -----------------------------------------------------------

// ---------- switch every dog to the husky-based breed models once they've loaded ----------
{
  const procBuildDog = buildDog;
  buildDog = function (cfg, collar) { try { return bdBuildDog(cfg, collar); } catch (e) { console.error('dog model', e); } return procBuildDog(cfg, collar); };
  const baseApplyCos = applyCosmetics;
  applyCosmetics = function (m, cos) {
    baseApplyCos(m, cos);
    if (!m || !m.meshDog) return;
    const P = m.parts, fit = HAT_FIT[m.breed] || { s: 0.95 }, s = m.faceS;
    if (m.meshDog && P.ears) { const covers = ['beanie', 'cowboy', 'tophat', 'propeller', 'chef', 'viking', 'santa', 'cap', 'wizard'].includes(cos && cos.hat), key = BD_KEY[m.breed], kind = key && BAD.BREEDS[key].ears, pointy = kind === 'pointy' || (kind === 'rose' && !['tophat', 'chef'].includes(cos.hat));
      P.ears.forEach(e => { e.visible = !(covers && pointy); }); }   // tucked away under the hat
    if (m.hatS) { const onHead = m.hatYHead !== undefined && ['headphones'].includes(cos && cos.hat); P.hat.position.set(0, onHead ? m.hatYHead : m.hatY, 0); P.hat.scale.setScalar(onHead ? m.hatSHead : m.hatS); P.hat.rotation.x = -0.08; }
    else { P.hat.position.set(0, m.hatY + (m.breed === 'Poodle' ? 0.28 : 0), 0.06); P.hat.scale.setScalar(fit.s * 0.78); }
    P.face.scale.setScalar(s); P.face.position.set(0, m.eyeY - 0.02 * s, m.eyeZ - 0.58 * s + 0.04);
    seatFace(m);
    try { seatHat(m, cos && cos.hat); seatNeck(m, cos && cos.band); } catch (e) { console.warn('wardrobe', e); }
  };
}



// ================= HATS AND NECKWEAR, TAILORED TO EACH DOG =================
