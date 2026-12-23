// Procedural 3D PC assembly: every component is its own object, sized from catalog specs,
// and flies into the case when it is chosen.
//
// Scene axes: +x = case front, -x = rear (I/O), +y = up, +z = tempered-glass side (camera side),
// -z = motherboard tray. Units are metres (1 mm = 0.001).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { device } from './models/device.js';
import { caseStyle, gpuSlotIndex } from './models/case-specs.js';
import { findRotors, turnRotor } from './models/fans.js';
import { createHall } from './models/hall.js';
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
import { boxCorners, fitDistance } from './preview/fit.js';
import { createWarmUp } from './preview/warm-up.js';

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
// Direction the camera looks from at first, and how much of the free space a case takes up.
const HOME = { yaw: 0.633, pitch: 0.105 };
// Size of the stand while there is no case on it.
const EMPTY = { depth: 0.44, height: 0.46, width: 0.22 };
const FILL = 0.97;
// Angle in which the camera sees the free part of the canvas, from top to bottom.
const VIEW = Math.tan(THREE.MathUtils.degToRad(27 / 2));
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

/**
 * Mounts the builder's 3D view on a canvas that may lie partly under other panels: `setInsets`
 * tells how much of it they cover, and the PC is centred in the rest and sized to fit there.
 * `onZoom` tells whether the visitor came so close that the PC reaches under the panels.
 * `onReady` is called when drawing starts, `onSettled` once, when everything chosen at the start is on screen.
 */
