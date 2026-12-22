// Procedural 3D PC assembly: every component is its own object, sized from catalog specs,
// and flies into the case when it is chosen.
//
// Scene axes: +x = case front, -x = rear (I/O), +y = up, +z = tempered-glass side (camera side),
// -z = motherboard tray. Units are metres (1 mm = 0.001).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { caseStyle, gpuSlotIndex } from './models/case-specs.js';
import { findRotors, turnRotor } from './models/fans.js';
import { createAssets, createStudioEnvironment } from './models/kit.js';
import { computeLayout } from './models/layout.js';
import { buildBoardGhost, buildCables, buildPart } from './models/parts.js';
import {
  addStudioLights,
  aimLamp,
  createQualityWatcher,
  createStageRenderer,
  disposePart,
  preparePart,
  reduceMotion,
} from './models/stage.js';

export const ASSEMBLY_ORDER = [
  'case',
  'psu',
  'motherboard',
  'cpu',
  'cooler',
  'ram',
  'storage',
  'gpu',
  'cables',
  'boardGhost',
];

const DURATION = 0.85;
const EXPLODE_DURATION = 0.9;
const EXPLODE_ZOOM = 1.3;
// Phase offsets for the floating sway in the exploded view (the case itself stays still).
const SWAY_PHASE = {
  motherboard: 0,
  boardGhost: 0,
  cpu: 1.7,
  cooler: 3.1,
  ram: 4.4,
  storage: 2.4,
  gpu: 5.2,
  psu: 0.9,
};
const STAGGER = 0.16;

