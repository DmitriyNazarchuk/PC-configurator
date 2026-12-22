// Turntable and orbit view of one finished thing: a ready-made PC or a peripheral. Everything is
// modelled in code, from the same parts as the builder.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { caseStyle, gpuSlotIndex } from './models/case-specs.js';
import { findRotors, turnRotor } from './models/fans.js';
import { createAssets, createStudioEnvironment } from './models/kit.js';
import { computeLayout } from './models/layout.js';
import { buildCables, buildPart } from './models/parts.js';
import { buildPeripheral } from './models/peripherals.js';
import {
  addStudioLights,
  aimLamp,
  createQualityWatcher,
  createStageRenderer,
  disposePart,
  fitShadows,
  preparePart,
  reduceMotion,
} from './models/stage.js';
import { createPaceCheck } from './preview/pace.js';

const PART_ORDER = ['case', 'psu', 'motherboard', 'cpu', 'cooler', 'ram', 'storage', 'gpu'];

/** Steps that build an item piece by piece, so no single frame has to do all the work. */
function buildSteps(item, assets) {
  if (!item.products) return [() => buildPeripheral(item.id, assets)];
  const parts = Object.fromEntries(item.products.map((product) => [product.category, product]));
  const style = caseStyle(parts.case);
  const layout = computeLayout(style, parts.motherboard);
  const steps = PART_ORDER.filter((slot) => parts[slot]).map((slot) => () => {
    const group = buildPart(slot, parts[slot], layout, style, assets);
    if (slot === 'case' && parts.gpu)
      group.userData.setOccupiedSlots(gpuSlotIndex(layout.boardForm), layout.gpu(parts.gpu).slots);
    return group;
  });
  return [
    ...steps,
    () => buildCables(Boolean(parts.motherboard), parts.gpu, layout, style, assets, parts.psu),
  ];
}

/** Blurs one channel of a square picture: three box passes each way, close to a Gaussian. */
function blur(values, side, reach) {
  let from = values;
  let to = new Float32Array(values.length);
  for (let pass = 0; pass < 6; pass += 1) {
    // Swapping rows and columns after every pass blurs both ways with the same code.
    for (let row = 0; row < side; row += 1) {
      let sum = 0;
      for (let i = -reach; i < side; i += 1) {
        if (i + reach < side) sum += from[row * side + i + reach];
        if (i - reach > 0) sum -= from[row * side + i - reach - 1];
        if (i >= 0) to[i * side + row] = sum / (reach * 2 + 1);
      }
    }
    [from, to] = [to, from];
  }
  return from;
}

/**
 * The soft shadow where the model meets the desk: a small picture of its lowest part, taken from
 * below and blurred. `margin` is how far it may reach past the model.
 */
function createContactShadow(renderer, model, size, margin) {
  const side = 128;
  const [width, depth] = [size.x + margin * 2, size.z + margin * 2];
  const target = new THREE.WebGLRenderTarget(side, side);
  const below = new THREE.OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2);
  Object.assign(below, { near: 0, far: Math.min(size.y * 0.6, 0.05) + 0.001 });
  below.position.y = -size.y / 2 - 0.001;
  below.rotation.x = Math.PI / 2;
  below.updateProjectionMatrix();
  const stage = new THREE.Scene();
  stage.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  // Prints and light thrown on the desk cast no shadow.
  const light = [];
  model.traverse((mesh) => {
    const flat = mesh.isMesh && mesh.userData.noShadow && !mesh.material.depthWrite;
    if (flat && mesh.visible) light.push(mesh);
  });
  light.forEach((mesh) => Object.assign(mesh, { visible: false }));
  const { parent } = model;
  stage.add(model);
  renderer.setRenderTarget(target);
  renderer.render(stage, below);
  const pixels = new Uint8Array(side * side * 4);
  renderer.readRenderTargetPixels(target, 0, 0, side, side, pixels);
  renderer.setRenderTarget(null);
  parent.add(model);
  light.forEach((mesh) => Object.assign(mesh, { visible: true }));
  stage.overrideMaterial.dispose();
  target.dispose();

  const solid = new Float32Array(side * side).map((_, i) => pixels[i * 4 + 3]);
  const reach = Math.max(1, Math.floor((side * margin) / Math.max(width, depth) / 3));
  const soft = blur(solid, side, reach);
  const data = new Uint8Array(side * side * 4);
  soft.forEach((value, i) => {
    data[i * 4 + 3] = value * 0.55;
  });
  const map = new THREE.DataTexture(data, side, side);
  Object.assign(map, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  map.needsUpdate = true;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  );
  // Seen from below, z grows upwards in the picture; the plane is laid down the same way.
  shadow.rotation.x = Math.PI / 2;
  shadow.material.side = THREE.BackSide;
  shadow.position.y = -size.y / 2 - 0.0008;
  shadow.renderOrder = -1;
  return shadow;
}

/**
 * Mounts an item on a canvas. `item` is a ready-made build (with `products`) or a peripheral.
 * interactive: orbit controls (detail page); otherwise a slow turntable (cards).
 */
