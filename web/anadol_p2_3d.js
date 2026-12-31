import * as THREE from './vendor/three.module.js';

// Blood/WASM generates every vertex; this file only builds the Three.js
// materials, camera orbit input, 3-point studio lighting and the ground plane.
const canvas = document.querySelector('#car');
const $ = id => document.getElementById(id);

let renderer, scene, camera, model, materials = [];
let auto = false, wire = false;
let yaw = 0.62, pitch = 0.24, distance = 7.6;
const target = new THREE.Vector3(0, 0.72, 0);
const pointers = new Map();
let pinch = 0;
const clamp = THREE.MathUtils.clamp;

function zoom(scale) { distance = clamp(distance * scale, 4.0, 14); }

$('rotate').onclick = () => { auto = !auto; $('rotate').setAttribute('aria-pressed', String(auto)); };
$('wire').onclick = () => { wire = !wire; for (const m of materials) m.wireframe = wire; $('wire').setAttribute('aria-pressed', String(wire)); };
$('front').onclick = () => { yaw = 0.62; pitch = 0.24; distance = 7.6; };
$('side').onclick = () => { yaw = Math.PI / 2; pitch = 0.045; distance = 7.6; };
$('rear').onclick = () => { yaw = Math.PI + 0.62; pitch = 0.22; distance = 7.6; };
$('zoom-in').onclick = () => zoom(0.85);
$('zoom-out').onclick = () => zoom(1 / 0.85);

canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  auto = false; $('rotate').setAttribute('aria-pressed', 'false'); pinch = 0;
};
canvas.onpointermove = e => {
  const prev = pointers.get(e.pointerId); if (!prev) return;
  if (pointers.size === 1) {
    yaw -= (e.clientX - prev.x) * 0.0085;
    pitch = clamp(pitch + (e.clientY - prev.y) * 0.0055, -0.02, 1.35);
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = Array.from(pointers.values());
    const gap = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0 && gap > 1) zoom(pinch / gap);
    pinch = gap;
  }
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => { pointers.delete(e.pointerId); pinch = 0; };
window.addEventListener('blur', () => pointers.clear());
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
    e.preventDefault();
    if (e.code === 'ArrowLeft') yaw -= 0.15;
    if (e.code === 'ArrowRight') yaw += 0.15;
    if (e.code === 'ArrowUp') zoom(0.9);
    if (e.code === 'ArrowDown') zoom(1.1);
  }
});

function fail(e) {
  $('loading').hidden = true;
  $('engine').textContent = 'VIEWER ERROR';
  $('error').textContent = `Model açılamadı: ${e.message}. WebGL2 destekleyen bir tarayıcı kullanıp sayfayı yenileyin.`;
  console.error(e);
}

// Material tuning per tag: the tag encodes metalness (parity) and roughness.
function materialFor(tag) {
  const metallic = tag % 2 === 1;
  const rough = tag / 100;
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: metallic ? Math.min(0.95, Math.max(0.6, rough)) : 0.03,
    roughness: metallic ? 0.24 : 0.42,
    side: THREE.DoubleSide,
  });
  if (tag === 50) { m.metalness = 0.32; m.roughness = 0.30; m.envMapIntensity = 1.25; }  // body paint
  if (tag === 85) { m.metalness = 0.10; m.roughness = 0.06; m.transparent = true; m.opacity = 0.62; m.envMapIntensity = 1.6; } // glass
  if (tag === 100) { m.metalness = 0.92; m.roughness = 0.16; m.envMapIntensity = 1.5; } // chrome
  if (tag === 90) { m.metalness = 0.85; m.roughness = 0.30; m.envMapIntensity = 1.2; }  // dark chrome
  if (tag === 15 || tag === 18) { m.metalness = 0.20; m.roughness = 0.12; m.envMapIntensity = 1.3; } // lenses
  if (tag === 20) { m.metalness = 0.15; m.roughness = 0.55; m.envMapIntensity = 0.7; } // number plate
  return m;
}

