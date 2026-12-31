import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { generateApiary, planApiaryInPolygon, renderApiarySvg } from './apiary.js';
import { createApiary, createHive, createSmoker, createSiteOverlay } from './assets.js';
import { inspectionCameraDistance, sceneCountLabel } from './presentation.js';

const form = document.querySelector('#planner');
const preview = document.querySelector('#preview');
const summary = document.querySelector('#summary');
const status = document.querySelector('#status');
const canvas = document.querySelector('#scene');
const view = document.querySelector('#view');
const preset = document.querySelector('#camera');
const params = new URLSearchParams(location.search);
for (const [select, value] of [[form.elements.mode, params.get('mode')], [form.elements.shape, params.get('shape')], [form.elements.footprint, params.get('footprint')], [form.elements.month, params.get('month')], [preset, params.get('camera')]]) {
  if ([...select.options].some(option => option.value === value)) select.value = value;
}
let current, asset;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7cfcb);
const camera = new THREE.PerspectiveCamera(42, 1, 0.02, 200);
let renderer, controls;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.minDistance = 0.3;
  controls.maxDistance = 80;
} catch (error) {
  canvas.hidden = true;
  document.querySelector('#nogl').hidden = false;
  status.textContent = `3D unavailable: ${error.message}. Planner export still works.`;
}
scene.add(new THREE.HemisphereLight(0xfff5dc, 0x57756e, 2.1));
const sun = new THREE.DirectionalLight(0xffe5b0, 3.4);
sun.position.set(-3, 8, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -12;
sun.shadow.camera.right = sun.shadow.camera.top = 12;
sun.shadow.normalBias = 0.01;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), new THREE.MeshStandardMaterial({ color: 0x77936f, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.008; ground.receiveShadow = true; scene.add(ground);

function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function setCamera() {
  if (!asset || !renderer) return;
  const bounds = new THREE.Box3().setFromObject(asset);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.z, size.y * 2, 0.75);
  const directions = {
    quarter: [1.15, 0.78, 1.3], side: [1.8, 0.36, 0.1],
    top: [0.01, 2, 0.02], close: [0.8, 0.54, 1.25],
  };
  const [x, y, z] = directions[preset.value];
  const distance = form.elements.mode.value === 'inspection' && preset.value === 'close'
    ? inspectionCameraDistance(size, camera.aspect)
    : (preset.value === 'close' ? 1.4 : 1.65) * radius;
  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(x, y, z).normalize().multiplyScalar(distance));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  controls.update();
}
function update() {
  const fields = Object.fromEntries(new FormData(form));
  try {
    const layout = {
      rowSpacing: Number(fields.rowSpacing), columnSpacing: Number(fields.columnSpacing), facing: fields.facing,
    };
    current = fields.shape === 'polygon'
      ? planApiaryInPolygon({ ...layout, polygon: JSON.parse(fields.polygon), setback: Number(fields.setback),
        footprint: fields.footprint, frontAccess: Number(fields.frontAccess) })
      : generateApiary({ ...layout, rows: Number(fields.rows), columns: Number(fields.columns) });
    if (asset) scene.remove(asset);
    const singleView = fields.mode !== 'apiary';
    const options = { color: fields.color, roof: fields.roof, month: Number(fields.month),
      inspection: fields.mode === 'inspection' };
    asset = new THREE.Group(); asset.name = 'apiary-showcase';
    if (current.site && !singleView) asset.add(createSiteOverlay(current));
    asset.add(singleView ? createHive(options) : createApiary(current, options));
    if (current.hives.length && fields.mode !== 'inspection' && (!current.site || singleView)) {
      const smoker = createSmoker();
      smoker.position.set(singleView ? 0.47 : current.hives[0].x + 0.47,
        0, singleView ? 0.36 : current.hives[0].y + 0.36);
      asset.add(smoker);
    }
    scene.add(asset);
    preview.innerHTML = renderApiarySvg(current);
    summary.textContent = singleView ? sceneCountLabel(fields.mode, current.hives.length)
      : `${sceneCountLabel(fields.mode, current.hives.length)} · ${current.bounds.width} × ${current.bounds.depth} m plan`;
    status.textContent = fields.mode === 'inspection' ? 'Open super and lifted frame · drag to orbit. Static illustrative inspection pose.' :
      '3D model ready · drag to orbit, scroll to zoom. Plan ready to export.';
    document.querySelectorAll('[data-export]').forEach(button => { button.disabled = false; });
    setCamera();
  } catch (error) {
    current = null;
    if (asset) scene.remove(asset);
    asset = null; preview.replaceChildren();
    summary.textContent = 'Adjust the inputs to make a valid plan.';
    status.textContent = error.message;
    document.querySelectorAll('[data-export]').forEach(button => { button.disabled = true; });
  }
}
form.addEventListener('input', update);
form.addEventListener('change', update);
preset.addEventListener('change', setCamera);
document.querySelector('[data-export="json"]').addEventListener('click', () => download('apiary-plan.json', 'application/json', JSON.stringify(current, null, 2)));
document.querySelector('[data-export="svg"]').addEventListener('click', () => download('apiary-plan.svg', 'image/svg+xml', renderApiarySvg(current)));
if (renderer) {
  const resize = () => {
    const width = view.clientWidth, height = view.clientHeight;
    if (width && height) { renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); }
  };
  new ResizeObserver(resize).observe(view);
  resize();
  const animate = () => { requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); };
  animate();
}
update();
