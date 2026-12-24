// 6. MODELS: DOGS, WEAPONS, PROJECTILES, PICKUPS
// =====================================================================
const capG = (r, len, cs = 6, rs = 14) => cachedGeo(`cap${r},${len},${cs},${rs}`, () => new THREE.CapsuleGeometry(r, len, cs, rs));
const DARK = () => stdM(0x161616, { roughness: 0.3 });
const GOLD = () => stdM(0xffc93c, { metalness: 1, roughness: 0.22, emissive: 0x3a2500 });
const rotX = m => { m.rotation.x = Math.PI / 2; return m; };
function buildBone(s = 1, mat = stdM(0xf5f0e1, { roughness: 0.45 })) {
  const g = new THREE.Group();
  rotX(mk(capG(0.1 * s, 0.75 * s, 4, 12), mat, 0, 0, 0, g));
  for (const x of [-1, 1]) for (const z of [-1, 1]) mk(sphG(0.15 * s, 14), mat, x * 0.1 * s, 0, z * 0.45 * s, g);
  return g;
}
function buildDuck(s = 1) {
  const g = new THREE.Group(), y = stdM(0xffd23f, { roughness: 0.35 });
  mk(sphG(0.28 * s, 18), y, 0, 0, 0, g).scale.set(1, 0.85, 1.25);
  mk(sphG(0.19 * s, 18), y, 0, 0.25 * s, 0.2 * s, g);
  const tail = mk(coneG(0.1 * s, 0.22 * s, 10), y, 0, 0.1 * s, -0.33 * s, g); tail.rotation.x = -2.2;
  const beak = mk(capG(0.06 * s, 0.12 * s, 4, 8), stdM(0xff8c1a, { roughness: 0.4 }), 0, 0.22 * s, 0.4 * s, g); beak.rotation.x = Math.PI / 2; beak.scale.set(1.4, 0.6, 1);
  for (const sx of [-1, 1]) { mk(sphG(0.04 * s, 8), DARK(), sx * 0.09 * s, 0.31 * s, 0.33 * s, g, false); mk(sphG(0.09 * s, 10), y, sx * 0.24 * s, 0.03 * s, -0.02 * s, g).scale.set(0.5, 0.8, 1.3); }
  return g;
}
var buildBomb;      // set up further down
// Weapon models live in the dog's "holder" space: +z forward. grips = where each paw goes.
const DEFAULT_GRIPS = { r: [0.08, -0.16, -0.02], l: [-0.1, -0.06, 0.3] };