try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const gl = renderer.getContext();
  const gpuExt = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gpuExt ? gl.getParameter(gpuExt.UNMASKED_RENDERER_WEBGL) : '';
  const software = /swiftshader|llvmpipe|software/i.test(gpu);
  if (software) { renderer.setPixelRatio(0.7); renderer.shadowMap.enabled = false; }

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(37, 1, 0.05, 60);

  // ── 3-point studio lighting ───────────────────────────────────────────────
  // 1) Key: warm soft-box high on the front-left.
  const key = new THREE.DirectionalLight('#fff3dd', 4.4);
  key.position.set(-4.5, 8.0, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, near: 0.5, far: 24 });
  key.shadow.normalBias = 0.028;
  key.shadow.bias = -0.0004;
  scene.add(key);
  // 2) Fill: cool, low on the right, no shadow.
  const fill = new THREE.DirectionalLight('#bcd8ff', 1.5);
  fill.position.set(6.0, 3.0, 4.0);
  scene.add(fill);
  // 3) Rim / back light: cold, behind the car to pick out the roofline.
  const rim = new THREE.DirectionalLight('#9fd6ff', 3.0);
  rim.position.set(2.0, 4.0, -6.0);
  scene.add(rim);
  // Sky/ground bounce so shadows are never pure black.
  scene.add(new THREE.HemisphereLight('#d8ecf8', '#4b5258', 1.35));

  // Studio reflection environment (a gradient + a few bright panels). This is
  // presentation only: no photographic texture is applied to the vehicle.
  const env = document.createElement('canvas');
  env.width = 1024; env.height = 512;
  const ec = env.getContext('2d');
  const g = ec.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#9fbccb');
  g.addColorStop(0.42, '#6f8a99');
  g.addColorStop(0.5, '#2c3b45');
  g.addColorStop(1.0, '#0e161c');
  ec.fillStyle = g; ec.fillRect(0, 0, 1024, 512);
  ec.fillStyle = '#f2fbff';
  for (const r of [[90, 60, 180, 170], [520, 78, 240, 54], [350, 36, 42, 110]]) ec.fillRect(...r);
  ec.fillStyle = '#16242b'; ec.fillRect(0, 214, 1024, 20);
  const envTex = new THREE.CanvasTexture(env);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  envTex.dispose(); pmrem.dispose();

  // Clean ground plane + soft circular stage floor.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: '#2b3f49', roughness: 0.82, metalness: 0.04 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const stage = new THREE.Mesh(
    new THREE.CircleGeometry(5.4, 96),
    new THREE.MeshStandardMaterial({ color: '#3a5765', roughness: 0.55, metalness: 0.10 }));
  stage.rotation.x = -Math.PI / 2;
  stage.position.y = 0.004;
  stage.receiveShadow = true;
  scene.add(stage);

  // ── Load the Blood model ──────────────────────────────────────────────────
  const { instance } = await WebAssembly.instantiateStreaming(fetch('./anadol_p2.wasm?v=1'), {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  if (e.anadol_version() !== 2) throw Error('Stale WASM version');
  const capacity = e.anadol_capacity();
  const pointer = e.blood_alloc(capacity * 4, 16) >>> 0;
  if (!pointer) throw Error('WASM allocation failed');
  const start = performance.now();
  const count = e.anadol_model(pointer, capacity);
  const qaMask = typeof e.anadol_qa === 'function' ? e.anadol_qa(pointer, capacity) : null;
  const elapsed = performance.now() - start;
  if (!count || count % 3 !== 0 || count * 10 > capacity) throw Error('Invalid Blood mesh output');

  const raw = new Float32Array(e.memory.buffer, pointer, count * 10);
  const groups = new Map();
  for (let i = 0; i < count; i++) {
    const o = i * 10;
    if (!Number.isFinite(raw[o + 9])) throw Error('Invalid material tag');
    for (let j = 0; j < 9; j++) if (!Number.isFinite(raw[o + j])) throw Error('Non-finite mesh data');
    const k = Math.round(raw[o + 9] * 100);
    if (!groups.has(k)) groups.set(k, []);
    const bucket = groups.get(k);
    for (let j = 0; j < 9; j++) bucket.push(raw[o + j]);
  }
  e.blood_free(pointer, capacity * 4);
  if (qaMask !== null && qaMask !== 0) console.warn('anadol_qa failed, mask =', qaMask);

  model = new THREE.Group();
  scene.add(model);
  for (const [tag, values] of groups) {
    const data = new Float32Array(values);
    const ib = new THREE.InterleavedBuffer(data, 9);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
    geo.setAttribute('color', new THREE.InterleavedBufferAttribute(ib, 3, 6));
    geo.computeBoundingSphere();
    const mat = materialFor(tag);
    materials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    model.add(mesh);
  }

  const bounds = new THREE.Box3().setFromObject(model);
  $('triangles').textContent = (count / 3).toLocaleString('tr-TR');
  $('dims').textContent = `${(bounds.max.x - bounds.min.x).toFixed(2)}×${(bounds.max.z - bounds.min.z).toFixed(2)}×${(bounds.max.y - bounds.min.y).toFixed(2)}`;
  $('vertices').textContent = count.toLocaleString('tr-TR');
  $('engine').textContent = 'BLOOD MESH / LIVE';
  $('loading').hidden = true;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let last = performance.now(), frames = 0, fps = 0, acc = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (auto) yaw += dt * 0.21;
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      target.y + Math.sin(pitch) * distance,
      target.z + Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(target);
    renderer.render(scene, camera);
    frames++; fps++; acc += dt;
    if (acc > 0.5) { $('fps').textContent = `${Math.round(fps / acc)} fps`; fps = 0; acc = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.anafol2Debug = {
    version: e.anadol_version(),
    gpu, softwareGPU: software,
    vertices: count, triangles: count / 3,
    qa: qaMask,
    generationMs: elapsed,
    producer: 'Blood WASM anadol_model (anadol_p2_3d)',
    bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
    groups: [...groups].map(([k, v]) => [k, v.length]),
    get frames() { return frames; },
    get view() { return { yaw, pitch, distance, auto, wire }; },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  };
} catch (err) {
  fail(err);
}
