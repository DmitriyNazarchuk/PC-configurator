import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// One loader and one parsed copy per model, shared by every viewer on the page.
let loader = null;
const modelCache = new Map();

function getLoader() {
  if (!loader) {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
  }
  return loader;
}

export function loadBuildModel(url, onProgress) {
  if (!modelCache.has(url)) {
    modelCache.set(
      url,
      new Promise((resolve, reject) => {
        getLoader().load(url, (gltf) => resolve(gltf.scene), onProgress, reject);
      }).catch((error) => {
        modelCache.delete(url);
        throw error;
      }),
    );
  }
  return modelCache.get(url);
}

// Frame on the heaviest mesh (normally the case) plus whatever sits around it,
// so stray helper geometry some exported scenes carry does not shrink the model.
function robustBounds(root) {
  root.updateMatrixWorld(true);
  const items = [];
  root.traverse((object) => {
    if (!object.isMesh) return;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const geometry = object.geometry;
    const triangles =
      (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
    items.push({ box, weight: triangles * (object.isInstancedMesh ? object.count : 1) });
  });
  if (!items.length) return new THREE.Box3().setFromObject(root);
  const anchor = items.reduce((best, item) => (item.weight > best.weight ? item : best)).box;
  const zone = anchor
    .clone()
    .expandByVector(anchor.getSize(new THREE.Vector3()).multiplyScalar(0.25));
  const bounds = anchor.clone();
  for (const { box } of items) if (zone.containsBox(box)) bounds.union(box);
  return bounds;
}

function contactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,0.42)');
  gradient.addColorStop(0.45, 'rgba(0,0,0,0.22)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Mounts a GLB showcase on a canvas.
 * interactive: orbit controls (detail page); otherwise a slow turntable (cards).
 */
export function mountBuildViewer(canvas, url, options = {}) {
  const {
    interactive = false,
    rotation = 0,
    // Models that were authored upside down or on their side are tipped upright.
    tilt = 0,
    // Single clean objects are framed by everything they contain.
    fullBounds = false,
    yaw = 0.6,
    pitch = 0.22,
    fill = 1,
    exposure = 1,
    onProgress,
    onReady,
    onError,
  } = options;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (error) {
    onError?.(error);
    return { dispose() {}, setActive() {}, resetView() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, interactive ? 2 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05 * exposure;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.75 * exposure;

  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x1a1d22, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9f3ff, 0.9);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const controls = interactive ? new OrbitControls(camera, canvas) : null;
  if (controls) {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });
  }

  const pivot = new THREE.Group();
  scene.add(pivot);
  let shadowPlane = null;
  let radius = 1;
  let disposed = false;
  let active = true;
  let frame = 0;
  let last = performance.now();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const resize = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function frameModel() {
    const distance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * (1.02 / fill);
    const aspectBoost = camera.aspect < 1 ? 1 / Math.max(0.55, camera.aspect) : 1;
    const d = distance * aspectBoost;
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(d);
    camera.near = d / 100;
    camera.far = d * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.minDistance = d * 0.45;
      controls.maxDistance = d * 1.8;
      controls.update();
    }
  }

  loadBuildModel(url, onProgress)
    .then((source) => {
      if (disposed) return;
      const model = source.clone(true);
      model.rotation.set(tilt, rotation, 0);
      model.updateMatrixWorld(true);
      const bounds = fullBounds ? new THREE.Box3().setFromObject(model) : robustBounds(model);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = 1 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      const center = bounds.getCenter(new THREE.Vector3()).multiplyScalar(scale);
      model.position.set(-center.x, -center.y, -center.z);
      pivot.add(model);
      const scaled = size.clone().multiplyScalar(scale);
      radius = scaled.length() / 2;

      // Soft studio-style contact shadow. Real shadow maps projected the cases' vent
      // patterns onto the floor, which read as stray geometry.
      const footprint = Math.max(scaled.x, scaled.z) * 1.7;
      shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(footprint, footprint),
        new THREE.MeshBasicMaterial({
          map: contactShadowTexture(),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -scaled.y / 2 - 0.002;
      shadowPlane.renderOrder = -1;
      scene.add(shadowPlane);

      key.position.set(1.4, 2.4, 1.6);
      rim.position.set(-2, 1, -1.5);

      frameModel();
      onReady?.();
    })
    .catch((error) => {
      if (!disposed) onError?.(error);
    });

  const render = (now) => {
    frame = requestAnimationFrame(render);
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active || document.hidden) return;
    if (controls) controls.update(delta);
    else if (!reduceMotion) pivot.rotation.y += delta * 0.35;
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(render);

  if (import.meta.env?.DEV)
    (window.__buildViewers ||= []).push({ scene, camera, controls, renderer, pivot, canvas });

  return {
    setActive(value) {
      active = value;
    },
    // Still frame from the starting angle, used to make the static photos for the cards.
    snapshot(type = 'image/png') {
      pivot.rotation.y = 0;
      frameModel();
      renderer.render(scene, camera);
      return canvas.toDataURL(type);
    },
    resetView() {
      if (controls) controls.autoRotate = true;
      frameModel();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls?.dispose();
      if (shadowPlane) {
        shadowPlane.geometry.dispose();
        shadowPlane.material.map.dispose();
        shadowPlane.material.dispose();
      }
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