// ===== Bark Blaster model (from bark-blaster.js) =====
const BBL = (() => {
const C={blue:0x46aee6,yellow:0xffc83a,orange:0xe88a3a,brown:0x7a4426,beige:0xf0d8a8,black:0x1d1a1a,white:0xffffff,red:0xe5453a,pink:0xd9566e,mouth:0x6e1e2a,glow:0x7ff3ff,bone:0xf2e2c0};

function createBlaster(){
  const root=new THREE.Group();root.name='BarkBlaster';
  const mats={};const M=(hex,o={})=>{const k=hex+JSON.stringify(o);return mats[k]??=new THREE.MeshStandardMaterial({color:hex,flatShading:false,roughness:.5,...o});};
  const add=(geo,hex,pos=[0,0,0],rot=[0,0,0],sc=[1,1,1],parent=root,o)=>{const m=new THREE.Mesh(geo,M(hex,o));m.position.set(...pos);m.rotation.set(...rot);m.scale.set(...sc);m.castShadow=true;parent.add(m);return m;};
  const G=(n,...a)=>cachedGeo('bbl'+n+a,()=>new THREE[n+'Geometry'](...a));   // every copy of the gun shares its shapes
  const cyl=(r1,r2,h,s=10,open=false)=>cachedGeo('bblz'+[r1,r2,h,s,open],()=>new THREE.CylinderGeometry(r1,r2,h,s,1,open).rotateX(Math.PI/2)); // along Z
  const ico=d=>G('Icosahedron',1,d);

  // ---- body ----
  add(cyl(.2,.2,.8,28),C.yellow,[0,.32,-.05]);
  for(let i=0;i<4;i++)add(G('Torus',.225,.052,10,30),C.blue,[0,.32,-.33+i*.16]);
  add(cyl(.22,.2,.12,28),C.blue,[0,.32,-.5]);
  add(cyl(.13,.15,.12,24),C.yellow,[0,.32,-.61]);
  add(cyl(.09,.13,.06,24),C.blue,[0,.32,-.69]);
  add(G('Box',.16,.12,.5),C.blue,[0,.18,-.25]);             // underside rail
  // grip
  const grip=add(G('Box',.15,.48,.2),C.blue,[0,-.08,-.38],[-.28,0,0]);
  add(G('Box',.03,.34,.12),C.yellow,[.075,-.06,-.39],[-.28,0,0]);
  add(G('Box',.03,.34,.12),C.yellow,[-.075,-.06,-.39],[-.28,0,0]);
  // trigger + guard
  const guard=G('Torus',.09,.022,5,10,Math.PI);guard.rotateY(Math.PI/2);
  add(guard,C.blue,[0,.12,-.17],[Math.PI,0,0]);
  add(G('Box',.035,.1,.04),C.red,[0,.11,-.17],[.3,0,0]);
  // bone charm on top
  const bone=new THREE.Group();bone.position.set(0,.6,-.42);root.add(bone);
  add(G('Box',.04,.04,.14),C.bone,[0,0,0],[0,0,0],[1,1,1],bone);
  for(const z of[-.07,.07])for(const x of[-.025,.025])add(ico(2),C.bone,[x,0,z],[0,0,0],[.03,.03,.03],bone);

  // ---- the barking head: a round cartoon dog face whose open mouth is the barrel ----
  const head=new THREE.Group();head.position.set(0,.34,.48);root.add(head);
  const sm=(hex,o={})=>M(hex,{flatShading:false,roughness:.45,...o});
  const ball=(hex,pos,sc,parent=head,o)=>{const m=new THREE.Mesh(G('Sphere',1,24,16),sm(hex,o));m.position.set(...pos);m.scale.set(...sc);m.castShadow=true;parent.add(m);return m;};
  ball(C.orange,[0,.02,0],[.29,.27,.27]);                                                     // skull
  add(G('Torus',.205,.035,8,20),C.blue,[0,-.02,-.19],[0,0,0],[1,1,1],head);    // collar where it meets the body
  add(ico(2),C.yellow,[0,-.22,-.15],[0,0,0],[.04,.04,.02],head);                             // collar tag
  for(const s of[-1,1]){
    ball(C.white,[s*.12,.13,.21],[.075,.085,.05]);                                            // eyes look forward
    ball(C.black,[s*.12,.13,.255],[.04,.05,.02]);
    ball(C.white,[s*.105,.16,.272],[.012,.012,.006]);
    const ear=ball(C.brown,[s*.27,.02,-.02],[.065,.2,.11]);ear.rotation.z=s*.25;ear.name='ear';ear.userData.s=s;
  }
  // upper muzzle with the nose on top; lower jaw below; they part when it barks
  const upper=new THREE.Group();upper.position.set(0,.02,.17);head.add(upper);
  ball(C.beige,[0,.03,.1],[.16,.08,.15],upper);
  ball(C.black,[0,.09,.235],[.055,.04,.035],upper);
  const lower=new THREE.Group();lower.position.set(0,-.13,.17);head.add(lower);
  ball(C.beige,[0,-.05,.07],[.14,.065,.14],lower);
  ball(C.pink,[0,-.01,.17],[.05,.015,.05],lower);
  // the barrel mouth: a dark round opening with a glowing core and a gold rim, facing straight ahead
  const horn=new THREE.Group();horn.position.set(0,-.085,.35);head.add(horn);
  add(cyl(.1,.085,.1,24,true),C.mouth,[0,0,-.02],[0,0,0],[1,1,1],horn,{side:THREE.DoubleSide,flatShading:false});
  const core=add(G('Circle',.085,24),C.glow,[0,0,-.06],[0,0,0],[1,1,1],horn,{emissive:C.glow,emissiveIntensity:.6,flatShading:false});
  const rim=add(G('Torus',.1,.018,8,28),C.yellow,[0,0,.03],[0,0,0],[1,1,1],horn,{flatShading:false,metalness:.4});
  root.position.y = -0.32; root.position.z = -0.0;   // barrel on the holder line
  return { object: root,
    /** r: 1 right after a shot, falling to 0. Snaps the jaw, pulses the horn and flaps the ears. */
    pose(r) { const snap = Math.sin(Math.min(1, r) * Math.PI * 0.5);
      upper.rotation.x = -snap * .25; lower.rotation.x = snap * .3;
      horn.scale.setScalar(1 + snap * .3); core.material.emissiveIntensity = .6 + snap * 2.5; rim.position.z = .03 + snap * .03;
      head.position.z = .48 - snap * .04;
      head.children.forEach(c => { if (c.name === 'ear') c.rotation.z = c.userData.s * (.25 + snap * .6); }); } };
}
return { createBlaster };
})();
function buildWeaponModel(type) {
  const w = new THREE.Group();
  let grips = DEFAULT_GRIPS, muzzle = 0.9;
  const plastic = c => stdM(c, { roughness: 0.38, metalness: 0.05 });
  if (type === 'blaster') {
    // sized and pushed forward so it pokes out past the dogs' big heads in the top-down view
    const bl = BBL.createBlaster(), S = 0.78, OZ = 0.42, holderPivot = new THREE.Group(); holderPivot.scale.setScalar(S); holderPivot.position.z = OZ; holderPivot.add(bl.object); w.add(holderPivot);
    w.userData.barker = bl; bl.pose(0);
    grips = { r: [0.05, -0.27, 0.12], l: [-0.17, -0.15, 0.42] }; muzzle = 0.88 * S + OZ;
  } else if (type === 'blaster_old') {
    rotX(mk(cylG(0.15, 0.18, 0.6, 20), plastic(0xff8a1f), 0, 0, 0.18, w));
    for (const z of [0.0, 0.16, 0.32]) mk(torG(0.185, 0.03, 20), stdM(0x3fa7ff, { emissive: 0x0a3a66, roughness: 0.3 }), 0, 0, z, w);
    const head = mk(sphG(0.21, 20), plastic(0x8d5524), 0, 0.02, 0.58, w); head.scale.set(1, 0.95, 1.05);
    rotX(mk(cylG(0.1, 0.13, 0.22, 16), plastic(0xd9b38c), 0, -0.02, 0.78, w));
    mk(sphG(0.07, 12), DARK(), 0, 0.0, 0.9, w).scale.set(1.3, 1, 0.8);
    for (const sx of [-1, 1]) { const ear = mk(capG(0.06, 0.18, 4, 8), plastic(0x5d3a1a), sx * 0.2, -0.02, 0.55, w); ear.rotation.z = sx * 0.35; ear.scale.z = 0.5; mk(sphG(0.045, 10), stdM(0xffffff, { roughness: 0.2 }), sx * 0.09, 0.12, 0.72, w, false); mk(sphG(0.025, 8), DARK(), sx * 0.09, 0.13, 0.76, w, false); }
    const grip = mk(capG(0.055, 0.2, 4, 10), stdM(0xf5f0e1, { roughness: 0.45 }), 0.0, -0.2, -0.02, w); grip.rotation.x = -0.25;
    for (const sx of [-1, 1]) mk(sphG(0.06, 10), stdM(0xf5f0e1, { roughness: 0.45 }), sx * 0.05, -0.36, -0.06, w);
    mk(torG(0.07, 0.015, 12), DARK(), 0, -0.14, 0.08, w).rotation.y = Math.PI / 2;
    grips = { r: [0.0, -0.22, -0.03], l: [-0.06, -0.12, 0.3] }; muzzle = 0.95;
  } else if (type === 'kibble') {
    rotX(mk(cylG(0.19, 0.22, 0.78, 22), plastic(0xd63031), 0, 0, 0.3, w));
    mk(torG(0.22, 0.05, 22), plastic(0xffffff), 0, 0, 0.7, w);
    mk(new THREE.CircleGeometry(0.18, 18), DARK(), 0, 0, 0.71, w, false);
    const bowl = mk(cylG(0.25, 0.17, 0.18, 22, true), stdM(0x0984e3, { roughness: 0.35, side: THREE.DoubleSide }), 0, 0.27, 0.12, w);
    mk(torG(0.25, 0.03, 22), stdM(0x74b9ff, { roughness: 0.3 }), 0, 0.36, 0.12, w).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i * 2.4, rr = (i % 4) * 0.05; mk(new THREE.DodecahedronGeometry(0.05), stdM(0x8d5524, { roughness: 0.7 }), Math.cos(a) * rr, 0.33 + (i % 3) * 0.02, 0.12 + Math.sin(a) * rr, w); }
    rotX(mk(capG(0.12, 0.25, 4, 12), plastic(0x2d3436), 0, -0.02, -0.25, w));
    const grip = mk(capG(0.06, 0.16, 4, 10), plastic(0x2d3436), 0, -0.22, 0.0, w); grip.rotation.x = -0.3;
    for (const sx of [-1, 1]) { mk(sphG(0.045, 10), plastic(0xffffff), sx * 0.21, 0.02, 0.3, w); [[-0.04, 0.06], [0, 0.08], [0.04, 0.06]].forEach(([dz, dy]) => mk(sphG(0.02, 8), plastic(0xffffff), sx * 0.21, 0.02 + dy, 0.3 + dz, w)); }
    grips = { r: [0.0, -0.25, -0.02], l: [-0.1, -0.16, 0.42] }; muzzle = 0.75;
  } else if (type === 'tennis') {
    rotX(mk(cylG(0.045, 0.045, 0.95, 12), plastic(0x0984e3), 0, 0, 0.35, w));
    rotX(mk(capG(0.075, 0.24, 4, 12), stdM(0xff7f2a, { roughness: 0.9 }), 0, 0, -0.15, w));
    const cup = mk(new THREE.SphereGeometry(0.21, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0xff7f2a, { roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0.84, w); cup.rotation.x = -Math.PI / 2;
    const ball = new THREE.MeshStandardMaterial({ map: tennisTex().map, roughness: 0.95 });
    mk(sphG(0.18, 18), ball, 0, 0, 0.92, w);
    for (const z of [0.2, 0.42]) { mk(sphG(0.11, 14), ball, 0, 0.14, z, w); mk(torG(0.05, 0.015, 10), plastic(0x2d3436), 0, 0.05, z, w).rotation.x = Math.PI / 2; }
    grips = { r: [0.03, -0.06, -0.14], l: [-0.05, -0.05, 0.34] }; muzzle = 0.95;
  } else if (type === 'squeaky') {
    rotX(mk(cylG(0.17, 0.17, 0.92, 22), plastic(0xffd23f), 0, 0.06, 0.22, w));
    for (const z of [-0.12, 0.42]) mk(torG(0.175, 0.03, 22), plastic(0xff8c1a), 0, 0.06, z, w);
    const d = buildDuck(0.75); d.position.set(0, 0.18, 0.72); w.add(d);
    const fin = mk(coneG(0.16, 0.2, 4), plastic(0xff8c1a), 0, 0.06, -0.32, w); fin.rotation.x = -Math.PI / 2;
    mk(boxG(0.05, 0.08, 0.16), DARK(), 0, 0.27, 0.1, w);
    for (const z of [0.02, 0.4]) { const gr = mk(capG(0.05, 0.12, 4, 8), plastic(0x2d3436), 0, -0.17, z, w); gr.rotation.x = -0.2; }
    grips = { r: [0.0, -0.25, 0.02], l: [-0.02, -0.24, 0.4] }; muzzle = 0.95;
  } else if (type === 'bone') {
    const bm = stdM(0xf5f0e1, { roughness: 0.45 });
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(0, 0, 0.25); arm.rotation.y = sx * 0.75; w.add(arm);
      rotX(mk(capG(0.07, 0.5, 4, 10), bm, 0, 0, 0.3, arm));
      for (const k of [-1, 1]) mk(sphG(0.1, 12), bm, k * 0.07, 0, 0.62, arm);
    }
    mk(torG(0.1, 0.035, 14), stdM(0xd63031, { roughness: 0.6 }), 0, 0, 0.25, w).rotation.x = Math.PI / 2;
    grips = { r: [0.06, -0.04, 0.2], l: [-0.14, 0.0, 0.4] }; muzzle = 0.7;
  }
  const extra = buildWeaponModel2(type, w); if (extra) { grips = extra.grips; muzzle = extra.muzzle; }
  w.userData.grips = grips; w.userData.muzzle = muzzle;
  return w;
}


