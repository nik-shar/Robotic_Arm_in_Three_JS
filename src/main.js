import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { RobotArm } from './robot.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { PMREMGenerator }from 'three';
import { ShadowMaterial } from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(5, 3, 6);       

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.update();

// Shadow settings
// const shadowFloor = new THREE.Mesh(
//   new THREE.PlaneGeometry(30, 30),
//   new THREE.ShadowMaterial({ opacity: 0.4 })
// );
// shadowFloor.rotation.x = -Math.PI / 2;
// shadowFloor.receiveShadow = true;
// shadowFloor.position.y = -0.2; // adjust to visually match HDR floor height
// scene.add(shadowFloor);

// HDRI Environment
const pmremGenerator = new THREE.PMREMGenerator(renderer);

const hdrLoader = new HDRLoader();
hdrLoader.setDataType(THREE.FloatType);
hdrLoader.setPath('../HDR_ENV/');
hdrLoader.load('empty_warehouse_01_4k.hdr', (hdrTexture) => {
  hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
  hdrTexture.flipY = true;
  const envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
  scene.environment = envMap;
  scene.background = envMap;
  scene.environment.rotation = Math.PI; // rotate environment if needed
});


// Lights
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
scene.add(hemi);
const dir = new THREE.DirectionalLight(0xffffff, 0.8);
dir.position.set(5, 10, 2);
scene.add(dir);

// scene.add(new THREE.GridHelper(14, 28));
// scene.add(new THREE.AxesHelper(0.5));


// Realistic Floor
// const textureLoader = new THREE.TextureLoader();

// Load textures (you can replace these URLs with your own local textures)
// const floorColor = textureLoader.load('https://threejs.org/examples/textures/floors/FloorsCheckerboard_S_Diffuse.jpg');
// const floorNormal = textureLoader.load('https://threejs.org/examples/textures/floors/FloorsCheckerboard_S_Normal.jpg');

// floorColor.wrapS = floorColor.wrapT = THREE.RepeatWrapping;
// floorColor.repeat.set(8, 8);
// floorNormal.wrapS = floorNormal.wrapT = THREE.RepeatWrapping;
// floorNormal.repeat.set(8, 8);

// const floorMaterial = new THREE.MeshStandardMaterial({
//   map: floorColor,
//   normalMap: floorNormal,
//   metalness: 0.1,
//   roughness: 0.1
// });

// const floorGeometry = new THREE.PlaneGeometry(30, 30);
// const floor = new THREE.Mesh(floorGeometry, floorMaterial);
// floor.position.y = 0;
// floor.rotation.x = -Math.PI / 2; // make it horizontal
// floor.receiveShadow = true;
// scene.add(floor);

// Robot arm
const robot = new RobotArm(scene);

// GUI controls
const gui = new GUI({ width: 320 });
const folder = gui.addFolder('Joints');
for (let key of Object.keys(robot.joints)) {
  folder.add(robot.joints, key, -180, 180, 1).onChange(() => robot.applyJointTransforms());
}
folder.open();

// Handle resizing
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// === SECONDARY VIEW (robot camera feed) ===

// Set up robot camera view settings
const inset = {
  width: 240,  // pixels
  height: 180,
  margin: 20
};

function renderRobotCameraFeed() {
  const { width, height, margin } = inset;

  // Set the small viewport in the top-right
  renderer.setViewport(
    margin,
    window.innerHeight - height - margin,
    width,
    height
  );

  renderer.setScissor(
    margin,
    window.innerHeight - height - margin,
    width,
    height
  );

  renderer.setScissorTest(true);
  renderer.clearDepth(); // important for correct layering

  // Adjust robot camera aspect ratio
  robot.robotCamera.aspect = width / height;
  robot.robotCamera.updateProjectionMatrix();

  // Render from robot camera
  renderer.render(scene, robot.robotCamera);

  renderer.setScissorTest(false);
}

function animate() {
  requestAnimationFrame(animate);

  // Main full-screen render
  renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
  renderer.setScissor(0, 0, window.innerWidth, window.innerHeight);
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.render(scene, camera);

  // Draw mini robot camera feed
  renderRobotCameraFeed();
}

animate();
