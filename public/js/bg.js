import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const isSmall = window.innerWidth < 900;

const config = {
  count: isSmall ? 18 : 50,
  bg: 0x000000
};

let scene, camera, renderer, composer, mesh;
let mouseX = 0, mouseY = 0;

const dummy = new THREE.Object3D();
const positions = [];
const rotations = [];
const speeds = [];
const phases = [];

function init() {
  const canvas = document.querySelector('#bg-canvas');
  if (!canvas) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(config.bg, 10, 100);
  scene.background = new THREE.Color(config.bg);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 1000);
  camera.position.z = 60;

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSmall,
    powerPreference: 'high-performance',
    alpha: false
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.15));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(20, 30, 20);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffffff, 2.0);
  rim.position.set(-15, -10, 10);
  scene.add(rim);

  createInstancedObjects();
  initPostProcessing();

  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX - window.innerWidth / 2) * 0.00045;
    mouseY = (e.clientY - window.innerHeight / 2) * 0.00045;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
  });

  animate();
}

function createExactGeometry() {
  const material = new THREE.MeshBasicMaterial();
  const resolution = isSmall ? 34 : 44;
  const effect = new MarchingCubes(resolution, material, true, true, 80000);

  const topPos = { x: 0.38, y: 0.68, z: 0.5 };
  const botPos = { x: 0.38, y: 0.32, z: 0.5 };
  const rightPos = { x: 0.68, y: 0.50, z: 0.5 };
  const ballSize = 0.38;
  const stickEnd = 0.11;
  const stickMid = 0.012;

  effect.reset();
  effect.addBall(topPos.x, topPos.y, topPos.z, ballSize, 12);
  effect.addBall(botPos.x, botPos.y, botPos.z, ballSize, 12);
  effect.addBall(rightPos.x, rightPos.y, rightPos.z, ballSize, 12);

  function addVariableLine(start, end, widthMid, widthEnd) {
    const steps = isSmall ? 36 : 54;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = start.x + (end.x - start.x) * t;
      const y = start.y + (end.y - start.y) * t;
      const z = start.z + (end.z - start.z) * t;
      const dist = Math.abs(t - 0.5) * 2;
      const size = widthMid + (widthEnd - widthMid) * Math.pow(dist, 3.0);
      effect.addBall(x, y, z, size, 12);
    }
  }

  addVariableLine(topPos, botPos, stickMid, stickEnd);
  addVariableLine(botPos, rightPos, stickMid, stickEnd);

  effect.update();
  const geometry = effect.geometry.clone();
  geometry.center();
  return geometry;
}

function createInstancedObjects() {
  const geometry = createExactGeometry();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x0011ff,
    emissive: 0x000033,
    metalness: 0.2,
    roughness: 0.1,
    transmission: 0.6,
    thickness: 2.0,
    ior: 1.5,
    clearcoat: 1.0,
    specularIntensity: 1.0
  });

  mesh = new THREE.InstancedMesh(geometry, material, config.count);
  scene.add(mesh);

  for (let i = 0; i < config.count; i++) {
    const pos = new THREE.Vector3(
      (Math.random() - 0.5) * 80,
      (Math.random() - 0.5) * 50,
      (Math.random() - 0.5) * 40 - 5
    );

    const rot = new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    const s = Math.random() * 5 + 3;

    positions.push(pos);
    rotations.push(rot);
    phases.push(Math.random() * Math.PI * 2);
    speeds.push({
      x: (Math.random() - 0.5) * 0.002,
      y: (Math.random() - 0.5) * 0.002
    });

    dummy.position.copy(pos);
    dummy.rotation.copy(rot);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
}

function initPostProcessing() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight), 
    0.6, 
    0.4, 
    0.85
  );
  composer.addPass(bloom);
}

function animate() {
  requestAnimationFrame(animate);

  if (mesh) {
    mesh.rotation.x += (mouseY - mesh.rotation.x) * 0.05;
    mesh.rotation.y += (mouseX - mesh.rotation.y) * 0.05;

    const time = Date.now() * 0.001;

    for (let i = 0; i < config.count; i++) {
      const base = positions[i];
      const floatY = Math.sin(time + phases[i]) * 1.3;

      rotations[i].x += speeds[i].x;
      rotations[i].y += speeds[i].y;

      dummy.position.set(base.x, base.y + floatY, base.z);
      dummy.rotation.copy(rotations[i]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }

  composer.render();
}

init();