// Point an arm (shoulder pivot, hanging along -Y) at a target in the dog's own space
const _v3 = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
function aimArm(arm, tx, ty, tz, len, maxStretch = 1.35) {
  if (arm.userData.ik) return ikArm(arm, tx, ty, tz);
  _v3.set(tx - arm.position.x, ty - arm.position.y, tz - arm.position.z);
  const d = _v3.length(); _v3.normalize();
  arm.quaternion.setFromUnitVectors(_down, _v3);
  arm.scale.set(1, clamp(d / len, 0.7, maxStretch), 1);
}
const _ikP = new THREE.Vector3(), _ikX = new THREE.Vector3(), _ikY = new THREE.Vector3(), _ikZ = new THREE.Vector3(), _ikM = new THREE.Matrix4();
function ikArm(arm, tx, ty, tz) {
  const a = arm.userData.ik.a, el = arm.userData.elbow;
  _v3.set(tx - arm.position.x, ty - arm.position.y, tz - arm.position.z);
  const reach = clamp(_v3.length(), 0.25 * a, 1.96 * a); _v3.normalize();
  const al = Math.acos(clamp(reach / (2 * a), -1, 1));
  arm.scale.set(1, 1, 1);
  // elbows point out and down, so the arm goes round the chest instead of through it
  _ikP.set((arm.position.x < 0 ? -1 : 1) * 0.95, -0.75, -0.25); _ikP.addScaledVector(_v3, -_ikP.dot(_v3)).normalize();
  const c = Math.cos(al), n = Math.sin(al);
  _ikY.copy(_v3).multiplyScalar(-c).addScaledVector(_ikP, -n);             // the upper arm hangs along -Y
  _ikZ.copy(_ikP).multiplyScalar(c).addScaledVector(_v3, -n);              // back of the paw faces the elbow side
  _ikX.crossVectors(_ikY, _ikZ);
  arm.quaternion.setFromRotationMatrix(_ikM.makeBasis(_ikX, _ikY, _ikZ));
  if (el) el.rotation.set(2 * al, 0, 0);
}
var poseArms;      // set up further down

