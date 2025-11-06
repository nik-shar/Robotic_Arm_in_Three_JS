import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/Addons.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color("skyblue");

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(4, 3, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.physicallyCorrectLights = true;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// === Texture Loader ===
const textureLoader = new THREE.TextureLoader();

// === Realistic Lab Floor (Epoxy Style) ===
const floorColor = textureLoader.load('./textures/lab_floor_color.jpg');
floorColor.wrapS = floorColor.wrapT = THREE.RepeatWrapping;
floorColor.repeat.set(6, 6);

const floorRough = textureLoader.load('./textures/lab_floor_roughness.jpg');
floorRough.wrapS = floorRough.wrapT = THREE.RepeatWrapping;
floorRough.repeat.set(6, 6);

const floorMaterial = new THREE.MeshPhysicalMaterial({
  map: floorColor,
  roughnessMap: floorRough,
  color: "white",
  roughness: 0.45,
  metalness: 0.0,
  clearcoat: 0.4,
  clearcoatRoughness: 0.6,
  reflectivity: 0.3
});

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2;
floor.receiveShadow = true;
scene.add(floor);

// === Lighting Setup ===
scene.add(new THREE.AmbientLight("blue", 0.35));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
keyLight.position.set(8, 10, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 0.6);
fillLight.position.set(-8, 10, -4);
scene.add(fillLight);

const topLight = new THREE.RectAreaLight(0xffffff, 12, 10, 6);
topLight.position.set(0, 8, 0);
topLight.lookAt(0, 0, 0);
scene.add(topLight);

// === HDR Environment ===
new RGBELoader().load('./textures/studio_small_08_1k.hdr', (hdrEquirect) => {
  hdrEquirect.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdrEquirect;
});

// === Robotic Arm ===
const loader = new GLTFLoader();
let base, shoulder, elbow, wrist;
let angles = { shoulderZ: 0, elbowX: 0, wristX: 0 };

Promise.all([
  loader.loadAsync('./models/base.glb'),
  loader.loadAsync('./models/shoulder.glb'),
  loader.loadAsync('./models/elbow.glb'),
  loader.loadAsync('./models/wrist.glb')
]).then(([b, s, e, w]) => {
  base = b.scene;
  shoulder = s.scene;
  elbow = e.scene;
  wrist = w.scene;

  shoulder.scale.set(0.2, 0.2, 0.2);
  base.scale.set(0.1, 0.1, 0.1);
  base.position.set(-2.3, 0, -2.3);
  base.rotation.x = Math.PI / 2;
  shoulder.position.set(23, 22, -3);
  elbow.position.set(0, 0, -45);
  wrist.position.set(0, 1, 42);
  elbow.rotation.x = Math.PI / 2;
  wrist.rotation.x = Math.PI / 2;
  wrist.rotation.y = Math.PI / 2;

  base.traverse(obj => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.material.metalness = 0.8;
      obj.material.roughness = 0.4;
    }
  });

  base.add(shoulder);
  shoulder.add(elbow);
  elbow.add(wrist);
  scene.add(base);
});

// === Table Setup ===
const tableTop = new THREE.Mesh(
  new THREE.BoxGeometry(6, 0.3, 6),
  new THREE.MeshStandardMaterial({
    color: 0x4c4c4c,
    metalness: 0.8,
    roughness: 0.35
  })
);
tableTop.position.set(0, -0.15, 0);
tableTop.castShadow = true;
tableTop.receiveShadow = true;
scene.add(tableTop);

const legMaterial = new THREE.MeshStandardMaterial({
  color: 0x2b2b2b,
  metalness: 0.8,
  roughness: 0.4
});
const legGeometry = new THREE.CylinderGeometry(0.15, 0.15, 2, 16);

for (let x of [-2.5, 2.5]) {
  for (let z of [-2.5, 2.5]) {
    const leg = new THREE.Mesh(legGeometry, legMaterial);
    leg.position.set(x, -1, z);
    leg.castShadow = true;
    leg.receiveShadow = true;
    scene.add(leg);
  }
}

