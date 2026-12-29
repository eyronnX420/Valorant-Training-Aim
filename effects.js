// Muzzle flash, bullet tracers, floating score. Load AFTER script.js.
const fxLowGfx = () => document.getElementById('graphicsQuality').value === 'low';

// ---------- muzzle flash ----------
const flashCanvas = document.createElement('canvas');
flashCanvas.width = flashCanvas.height = 64;
const fg = flashCanvas.getContext('2d');
const glow = fg.createRadialGradient(32, 32, 0, 32, 32, 32);
glow.addColorStop(0, 'rgba(255,255,230,1)');
glow.addColorStop(0.35, 'rgba(255,180,60,0.85)');
glow.addColorStop(1, 'rgba(255,120,0,0)');
fg.fillStyle = glow;
fg.fillRect(0, 0, 64, 64);

const flash = new THREE.Sprite(new THREE.SpriteMaterial({
  map: new THREE.CanvasTexture(flashCanvas),
  blending: THREE.AdditiveBlending, depthTest: false, transparent: true
}));
flash.visible = false;
scene.add(flash);
let flashUntil = 0;

// Approximate barrel tip, relative to the camera. Adjust if needed.
function muzzlePoint(out) {
  camera.updateMatrixWorld();
  return camera.localToWorld(out.set(0.16, -0.12, -0.8));
}

function fxMuzzle() {
  if (scopeLevel) return;                       // gun is hidden while scoped
  muzzlePoint(flash.position);
  flash.scale.setScalar(0.14 + Math.random() * 0.08);
  flash.material.rotation = Math.random() * Math.PI * 2;
  flash.visible = true;
  flashUntil = performance.now() + 45;
}

// ---------- tracers (8 reused lines) ----------
const tracers = Array.from({ length: 8 }, () => {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true }));
  line.visible = false;
  line.frustumCulled = false;
  scene.add(line);
  return { line, born: 0 };
});
let nextTracer = 0;
const tracerStart = new THREE.Vector3();

function fxTracer(end) {
  if (fxLowGfx()) return;
  const t = tracers[nextTracer];
  nextTracer = (nextTracer + 1) % tracers.length;
  muzzlePoint(tracerStart);
  const pos = t.line.geometry.attributes.position;
  pos.setXYZ(0, tracerStart.x, tracerStart.y, tracerStart.z);
  pos.setXYZ(1, end.x, end.y, end.z);
  pos.needsUpdate = true;
  t.born = performance.now();
  t.line.visible = true;
}

// ---------- floating score ----------
function fxScore(point, value) {
  camera.updateMatrixWorld();
  const p = point.clone().project(camera);
  const el = document.createElement('div');
  el.textContent = '+' + value;
  el.style.cssText = 'position:fixed;z-index:4;pointer-events:none;font:900 22px Arial;' +
    'text-shadow:0 0 4px #000;color:' + (value >= 150 ? '#ff5966' : '#ffffff') + ';' +
    'left:' + ((p.x + 1) / 2 * innerWidth + 18) + 'px;top:' + ((1 - p.y) / 2 * innerHeight - 20) + 'px';
  document.body.appendChild(el);
  el.animate(
    [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-50px)', opacity: 0 }],
    { duration: 700, easing: 'ease-out' }
  ).onfinish = () => el.remove();
}

// ---------- fade out ----------
(function fxLoop() {
  const now = performance.now();
  if (flash.visible && now > flashUntil) flash.visible = false;
  tracers.forEach(t => {
    if (!t.line.visible) return;
    const age = (now - t.born) / 90;
    if (age >= 1) t.line.visible = false;
    else t.line.material.opacity = 0.8 * (1 - age);
  });
  requestAnimationFrame(fxLoop);
})();