const projGeo = { wave: torG(0.32, 0.07, 22), wave2: torG(0.2, 0.04, 18), kibble: new THREE.DodecahedronGeometry(0.13), tennis: sphG(0.24, 18), trail: sphG(0.12, 8), flash: sphG(0.45, 12) };
const additive = c => basicM(c, { transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
function buildProjectile(type) {
  const p2 = buildProjectile2(type); if (p2) return p2;
  if (type === 'blaster') { const g = new THREE.Group(); g.add(new THREE.Mesh(projGeo.wave, additive(0xfff27a))); const w2 = new THREE.Mesh(projGeo.wave2, additive(0x7ad8ff)); w2.position.z = -0.25; g.add(w2); return g; }
  if (type === 'kibble') return mk(projGeo.kibble, stdM(0x8d5524, { roughness: 0.6 }));
  if (type === 'tennis') return mk(projGeo.tennis, new THREE.MeshStandardMaterial({ map: tennisTex().map, roughness: 0.95, emissive: 0x222a00 }));
  if (type === 'squeaky') return buildDuck(1);
  if (type === 'bomb') return buildBomb(1);
  const b = buildWeaponModel('bone'); b.scale.setScalar(0.8); return b;
}

function buildPickupModel(type) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  if (type === 'treat') {
    const red = stdM(0xff4d6d, { roughness: 0.25, emissive: 0x660011 });
    mk(sphG(0.34, 18), red, -0.24, 0.12, 0, inner); mk(sphG(0.34, 18), red, 0.24, 0.12, 0, inner);
    const c = mk(coneG(0.5, 0.65, 20), red, 0, -0.28, 0, inner); c.rotation.z = Math.PI;
  } else if (type === 'bomb') {
    const a = buildBomb(1.1); a.position.x = -0.3; inner.add(a);
    const b = buildBomb(1.1); b.position.set(0.32, 0.1, 0.1); inner.add(b);
  } else {
    const w = buildWeaponModel(type); w.scale.setScalar(1.7); w.position.z = -0.6; w.rotation.y = 0; inner.add(w);
  }
  inner.position.y = 1.1;
  const info = PICKUP_INFO[type];
  const ring = new THREE.Mesh(cachedGeo('ring0.8, 1.05, 36', () => new THREE.RingGeometry(0.8, 1.05, 36)), basicM(info.color, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const beam = new THREE.Mesh(cylG(0.9, 0.9, 2.4, 24, true), basicM(info.color, { transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 1.2; g.add(beam);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(info.label, '#' + info.color.toString(16).padStart(6, '0')), depthWrite: false, transparent: true }));
  spr.scale.set(5.6, 1.05, 1); spr.position.y = 3.0; spr.renderOrder = 5; g.add(spr);
  return { group: g, inner };
}


// ---------------------------------------------------------------------
// 6b. MORE MODELS: breed faces, cosmetics, new weapons, cats, mailman,
//     objectives and hazards
// ---------------------------------------------------------------------
function buildDog(cfg, collarColor) {
  // chibi proportions: big round head, big glossy eyes, small button snout, soft round body
  const g = new THREE.Group();
  const ft = furTex(cfg);
  const fur = new THREE.MeshStandardMaterial({ map: ft.map, normalMap: ft.normalMap, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.85 });
  const belly = new THREE.MeshStandardMaterial({ color: cfg.belly, normalMap: ft.normalMap, normalScale: new THREE.Vector2(0.1, 0.1), roughness: 0.88 });
  const mask = cfg.mask ? new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.8 }) : belly;
  const dark = stdM(0x2a1a14, { roughness: 0.5 }), eyeW = stdM(0xffffff, { roughness: 0.1 }), pink = stdM(0xff8fab, { roughness: 0.45 });
  const blushM = new THREE.MeshBasicMaterial({ color: 0xff7aa2, transparent: true, opacity: 0.38, depthWrite: false });
  const padM = stdM(0xf48fb1, { roughness: 0.5 });
  const iris = stdM({ Corgi: 0x4a2c14, Shiba: 0x6b4210, Pug: 0x2e1d12, Golden: 0x5a3518 }[cfg.name] || 0x3a2416, { roughness: 0.08 });
  const L = cfg.leg, hipY = L + 0.25, name = cfg.name;
  const parts = { ears: [] };

  parts.legs = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(0.32 * s, hipY, 0); g.add(piv);
    const th = L * 0.5, sh = L - th;
    mk(capG(0.23, Math.max(0.02, th - 0.12), 10, 24), fur, 0, -th / 2, 0, piv);
    const knee = new THREE.Group(); knee.position.y = -th; piv.add(knee); piv.userData.knee = knee;
    mk(sphG(0.21, 24), fur, 0, 0, 0, knee);
    mk(capG(0.2, Math.max(0.02, sh - 0.12), 10, 24), fur, 0, -sh / 2, 0, knee);
    const paw = mk(sphG(0.27, 32), belly, 0, -sh - 0.08, 0.08, knee); paw.scale.set(1.05, 0.62, 1.25);
    for (const tx of [-0.11, 0, 0.11]) mk(sphG(0.075, 16), belly, tx, -sh - 0.1, 0.36, knee);
    const pad = mk(sphG(0.1, 16), padM, 0, -sh - 0.25, 0.1, knee, false); pad.scale.set(1.2, 0.3, 1.2);
    return piv;
  });
  const torso = new THREE.Group(); torso.position.y = hipY; g.add(torso);
  const body = mk(capG(0.56, 0.34, 16, 36), fur, 0, 0.52, 0, torso); body.scale.set(1.08, 1, 0.92);
  const chest = mk(sphG(0.44, 36), belly, 0, 0.58, 0.3, torso); chest.scale.set(0.8, 0.95, 0.5);
  if (name === 'Golden' || name === 'Corgi') for (let i = 0; i < 5; i++) { const t = mk(sphG(0.1, 14), belly, (i - 2) * 0.12, 0.82 - Math.abs(i - 2) * 0.04, 0.44, torso); t.scale.set(1, 1.3, 0.6); }
  const collar = mk(torG(0.39, 0.075, 40), stdM(collarColor, { roughness: 0.35, metalness: 0.2 }), 0, 1.06, 0.02, torso); collar.rotation.x = Math.PI / 2;
  const tag = mk(cylG(0.1, 0.1, 0.035, 28), GOLD(), 0, 0.93, 0.4, torso); tag.rotation.x = Math.PI / 2;
  parts.torso = torso;

  // ---- head ----
  const head = new THREE.Group(); head.position.set(0, hipY + 1.74, 0.04); g.add(head);
  const skull = mk(sphG(0.6, 56), fur, 0, 0, 0, head); skull.scale.set(1.04, 0.93, 0.95);
  const muzLen = { Golden: 1.15, Pug: 0.55, Shiba: 1.0, Corgi: 1.0, Dachshund: 1.25, Husky: 1.05, Bulldog: 0.6, Poodle: 1.0 }[name] || 1.0;
  for (const sx of [-1, 1]) { const ch = mk(sphG(0.24, 32), belly, sx * 0.17, -0.22, 0.38, head); ch.scale.set(1, 0.85, 0.85); }
  const muzzle = mk(sphG(0.24, 40), mask, 0, -0.2, 0.46 + 0.04 * muzLen, head); muzzle.scale.set(1.15, 0.78, 0.9 * muzLen);
  const noseZ = 0.62 + 0.13 * muzLen;
  const nose = mk(sphG(0.085, 28), stdM(0x1a1210, { roughness: 0.08 }), 0, -0.1, noseZ, head); nose.scale.set(1.45, 0.95, 0.85);
  mk(sphG(0.025, 10), basicM(0xffffff), 0.035, -0.07, noseZ + 0.07, head, false);
  // little "w" mouth
  for (const sx of [-1, 1]) { const m = mk(new THREE.TorusGeometry(0.045, 0.013, 8, 20, Math.PI), dark, sx * 0.045, -0.23, noseZ - 0.06, head, false); m.rotation.set(-0.3, 0, Math.PI); }
  parts.mouth = new THREE.Group(); parts.mouth.position.set(0, -0.27, noseZ - 0.08); head.add(parts.mouth);
  const tongueOut = name === 'Golden' || name === 'Pug' || name === 'Husky' || name === 'Bulldog';
  const tongue = mk(capG(0.06, 0.07, 8, 16), pink, 0, tongueOut ? -0.06 : -0.02, 0.03, parts.mouth); tongue.rotation.x = 1.35; tongue.scale.set(1.25, tongueOut ? 1 : 0.55, 0.5);
  for (const sx of [-1, 1]) { const b = mk(new THREE.CircleGeometry(0.1, 24), blushM, sx * 0.36, -0.13, 0.43, head, false); b.rotation.y = sx * 0.62; b.scale.y = 0.62; }

  parts.eyes = []; parts.brows = [];
  const eyeScale = name === 'Pug' || name === 'Bulldog' ? 1.08 : 1;
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.23, 0.02, 0.5); eg.rotation.y = sx * 0.32; head.add(eg);
    if (name === 'Shiba') eg.rotation.z = sx * -0.12;
    eg.scale.set(eyeScale, eyeScale * 1.08, eyeScale * 0.55);
    mk(sphG(0.135, 40), eyeW, 0, 0, 0, eg, false);
    mk(sphG(0.122, 40), iris, 0, -0.005, 0.035, eg, false);
    mk(sphG(0.078, 32), stdM(0x080404, { roughness: 0.05 }), 0, -0.01, 0.07, eg, false);
    mk(sphG(0.042, 16), basicM(0xffffff), sx * -0.035, 0.045, 0.125, eg, false);
    mk(sphG(0.018, 12), basicM(0xffffff), sx * 0.04, -0.045, 0.125, eg, false);
    parts.eyes.push(eg);
    const brow = mk(sphG(0.05, 16), stdM(name === 'Shiba' || name === 'Husky' ? 0xffffff : cfg.patch ? new THREE.Color(cfg.patch).getHex() : 0x5a4030), sx * 0.22, 0.24, 0.5, head, false);
    brow.scale.set(1.5, 0.75, 0.5); brow.rotation.z = sx * -0.15; parts.brows.push(brow);
    let ear;
    if (cfg.ears === 'tall') { ear = new THREE.Group(); ear.position.set(sx * 0.34, 0.5, -0.05); ear.rotation.z = -sx * 0.32; const e = mk(coneG(0.23, 0.58, 32), fur, 0, 0, 0, ear); e.scale.z = 0.7; const inr = mk(coneG(0.15, 0.4, 24), pink, 0, -0.04, 0.07, ear); inr.scale.z = 0.5; }
    else if (cfg.ears === 'pointy') { ear = new THREE.Group(); ear.position.set(sx * 0.33, 0.47, -0.04); ear.rotation.z = -sx * 0.42; const e = mk(coneG(0.2, 0.44, 32), fur, 0, 0, 0, ear); e.scale.z = 0.7; const inr = mk(coneG(0.12, 0.3, 24), stdM(0xfde4ec), 0, -0.04, 0.06, ear); inr.scale.z = 0.5; }
    else if (cfg.ears === 'button') { ear = mk(sphG(0.2, 32), mask, sx * 0.46, 0.3, 0.04, head); ear.scale.set(1, 0.55, 0.85); ear.rotation.z = sx * 0.8; }
    else {
      ear = new THREE.Group(); ear.position.set(sx * 0.55, 0.04, -0.02); ear.rotation.z = sx * 0.28;
      const em = stdM(new THREE.Color(cfg.patch || '#c2932a').getHex(), { roughness: 0.9 });
      const e1 = mk(sphG(0.22, 32), em, 0, -0.2, 0, ear); e1.scale.set(0.75, 1.35, 0.45);
    }
    if (ear.parent !== head) head.add(ear);
    parts.ears.push(ear);
  }
  if (name === 'Corgi') { const blaze = mk(sphG(0.12, 24), belly, 0, 0.26, 0.47, head, false); blaze.scale.set(0.7, 1.6, 0.4); blaze.rotation.x = -0.4; }
  if (name === 'Pug') { const w = mk(new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI), stdM(0x6b5040), 0, 0.3, 0.5, head, false); w.rotation.x = -0.4; }
  if (name === 'Golden') { const tuft = mk(sphG(0.2, 24), fur, 0, 0.47, 0.05, head); tuft.scale.set(1.3, 0.5, 1); }
  if (name === 'Shiba') for (const sx of [-1, 1]) { const m = mk(sphG(0.2, 24), belly, sx * 0.26, -0.18, 0.3, head); m.scale.set(1, 0.9, 0.8); }
  parts.head = head;
  parts.cos = new THREE.Group(); parts.cos.position.y = 0.06; parts.cos.scale.setScalar(1.12); head.add(parts.cos);
  parts.neckCos = new THREE.Group(); parts.neckCos.position.y = hipY + 1.06; g.add(parts.neckCos);

  parts.arms = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(0.58 * s, hipY + 0.95, 0.05); g.add(piv);
    mk(sphG(0.17, 20), fur, 0, -0.02, 0, piv);
    mk(capG(0.155, 0.2, 10, 24), fur, 0, -0.2, 0, piv);
    const elbow = new THREE.Group(); elbow.position.y = -0.38; piv.add(elbow); piv.userData.elbow = elbow;
    mk(sphG(0.145, 20), fur, 0, 0, 0, elbow);
    mk(capG(0.14, 0.18, 10, 24), fur, 0, -0.17, 0, elbow);
    mk(sphG(0.2, 28), belly, 0, -0.38, 0, elbow);
    return piv;
  });
  const holder = new THREE.Group(); holder.position.set(0, hipY + 0.72, 0.52); g.add(holder);
  parts.holder = holder;
  const bombHand = buildBomb(0.75); bombHand.visible = false; g.add(bombHand); parts.bombHand = bombHand;

  const tail = new THREE.Group(); tail.position.set(0, hipY + 0.35, -0.46); g.add(tail);
  if (name === 'Pug') { const t = mk(new THREE.TorusGeometry(0.14, 0.075, 16, 32, Math.PI * 1.6), fur, 0, 0.1, -0.1, tail); t.rotation.y = Math.PI / 2; }
  else if (name === 'Shiba') { const t = mk(new THREE.TorusGeometry(0.22, 0.11, 16, 36, Math.PI * 1.5), fur, 0, 0.32, -0.05, tail); t.rotation.set(0, Math.PI / 2, 0.4); mk(sphG(0.11, 20), belly, 0, 0.55, 0.05, tail); }
  else {
    let parent = tail; const segs = name === 'Golden' ? 4 : 3, segLen = cfg.tail / segs + 0.08;
    for (let i = 0; i < segs; i++) {
      const seg = new THREE.Group(); seg.position.z = i ? -segLen : 0; seg.rotation.x = i ? 0.28 : 0.55; parent.add(seg);
      const r = (name === 'Golden' ? 0.15 : 0.12) * (1 - i * 0.1);
      const m = mk(capG(r, segLen * 0.7, 8, 18), fur, 0, 0, -segLen / 2, seg); m.rotation.x = Math.PI / 2;
      if (i === segs - 1) mk(sphG(r * 1.15, 18), name === 'Golden' || name === 'Husky' ? belly : fur, 0, 0, -segLen, seg);
      parent = seg;
    }
  }
  parts.tail = tail;

  const ring = new THREE.Mesh(cachedGeo('ring1.25, 1.5, 48', () => new THREE.RingGeometry(1.25, 1.5, 48)), new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
  g.add(ring);
  const ptr = mk(coneG(0.3, 0.6, 4), basicM(0xffffff), 0, 0.06, 1.85, g, false);
  ptr.rotation.x = Math.PI / 2;
  const base = cfg.scale * 1.15;
  g.scale.setScalar(base);
  return { group: g, parts, mats: [fur, belly], ring, ptr, hipY, armLen: 0.8, baseScale: base, blinkT: rand(60, 240) };
}

