// What every live 3D view shares: the studio lights, shadow flags, clean-up and a watcher that
// trades resolution for smoothness on devices that cannot keep up.
import * as THREE from 'three';

const MAX_PIXEL_RATIO = 1.6;
// The picture gets coarser, down to this ratio, while a device cannot keep up.
const MIN_PIXEL_RATIO = 0.8;
const SLOW_FRAME = 1 / 42;

export const reduceMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const screenPixelRatio = () => Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

/** Renderer settings shared by all live views; throws when WebGL is not available. */
export function createStageRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(screenPixelRatio());
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Shadows are redrawn only when something moves; that halves the work of a still view.
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

/** Studio lights. `reach` is half the size of the area that casts shadows, in metres. */
export function addStudioLights(scene, reach = 0.5) {
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x34363b, 0.55));
  const key = new THREE.DirectionalLight(0xfff8f0, 2.8);
  key.position.set(1.0, 1.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(key.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: 0.5,
    far: 6,
  });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe2eaf6, 1.2);
  // Comes from below, where the fans of the graphics card would otherwise sit in the dark.
  fill.position.set(-1.2, -1.5, 1.5);
  scene.add(fill);
  // Rakes the front panel, so grilles and slats keep their relief.
  const front = new THREE.DirectionalLight(0xfff2e2, 1.5);
  front.position.set(2.4, 1.1, 0.5);
  scene.add(front);
  const rim = new THREE.DirectionalLight(0xc8d6ff, 0.9);
  rim.position.set(-1.8, 0.3, -2.2);
  scene.add(rim);
  // Glow inside the case. One light stays in the scene for every case: adding or removing lights
  // would make all materials recompile.
  const lamp = new THREE.PointLight(0xffffff, 0, 0.5, 2);
  scene.add(lamp);
  return { key, lamp };
}

/** Fit the shadow camera to an object of the given radius, so small things get sharp shadows. */
export function fitShadows({ shadow, position }, radius) {
  const reach = radius * 1.08;
  const distance = position.length();
  Object.assign(shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: Math.max(0.1, distance - reach * 1.6),
    far: distance + reach * 1.6,
  });
  shadow.camera.updateProjectionMatrix();
  const texel = (reach * 2) / shadow.mapSize.x;
  shadow.normalBias = texel * 3;
  shadow.bias = -0.0005;
}

/** Point the shared lamp to where a case wants it. */
export function aimLamp(lamp, wanted) {
  lamp.intensity = wanted?.intensity ?? 0;
  if (!wanted) return;
  lamp.color.set(wanted.color);
  lamp.position.set(...wanted.position);
}

/** Shadow flags for a finished part, and fixed matrices for everything inside it. */
export function preparePart(group) {
  group.traverse((object) => {
    if (object !== group) {
      object.updateMatrix();
      object.matrixAutoUpdate = false;
    }
    if (!object.isMesh) return;
    const transparent =
      (object.material?.transparent && object.material.opacity < 0.5) ||
      object.material?.transmission > 0;
    object.castShadow = !transparent && !object.userData.noShadow;
    object.receiveShadow = !transparent;
  });
}

export function disposePart(group) {
  group.traverse((object) => {
    object.geometry?.dispose();
    if (object.isInstancedMesh) object.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((m) => {
      if (m?.userData?.owned) {
        m.map?.dispose();
        m.dispose();
      }
    });
    if (object.userData.fadeMaterial) object.userData.fadeMaterial.dispose();
  });
}

/**
 * Lowers the resolution step by step while frames are slow, and gives it back when that does not
 * clearly help (the frame rate is then limited by something other than drawing, such as a 30 Hz
 * display or battery saving). Call the result every frame; `steady` is false while parts load.
 */
export function createQualityWatcher(renderer) {
  const quality = { full: 0, times: [], before: 0, locked: false };
  return (elapsed, steady) => {
    const full = screenPixelRatio();
    if (quality.full !== full)
      Object.assign(quality, { full, times: [], before: 0, locked: false });
    if (quality.locked) return;
    if (!steady || elapsed > 0.25) {
      quality.times.length = 0;
      return;
    }
    quality.times.push(elapsed);
    if (quality.times.length < 45) return;
    const typical = quality.times.sort((a, b) => a - b)[22];
    quality.times = [];
    const ratio = renderer.getPixelRatio();
    if (quality.before && typical > quality.before * 0.84) {
      renderer.setPixelRatio(full);
      quality.locked = true;
    } else if (typical > SLOW_FRAME && ratio > MIN_PIXEL_RATIO) {
      quality.before = typical;
      renderer.setPixelRatio(Math.max(MIN_PIXEL_RATIO, ratio * 0.8));
    } else quality.before = 0;
  };
}