export function mountAssemblyPreview(canvas, { onError = () => {} } = {}) {
  let renderer;
  try {
    renderer = createStageRenderer(canvas);
  } catch (error) {
    onError(error);
    return null;
  }

  const scene = new THREE.Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 0.42;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 12);
  camera.position.set(0.66, 0.34, 0.9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.55;
  controls.maxDistance = 2.4;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.target.set(0, 0, 0);
  controls.update();

  const { lamp: caseLamp } = addStudioLights(scene);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 3),
    new THREE.ShadowMaterial({ opacity: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const assets = createAssets(environment);
  const root = new THREE.Group();
  scene.add(root);

  const slots = new Map(); // slot -> { key, productId, group, rotors }
  const leaving = new Set();
  let queue = []; // parts waiting to be built, one per frame
  let occupied = [0, 0]; // expansion slots taken by the graphics card
  let onScreen = true;
  let shadowsStale = true;
  let frameCount = 0;
  let currentStyle = null;
  let framedCaseId = null;
  let disposed = false;
  let animationFrame = 0;
  let clockTime = 0;
  let lastFrame = performance.now();
  // Exploded view: 0 = assembled, 1 = parts pulled out in front of the case.
  const explode = { progress: 0, target: 0 };
  // Camera framing applied for the exploded view, so the user's own orbit and zoom are kept.
  const applied = { zoom: 1, focus: new THREE.Vector3() };
  const explodeFocus = () =>
    new THREE.Vector3(0.06, 0.03, ((currentStyle?.width ?? 0.24) / 2 + 0.1) * 0.55);
  const explodeAmount = () => easeInOutCubic(explode.progress);
  const explodeShift = (slot) => {
    const amount = explodeAmount();
    const shift = explodeOffset(slot, currentStyle);
    // An upright radiator goes beside the board, or it would hide the board and the memory.
    if (['front', 'panel'].includes(slots.get(slot)?.group.userData.radiatorSide))
      shift.set(0.12, 0.2, shift.z - 0.16);
    shift.multiplyScalar(amount);
    // Parts float gently while taken apart, each on its own rhythm.
    const phase = SWAY_PHASE[slot];
    if (phase !== undefined && amount > 0 && !reduceMotion) {
      shift.y += Math.sin(clockTime * 1.3 + phase) * 0.006 * amount;
    }
    return shift;
  };
  const applySway = (entry) => {
    const phase = SWAY_PHASE[entry.slot];
    if (phase === undefined) return;
    const amount = reduceMotion ? 0 : explodeAmount();
    const t = clockTime + phase;
    entry.group.rotation.set(
      Math.sin(t * 0.9) * 0.035 * amount,
      Math.sin(t * 0.7 + 1.3) * 0.05 * amount,
      Math.sin(t * 1.1 + 2.1) * 0.03 * amount,
    );
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the whole tower in frame on tall, narrow canvases.
    camera.fov = camera.aspect < 0.9 ? 42 : 32;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  // Nothing is drawn while the viewer is scrolled out of view.
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
  });
  visibility.observe(canvas);
  resize();

  function update(parts = {}, { animate = true } = {}) {
    if (disposed) return;
    const caseProduct = parts.case || null;
    const board = parts.motherboard || null;
    const style = caseProduct ? caseStyle(caseProduct) : null;
    currentStyle = style;
    const layout = style ? computeLayout(style, board) : null;
    const layoutKey = style ? `${caseProduct.id}|${layout.boardForm}` : '';

    if (style) {
      floor.position.y = -style.height / 2 - 0.0005;
      applied.focus.copy(explodeFocus()).multiplyScalar(explodeAmount());
      controls.target.copy(applied.focus);
      // Pull the camera back for bigger cases, keeping the user's viewing angle.
      if (caseProduct.id !== framedCaseId) {
        framedCaseId = caseProduct.id;
        const distance = Math.max(style.height, style.depth) * 2.5;
        applied.zoom = 1 + (EXPLODE_ZOOM - 1) * explodeAmount();
        const offset = camera.position
          .clone()
          .sub(controls.target)
          .setLength(distance * applied.zoom);
        camera.position.copy(controls.target).add(offset);
        controls.minDistance = distance * 0.45;
        controls.maxDistance = distance * 2.1 * EXPLODE_ZOOM;
      }
    }

    const wanted = new Map();
    if (style) {
      for (const slot of ASSEMBLY_ORDER) {
        const product = parts[slot];
        if (product)
          wanted.set(slot, {
            product,
            build: () => buildPart(slot, product, layout, style, assets),
          });
      }
      if (!board)
        wanted.set('boardGhost', {
          product: { id: 'ghost' },
          build: () => buildBoardGhost(layout, style),
        });
      if (parts.psu && (board || parts.gpu)) {
        const cableKey = `${parts.psu.id}|${board?.id || ''}|${parts.gpu?.id || ''}|${parts.gpu?.length || ''}`;
        wanted.set('cables', {
          product: { id: cableKey },
          build: () => buildCables(Boolean(board), parts.gpu, layout, style, assets, parts.psu),
        });
      }
    }

    // Remove parts that are no longer selected.
    for (const [slot, entry] of slots) {
      if (!wanted.has(slot)) {
        slots.delete(slot);
        removePart(entry, animate && slot !== 'boardGhost' && slot !== 'cables');
      }
    }

    // The card's bracket takes the place of the slot covers it needs.
    occupied =
      parts.gpu && layout ? [gpuSlotIndex(layout.boardForm), layout.gpu(parts.gpu).slots] : [0, 0];
    slots.get('case')?.group.userData.setOccupiedSlots(...occupied);
    shadowsStale = true;

    queue = [];
    let delay = 0;
    for (const slot of ASSEMBLY_ORDER) {
      const next = wanted.get(slot);
      if (!next) continue;
      const productId = String(next.product.id);
      // The case itself does not depend on the board, so changing one keeps it in place.
      const key = slot === 'case' ? productId : `${productId}|${layoutKey}`;
      const existing = slots.get(slot);
      if (existing?.key === key) continue;
      const enters =
        animate && slot !== 'boardGhost' && (!existing || existing.productId !== productId);
      queue.push({
        slot,
        key,
        productId,
        build: next.build,
        style,
        enters,
        start: clockTime + delay + (slot === 'cables' ? 0.25 : 0),
      });
      if (enters) delay += STAGGER;
    }
    if (!animate) while (queue.length) install(queue.shift(), true);
  }

  /**
   * Builds one queued part. It stays hidden until its shaders are ready, and the part it replaces
   * stays on screen until then, so neither building nor compiling freezes the picture.
   */
  function install(job, now = false) {
    const { slot, key, productId, style } = job;
    const group = job.build();
    group.name = slot;
    // Everything inside a part is fixed; only the part as a whole moves.
    preparePart(group);
    root.add(group);
    const entry = { key, productId, group, slot, style, job, rotors: findRotors(group) };
    entry.previous = slots.get(slot);
    slots.set(slot, entry);
    if (slot === 'case') group.userData.setOccupiedSlots(...occupied);
    if (now) {
      reveal(entry);
      return;
    }
    group.visible = false;
    entry.waiting = true;
    const ready = () => {
      entry.ready = true;
    };
    renderer.compileAsync(group, camera, scene).then(ready, ready);
  }

  function reveal(entry) {
    const { group, slot, job, previous } = entry;
    if (previous) removePart(previous, false);
    entry.previous = null;
    entry.waiting = false;
    group.visible = true;
    if (slot === 'case') aimLamp(caseLamp, group.userData.lamp);
    if (job.enters) startEnter(entry, slot, Math.max(0, job.start - clockTime), entry.style);
    shadowsStale = true;
  }

  function startEnter(entry, slot, delay, style) {
    const { group } = entry;
    const offset = entryOffset(slot, style);
    if (slot !== 'case' && slot !== 'cables')
      entry.highlight = addHighlight(group, style, clockTime + delay + DURATION * 0.55);
    group.userData.anim = {
      type: 'enter',
      start: clockTime + delay,
      from: offset,
      duration: slot === 'case' ? 0.7 : DURATION,
      scaleFrom: slot === 'case' ? 0.94 : slot === 'cables' ? 1 : 0.92,
      fade: slot === 'cables',
    };
    group.position.copy(offset);
    group.visible = delay <= 0;
  }

  /**
   * Frame that flashes around a part as it lands. It belongs to the part, so it moves, grows and
   * sways with it; the part is measured in its own space, before it starts to fly.
   */
  function addHighlight(group, style, start) {
    group.position.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
    group.scale.setScalar(1);
    // Matrices inside a part are fixed, so they only follow the group when they are told to.
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group).expandByScalar(0.0015);
    const color = style?.accent ?? 0x54d9f4;
    const helper = new THREE.Box3Helper(box, color);
    helper.material.dispose();
    helper.material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    helper.renderOrder = 10;
    helper.userData.start = start;
    group.add(helper);
    return helper;
  }

  function dropHighlight(entry) {
    if (!entry.highlight) return;
    entry.highlight.removeFromParent();
    entry.highlight.geometry.dispose();
    entry.highlight.material.dispose();
    entry.highlight = null;
  }

  function removePart(entry, animate) {
    if (entry.previous) removePart(entry.previous, false);
    entry.previous = null;
    shadowsStale = true;
    dropHighlight(entry);
    if (!animate || entry.waiting) {
      root.remove(entry.group);
      disposePart(entry.group);
      return;
    }
    const target = entryOffset(entry.slot, currentStyle).multiplyScalar(0.8);
    entry.group.userData.anim = {
      type: 'leave',
      start: clockTime,
      from: entry.group.position.clone(),
      to: target,
      duration: 0.45,
    };
    leaving.add(entry.group);
  }

  function stepAnimations() {
    for (const entry of slots.values()) {
      if (entry.waiting && entry.ready) reveal(entry);
      if (!entry.group.visible || reduceMotion) continue;
      for (const rotor of entry.rotors) turnRotor(rotor, clockTime);
    }
    let moving = leaving.size > 0 || explode.progress !== explode.target;
    for (const entry of slots.values()) {
      const anim = entry.group.userData.anim;
      if (!anim || anim.type !== 'enter') continue;
      moving = true;
      const t = (clockTime - anim.start) / anim.duration;
      if (t < 0) {
        entry.group.visible = false;
        continue;
      }
      entry.group.visible = true;
      const k = easeOutCubic(Math.min(1, t));
      entry.group.position
        .copy(anim.from)
        .multiplyScalar(1 - k)
        .add(explodeShift(entry.slot));
      const s = anim.scaleFrom + (1 - anim.scaleFrom) * easeOutBack(Math.min(1, t));
      entry.group.scale.setScalar(s);
      if (anim.fade) setGroupOpacity(entry.group, k);
      if (t >= 1) {
        entry.group.position.copy(explodeShift(entry.slot));
        entry.group.scale.setScalar(1);
        if (anim.fade) setGroupOpacity(entry.group, 1, true);
        delete entry.group.userData.anim;
      }
    }
    // Parts at rest follow the exploded-view amount; cables hide while it is taken apart.
    const amount = explodeAmount();
    for (const entry of slots.values()) {
      if (!entry.group.userData.anim) entry.group.position.copy(explodeShift(entry.slot));
      applySway(entry);
      if (entry.slot === 'cables' && !entry.group.userData.anim && !entry.waiting)
        entry.group.visible = amount < 0.04;
    }
    for (const entry of slots.values()) {
      const helper = entry.highlight;
      if (!helper) continue;
      const t = (clockTime - helper.userData.start) / 1.1;
      if (t < 0) continue;
      helper.material.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      if (t >= 1) dropHighlight(entry);
    }
    for (const group of leaving) {
      const anim = group.userData.anim;
      const t = Math.min(1, (clockTime - anim.start) / anim.duration);
      const k = t * t;
      group.position.lerpVectors(anim.from, anim.to, k);
      group.scale.setScalar(1 - 0.12 * k);
      if (t >= 1) {
        leaving.delete(group);
        root.remove(group);
        disposePart(group);
        shadowsStale = true;
      }
    }
    return moving;
  }

  const watchFrameRate = createQualityWatcher(renderer);

  const render = (now) => {
    animationFrame = requestAnimationFrame(render);
    const elapsed = (now - lastFrame) / 1000;
    const delta = Math.min(0.05, elapsed);
    lastFrame = now;
    if (document.hidden || !onScreen) return;
    frameCount += 1;
    watchFrameRate(elapsed, !queue.length && !shadowsStale);
    if (queue.length) install(queue.shift());
    clockTime += delta;
    if (explode.progress !== explode.target) {
      const step = delta / EXPLODE_DURATION;
      explode.progress =
        explode.target > explode.progress
          ? Math.min(explode.target, explode.progress + step)
          : Math.max(explode.target, explode.progress - step);
    }
    {
      // Pull back and recentre on the spread-out parts as the view comes apart.
      const amount = explodeAmount();
      const zoom = 1 + (EXPLODE_ZOOM - 1) * amount;
      const focus = explodeFocus().multiplyScalar(amount);
      if (zoom !== applied.zoom || !focus.equals(applied.focus)) {
        const offset = camera.position
          .clone()
          .sub(controls.target)
          .multiplyScalar(zoom / applied.zoom);
        controls.target.add(focus.clone().sub(applied.focus));
        camera.position.copy(controls.target).add(offset);
        applied.zoom = zoom;
        applied.focus.copy(focus);
      }
    }
    const moving = stepAnimations();
    // Parts sway slowly in the exploded view, so every third frame is enough there.
    const swaying = explode.progress > 0 && !reduceMotion && frameCount % 3 === 0;
    renderer.shadowMap.needsUpdate = moving || swaying || shadowsStale;
    shadowsStale = false;
    controls.update();
    renderer.render(scene, camera);
  };
  animationFrame = requestAnimationFrame(render);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(animationFrame);
    observer.disconnect();
    visibility.disconnect();
    queue = [];
    controls.dispose();
    for (const entry of slots.values()) removePart(entry, false);
    for (const group of leaving) disposePart(group);
    slots.clear();
    leaving.clear();
    floor.geometry.dispose();
    floor.material.dispose();
    assets.dispose();
    environment.dispose();
    renderer.dispose();
  }

  function setExploded(value) {
    const target = value ? 1 : 0;
    if (explode.target === target) return;
    explode.target = target;
  }

  if (import.meta.env?.DEV) window.__pcAssembly = { scene, camera, controls, renderer, slots };
  return { update, dispose, setExploded };
}