// ---- cosmetics ----
function applyCosmetics(m, cos) {
  if (!m || !cos) return;
  const h = m.parts.cos, n = m.parts.neckCos;
  while (h.children.length) h.remove(h.children[0]);
  while (n.children.length) n.remove(n.children[0]);
  const hat = cos.hat, gl = cos.glasses, bd = cos.band;
  if (hat === 'party') { const c = mk(coneG(0.2, 0.5, 18), new THREE.MeshStandardMaterial({ map: canvasTex('partyhat', 64, 64, c2 => { for (let i = 0; i < 8; i++) { c2.fillStyle = i % 2 ? '#ff4081' : '#ffeb3b'; c2.fillRect(i * 8, 0, 8, 64); } }) }), 0.08, 0.6, 0, h); c.rotation.z = -0.2; mk(sphG(0.06, 8), stdM(0xffffff), 0.13, 0.86, 0, h); }
  else if (hat === 'beanie') { const b = mk(new THREE.SphereGeometry(0.46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0x1e88e5, { roughness: 0.95 }), 0, 0.14, -0.02, h); b.scale.set(1.05, 0.8, 1); mk(torG(0.44, 0.06, 20), stdM(0x1565c0), 0, 0.16, -0.02, h).rotation.x = Math.PI / 2; mk(sphG(0.09, 10), stdM(0xffffff), 0, 0.52, -0.02, h); }
  else if (hat === 'cowboy') { mk(cylG(0.62, 0.62, 0.04, 24), stdM(0x8d5524), 0, 0.42, 0, h); const top = mk(cylG(0.28, 0.33, 0.32, 20), stdM(0x8d5524), 0, 0.6, 0, h); mk(torG(0.31, 0.03, 20), stdM(0x3e2723), 0, 0.47, 0, h).rotation.x = Math.PI / 2; }
  else if (hat === 'tophat') { mk(cylG(0.45, 0.45, 0.04, 24), DARK(), 0, 0.42, 0, h); mk(cylG(0.28, 0.28, 0.5, 20), DARK(), 0, 0.68, 0, h); mk(cylG(0.285, 0.285, 0.08, 20), stdM(0xd32f2f), 0, 0.48, 0, h); }
  else if (hat === 'propeller') { const cap = mk(new THREE.SphereGeometry(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0xffeb3b), 0, 0.28, 0, h); const prop = new THREE.Group(); prop.position.y = 0.72; h.add(prop); mk(cylG(0.02, 0.02, 0.1, 6), DARK(), 0, -0.05, 0, prop); for (const s of [-1, 1]) mk(boxG(0.36, 0.02, 0.08), stdM(s > 0 ? 0xf44336 : 0x2196f3), s * 0.18, 0, 0, prop); h.userData.prop = prop; }
  else if (hat === 'crown') { const c = mk(cylG(0.3, 0.32, 0.2, 10, true), GOLD(), 0, 0.5, 0, h); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mk(coneG(0.06, 0.16, 6), GOLD(), Math.cos(a) * 0.3, 0.66, Math.sin(a) * 0.3, h); mk(sphG(0.04, 8), stdM(0xe91e63, { roughness: 0.1 }), Math.cos(a) * 0.31, 0.5, Math.sin(a) * 0.31, h); } }
  if (gl === 'shades') { for (const sx of [-1, 1]) { const l = mk(cylG(0.12, 0.12, 0.03, 16), stdM(0x111111, { roughness: 0.05, metalness: 0.5 }), sx * 0.2, 0.08, 0.5, h, false); l.rotation.x = Math.PI / 2; } mk(boxG(0.2, 0.025, 0.025), DARK(), 0, 0.12, 0.5, h, false); }
  else if (gl === 'monocle') { const r = mk(torG(0.1, 0.015, 16), GOLD(), 0.2, 0.08, 0.52, h, false); mk(cylG(0.004, 0.004, 0.35, 4), GOLD(), 0.27, -0.1, 0.48, h, false).rotation.z = 0.3; }
  else if (gl === 'nerd') { for (const sx of [-1, 1]) mk(torG(0.11, 0.02, 14), DARK(), sx * 0.2, 0.08, 0.51, h, false); mk(boxG(0.16, 0.03, 0.03), DARK(), 0, 0.1, 0.52, h, false); }
  if (bd && bd !== 'none') {
    const col = { red: 0xe53935, blue: 0x1e88e5, camo: 0x556b2f, gold: 0xffc93c }[bd] || 0xe53935;
    const mat = bd === 'gold' ? GOLD() : stdM(col, { roughness: 0.9 });
    const tri = mk(coneG(0.32, 0.45, 3), mat, 0, -0.15, 0.32, n, false); tri.rotation.set(Math.PI, 0, 0); tri.scale.z = 0.25;
    if (bd === 'camo') for (let i = 0; i < 4; i++) mk(sphG(0.06, 6), stdM(0x3b2f1e), rand(-0.12, 0.12), rand(-0.25, -0.05), 0.36, n, false);
  }
}