export function mountAssemblyPreview(
  canvas,
  { onError = () => {}, onReady, onProgress, onSettled, onZoom } = {},
) {
  let renderer;
  try {
    renderer = createStageRenderer(canvas);
  } catch (error) {
    onError(error);
    return null;
  }

  const scene = new THREE.Scene();
  const warmUp = createWarmUp(renderer);
  scene.environmentIntensity = 0.42;

  const camera = new THREE.PerspectiveCamera(27, 1, 0.05, 20);
  camera.position.setFromSphericalCoords(1.2, Math.PI / 2 - HOME.pitch, HOME.yaw);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  // One swipe of a finger would otherwise end right above the PC.
  if (device.coarse) controls.minPolarAngle = Math.PI * 0.28;
  controls.target.set(0, 0, 0);
  controls.update();

  const { lamp: caseLamp } = addStudioLights(scene);

  let outdated = true; // needs a new picture even when panels hide the model
  const hall = createHall({ yaw: HOME.yaw });
  const paintHall = () => {
    const styles = getComputedStyle(document.documentElement);
    hall.paint({
      accent: styles.getPropertyValue('--accent').trim(),
      light: document.documentElement.dataset.theme === 'light',
    });
    outdated = true;
  };
  paintHall();
  const themeObserver = new MutationObserver(paintHall);
  themeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  hall.place(EMPTY);
  scene.add(hall.group);

  let environment = null;
  let assets = null; // materials of the parts; they need the environment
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
  let disposed = false;
  let settled = false;
  let assembling = false; // a whole PC is being built on an empty stand
  let partTotal = 0; // how many parts it has
  let reported = '';
  let calm = false; // nothing was loading or moving in the last frame
  let close = false; // zoomed in so far that the PC reaches under the panels
  let ready = false; // the room and the lights are prepared, so drawing can start
  let animationFrame = 0;
  let clockTime = 0;
  let lastFrame = performance.now();
  // Exploded view: 0 = assembled, 1 = parts pulled out in front of the case.
  const explode = { progress: 0, target: 0 };
  // Camera framing applied for the exploded view, so the user's own orbit and zoom are kept.
  const applied = { distance: 0, focus: new THREE.Vector3(), shift: new THREE.Vector2() };
  const wanted = { distance: 0, taken: 0, shift: new THREE.Vector2() };
  const size = { width: 1, height: 1 };
  let insets = { left: 0, right: 0, top: 0, bottom: 0 };
  let home = null; // progress of the way back to the first view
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
    size.width = Math.max(1, canvas.clientWidth);
    size.height = Math.max(1, canvas.clientHeight);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    outdated = true;
    frame();
  };

  /** Works out from where the whole case, or all its parts, fit into the free part of the canvas. */
  function frame() {
    const { width, height } = size;
    const free = {
      width: Math.max(140, width - insets.left - insets.right),
      height: Math.max(140, height - insets.top - insets.bottom),
    };
    // The rest of the canvas shows more of the room around the same picture.
    camera.fov = THREE.MathUtils.radToDeg(Math.atan((VIEW * height) / free.height)) * 2;
    wanted.shift.set((insets.right - insets.left) / 2, (insets.bottom - insets.top) / 2);
    const box = currentStyle || EMPTY;
    const picture = {
      pitch: HOME.pitch,
      across: (VIEW * FILL * free.width) / free.height,
      up: VIEW * FILL,
    };
    const [x, y, z] = [box.depth / 2, box.height / 2, box.width / 2];
    wanted.distance = fitDistance(boxCorners([-x, -y, -z], [x, y, z]), picture);
    // Taken apart, the parts stand in front of the glass, so the box grows on that side.
    const focus = explodeFocus();
    const spread = boxCorners(
      [-x - focus.x, -y - focus.y, -z - focus.z],
      [x + 0.05 - focus.x, y + 0.04 - focus.y, z + 0.36 - focus.z],
    );
    wanted.taken = fitDistance(spread, { ...picture, yaws: [HOME.yaw] });
  }

  /** Moves the camera towards the wanted framing, keeping the visitor's own angle and zoom. */
  function followFrame(delta) {
    if (!wanted.distance) return;
    const amount = explodeAmount();
    const distance = wanted.distance + (wanted.taken - wanted.distance) * amount;
    const focus = explodeFocus().multiplyScalar(amount);
    const first = !applied.distance;
    const ease = first || reduceMotion ? 1 : 1 - Math.exp(-delta * 9);
    const next = first ? distance : applied.distance + (distance - applied.distance) * ease;
    const offset = camera.position.clone().sub(controls.target);
    if (first) offset.setLength(distance);
    else offset.multiplyScalar(next / applied.distance);

    if (home) {
      home.progress = reduceMotion ? 1 : Math.min(1, home.progress + delta / 0.7);
      const k = easeInOutCubic(home.progress);
      const turn = new THREE.Spherical(
        home.from.radius + (next - home.from.radius) * k,
        home.from.phi + (Math.PI / 2 - HOME.pitch - home.from.phi) * k,
        home.from.theta + (HOME.yaw - home.from.theta) * k,
      );
      offset.setFromSpherical(turn);
      if (home.progress === 1) home = null;
    }
    controls.target.add(focus.clone().sub(applied.focus));
    camera.position.copy(controls.target).add(offset);
    applied.distance = next;
    applied.focus.copy(focus);
    controls.minDistance = next * 0.4;
    controls.maxDistance = next * 1.7;

    if (first) applied.shift.copy(wanted.shift);
    else applied.shift.lerp(wanted.shift, ease);
    const { width, height } = size;
    camera.setViewOffset(width, height, applied.shift.x, applied.shift.y, width, height);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  // The canvas is always behind the page. When panels are scrolled over the model, the last picture
  // is enough.
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
  });
  visibility.observe(canvas.parentElement);
  resize();
  const stopHome = () => {
    home = null;
  };
  controls.addEventListener('start', stopHome);

  function update(parts = {}, { animate = true } = {}) {
    if (disposed) return;
    const caseProduct = parts.case || null;
    const board = parts.motherboard || null;
    const style = caseProduct ? caseStyle(caseProduct) : null;
    currentStyle = style;
    const layout = style ? computeLayout(style, board) : null;
    const layoutKey = style ? `${caseProduct.id}|${layout.boardForm}` : '';

    hall.place(style || EMPTY);
    frame();

    const chosen = new Map();
    if (style) {
      for (const slot of ASSEMBLY_ORDER) {
        const product = parts[slot];
        if (product)
          chosen.set(slot, {
            product,
            build: () => buildPart(slot, product, layout, style, assets),
          });
      }
      if (!board)
        chosen.set('boardGhost', {
          product: { id: 'ghost' },
          build: () => buildBoardGhost(layout, style),
        });
      if (parts.psu && (board || parts.gpu)) {
        const cableKey = `${parts.psu.id}|${board?.id || ''}|${parts.gpu?.id || ''}|${parts.gpu?.length || ''}`;
        chosen.set('cables', {
          product: { id: cableKey },
          build: () => buildCables(Boolean(board), parts.gpu, layout, style, assets, parts.psu),
        });
      }
    }

    if (!style) assembling = false;
    else if (!slots.has('case')) assembling = true;
    partTotal = chosen.size;

    // Remove parts that are no longer selected.
    for (const [slot, entry] of slots) {
      if (!chosen.has(slot)) {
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
      const next = chosen.get(slot);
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
    const done = () => {
      entry.ready = true;
    };
    const compiled = [warmUp.compile(group, scene, camera)];
    if (slot === 'cables') {
      // Cables fade in, and half-transparent materials have shaders of their own.
      setGroupOpacity(group, 0);
      compiled.push(renderer.compileAsync(group, camera, scene));
    }
    Promise.all(compiled)
      .then(() => {
        // It can be gone by now.
        if (group.parent && !disposed) warmUp.upload(group);
      })
      .then(done, done);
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
    const color = style?.accent ?? 0x66cfc4;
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

  function report(left) {
    const next = queue[0]?.slot ?? null;
    const state = `${left}|${partTotal}|${next}`;
    if (state !== reported) {
      reported = state;
      const pcCase = slots.get('case');
      onProgress?.({
        done: partTotal - left,
        total: partTotal,
        next,
        caseShown: Boolean(pcCase && !pcCase.waiting),
        finished: left === 0,
      });
    }
    if (left > 0) return;
    assembling = false;
    reported = '';
  }

  const render = (now) => {
    animationFrame = requestAnimationFrame(render);
    const elapsed = (now - lastFrame) / 1000;
    const delta = Math.min(0.05, elapsed);
    lastFrame = now;
    if (!ready || document.hidden || !(onScreen || outdated)) return;
    outdated = false;
    frameCount += 1;
    watchFrameRate(elapsed, calm);
    // The name of the first part has to be on the page before building it blocks the page.
    if (queue.length && (reported || !assembling)) install(queue.shift());
    clockTime += delta;
    if (explode.progress !== explode.target) {
      const step = delta / EXPLODE_DURATION;
      explode.progress =
        explode.target > explode.progress
          ? Math.min(explode.target, explode.progress + step)
          : Math.max(explode.target, explode.progress - step);
    }
    followFrame(delta);
    const moving = stepAnimations();
    const left = queue.length + [...slots.values()].filter((entry) => entry.waiting).length;
    const loading = left > 0;
    calm = !moving && !loading && !shadowsStale;
    // Parts sway slowly in the exploded view, so every third frame is enough there.
    const swaying = explode.progress > 0 && !reduceMotion && frameCount % 3 === 0;
    renderer.shadowMap.needsUpdate = moving || swaying || shadowsStale;
    shadowsStale = false;
    // The camera stays above the floor.
    const reach = camera.position.distanceTo(controls.target);
    const lowest = (hall.floorY + 0.05 - controls.target.y) / reach;
    controls.maxPolarAngle = Math.acos(Math.max(-1, Math.min(1, lowest)));
    controls.update();
    if (close !== reach < applied.distance * 0.85) {
      close = !close;
      onZoom?.(close);
    }
    hall.draw(renderer, camera, reach);
    renderer.render(scene, camera);
    if (assembling) report(left);
    if (settled || loading) return;
    settled = true;
    onSettled?.();
  };
  animationFrame = requestAnimationFrame(render);

  // Shaders compile on the graphics card meanwhile. Drawing before they are done would make the
  // whole page wait for them.
  async function prepare() {
    const pmrem = await warmUp.reflections();
    if (disposed) return;
    environment = createStudioEnvironment(renderer, pmrem);
    scene.environment = environment;
    assets = createAssets(environment);
    await Promise.all([warmUp.start(), hall.prepare(renderer, camera, scene)]);
    if (disposed) return;
    ready = true;
    if (!reduceMotion) canvas.animate({ opacity: [0, 1] }, { duration: 450, easing: 'ease-out' });
    onReady?.();
  }
  prepare().catch((error) => {
    if (!disposed) onError(error);
  });

  function dispose() {
    disposed = true;
    cancelAnimationFrame(animationFrame);
    observer.disconnect();
    themeObserver.disconnect();
    visibility.disconnect();
    queue = [];
    controls.dispose();
    for (const entry of slots.values()) removePart(entry, false);
    for (const group of leaving) disposePart(group);
    slots.clear();
    leaving.clear();
    hall.dispose();
    warmUp.dispose();
    assets?.dispose();
    environment?.dispose();
    renderer.dispose();
  }

  function setExploded(value) {
    const target = value ? 1 : 0;
    if (explode.target === target) return;
    explode.target = target;
  }

  /** Pixels of the canvas that lie under other panels: { left, right, top, bottom }. */
  function setInsets(value) {
    insets = value;
    frame();
  }

  function resetView() {
    if (!applied.distance) return;
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    home = { progress: 0, from };
  }

  if (import.meta.env?.DEV) window.__pcAssembly = { scene, camera, controls, renderer, slots };
  return { update, dispose, setExploded, setInsets, resetView };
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
