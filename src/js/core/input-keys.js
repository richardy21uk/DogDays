// 3. INPUT
// =====================================================================
const keys = {};
let mouseDown = false, mouseRight = false;
const mouseNDC = new THREE.Vector2(0, 0);
const mouseWorld = new THREE.Vector3();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5);
const raycaster = new THREE.Raycaster();
const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter']);
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') { togglePause(); return; }
  keys[e.code] = true;
  if (GAME_KEYS.has(e.code) && state !== 'menu') e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; if (GAME_KEYS.has(e.code) && state !== 'menu') e.preventDefault(); });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = mouseRight = false; });
window.addEventListener('mousemove', e => {
  mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
});
renderer.domElement.addEventListener('mousedown', e => { if (e.button === 0) mouseDown = true; if (e.button === 2) mouseRight = true; });
window.addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) mouseRight = false; });
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

const KEYMAP = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', reload: 'KeyR', dash: 'ShiftLeft', bite: 'KeyE', bomb: 'KeyQ' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', tl: 'Numpad4', tr: 'Numpad6', shoot: 'Numpad0', reload: 'NumpadAdd', dash: 'NumpadDecimal', bite: 'Numpad5', bomb: 'Numpad8' },
  { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', tl: 'KeyU', tr: 'KeyO', shoot: 'Space', reload: 'KeyP', dash: 'KeyN', bite: 'KeyM', bomb: 'Comma' },
  { up: 'KeyT', down: 'KeyG', left: 'KeyF', right: 'KeyH', tl: 'Digit5', tr: 'Digit6', shoot: 'KeyV', reload: 'KeyB', dash: 'KeyC', bite: 'KeyX', bomb: 'KeyZ' },
];

// =====================================================================
