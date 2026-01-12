import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

let scene, camera, renderer, composer, mesh;
let mouseX = 0, mouseY = 0;

const count = 50;
const dummy = new THREE.Object3D();
const positions = [];
const rotations = [];
const speeds = [];

function init() {
    const canvas = document.querySelector('#bg-canvas');
    if(!canvas) return;

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x050505, 10, 40);
    scene.background = new THREE.Color(0x050505);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 14;

    renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: "high-performance",
        stencil: false,
        depth: true
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));

    const material = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.9,
        roughness: 0.1,
        flatShading: true
    });

    new RGBELoader().setPath('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/')
        .load('studio_small_09_1k.hdr', function(texture) {
            texture.mapping = THREE.EquirectangularReflectionMapping;
            scene.environment = texture;
            createObjects(material);
            initPostProcessing();
            animate();
        });

    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(5, 10, 5);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.2));
}

function createObjects(material) {
    const geometry = new THREE.OctahedronGeometry(0.7, 0);
    mesh = new THREE.InstancedMesh(geometry, material, count);
    scene.add(mesh);

    for (let i = 0; i < count; i++) {
        const pos = new THREE.Vector3((Math.random()-0.5)*40, (Math.random()-0.5)*30, (Math.random()-0.5)*20);
        const rot = new THREE.Euler(Math.random()*Math.PI, Math.random()*Math.PI, 0);

        positions.push(pos);
        rotations.push(rot);
        speeds.push({ x: (Math.random()-0.5)*0.01, y: (Math.random()-0.5)*0.01 });

        dummy.position.copy(pos);
        dummy.rotation.copy(rot);
        const s = Math.random()*0.5 + 0.3;
        dummy.scale.set(s, s*2.8, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
    }
}

function initPostProcessing() {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.4, 0.4, 0.85);
    composer.addPass(bloom);
}

document.addEventListener('mousemove', e => {
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
});

function animate() {
    requestAnimationFrame(animate);

    if (mesh) {
        mesh.rotation.x += 0.005 + mouseY * 0.01;
        mesh.rotation.y += 0.005 + mouseX * 0.01;

        for (let i = 0; i < count; i++) {
            rotations[i].x += speeds[i].x;
            rotations[i].y += speeds[i].y;
            dummy.position.copy(positions[i]);
            dummy.rotation.copy(rotations[i]);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
    }
    composer.render();
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

init();