// === Realistic Walls (Painted Lab Walls) ===
const wallColor = textureLoader.load('./textures/lab_wall_color.jpg');
wallColor.wrapS = wallColor.wrapT = THREE.RepeatWrapping;
wallColor.repeat.set(2, 1);

const wallRough = textureLoader.load('./textures/lab_wall_roughness.jpg');
wallRough.wrapS = wallRough.wrapT = THREE.RepeatWrapping;
wallRough.repeat.set(2, 1);

const wallMaterial = new THREE.MeshStandardMaterial({
  map: wallColor,
  roughnessMap: wallRough,
  roughness: 0.8,
  metalness: 0.0,
  color: 0xe6e6e6 // off-white tone
});

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), wallMaterial);
backWall.position.set(5, 5, -10);
scene.add(backWall);

const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), wallMaterial);
sideWall.rotation.y = Math.PI / 2;
sideWall.position.set(-10, 5, 5);
scene.add(sideWall);

// === UI ===
const ui = document.createElement('div');
ui.style.position = 'absolute';
ui.style.top = '10px';
ui.style.left = '10px';
ui.style.color = 'white';
ui.style.fontFamily = 'monospace';
ui.style.background = 'rgba(0,0,0,0.5)';
ui.style.padding = '10px';
ui.style.borderRadius = '10px';
ui.innerHTML = `
  <div>
    <label>Shoulder (Z): <span id="shoulderVal">0</span>°</label><br>
    <input id="shoulderSlider" type="range" min="-180" max="180" value="0">
  </div>
  <div>
    <label>Elbow (X): <span id="elbowVal">0</span>°</label><br>
    <input id="elbowSlider" type="range" min="-180" max="180" value="0">
  </div>
  <div>
    <label>Wrist (X): <span id="wristVal">0</span>°</label><br>
    <input id="wristSlider" type="range" min="-180" max="180" value="0">
  </div>
  <small>Use ↑ ↓ keys to adjust selected joint by ±5°</small>
`;
document.body.appendChild(ui);

const shoulderSlider = document.getElementById('shoulderSlider');
const elbowSlider = document.getElementById('elbowSlider');
const wristSlider = document.getElementById('wristSlider');
const shoulderVal = document.getElementById('shoulderVal');
const elbowVal = document.getElementById('elbowVal');
const wristVal = document.getElementById('wristVal');

shoulderSlider.addEventListener('input', () => {
  angles.shoulderZ = THREE.MathUtils.degToRad(shoulderSlider.value);
  shoulderVal.textContent = shoulderSlider.value;
});
elbowSlider.addEventListener('input', () => {
  angles.elbowX = THREE.MathUtils.degToRad(elbowSlider.value);
  elbowVal.textContent = elbowSlider.value;
});
wristSlider.addEventListener('input', () => {
  angles.wristX = THREE.MathUtils.degToRad(wristSlider.value);
  wristVal.textContent = wristSlider.value;
});

// === Keyboard Control ===
let activeJoint = 'shoulder';
document.addEventListener('keydown', (event) => {
  if (event.key === '1') activeJoint = 'shoulder';
  if (event.key === '2') activeJoint = 'elbow';
  if (event.key === '3') activeJoint = 'wrist';

  if (event.key === 'ArrowUp') changeAngle(activeJoint, +5);
  if (event.key === 'ArrowDown') changeAngle(activeJoint, -5);
});

function changeAngle(joint, delta) {
  const sliders = { shoulder: shoulderSlider, elbow: elbowSlider, wrist: wristSlider };
  const slider = sliders[joint];
  slider.value = parseInt(slider.value) + delta;
  slider.dispatchEvent(new Event('input'));
}

// === Animation Loop ===
function animate() {
  requestAnimationFrame(animate);
  controls.update();

  if (shoulder) shoulder.rotation.z = angles.shoulderZ;
  if (elbow) elbow.rotation.x = angles.elbowX;
  if (wrist) wrist.rotation.z = angles.wristX;

  renderer.render(scene, camera);
}
animate();
