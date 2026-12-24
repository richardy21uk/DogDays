// 1. RENDERER, SCENE, LIGHTS
// =====================================================================
const winGlow = m => { m.emissive.set(0xffb055); m.emissiveMap = m.map; m.emissiveIntensity = 0; m.userData.tod = { a: [0.1, 0, 0.8, 1.7] }; m.userData.fold = null; return m; };
const TODS = ['morning', 'noon', 'sunset', 'night']; let tod = 'noon', todNext = null;      // the time of day, and the one the host has asked for
let ARENA = 44, HALF = ARENA / 2, AS = 1;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const scene = new THREE.Scene();
scene.environment = envTex;
scene.fog = new THREE.Fog(0x9fd3ff, 55, 120);
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 300);
const CAM_BASE = new THREE.Vector3(0, 42, 23), LOOK_BASE = new THREE.Vector3(0, 0, 1.2);
const camPos = CAM_BASE.clone(), camLook = LOOK_BASE.clone();
camera.position.copy(camPos); camera.lookAt(camLook);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3a5a2a, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d6, 2.6);
sun.position.set(20, 38, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun);
const lampLights = [[-21, 0], [21, 0], [0, -21], [0, 21]].map(([x, z]) => {
  const l = new THREE.PointLight(0xffc870, 0, 30, 1.6);
  l.position.set(x * 0.92, 4.2, z * 0.92);
  scene.add(l);
  return l;
});

// =====================================================================