export function mountBuildViewer(canvas, item, options = {}) {
  const {
    interactive = false,
    yaw = 0.6,
    pitch = 0.22,
    fill = 0.95,
    exposure = 1,
    onReady,
    onPace, // 'fast' or 'slow', once the model has run for a moment
    onError,
  } = options;
  let renderer;
  try {
    renderer = createStageRenderer(canvas);
  } catch (error) {
    onError?.(error);
    return { dispose() {}, setActive() {}, resetView() {} };
  }
  renderer.toneMappingExposure *= exposure;

  const scene = new THREE.Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 0.42;
  const { key, lamp } = addStudioLights(scene);
  const assets = createAssets(environment);
  const watchFrameRate = createQualityWatcher(renderer);
  const checkPace = createPaceCheck((pace) => onPace?.(pace));

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const controls = interactive ? new OrbitControls(camera, canvas) : null;
  if (controls) {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.6;
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });
  }

  const model = new THREE.Group();
  model.visible = false;
  scene.add(model);
  let steps = buildSteps(item, assets);
  let rotors = [];
  let tick = null; // moves the lighting of a peripheral
  let shadow = null;
  let corners = []; // of the box around the model
  let turn = 0;
  let time = 0;
  let ready = false;
  let disposed = false;
  let active = true;
  let frame = 0;
  let last = performance.now();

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

  // Closest the camera may come so that no corner leaves the picture at any point of the turn.
  const distance = () => {
    const up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const [cos, sin] = [Math.cos(pitch), Math.sin(pitch)];
    let closest = 0;
    for (let step = 0; step < 24; step += 1) {
      const angle = yaw + (step * Math.PI) / 12;
      for (const { x, y, z } of corners) {
        const across = x * Math.cos(angle) - z * Math.sin(angle);
        const toward = x * Math.sin(angle) + z * Math.cos(angle);
        const near = y * sin + toward * cos;
        const high = Math.abs(y * cos - toward * sin);
        closest = Math.max(closest, near + Math.max(Math.abs(across) / camera.aspect, high) / up);
      }
    }
    return closest / fill;
  };
  const placeCamera = () => {
    const d = distance();
    const angle = yaw + turn;
    camera.position
      .set(Math.sin(angle) * Math.cos(pitch), Math.sin(pitch), Math.cos(angle) * Math.cos(pitch))
      .multiplyScalar(d);
    camera.lookAt(0, 0, 0);
  };

  function frameModel() {
    const d = distance();
    turn = 0;
    placeCamera();
    camera.near = d / 60;
    camera.far = d * 6;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.minDistance = d * 0.35;
      controls.maxDistance = d * 1.8;
      controls.update();
    }
  }

  // All parts are in: centre the model, put it on its soft shadow and warm up the shaders.
  function finish() {
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    const radius = size.length() / 2;
    // How far the soft shadow reaches past the model; most of it has to stay in the picture too.
    const margin = Math.max(size.x, size.z) * 0.11;
    corners = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => {
        const top = new THREE.Vector3(x * size.x, size.y, z * size.z).divideScalar(2);
        const reach = margin * 0.45;
        const foot = new THREE.Vector3(top.x + x * reach, -top.y, top.z + z * reach);
        return [top, foot];
      }),
    );
    lamp.position.add(model.position);
    fitShadows(key, radius);
    model.visible = true;
    shadow = createContactShadow(renderer, model, size, margin);
    scene.add(shadow);
    rotors = findRotors(model);
    frameModel();
    const show = () => {
      if (disposed) return;
      ready = true;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      onReady?.();
    };
    renderer.compileAsync(scene, camera).then(show, show);
  }

  function buildNext() {
    const part = steps.shift()();
    preparePart(part);
    model.add(part);
    if (part.userData.lamp) aimLamp(lamp, part.userData.lamp);
    tick ||= part.userData.tick;
    if (!steps.length) finish();
  }

  const render = (now) => {
    frame = requestAnimationFrame(render);
    const elapsed = (now - last) / 1000;
    const delta = Math.min(0.05, elapsed);
    last = now;
    if (!active || document.hidden) return;
    if (steps.length) {
      try {
        buildNext();
      } catch (error) {
        steps = [];
        onError?.(error);
      }
      return;
    }
    if (!ready) return;
    watchFrameRate(elapsed, true);
    checkPace(elapsed);
    time += delta;
    if (!reduceMotion) {
      rotors.forEach((rotor) => turnRotor(rotor, time));
      tick?.(time);
    }
    if (controls) controls.update(delta);
    else if (!reduceMotion) {
      turn += delta * 0.35;
      placeCamera();
    }
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(render);

  // Browsers take scenes away when a device runs short of them.
  canvas.addEventListener('webglcontextlost', () => {
    if (!disposed) onError?.(new Error('The browser closed the 3D scene.'));
  });

  if (import.meta.env?.DEV)
    (window.__buildViewers ||= []).push({ scene, camera, controls, renderer, model, canvas });

  return {
    setActive(value) {
      active = value;
    },
    // Still frame from the starting angle, used to make the static photos for the cards.
    snapshot(type = 'image/png', quality) {
      frameModel();
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      return canvas.toDataURL(type, quality);
    },
    resetView() {
      if (controls) controls.autoRotate = !reduceMotion;
      frameModel();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls?.dispose();
      disposePart(model);
      if (shadow) {
        shadow.geometry.dispose();
        shadow.material.map.dispose();
        shadow.material.dispose();
      }
      assets.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
