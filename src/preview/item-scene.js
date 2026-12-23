// The scene of one finished thing: a ready-made PC or a peripheral. Everything is modelled in code,
// from the same parts as the builder. Who draws it, and where, is up to the caller: the detail page
// does it itself (build-viewer.js), cards share one renderer in a worker (card-worker.js).
import * as THREE from 'three';
import { caseStyle, gpuSlotIndex } from '../models/case-specs.js';
import { device } from '../models/device.js';
import { findRotors, turnRotor } from '../models/fans.js';
import { computeLayout } from '../models/layout.js';
import { buildCables, buildPart } from '../models/parts.js';
import { buildPeripheral } from '../models/peripherals.js';
import { addStudioLights, aimLamp, disposePart, fitShadows, preparePart } from '../models/stage.js';
import { fitDistance } from './fit.js';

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
async function createContactShadow(renderer, model, size, margin, flat) {
  const side = 128;
  const [width, depth] = [size.x + margin * 2, size.z + margin * 2];
  const target = new THREE.WebGLRenderTarget(side, side);
  const below = new THREE.OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2);
  Object.assign(below, { near: 0, far: Math.min(size.y * 0.6, 0.05) + 0.001 });
  below.position.y = -size.y / 2 - 0.001;
  below.rotation.x = Math.PI / 2;
  below.updateProjectionMatrix();
  const stage = new THREE.Scene();
  stage.overrideMaterial = flat;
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
  renderer.setRenderTarget(null);
  parent.add(model);
  light.forEach((mesh) => Object.assign(mesh, { visible: true }));
  // Waiting for the graphics card here would hold up everything else that is being drawn.
  await renderer.readRenderTargetPixelsAsync(target, 0, 0, side, side, pixels);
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
 * `item` is a ready-made build (with `products`) or a peripheral. Call `buildNext` once per frame
 * until it returns false, then `finish`, and draw `scene` with `camera` from then on.
 */
export function createItemScene({ renderer, warmUp, environment, assets, item, fill = 0.95 }) {
  const { yaw = 0.6, pitch = 0.22 } = item.view || {};
  const scene = new THREE.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.42;
  const { key, lamp } = addStudioLights(scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const model = new THREE.Group();
  model.visible = false;
  scene.add(model);

  const steps = buildSteps(item, assets);
  let rotors = [];
  let tick = null; // moves the lighting of a peripheral
  let shadow = null;
  let corners = []; // of the box around the model
  let turn = 0;
  let time = 0;
  let disposed = false;
  let fresh = null; // a part that still has to be sent to the graphics card
  let compiled = Promise.resolve();

  // Closest the camera may come so that no corner leaves the picture at any point of the turn.
  const distance = () => {
    const up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return fitDistance(corners, { pitch, up, across: up * camera.aspect }) / fill;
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
    return d;
  }

  return {
    scene,
    camera,
    model,
    frameModel,

    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },

    /** Makes one part, or uploads the one made last. Returns whether there is more to do. */
    buildNext() {
      if (fresh) {
        warmUp.upload(fresh);
        fresh = null;
        return steps.length > 0;
      }
      const part = steps.shift()();
      preparePart(part);
      model.add(part);
      fresh = part;
      compiled = Promise.all([compiled, warmUp.compile(part, scene, camera)]);
      if (part.userData.lamp) aimLamp(lamp, part.userData.lamp);
      tick ||= part.userData.tick;
      return true;
    },

    /** All parts are in: centre the model and put it on its soft shadow. */
    async finish() {
      await compiled;
      if (disposed) return;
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
      const ground = createContactShadow(renderer, model, size, margin, warmUp.flat);
      rotors = findRotors(model);
      frameModel();
      shadow = await ground;
      if (disposed) return;
      scene.add(shadow);
      await renderer.compileAsync(shadow, camera, scene);
    },

    /** Moves fans and lights, and the model itself when it stands on a turntable. */
    update(delta, turntable) {
      if (device.reduceMotion) return;
      time += delta;
      rotors.forEach((rotor) => turnRotor(rotor, time));
      tick?.(time);
      if (!turntable) return;
      turn += delta * 0.35;
      placeCamera();
    },

    dispose() {
      disposed = true;
      disposePart(model);
      key.shadow.dispose();
      if (!shadow) return;
      shadow.geometry.dispose();
      shadow.material.map.dispose();
      shadow.material.dispose();
    },
  };
}