// ---- new weapon models ----
function buildWeaponModel2(type, w) {
  const plastic = c => stdM(c, { roughness: 0.38, metalness: 0.05 });
  if (type === 'frisbee') {
    rotX(mk(capG(0.1, 0.55, 4, 12), plastic(0x37474f), 0, 0, 0.2, w));
    for (let i = 0; i < 3; i++) mk(cylG(0.24, 0.26, 0.05, 22), plastic([0xff5252, 0xffeb3b, 0x40c4ff][i]), 0, 0.12 + i * 0.055, 0.25, w);
    const arm = mk(boxG(0.06, 0.06, 0.5), plastic(0xff5252), 0, 0.05, 0.6, w);
    return { grips: { r: [0.02, -0.12, 0.0], l: [-0.08, -0.08, 0.38] }, muzzle: 0.9 };
  }
  if (type === 'flea') {
    rotX(mk(cylG(0.11, 0.11, 0.55, 14), plastic(0x6d4c41), 0, 0, 0.25, w));
    for (let i = 0; i < 9; i++) mk(boxG(0.012, 0.12, 0.012), plastic(0xffffff), 0, -0.14, 0.02 + i * 0.055, w);
    const jar = mk(cylG(0.12, 0.12, 0.22, 14), new THREE.MeshPhysicalMaterial({ color: 0xccffcc, transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 0.2, 0.15, w);
    for (let i = 0; i < 7; i++) mk(sphG(0.02, 5), DARK(), rand(-0.07, 0.07), 0.15 + rand(0, 0.1), 0.15 + rand(-0.07, 0.07), w, false);
    rotX(mk(cylG(0.035, 0.035, 0.2, 8), DARK(), 0, 0, 0.62, w));
    const grip = mk(capG(0.05, 0.14, 4, 8), plastic(0x3e2723), 0, -0.2, -0.02, w); grip.rotation.x = -0.25;
    return { grips: { r: [0.0, -0.22, -0.03], l: [-0.06, -0.06, 0.38] }, muzzle: 0.75 };
  }
  if (type === 'hose') {
    const red = stdM(0xd63031, { roughness: 0.35, metalness: 0.3 });
    mk(capG(0.17, 0.25, 6, 14), red, 0, 0.0, -0.05, w);
    mk(cylG(0.08, 0.08, 0.1, 10), GOLD(), 0, 0.27, -0.05, w);
    const hose = mk(new THREE.TorusGeometry(0.2, 0.04, 8, 16, Math.PI), stdM(0xffeb3b, { roughness: 0.6 }), 0, -0.05, 0.2, w); hose.rotation.y = Math.PI / 2;
    rotX(mk(cylG(0.045, 0.07, 0.45, 12), M.metal('brass', '#c9a227'), 0, 0.02, 0.55, w));
    return { grips: { r: [0.06, -0.1, -0.05], l: [-0.05, -0.02, 0.45] }, muzzle: 0.82 };
  }
  if (type === 'sniper') {
    const wood = M.plank('rifle', '#8d5524');
    rotX(mk(boxG(0.09, 0.9, 0.12), wood, 0, 0, 0.1, w));
    rotX(mk(cylG(0.035, 0.035, 0.7, 10), M.metal('barrel2', '#424242'), 0, 0.05, 0.75, w));
    rotX(mk(cylG(0.06, 0.06, 0.38, 12), DARK(), 0, 0.16, 0.25, w));
    mk(sphG(0.065, 10), stdM(0x66ccff, { roughness: 0.05, metalness: 0.3 }), 0, 0.16, 0.44, w, false);
    const acorn = mk(sphG(0.07, 10), stdM(0xa0522d), 0.1, 0.0, 0.2, w); mk(new THREE.SphereGeometry(0.075, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0x5d4037), 0.1, 0.03, 0.2, w);
    const tail = mk(capG(0.07, 0.25, 4, 8), stdM(0xc56a2d, { roughness: 0.95 }), 0, 0.05, -0.38, w); tail.rotation.x = 1.1;
    return { grips: { r: [0.0, -0.14, 0.02], l: [-0.06, -0.06, 0.5] }, muzzle: 1.1 };
  }
  return null;
}
function buildProjectile2(type) {
  if (type === 'frisbee') { const g = new THREE.Group(); mk(cylG(0.32, 0.36, 0.07, 22), stdM(0xff5252, { roughness: 0.4 }), 0, 0, 0, g); mk(torG(0.33, 0.03, 22), stdM(0xffffff), 0, 0.02, 0, g).rotation.x = Math.PI / 2; return g; }
  if (type === 'flea') return mk(sphG(0.09, 6), stdM(0x3e2723, { roughness: 0.6 }), 0, 0, 0, null, false);
  if (type === 'hose') { const m = new THREE.Mesh(sphG(0.16, 8), new THREE.MeshStandardMaterial({ color: 0x81d4fa, transparent: true, opacity: 0.7, roughness: 0.05 })); return m; }
  if (type === 'sniper') { const g = new THREE.Group(); mk(sphG(0.12, 10), stdM(0xa0522d), 0, 0, 0, g).scale.set(1, 1, 1.3); mk(new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), stdM(0x5d4037), 0, 0, -0.05, g).rotation.x = -Math.PI / 2; return g; }
  if (type === 'stink') { const g = buildBomb(1); g.children[0].material = stdM(0x7cb342, { roughness: 0.6 }); return g; }
  if (type === 'cluster') { const g = new THREE.Group(); const tm = new THREE.MeshStandardMaterial({ map: tennisTex().map }); for (let i = 0; i < 4; i++) mk(sphG(0.16, 12), tm, Math.cos(i * 1.6) * 0.14, (i % 2) * 0.12, Math.sin(i * 1.6) * 0.14, g); return g; }
  if (type === 'bomblet') return mk(sphG(0.17, 12), new THREE.MeshStandardMaterial({ map: tennisTex().map, emissive: 0x332200 }));
  if (type === 'hairball') { const m = mk(new THREE.IcosahedronGeometry(0.3, 1), stdM(0x8d6e63, { roughness: 1, flatShading: true })); return m; }
  return null;
}

// ---- cats & mailman ----
const NPC_TYPES = {
  cat: { hp: 40, speed: 0.11, dmg: 12, r: 0.8, scale: 1 },
  fatcat: { hp: 130, speed: 0.075, dmg: 20, r: 1.1, scale: 1.45 },
  boss: { hp: 700, speed: 0.07, dmg: 30, r: 1.9, scale: 2.6, ranged: true },
  mailman: { hp: 90, speed: 0.13, dmg: 16, r: 0.9, scale: 1, life: 720 },
};
const NPC_KEYS = Object.keys(NPC_TYPES);
function buildNpcModel(type, seed = 0) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const parts = { legs: [] };
  if (type === 'mailman') {
    const blue = stdM(0x1e3a8a, { roughness: 0.7 }), skin = stdM(0xf1c27d, { roughness: 0.7 });
    for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.22, 1.0, 0); inner.add(l); mk(capG(0.15, 0.6, 4, 10), stdM(0x1e293b), 0, -0.5, 0, l); mk(boxG(0.22, 0.12, 0.38), DARK(), 0, -0.95, 0.06, l); parts.legs.push(l); }
    mk(capG(0.38, 0.6, 6, 14), blue, 0, 1.5, 0, inner);
    mk(sphG(0.3, 16), skin, 0, 2.3, 0, inner);
    mk(cylG(0.32, 0.32, 0.15, 16), blue, 0, 2.55, 0, inner); mk(boxG(0.4, 0.04, 0.25), DARK(), 0, 2.5, 0.25, inner);
    mk(boxG(0.45, 0.5, 0.2), stdM(0x8d6e63), 0.35, 1.4, -0.3, inner);
    for (const s of [-1, 1]) { mk(sphG(0.05, 8), DARK(), s * 0.1, 2.33, 0.27, inner, false); }
    mk(boxG(0.3, 0.2, 0.02), new THREE.MeshStandardMaterial({ map: signTex('MAIL', '#ffffff', '#1e3a8a') }), 0, 1.6, 0.39, inner, false);
  } else {
    const col = type === 'boss' ? 0x5d5d5d : [0x9e9e9e, 0xff9800, 0x333333, 0xf5f5f5][seed % 4];
    const fur = stdM(col, { roughness: 0.9 }), white = stdM(0xffffff, { roughness: 0.9 });
    for (const [x, z] of [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.35], [0.25, -0.35]]) { const l = new THREE.Group(); l.position.set(x, 0.45, z); inner.add(l); mk(capG(0.09, 0.3, 4, 8), fur, 0, -0.22, 0, l); mk(sphG(0.11, 8), white, 0, -0.42, 0.03, l); parts.legs.push(l); }
    const body = mk(capG(0.32, 0.55, 6, 14), fur, 0, 0.7, 0, inner); body.rotation.x = Math.PI / 2;
    const head = new THREE.Group(); head.position.set(0, 1.05, 0.55); inner.add(head);
    mk(sphG(0.3, 16), fur, 0, 0, 0, head);
    for (const s of [-1, 1]) {
      const ear = mk(coneG(0.12, 0.25, 4), fur, s * 0.17, 0.27, -0.02, head); ear.rotation.z = -s * 0.3;
      mk(sphG(0.07, 10), stdM(0x9cff57, { emissive: 0x1a4d00, roughness: 0.2 }), s * 0.12, 0.05, 0.24, head, false);
      mk(boxG(0.015, 0.08, 0.02), DARK(), s * 0.12, 0.05, 0.3, head, false);
      for (let k = 0; k < 2; k++) { const wh = mk(cylG(0.005, 0.005, 0.35, 3), white, s * 0.22, -0.05 + k * 0.04, 0.22, head, false); wh.rotation.z = Math.PI / 2 + s * k * 0.15; }
    }
    mk(sphG(0.05, 8), stdM(0xff8fa8), 0, -0.04, 0.29, head, false);
    const tail = mk(capG(0.06, 0.6, 4, 8), fur, 0, 1.0, -0.65, inner); tail.rotation.x = -0.6; parts.tail = tail;
    if (type === 'boss') { const c = mk(cylG(0.22, 0.24, 0.16, 10, true), GOLD(), 0, 0.35, 0, head); const patch = mk(cylG(0.08, 0.08, 0.02, 10), DARK(), 0.12, 0.05, 0.28, head, false); patch.rotation.x = Math.PI / 2; }
    parts.head = head;
  }
  const s = NPC_TYPES[type].scale; g.scale.setScalar(s);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 24), basicM(type === 'mailman' ? 0x40c4ff : 0xff5252, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
  const bar = new THREE.Group(); bar.position.y = type === 'mailman' ? 2.9 : 1.6; g.add(bar);
  mk(boxG(1.0, 0.08, 0.08), basicM(0x222222), 0, 0, 0, bar, false);
  const fill = mk(boxG(1.0, 0.09, 0.09), basicM(type === 'mailman' ? 0x40c4ff : 0xff5252), 0, 0, 0.01, bar, false);
  parts.hpFill = fill; parts.hpBar = bar;
  return { group: g, inner, parts };
}