/* ------------------------------------------------------------------ motion */

function entryOffset(slot, style) {
  const w = style?.width ?? 0.24;
  switch (slot) {
    case 'case':
      return new THREE.Vector3(0, -0.06, 0);
    case 'psu':
      // Dual-chamber cases take the power supply from behind the motherboard tray.
      return style?.dual
        ? new THREE.Vector3(0, 0.34, -0.12)
        : new THREE.Vector3(0, -0.02, w + 0.25);
    case 'motherboard':
      return new THREE.Vector3(0.04, 0.02, w + 0.3);
    case 'cpu':
      return new THREE.Vector3(0, 0.04, 0.22);
    case 'cooler':
      return new THREE.Vector3(0, 0.08, 0.32);
    case 'ram':
      return new THREE.Vector3(0, 0, 0.2);
    case 'storage':
      return new THREE.Vector3(0.05, 0, 0.18);
    case 'gpu':
      return new THREE.Vector3(0.06, 0, w + 0.22);
    default:
      return new THREE.Vector3(0, 0, 0);
  }
}

function setGroupOpacity(group, opacity, done = false) {
  group.traverse((object) => {
    if (!object.isMesh) return;
    if (!object.userData.fadeMaterial) {
      object.userData.fadeMaterial = object.material.clone();
      object.userData.fadeMaterial.transparent = true;
      object.userData.baseMaterial = object.material;
      object.material = object.userData.fadeMaterial;
    }
    object.material.opacity = opacity;
    if (done) {
      object.material = object.userData.baseMaterial;
      object.userData.fadeMaterial.dispose();
      delete object.userData.fadeMaterial;
      delete object.userData.baseMaterial;
    }
  });
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

// Where each part sits in the exploded view: pulled out through the glass side in layers.
function explodeOffset(slot, style) {
  const w = style?.width ?? 0.24;
  const out = w / 2 + 0.1;
  switch (slot) {
    case 'motherboard':
    case 'boardGhost':
      return new THREE.Vector3(0, 0.03, out);
    case 'cpu':
      return new THREE.Vector3(0, 0.07, out + 0.08);
    case 'cooler':
      return new THREE.Vector3(0, 0.17, out + 0.14);
    case 'ram':
      return new THREE.Vector3(0.07, 0.09, out + 0.1);
    case 'storage':
      return new THREE.Vector3(-0.02, -0.03, out + 0.07);
    case 'gpu':
      return new THREE.Vector3(0.06, -0.04, out + 0.2);
    case 'psu':
      return new THREE.Vector3(0.34, -0.01, out - 0.02 + (style?.dual ? w / 2 : 0));
    default:
      return new THREE.Vector3(0, 0, 0);
  }
}

function easeOutBack(t) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/* ------------------------------------------------------------------ product thumbnails */

// Camera directions per category, chosen so each part shows its most recognisable face.
const THUMB_VIEWS = {
  case: [0.66, 0.34, 0.9],
  gpu: [0.32, -0.5, 1],
  motherboard: [0.22, 0.12, 1],
  cpu: [0.3, 0.38, 1],
  cooler: [0.85, 0.35, 0.85],
  ram: [1, -0.32, 0.55],
  storage: [0.18, 0.3, 1],
  psu: [0.75, 0.38, 1],
};

// Screen-up axis per category (RAM sticks stand upright in the case, so lay them flat).
const THUMB_UP = { ram: [0, 0, 1] };

const thumbnailCache = new Map(); // product id -> object URL (kept for the whole session)

function buildThumbnailPart(product, assets) {
  const style = caseStyle(product);
  const layout = computeLayout(style, product.category === 'motherboard' ? product : null);
  return buildPart(product.category, product, layout, style, assets);
}

/**
 * Renders a small transparent image of each product from the same procedural models as the
 * live preview. Calls onThumbnail(id, url) as each one is ready; cached for the session.
 * Returns a cancel function.
 */
export function renderProductThumbnails(products, onThumbnail, { size = 224 } = {}) {
  let cancelled = false;
  const pending = products.filter((product) => {
    const cached = thumbnailCache.get(product.id);
    if (cached) onThumbnail(product.id, cached);
    return !cached && THUMB_VIEWS[product.category];
  });
  if (!pending.length) return () => {};

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    return () => {};
  }
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x34363b, 0.7));
  const key = new THREE.DirectionalLight(0xfff8f0, 2.6);
  key.position.set(1.2, 1.6, 2.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d6ff, 0.8);
  rim.position.set(-1.8, 0.6, -2);
  scene.add(rim);
  const caseLamp = new THREE.PointLight(0xffffff, 0, 0.5, 2);
  scene.add(caseLamp);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 20);
  const assets = createAssets(environment);

  const renderOne = (product) =>
    new Promise((resolve) => {
      const part = buildThumbnailPart(product, assets);
      if (!part) return resolve(null);
      const bounds = new THREE.Box3().setFromObject(part);
      const center = bounds.getCenter(new THREE.Vector3());
      part.position.sub(center);
      scene.add(part);
      const { lamp } = part.userData;
      caseLamp.intensity = lamp?.intensity ?? 0;
      if (lamp) {
        caseLamp.color.set(lamp.color);
        caseLamp.position.set(...lamp.position).sub(center);
      }
      // Fit the projected bounding box (not a sphere) so long parts like GPUs fill the tile.
      const size = bounds.getSize(new THREE.Vector3());
      const corners = [];
      for (const sx of [-0.5, 0.5])
        for (const sy of [-0.5, 0.5])
          for (const sz of [-0.5, 0.5])
            corners.push(new THREE.Vector3(sx * size.x, sy * size.y, sz * size.z));
      const direction = new THREE.Vector3(...THUMB_VIEWS[product.category]).normalize();
      const reach = (distance) => {
        camera.position.copy(direction).multiplyScalar(distance);
        camera.up.set(...(THUMB_UP[product.category] || [0, 1, 0]));
        camera.near = distance / 50;
        camera.far = distance * 4;
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        let max = 0;
        const p = new THREE.Vector3();
        for (const corner of corners) {
          p.copy(corner).project(camera);
          max = Math.max(max, Math.abs(p.x), Math.abs(p.y));
        }
        return max;
      };
      let near = size.length() * 0.3;
      let far = size.length() * 8;
      for (let i = 0; i < 18; i += 1) {
        const mid = (near + far) / 2;
        if (reach(mid) > 0.86) near = mid;
        else far = mid;
      }
      reach(far);
      renderer.render(scene, camera);
      scene.remove(part);
      disposePart(part);
      renderer.domElement.toBlob(
        (blob) => resolve(blob ? URL.createObjectURL(blob) : null),
        'image/webp',
        0.9,
      );
    });

  const idle = () =>
    new Promise((resolve) =>
      'requestIdleCallback' in window
        ? window.requestIdleCallback(resolve, { timeout: 120 })
        : setTimeout(resolve, 16),
    );

  (async () => {
    for (const product of pending) {
      if (cancelled) break;
      await idle();
      if (cancelled) break;
      const url = await renderOne(product);
      if (!url) continue;
      thumbnailCache.set(product.id, url);
      if (!cancelled) onThumbnail(product.id, url);
    }
    assets.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  })();

  return () => {
    cancelled = true;
  };
}