// ---- objective visuals ----
function buildGoalModel(team) {
  const g = new THREE.Group(), c = teamColor(team);
  mk(torG(1.4, 0.35, 24), stdM(c, { roughness: 0.9 }), 0, 0.3, 0, g).rotation.x = Math.PI / 2;
  mk(cylG(1.2, 1.2, 0.2, 24), stdM(0xfff3e0, { roughness: 1 }), 0, 0.15, 0, g);
  const beam = new THREE.Mesh(cylG(1.6, 1.6, 5, 24, true), basicM(c, { transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 2.5; g.add(beam);
  return g;
}
function buildFetchBall() {
  const g = new THREE.Group();
  mk(sphG(0.45, 20), new THREE.MeshStandardMaterial({ map: tennisTex().map, emissive: 0x2a3300, roughness: 0.9 }), 0, 0.45, 0, g);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 30), basicM(0xd4ff3a, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  return g;
}
function buildHill() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), basicM(0xffd54f, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), basicM(0xffd54f, { transparent: true, opacity: 0.14, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; g.add(disc);
  const wall = new THREE.Mesh(cylG(1, 1, 2.5, 48, true), basicM(0xffd54f, { transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  wall.position.y = 1.25; g.add(wall);
  const crown = new THREE.Group(); crown.position.y = 3.6; g.add(crown);
  mk(cylG(0.4, 0.45, 0.3, 10, true), GOLD(), 0, 0, 0, crown);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mk(coneG(0.08, 0.25, 6), GOLD(), Math.cos(a) * 0.42, 0.25, Math.sin(a) * 0.42, crown); }
  g.userData = { ring, disc, wall, crown };
  return g;
}


// =====================================================================
