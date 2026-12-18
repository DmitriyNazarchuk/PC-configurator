// Procedural 3D PC assembly: every component is its own object, sized from catalog specs,
// and flies into the case when it is chosen.
//
// Scene axes: +x = case front, -x = rear (I/O), +y = up, +z = tempered-glass side (camera side),
// -z = motherboard tray. Units are metres (1 mm = 0.001).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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

const CASE_STYLES = {
  'case-lian-li-o11-style': {
    depth: 0.47,
    height: 0.47,
    width: 0.285,
    body: 0xe8ebee,
    interior: 0xdfe3e7,
    accent: 0x6fd6ff,
    front: 'glass',
    frontFans: 3,
    rgb: true,
  },
  'case-panoramic-gaming': {
    depth: 0.45,
    height: 0.47,
    width: 0.24,
    body: 0x17181c,
    interior: 0x1d1f24,
    accent: 0xb05cff,
    front: 'glass',
    frontFans: 3,
    rgb: true,
  },
  'case-showcase-tower': {
    depth: 0.46,
    height: 0.49,
    width: 0.235,
    body: 0x121316,
    interior: 0x1a1b1f,
    accent: 0xff4a5a,
    front: 'solid',
    frontFans: 3,
    rgb: true,
  },
  'case-cabinet-mid-tower': {
    depth: 0.45,
    height: 0.47,
    width: 0.23,
    body: 0x3a3d42,
    interior: 0x2a2c30,
    accent: 0xf2f4ff,
    front: 'mesh',
    frontFans: 2,
    rgb: true,
  },
  'case-basic-mesh': {
    depth: 0.41,
    height: 0.42,
    width: 0.215,
    body: 0x1b1c1f,
    interior: 0x202226,
    accent: 0x9be06a,
    front: 'mesh',
    frontFans: 2,
    rgb: false,
  },
};

const DEFAULT_CASE_STYLE = {
  depth: 0.45,
  height: 0.47,
  width: 0.235,
  body: 0x1a1b1f,
  interior: 0x202226,
  accent: 0x54d9f4,
  front: 'glass',
  frontFans: 3,
  rgb: true,
};

const BOARD_STYLES = {
  MSI: { pcb: 0x1d1f22, heatsink: 0x3b3f45, accent: 0xd8dde3 },
  ASUS: { pcb: 0x141414, heatsink: 0x2f3033, accent: 0xe7b416 },
};

const COOLER_STYLES = {
  'cooler-thermalright-pa120': { fins: 0xc9ccd1, cap: 0x1e1f22, fan: 0x1c1d20, blade: 0x26282c },
  'cooler-deepcool-ak620': { fins: 0xb9bcc1, cap: 0x15161a, fan: 0x18191c, blade: 0x202226 },
  'cooler-noctua-nhd15': { fins: 0x24262a, cap: 0x15161a, fan: 0x141518, blade: 0x1d1e21 },
};

const RAM_STYLES = {
  Kingston: { spreader: 0x1c1d21, accent: 0xd22d36 },
  'G.Skill': { spreader: 0x26282c, accent: 0xb9bec7 },
  Corsair: { spreader: 0x16171a, accent: 0xe8e8e8 },
  TeamGroup: { spreader: 0x1d1e22, accent: 0x9a9ea6 },
};

const GPU_STYLES = {
  ASUS: { shroud: 0x2a2d33, accent: 0x9ea6b3 },
  MSI: { shroud: 0x1c1d21, accent: 0x6d737c },
  Gigabyte: { shroud: 0x1d1f24, accent: 0xff7a1a },
  Sapphire: { shroud: 0x1f2125, accent: 0xd9392f },
};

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
const reduceMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const STAGGER = 0.16;

export function mountAssemblyPreview(canvas, { onError = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    onError(error);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.32;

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

  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x1a1a1c, 0.55));
  const keyLight = new THREE.DirectionalLight(0xfff8f0, 2.8);
  keyLight.position.set(1.0, 1.4, 2.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -0.5;
  keyLight.shadow.camera.right = 0.5;
  keyLight.shadow.camera.top = 0.5;
  keyLight.shadow.camera.bottom = -0.5;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 6;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.01;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.9);
  fillLight.position.set(-2, 1, 1.5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xc8d6ff, 0.6);
  rimLight.position.set(-1.8, 0.3, -2.2);
  scene.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 3),
    new THREE.ShadowMaterial({ opacity: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const assets = createAssets();
  const root = new THREE.Group();
  scene.add(root);

  const slots = new Map(); // slot -> { key, productId, group }
  const leaving = new Set();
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
    const shift = explodeOffset(slot, currentStyle).multiplyScalar(amount);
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
  resize();

  function update(parts = {}, { animate = true } = {}) {
    if (disposed) return;
    const caseProduct = parts.case || null;
    const board = parts.motherboard || null;
    const style = caseProduct
      ? { ...DEFAULT_CASE_STYLE, ...(CASE_STYLES[caseProduct.id] || {}) }
      : null;
    if (style && caseProduct?.formFactor === 'mATX' && !CASE_STYLES[caseProduct.id]) {
      style.depth = 0.41;
      style.height = 0.42;
    }
    currentStyle = style;
    const layout = style ? computeLayout(style, board) : null;
    const layoutKey = style ? `${caseProduct.id}|${layout.boardForm}` : '';

    if (style) {
      floor.position.y = -style.height / 2 - 0.012;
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
      wanted.set('case', { product: caseProduct, build: () => buildCase(style, assets) });
      if (parts.psu)
        wanted.set('psu', { product: parts.psu, build: () => buildPsu(parts.psu, layout, assets) });
      if (board)
        wanted.set('motherboard', {
          product: board,
          build: () => buildMotherboard(board, layout, assets),
        });
      else
        wanted.set('boardGhost', {
          product: { id: 'ghost' },
          build: () => buildBoardGhost(layout, style),
        });
      if (parts.cpu)
        wanted.set('cpu', { product: parts.cpu, build: () => buildCpu(parts.cpu, layout, assets) });
      if (parts.cooler)
        wanted.set('cooler', {
          product: parts.cooler,
          build: () => buildCooler(parts.cooler, layout, style, assets),
        });
      if (parts.ram)
        wanted.set('ram', { product: parts.ram, build: () => buildRam(parts.ram, layout, assets) });
      if (parts.storage)
        wanted.set('storage', {
          product: parts.storage,
          build: () => buildStorage(parts.storage, layout, assets),
        });
      if (parts.gpu)
        wanted.set('gpu', { product: parts.gpu, build: () => buildGpu(parts.gpu, layout, assets) });
      if (parts.psu && (board || parts.gpu)) {
        const cableKey = `${parts.psu.id}|${board?.id || ''}|${parts.gpu?.id || ''}|${parts.gpu?.length || ''}`;
        wanted.set('cables', {
          product: { id: cableKey },
          build: () => buildCables(Boolean(board), parts.gpu, layout, style, assets),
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

    let delayIndex = 0;
    for (const slot of ASSEMBLY_ORDER) {
      const next = wanted.get(slot);
      if (!next) continue;
      const productId = String(next.product.id);
      const key = `${productId}|${layoutKey}`;
      const existing = slots.get(slot);
      if (existing?.key === key) continue;

      const isNewProduct = !existing || existing.productId !== productId;
      if (existing) removePart(existing, false);

      const group = next.build();
      group.name = slot;
      enableShadows(group);
      root.add(group);
      const entry = { key, productId, group, slot };
      slots.set(slot, entry);

      if (animate && isNewProduct && slot !== 'boardGhost') {
        const delay = slot === 'cables' ? delayIndex * STAGGER + 0.25 : delayIndex * STAGGER;
        startEnter(entry, slot, delay, style);
        delayIndex += 1;
      }
    }
  }

  function startEnter(entry, slot, delay, style) {
    const { group } = entry;
    const offset = entryOffset(slot, style);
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
    if (slot !== 'case' && slot !== 'cables') {
      const box = new THREE.Box3().setFromObject(group);
      box.translate(offset.clone().negate());
      const helper = new THREE.Box3Helper(box, style?.accent ?? 0x54d9f4);
      helper.material.dispose();
      helper.material = new THREE.LineBasicMaterial({
        color: style?.accent ?? 0x54d9f4,
        transparent: true,
        opacity: 0,
        depthTest: false,
      });
      helper.renderOrder = 10;
      helper.userData.highlight = { start: clockTime + delay + DURATION * 0.55 };
      root.add(helper);
      entry.highlight = helper;
    }
  }

  function removePart(entry, animate) {
    if (entry.highlight) {
      root.remove(entry.highlight);
      entry.highlight.geometry.dispose();
      entry.highlight.material.dispose();
      entry.highlight = null;
    }
    if (!animate) {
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
    root.traverse((object) => {
      if (object.userData.spin) object.rotation.z += object.userData.spin * 0.016;
    });
    for (const entry of slots.values()) {
      const anim = entry.group.userData.anim;
      if (!anim || anim.type !== 'enter') continue;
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
      if (entry.slot === 'cables' && !entry.group.userData.anim)
        entry.group.visible = amount < 0.04;
      if (entry.highlight) entry.highlight.position.copy(explodeShift(entry.slot));
    }
    for (const entry of slots.values()) {
      const helper = entry.highlight;
      if (!helper) continue;
      const t = (clockTime - helper.userData.highlight.start) / 1.1;
      if (t < 0) continue;
      helper.material.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      if (t >= 1) {
        root.remove(helper);
        helper.geometry.dispose();
        helper.material.dispose();
        entry.highlight = null;
      }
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
      }
    }
  }

  const render = (now) => {
    animationFrame = requestAnimationFrame(render);
    const delta = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (document.hidden) return;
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
    stepAnimations();
    controls.update();
    renderer.render(scene, camera);
  };
  animationFrame = requestAnimationFrame(render);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(animationFrame);
    observer.disconnect();
    controls.dispose();
    for (const entry of slots.values()) removePart(entry, false);
    for (const group of leaving) disposePart(group);
    slots.clear();
    leaving.clear();
    floor.geometry.dispose();
    floor.material.dispose();
    assets.dispose();
    environment.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  function setExploded(value) {
    const target = value ? 1 : 0;
    if (explode.target === target) return;
    explode.target = target;
  }

  if (import.meta.env?.DEV) window.__pcAssembly = { scene, camera, controls, renderer };
  return { update, dispose, setExploded };
}

/* ------------------------------------------------------------------ layout */

function computeLayout(style, board) {
  const { depth: D, height: H, width: W } = style;
  const boardForm = board?.formFactor === 'mATX' ? 'mATX' : 'ATX';
  const boardW = 0.244;
  const boardH = boardForm === 'mATX' ? 0.244 : 0.305;
  // Insets can be overridden per case so parts line up with a GLB case's interior.
  const x0 = -D / 2 + (style.rearInset ?? 0.014); // rear edge of the board
  const y0 = H / 2 - (style.topInset ?? 0.045); // top edge of the board
  const zb = -W / 2 + (style.trayInset ?? 0.016); // front surface of the board
  const shroudTop = -H / 2 + (style.shroudHeight ?? 0.105);
  // Board-space helper: u along the board toward the front, v down from the top edge.
  const at = (u, v, z = 0) => new THREE.Vector3(x0 + u, y0 - v, zb + z);
  return {
    D,
    H,
    W,
    boardForm,
    boardW,
    boardH,
    x0,
    y0,
    zb,
    shroudTop,
    at,
    socket: at(0.112, 0.092),
    ramU: [0.168, 0.1775, 0.187, 0.1965],
    ramV: 0.02,
    pcieV: boardForm === 'mATX' ? 0.168 : 0.182,
    m2V: 0.148,
  };
}

function entryOffset(slot, style) {
  const w = style?.width ?? 0.24;
  switch (slot) {
    case 'case':
      return new THREE.Vector3(0, -0.06, 0);
    case 'psu':
      return new THREE.Vector3(0, -0.02, w + 0.25);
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

/* ------------------------------------------------------------------ assets */

// Small deterministic RNG so generated textures look the same on every load.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createAssets() {
  const materials = new Map();
  const textures = new Map();

  const material = (key, create) => {
    if (!materials.has(key)) materials.set(key, create());
    return materials.get(key);
  };

  const canvasTexture = (key, width, height, draw, srgb = true) => {
    if (!textures.has(key)) {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      draw(c.getContext('2d'), width, height);
      const texture = new THREE.CanvasTexture(c);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      textures.set(key, texture);
    }
    return textures.get(key);
  };

  const repeated = (base, rx, ry) => {
    const key = `${base.uuid}@${rx}x${ry}`;
    if (!textures.has(key)) {
      const texture = base.clone();
      texture.repeat.set(rx, ry);
      texture.needsUpdate = true;
      textures.set(key, texture);
    }
    return textures.get(key);
  };

  // Alpha patterns: white = solid metal, black = hole.
  const holes = (pattern) =>
    canvasTexture(
      `holes-${pattern}`,
      64,
      pattern === 'hex' ? 110 : 64,
      (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#000000';
        if (pattern === 'hex') {
          const rowH = h / 4;
          for (let row = -1; row <= 4; row += 1) {
            for (let col = -1; col <= 2; col += 1) {
              const cx = col * 32 + (Math.abs(row) % 2 ? 16 : 0);
              const cy = row * rowH;
              ctx.beginPath();
              for (let k = 0; k < 6; k += 1) {
                const angle = Math.PI / 6 + (k * Math.PI) / 3;
                ctx.lineTo(cx + Math.cos(angle) * 14, cy + Math.sin(angle) * 14);
              }
              ctx.fill();
            }
          }
        } else if (pattern === 'slots') {
          ctx.beginPath();
          ctx.roundRect(6, 22, 52, 20, 10);
          ctx.fill();
        } else {
          for (let row = 0; row < 4; row += 1) {
            for (let col = 0; col < 4; col += 1) {
              ctx.beginPath();
              ctx.arc(col * 16 + 8 + (row % 2 ? 8 : 0), row * 16 + 8, 5.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      },
      false,
    );

  const brushedTexture = canvasTexture('brushed', 256, 64, (ctx, w, h) => {
    const rand = seeded(3);
    ctx.fillStyle = '#d6d6d6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const v = Math.round(170 + rand() * 85);
      ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      ctx.fillRect(rand() * w, rand() * h, 20 + rand() * 140, 1);
    }
  });

  const braidTexture = canvasTexture('braid', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#9c9c9c';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    for (let i = -2; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16, 0);
      ctx.lineTo(i * 16 + 32, h);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6a6a6a';
    for (let i = -2; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16 + 32, 0);
      ctx.lineTo(i * 16, h);
      ctx.stroke();
    }
  });

  const finTexture = canvasTexture('fins', 8, 8, (ctx, w, h) => {
    ctx.fillStyle = '#26282c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c3c7cc';
    ctx.fillRect(0, 0, 3, h);
  });

  return {
    std: (color, roughness = 0.5, metalness = 0.2, extra = {}) =>
      material(
        `std-${color}-${roughness}-${metalness}-${JSON.stringify(extra)}`,
        () => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }),
      ),
    glow: (color, intensity = 2.2) =>
      material(
        `glow-${color}-${intensity}`,
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x111111,
            emissive: color,
            emissiveIntensity: intensity,
            roughness: 0.4,
          }),
      ),
    glass: () =>
      material(
        'glass',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: 0x7f8c99,
            roughness: 0.03,
            metalness: 0,
            transparent: true,
            opacity: 0.11,
            depthWrite: false,
            envMapIntensity: 1.6,
            specularIntensity: 1,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          }),
      ),
    brushed: (color, roughness = 0.32, metalness = 0.85, rx = 1, ry = 1) =>
      material(
        `brushed-${color}-${roughness}-${metalness}-${rx}-${ry}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            map: repeated(brushedTexture, rx, ry),
            roughness,
            metalness,
          }),
      ),
    perforated: (color, pattern, rx, ry, metalness = 0.4) =>
      material(
        `perf-${color}-${pattern}-${rx}-${ry}-${metalness}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            map: repeated(holes(pattern), rx, ry),
            roughness: 0.55,
            metalness,
          }),
      ),
    sleeve: (color, rx = 70) =>
      material(
        `sleeve-${color}-${rx}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            map: repeated(braidTexture, rx, 2),
            roughness: 0.75,
            metalness: 0.05,
          }),
      ),
    fins: (rx, ry) =>
      material(
        `fins-${rx}-${ry}`,
        () =>
          new THREE.MeshStandardMaterial({
            map: repeated(finTexture, rx, ry),
            roughness: 0.45,
            metalness: 0.7,
          }),
      ),
    pcb: (color, form, boardH) =>
      material(
        `pcb-${color}-${form}`,
        () =>
          new THREE.MeshStandardMaterial({
            map: canvasTexture(
              `pcb-${color}-${form}`,
              768,
              Math.round((768 * boardH) / 0.244),
              (ctx, w, h) => drawPcb(ctx, w, h, color, boardH),
            ),
            roughness: 0.62,
            metalness: 0.12,
          }),
      ),
    dispose() {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      materials.clear();
      textures.clear();
    },
  };
}

function boardHoles(boardH) {
  const bottom = boardH - 0.012;
  return [
    [0.0065, 0.0103],
    [0.0065, 0.165],
    [0.0065, bottom],
    [0.163, 0.0103],
    [0.163, 0.165],
    [0.163, bottom],
    [0.2365, 0.0103],
    [0.2365, 0.165],
    [0.2365, bottom],
  ];
}

// Copper traces, vias, silkscreen outlines and mounting-hole rings for the motherboard face.
function drawPcb(ctx, w, h, color, boardH) {
  const rand = seeded(Math.round(boardH * 1000));
  const base = new THREE.Color(color);
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, w, h);
  const trace = `#${base.clone().lerp(new THREE.Color(0xffffff), 0.13).getHexString()}`;
  ctx.strokeStyle = trace;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.6;
  // Parallel buses with 45° bends.
  for (let bus = 0; bus < 22; bus += 1) {
    const count = 4 + Math.floor(rand() * 8);
    const horizontal = rand() < 0.5;
    const x = rand() * w;
    const y = rand() * h;
    const len = 60 + rand() * 260;
    const bend = 20 + rand() * 60;
    for (let i = 0; i < count; i += 1) {
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(x, y + i * 5);
        ctx.lineTo(x + len, y + i * 5);
        ctx.lineTo(x + len + bend, y + i * 5 + bend);
      } else {
        ctx.moveTo(x + i * 5, y);
        ctx.lineTo(x + i * 5, y + len);
        ctx.lineTo(x + i * 5 + bend, y + len + bend);
      }
      ctx.stroke();
    }
  }
  // Loose traces.
  for (let i = 0; i < 260; i += 1) {
    let x = rand() * w;
    let y = rand() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s += 1) {
      const len = 10 + rand() * 70;
      const dir = Math.floor(rand() * 8);
      const angle = (dir * Math.PI) / 4;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Vias.
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#9c8a5a';
  for (let i = 0; i < 520; i += 1) {
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Silkscreen outlines and labels.
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#e6eaee';
  ctx.fillStyle = '#e6eaee';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 160; i += 1) {
    const bw = 5 + rand() * 22;
    const bh = 4 + rand() * 14;
    ctx.strokeRect(rand() * w, rand() * h, bw, bh);
  }
  ctx.font = '600 11px "JetBrains Mono", monospace';
  const labels = [
    'PCIEX16_1',
    'DIMM_A2',
    'DIMM_B2',
    'M.2_1',
    'CPU_FAN',
    'SATA6G_12',
    'BIOS',
    'AUDIO',
    'USB3_12',
    'F_PANEL',
    'CLR_CMOS',
    'CHA_FAN1',
    'EZ_FLASH',
    'LED_C1',
  ];
  labels.forEach((label) => ctx.fillText(label, rand() * (w - 90), 20 + rand() * (h - 30)));
  // Audio isolation line.
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(0, h - (0.08 / boardH) * h);
  ctx.lineTo((0.068 / 0.244) * w, h - (0.08 / boardH) * h);
  ctx.lineTo((0.068 / 0.244) * w, h);
  ctx.stroke();
  ctx.setLineDash([]);
  // Mounting-hole rings.
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#c9a75a';
  boardHoles(boardH).forEach(([u, v]) => {
    ctx.beginPath();
    ctx.arc((u / 0.244) * w, (v / boardH) * h, (0.0048 / 0.244) * w, 0, Math.PI * 2);
    ctx.fill();
  });
}

// Materials owned by one part (labels with their own canvas texture) are disposed with it.
function canvasMaterial(
  width,
  height,
  draw,
  { emissive = false, roughness = 0.55, metalness = 0.1, transparent = false } = {},
) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness,
    metalness,
    transparent,
    ...(emissive ? { emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.9 } : {}),
  });
  material.userData.owned = true;
  return material;
}

function labelMaterial(
  lines,
  {
    width = 512,
    height = 128,
    bg = '#141518',
    fg = '#e9edf2',
    accent,
    align = 'center',
    emissive = false,
  } = {},
) {
  return canvasMaterial(
    width,
    height,
    (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      if (accent) {
        ctx.fillStyle = accent;
        ctx.fillRect(0, height - Math.round(height * 0.08), width, Math.round(height * 0.08));
      }
      const rows = Array.isArray(lines) ? lines : [lines];
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      rows.forEach((row, index) => {
        const size = index === 0 ? Math.round(height * 0.36) : Math.round(height * 0.22);
        ctx.font = `${index === 0 ? 700 : 500} ${size}px "JetBrains Mono", "Segoe UI", sans-serif`;
        ctx.fillStyle = index === 0 ? fg : '#9aa3ad';
        const y = rows.length === 1 ? height / 2 : height * (0.36 + index * 0.34);
        const x = align === 'left' ? width * 0.06 : width / 2;
        ctx.fillText(row, x, y, width * 0.9);
      });
    },
    { emissive },
  );
}

/* ------------------------------------------------------------------ helpers */

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function plane(w, h, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function roundedRectShape(w, h, radius) {
  const shape = new THREE.Shape();
  const r = Math.min(radius, w / 2, h / 2);
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return shape;
}

function roundedBox(w, h, d, radius, material) {
  const r = Math.min(radius, w / 2, h / 2);
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: Math.min(0.0015, d / 4),
    bevelSize: Math.min(0.0015, r / 2),
    bevelSegments: 2,
    curveSegments: 6,
  });
  geometry.translate(0, 0, -d / 2);
  return new THREE.Mesh(geometry, material);
}

// Extrude a 2D outline and map its axes into the scene: basis = [shapeX, shapeY, extrude].
function extrudeShape(shape, depth, basis, material, bevel = 0) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 12,
  });
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(...basis));
  return new THREE.Mesh(geometry, material);
}

function polygonShape(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

function instanced(geometry, material, positions, rotation = null) {
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const matrix = new THREE.Matrix4();
  const quaternion = rotation
    ? new THREE.Quaternion().setFromEuler(rotation)
    : new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  positions.forEach((position, i) => {
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const NEG = (v) => v.clone().negate();

// One curved fan blade lying in the XY plane, root at r0 and tip at r1 along +x.
function fanBladeGeometry(r0, r1, thickness) {
  const lead = [];
  const trail = [];
  const steps = 8;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const r = r0 + (r1 - r0) * t;
    lead.push(new THREE.Vector2(Math.cos(0.16 + t * 0.42) * r, Math.sin(0.16 + t * 0.42) * r));
    trail.push(new THREE.Vector2(Math.cos(-0.3 - t * 0.12) * r, Math.sin(-0.3 - t * 0.12) * r));
  }
  const shape = new THREE.Shape([...lead, ...trail.reverse()]);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

// A fan facing +z: rounded frame with rubber corners, curved blades and optional RGB rings.
function buildFan(
  size,
  assets,
  {
    frame = 0x1b1c1f,
    blade = 0x24262a,
    ring = null,
    depth = 0.025,
    frameless = false,
    blades = 7,
  } = {},
) {
  const group = new THREE.Group();
  const half = size / 2;
  const radius = half * (frameless ? 0.98 : 0.93);
  if (!frameless) {
    const outer = roundedRectShape(size, size, size * 0.07);
    const hole = new THREE.Path();
    hole.absarc(0, 0, radius, 0, Math.PI * 2, true);
    outer.holes.push(hole);
    const frameGeometry = new THREE.ExtrudeGeometry(outer, {
      depth: depth - 0.0016,
      bevelEnabled: true,
      bevelThickness: 0.0008,
      bevelSize: 0.0008,
      bevelSegments: 1,
      curveSegments: 32,
    });
    frameGeometry.translate(0, 0, -(depth - 0.0016) / 2);
    group.add(new THREE.Mesh(frameGeometry, assets.std(frame, 0.62, 0.08)));
    // Rubber anti-vibration corners.
    const pads = [];
    for (const [sx, sy] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]) {
      const pad = new THREE.CylinderGeometry(size * 0.05, size * 0.05, depth + 0.0012, 14);
      pad.rotateX(Math.PI / 2);
      pad.translate(sx * (half - size * 0.07), sy * (half - size * 0.07), 0);
      pads.push(pad);
    }
    group.add(new THREE.Mesh(mergeGeometries(pads), assets.std(0x34363b, 0.95, 0)));
    pads.forEach((pad) => pad.dispose());
    // Motor struts on the back.
    const struts = [];
    for (let i = 0; i < 4; i += 1) {
      const strut = new THREE.BoxGeometry(radius - size * 0.15, size * 0.035, depth * 0.18);
      strut.translate((radius + size * 0.15) / 2, 0, -depth * 0.41);
      strut.rotateZ(Math.PI / 4 + (i * Math.PI) / 2);
      struts.push(strut);
    }
    group.add(new THREE.Mesh(mergeGeometries(struts), assets.std(frame, 0.62, 0.08)));
    struts.forEach((strut) => strut.dispose());
  } else {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.0012, 6, 48),
      assets.std(frame, 0.5, 0.3),
    );
    group.add(rim);
  }

  const rotor = new THREE.Group();
  const hubRadius = size * 0.18;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(hubRadius, hubRadius * 1.04, depth * 0.62, 32),
    assets.std(blade, 0.5, 0.15),
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(hubRadius * 0.82, 32),
    assets.std(0x0d0e10, 0.3, 0.5),
  );
  cap.position.z = depth * 0.311;
  rotor.add(cap);
  const bladeBase = fanBladeGeometry(hubRadius * 0.92, radius - 0.0018, 0.0011);
  const bladeGeometries = [];
  for (let i = 0; i < blades; i += 1) {
    const geometry = bladeBase.clone();
    geometry.rotateX(0.5);
    geometry.rotateZ((i / blades) * Math.PI * 2);
    bladeGeometries.push(geometry);
  }
  rotor.add(
    new THREE.Mesh(
      mergeGeometries(bladeGeometries),
      assets.std(blade, 0.42, 0.05, { side: THREE.DoubleSide }),
    ),
  );
  bladeBase.dispose();
  bladeGeometries.forEach((geometry) => geometry.dispose());
  rotor.userData.spin = 9 + Math.random() * 2;
  group.add(rotor);

  if (ring !== null) {
    for (const face of [1, -1]) {
      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.0008, 0.0016, 8, 64),
        assets.glow(ring, 2.6),
      );
      glow.position.z = (face * depth) / 2;
      group.add(glow);
    }
    const hubGlow = new THREE.Mesh(
      new THREE.RingGeometry(hubRadius * 0.55, hubRadius * 0.82, 32),
      assets.glow(ring, 1.6),
    );
    hubGlow.position.z = depth * 0.313;
    rotor.add(hubGlow);
  }
  return group;
}

// Sleeved wires following one path, spread side by side like a combed cable, with a plug at the start.
function cableBundle(
  points,
  { cols, rows = 1, pitch = 0.0042, radius = 0.00195, spread, material, combs = [], comb, plug },
) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segments = 56;
  const frames = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const side = spread
      .clone()
      .sub(tangent.clone().multiplyScalar(spread.dot(tangent)))
      .normalize();
    const depth = new THREE.Vector3().crossVectors(tangent, side).normalize();
    frames.push({ point, tangent, side, depth });
  }
  const group = new THREE.Group();
  const wires = [];
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const a = (c - (cols - 1) / 2) * pitch;
      const b = (r - (rows - 1) / 2) * pitch;
      const path = frames.map(({ point, side, depth }) =>
        point.clone().addScaledVector(side, a).addScaledVector(depth, b),
      );
      wires.push(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), segments, radius, 6, false),
      );
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(wires), material));
  wires.forEach((wire) => wire.dispose());
  const place = (mesh, frame) => {
    mesh.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(frame.side, frame.depth, frame.tangent),
    );
    mesh.position.copy(frame.point);
    group.add(mesh);
  };
  for (const t of combs) {
    const frame = frames[Math.round(t * segments)];
    place(box(cols * pitch + 0.003, rows * pitch + 0.003, 0.005, comb), frame);
  }
  if (plug) {
    const frame = frames[0];
    const housing = box(cols * pitch + 0.003, rows * pitch + 0.003, 0.014, plug);
    const holder = new THREE.Group();
    holder.add(housing);
    housing.position.z = -0.005;
    place(holder, frame);
  }
  return group;
}

function enableShadows(group) {
  group.traverse((object) => {
    if (!object.isMesh) return;
    const transparent =
      (object.material?.transparent && object.material.opacity < 0.5) ||
      object.material?.transmission > 0;
    object.castShadow = !transparent;
    object.receiveShadow = !transparent;
  });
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

function disposePart(group) {
  group.traverse((object) => {
    object.geometry?.dispose();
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

function hex(color) {
  return `#${new THREE.Color(color).getHexString()}`;
}

function shade(color, factor) {
  return new THREE.Color(color).multiplyScalar(factor).getHex();
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

// Where each part sits in the exploded view: pulled out through the glass side in layers.
function explodeOffset(slot, style) {
  const out = (style?.width ?? 0.24) / 2 + 0.1;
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
      return new THREE.Vector3(0.34, -0.01, out - 0.02);
    default:
      return new THREE.Vector3(0, 0, 0);
  }
}

function easeOutBack(t) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/* ------------------------------------------------------------------ case */

function buildCase(style, assets) {
  const group = new THREE.Group();
  const { depth: D, height: H, width: W } = style;
  const t = 0.006;
  const light = new THREE.Color(style.body).getHSL({}).l > 0.5;
  const body = assets.std(style.body, 0.55, 0.35);
  const interior = assets.std(style.interior, 0.78, 0.12);
  const dark = assets.std(0x0b0c0e, 0.7, 0.2);
  const trim = assets.std(light ? 0xcfd3d8 : 0x0d0e10, 0.45, 0.4);
  const rubber = assets.std(light ? 0x8e9399 : 0x0e0f11, 0.95, 0);
  const perfColor = light ? 0xd0d4d8 : 0x2a2c31;
  const fanOptions = {
    ring: style.rgb ? style.accent : null,
    frame: light ? 0xe2e5e8 : 0x1b1c1f,
    blade: light ? 0xf0f1f3 : 0x24262a,
  };
  const frontInner = D / 2 - 0.012; // inner face of every front panel

  // Motherboard tray with rubber grommets for cable routing.
  group.add(box(D - 2 * t, H - 2 * t, t, interior, 0, 0, -W / 2 + t / 2));
  const grommet = (w, h, x, y) => {
    const g = roundedBox(w, h, 0.0016, Math.min(w, h) / 2, rubber);
    g.position.set(x, y, -W / 2 + t + 0.0008);
    group.add(g);
    group.add(box(w * 0.06, h - Math.min(w, h) * 0.7, 0.0004, dark, x, y, -W / 2 + t + 0.0019));
  };
  for (let i = 0; i < 3; i += 1) grommet(0.018, 0.058, -D / 2 + 0.29, H / 2 - 0.09 - i * 0.07);
  grommet(0.1, 0.016, -D / 2 + 0.1, H / 2 - 0.02);
  const tiePositions = [];
  for (let i = 0; i < 5; i += 1) {
    tiePositions.push(
      new THREE.Vector3(-D / 2 + 0.31, H / 2 - 0.06 - i * 0.05, -W / 2 + t + 0.0008),
    );
  }
  group.add(instanced(new THREE.BoxGeometry(0.006, 0.003, 0.0016), dark, tiePositions));

  // Top and bottom: rounded slabs that frame the whole case.
  const slab = (y) => {
    const mesh = roundedBox(D, W, t, 0.008, body);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0, y, 0);
    group.add(mesh);
  };
  slab(H / 2 - t / 2);
  slab(-H / 2 + t / 2);
  // Recessed hex dust filter on top.
  group.add(
    box(
      D * 0.72,
      0.001,
      W * 0.62,
      assets.perforated(perfColor, 'hex', 36, 10),
      -0.03,
      H / 2 + 0.0005,
      0,
    ),
  );
  group.add(box(D * 0.72 + 0.006, 0.0006, W * 0.62 + 0.006, trim, -0.03, H / 2 + 0.0003, 0));

  // Front I/O on the top: power button with lit ring, USB-C, 2× USB-A, audio.
  const ioX = D / 2 - 0.042;
  const button = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0075, 0.0075, 0.003, 28),
    assets.brushed(light ? 0xe6e8eb : 0x2a2c30, 0.3, 0.8),
  );
  button.position.set(ioX, H / 2 + 0.0015, W / 2 - 0.05);
  group.add(button);
  const buttonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0075, 0.0009, 8, 32),
    assets.glow(style.accent, 2),
  );
  buttonRing.rotation.x = Math.PI / 2;
  buttonRing.position.set(ioX, H / 2 + 0.003, W / 2 - 0.05);
  group.add(buttonRing);
  const port = assets.std(0x050506, 0.8, 0.1);
  group.add(box(0.012, 0.0008, 0.005, port, ioX, H / 2 + 0.0004, W / 2 - 0.074));
  group.add(box(0.012, 0.0008, 0.005, port, ioX, H / 2 + 0.0004, W / 2 - 0.086));
  group.add(box(0.009, 0.0008, 0.0035, port, ioX, H / 2 + 0.0004, W / 2 - 0.097));
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.001, 16), port);
  jack.position.set(ioX, H / 2 + 0.0004, W / 2 - 0.106);
  group.add(jack);

  // Feet with rubber pads.
  for (const [fx, fz] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    const foot = roundedBox(0.07, 0.03, 0.014, 0.008, body);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(fx * (D / 2 - 0.055), -H / 2 - 0.007, fz * (W / 2 - 0.03));
    group.add(foot);
    group.add(
      box(0.06, 0.002, 0.022, rubber, fx * (D / 2 - 0.055), -H / 2 - 0.015, fz * (W / 2 - 0.03)),
    );
  }

  // Rear panel: I/O cut-out, hex vent around the fan, vented slot covers and PSU opening.
  group.add(box(t, H - 2 * t, W, body, -D / 2 + t / 2, 0, 0));
  group.add(box(0.001, 0.17, 0.05, dark, -D / 2 - 0.0006, H / 2 - 0.13, -W / 2 + 0.045));
  group.add(
    box(
      0.001,
      0.125,
      0.125,
      assets.perforated(0x1a1b1e, 'hex', 6, 3),
      -D / 2 - 0.0006,
      H / 2 - 0.105,
      0.012,
    ),
  );
  const slotCover = assets.brushed(light ? 0xd7dade : 0x3a3d42, 0.35, 0.85);
  const slotVent = assets.perforated(light ? 0xd7dade : 0x3a3d42, 'slots', 1, 4);
  for (let i = 0; i < 7; i += 1) {
    const y = H / 2 - 0.235 - i * 0.0205;
    group.add(box(0.0015, 0.0165, 0.1, slotCover, -D / 2 - 0.0012, y, 0));
    group.add(box(0.0004, 0.012, 0.07, slotVent, -D / 2 - 0.0022, y, 0.006));
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 12), slotCover);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(-D / 2 - 0.003, y, -0.056);
    group.add(screw);
  }
  group.add(box(0.001, 0.07, 0.13, dark, -D / 2 - 0.0006, -H / 2 + 0.055, 0));
  const rearFan = buildFan(0.12, assets, fanOptions);
  rearFan.rotation.y = Math.PI / 2;
  rearFan.position.set(-D / 2 + t + 0.0135, H / 2 - 0.105, 0.012);
  group.add(rearFan);

  // Front: every style gets a closed panel – tinted glass, a mesh grille or a solid fascia.
  const frontH = H - 2 * t;
  const logo = (y, z, bg) => {
    const plate = plane(
      0.07,
      0.014,
      labelMaterial('BUILDLAB', { bg, fg: light ? '#2a2d31' : '#dfe3e8', height: 96 }),
      D / 2 + 0.0012,
      y,
      z,
    );
    plate.rotation.y = Math.PI / 2;
    group.add(plate);
  };
  if (style.front === 'glass') {
    // Panoramic glass: one pillar at the rear (tray) side, glass meets the side glass at the corner.
    const pillarW = 0.02;
    group.add(box(0.012, frontH, pillarW, body, D / 2 - 0.006, 0, -W / 2 + pillarW / 2));
    const glassW = W - pillarW - 0.002;
    const frontGlass = box(
      0.004,
      frontH - 0.002,
      glassW,
      assets.glass(),
      D / 2 - 0.002,
      0,
      -W / 2 + pillarW + glassW / 2,
    );
    frontGlass.renderOrder = 3;
    group.add(frontGlass);
    // Printed dark border on the inside of the glass.
    const border = assets.std(0x08090b, 0.4, 0.2);
    group.add(
      box(
        0.0015,
        0.012,
        glassW,
        border,
        D / 2 - 0.0048,
        frontH / 2 - 0.006,
        -W / 2 + pillarW + glassW / 2,
      ),
    );
    group.add(
      box(
        0.0015,
        0.012,
        glassW,
        border,
        D / 2 - 0.0048,
        -frontH / 2 + 0.006,
        -W / 2 + pillarW + glassW / 2,
      ),
    );
    // Corner post where the two glass panels meet.
    group.add(box(0.004, frontH, 0.004, trim, D / 2 - 0.004, 0, W / 2 - 0.004));
    // Brushed trim around the front glass so the panel reads as a solid pane.
    const glassTrim = assets.brushed(light ? 0xdfe2e6 : 0x2a2c31, 0.3, 0.85);
    const glassZ = -W / 2 + pillarW + glassW / 2;
    group.add(box(0.006, 0.006, glassW, glassTrim, D / 2 - 0.002, frontH / 2 - 0.003, glassZ));
    group.add(box(0.006, 0.006, glassW, glassTrim, D / 2 - 0.002, -frontH / 2 + 0.003, glassZ));
    // Soft reflection streaks on the glass.
    const streak = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    });
    streak.userData.owned = true;
    for (const [dz, w] of [
      [-0.25, 0.05],
      [0.05, 0.018],
      [0.2, 0.03],
    ]) {
      const band = plane(w, frontH * 0.96, streak, D / 2 + 0.0004, 0, glassZ + dz * glassW);
      band.rotation.set(0, Math.PI / 2, 0.12);
      band.renderOrder = 4;
      group.add(band);
    }
  } else if (style.front === 'solid') {
    const panel = roundedBox(W, frontH, 0.01, 0.006, body);
    panel.rotation.y = Math.PI / 2;
    panel.position.set(D / 2 - 0.005, 0, 0);
    group.add(panel);
    // Side intake slots along both vertical edges.
    for (const side of [-1, 1]) {
      group.add(box(0.012, frontH - 0.02, 0.014, dark, D / 2 - 0.006, 0, side * (W / 2 - 0.007)));
      group.add(
        box(
          0.001,
          frontH - 0.03,
          0.012,
          assets.perforated(perfColor, 'hex', 2, 44),
          D / 2 - 0.0003,
          0,
          side * (W / 2 - 0.007),
        ),
      );
    }
    if (style.rgb) {
      group.add(
        box(0.002, frontH * 0.7, 0.004, assets.glow(style.accent, 2.4), D / 2 + 0.0012, 0.02, 0),
      );
      group.add(box(0.0015, frontH * 0.7 + 0.006, 0.008, trim, D / 2 + 0.0003, 0.02, 0));
    }
    logo(-frontH / 2 + 0.03, 0, hex(style.body));
  } else {
    // Mesh front: bezel with a recessed fine-mesh insert and a filter frame behind it.
    const bezel = roundedRectShape(W, frontH, 0.008);
    const opening = new THREE.Path();
    const ow = W - 0.03;
    const oh = frontH - 0.05;
    opening.moveTo(-ow / 2, -oh / 2 + 0.012);
    opening.lineTo(ow / 2, -oh / 2 + 0.012);
    opening.lineTo(ow / 2, oh / 2 + 0.012);
    opening.lineTo(-ow / 2, oh / 2 + 0.012);
    opening.closePath();
    bezel.holes.push(opening);
    const bezelMesh = extrudeShape(bezel, 0.01, [NEG(Z), Y, X], body, 0.001);
    bezelMesh.position.set(D / 2 - 0.01, 0, 0);
    group.add(bezelMesh);
    group.add(
      box(
        0.0015,
        oh,
        ow,
        assets.perforated(light ? 0xd8dce0 : 0x6b7079, 'hex', 22, 38, 0.6),
        D / 2 - 0.006,
        0.012,
        0,
      ),
    );
    group.add(box(0.002, oh, ow, assets.std(0x0a0b0d, 0.9, 0.05), D / 2 - 0.009, 0.012, 0));
    logo(-frontH / 2 + 0.012, 0, hex(style.body));
  }

  if (style.front === 'glass') {
    // Glass front: intake fans sit on the back (tray) wall in front of the motherboard,
    // over a vented section of the wall. Slim fans keep clear of a long graphics card.
    const fanSize = 0.118;
    const top = H / 2 - t - 0.002;
    const bottom = -H / 2 + (style.shroudHeight ?? 0.105) + 0.004;
    const count = Math.min(style.frontFans, Math.floor((top - bottom) / fanSize));
    const fanX = frontInner - 0.012 - fanSize / 2;
    const span = count * fanSize;
    const fanTop = bottom + (top - bottom + span) / 2;
    group.add(
      box(
        fanSize + 0.004,
        span + 0.004,
        0.001,
        assets.perforated(0x0d0e10, 'hex', 8, 8 * count),
        fanX,
        fanTop - span / 2,
        -W / 2 + t + 0.0006,
      ),
    );
    for (let i = 0; i < count; i += 1) {
      const fan = buildFan(fanSize, assets, { ...fanOptions, depth: 0.015 });
      fan.position.set(fanX, fanTop - fanSize / 2 - i * fanSize, -W / 2 + t + 0.0085);
      group.add(fan);
    }
  } else {
    for (let i = 0; i < style.frontFans; i += 1) {
      const fan = buildFan(0.12, assets, fanOptions);
      fan.rotation.y = -Math.PI / 2;
      fan.position.set(frontInner - 0.0145, H / 2 - 0.085 - i * 0.126, 0.008);
      group.add(fan);
    }
  }

  // PSU shroud: closed at the front, open over the PSU, with a cable slot and a vented top.
  const shroudFrontEnd = frontInner - 0.03;
  const shroudStart = -D / 2 + 0.2;
  const shroudY = -H / 2 + 0.105;
  group.add(
    box(
      shroudFrontEnd + D / 2 - t,
      0.004,
      W - 2 * t,
      interior,
      (shroudFrontEnd - D / 2 + t) / 2,
      shroudY,
      -0.002,
    ),
  );
  const slotZ = Math.min(-W / 2 + 0.165, W / 2 - 0.045);
  const slot = roundedBox(0.2, 0.014, 0.0016, 0.007, rubber);
  slot.rotation.x = Math.PI / 2;
  slot.position.set(0.02, shroudY + 0.0028, slotZ);
  group.add(slot);
  group.add(
    box(
      0.09,
      0.001,
      W * 0.55,
      assets.perforated(perfColor, 'hex', 9, 6),
      shroudFrontEnd - 0.06,
      shroudY + 0.0026,
      -0.02,
    ),
  );
  group.add(
    box(
      shroudFrontEnd - shroudStart,
      0.1,
      0.004,
      body,
      (shroudFrontEnd + shroudStart) / 2,
      -H / 2 + 0.053,
      W / 2 - 0.03,
    ),
  );
  group.add(
    plane(
      0.11,
      0.022,
      labelMaterial('BUILDLAB', { bg: hex(style.body), fg: light ? '#2a2d31' : '#d9dee4' }),
      (shroudFrontEnd + shroudStart) / 2 - 0.03,
      -H / 2 + 0.055,
      W / 2 - 0.0275,
    ),
  );
  group.add(
    box(
      0.07,
      0.06,
      0.001,
      assets.perforated(perfColor, 'hex', 6, 5),
      shroudFrontEnd - 0.055,
      -H / 2 + 0.055,
      W / 2 - 0.0275,
    ),
  );

  if (style.rgb) {
    group.add(
      box(
        0.004,
        H - 0.05,
        0.004,
        assets.glow(style.accent, 2.6),
        frontInner - 0.034,
        0,
        W / 2 - 0.016,
      ),
    );
    const lightSource = new THREE.PointLight(style.accent, 0.08, 0.5, 2);
    lightSource.position.set(0.12, 0, W / 2 - 0.04);
    group.add(lightSource);
  }

  // Tempered-glass side panel. The dark printed border sits just behind the glass, never in its plane.
  const sideL = D - 2 * t;
  const sideH = H - 2 * t;
  const glass = box(sideL, sideH, 0.004, assets.glass(), 0, 0, W / 2 - 0.002);
  glass.renderOrder = 3;
  group.add(glass);
  const borderZ = W / 2 - 0.0052;
  const border = assets.std(0x08090b, 0.4, 0.2);
  group.add(box(sideL, 0.01, 0.002, border, 0, sideH / 2 - 0.005, borderZ));
  group.add(box(sideL, 0.01, 0.002, border, 0, -sideH / 2 + 0.005, borderZ));
  group.add(box(0.01, sideH - 0.02, 0.002, border, -sideL / 2 + 0.005, 0, borderZ));
  if (style.front !== 'glass')
    group.add(box(0.01, sideH - 0.02, 0.002, border, sideL / 2 - 0.005, 0, borderZ));
  // Rear frame post the glass hinges against.
  group.add(box(t, H - 2 * t, 0.012, body, -D / 2 + t / 2, 0, W / 2 - 0.006));
  const thumb = assets.brushed(0xcfd3d8, 0.25, 0.95);
  for (const sy of [-1, 1]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 20), thumb);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(-D / 2 - 0.0015, sy * (H / 2 - 0.03), W / 2 - 0.015);
    group.add(screw);
  }
  return group;
}

/* ------------------------------------------------------------------ PSU */

function buildPsu(psu, layout, assets) {
  const group = new THREE.Group();
  const capacity = Number(psu.capacity) || 750;
  const len = capacity >= 1000 ? 0.18 : 0.15;
  const h = 0.086;
  const w = 0.15;
  const x = -layout.D / 2 + 0.008 + len / 2;
  const y = -layout.H / 2 + 0.012 + h / 2;
  const shell = roundedBox(len, h, w, 0.004, assets.std(0x141518, 0.62, 0.45));
  shell.position.set(x, y, 0);
  group.add(shell);

  const brand = psu.brand || '';
  const model = (psu.name || '').replace(brand, '').trim();
  const rating = (psu.specs || '').match(/80\+\s*(\w+)/)?.[1] || 'Gold';
  const badge =
    { Titanium: '#c9ccd2', Platinum: '#b8c3cf', Gold: '#d7b24a', Bronze: '#b0743d' }[rating] ||
    '#d7b24a';
  const side = plane(
    len * 0.9,
    h * 0.78,
    canvasMaterial(512, Math.round((512 * h * 0.78) / (len * 0.9)), (ctx, cw, ch) => {
      ctx.fillStyle = '#16171b';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#1f2126';
      ctx.fillRect(0, ch * 0.72, cw, ch * 0.28);
      ctx.fillStyle = '#f2f4f7';
      ctx.font = '800 56px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand.toUpperCase(), cw * 0.06, ch * 0.3, cw * 0.6);
      ctx.fillStyle = '#9aa3ad';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(model, cw * 0.06, ch * 0.52, cw * 0.6);
      ctx.fillStyle = '#e8ebef';
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(`${capacity} W`, cw * 0.06, ch * 0.86);
      ctx.beginPath();
      ctx.arc(cw * 0.83, ch * 0.38, ch * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = badge;
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.textAlign = 'center';
      ctx.font = '800 28px "Segoe UI", sans-serif';
      ctx.fillText('80+', cw * 0.83, ch * 0.33);
      ctx.font = '700 16px "Segoe UI", sans-serif';
      ctx.fillText(rating.toUpperCase(), cw * 0.83, ch * 0.47);
    }),
    x,
    y,
    w / 2 + 0.0022,
  );
  group.add(side);

  // Modular panel with labelled sockets on the front face.
  const panel = plane(
    w * 0.9,
    h * 0.86,
    canvasMaterial(256, 148, (ctx, cw, ch) => {
      ctx.fillStyle = '#0d0e10';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#c9ced4';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ['CPU/PCIe', 'CPU/PCIe', 'PCIe 5.0', 'ATX 24P', 'SATA/PERIF', 'SATA/PERIF'].forEach(
        (text, i) => ctx.fillText(text, 10 + (i % 3) * 82, 12 + Math.floor(i / 3) * 72),
      );
    }),
    x + len / 2 + 0.0022,
    y,
    0,
  );
  panel.rotation.y = Math.PI / 2;
  group.add(panel);
  const socket = assets.std(0x050506, 0.8, 0.1);
  const socketPositions = [];
  for (let i = 0; i < 6; i += 1) {
    socketPositions.push(
      new THREE.Vector3(
        x + len / 2 + 0.0022,
        y + 0.012 - Math.floor(i / 3) * 0.04,
        0.045 - (i % 3) * 0.045,
      ),
    );
  }
  group.add(instanced(new THREE.BoxGeometry(0.003, 0.012, 0.022), socket, socketPositions));

  // Honeycomb fan grille underneath and a vented rear with switch and AC inlet.
  const fan = buildFan(0.12, assets, { frame: 0x111214, blade: 0x1b1c1f });
  fan.rotation.x = Math.PI / 2;
  fan.scale.set(1, 1, 0.1);
  fan.position.set(x, y - h / 2 - 0.0016, 0);
  group.add(fan);
  const grille = box(
    0.13,
    0.0008,
    0.13,
    assets.perforated(0x1d1f23, 'hex', 9, 5, 0.6),
    x,
    y - h / 2 - 0.0034,
    0,
  );
  group.add(grille);
  group.add(
    box(
      0.0008,
      h * 0.7,
      w * 0.55,
      assets.perforated(0x1d1f23, 'hex', 6, 3, 0.6),
      x - len / 2 - 0.0006,
      y + 0.005,
      -0.025,
    ),
  );
  group.add(box(0.003, 0.02, 0.028, socket, x - len / 2 - 0.0015, y - 0.01, 0.045));
  group.add(
    box(0.004, 0.012, 0.008, assets.std(0x1d1f23, 0.6, 0.2), x - len / 2 - 0.002, y + 0.018, 0.045),
  );
  return group;
}

/* ------------------------------------------------------------------ motherboard */

function buildMotherboard(board, layout, assets) {
  const group = new THREE.Group();
  const s = BOARD_STYLES[board.brand] || { pcb: 0x1a1c1f, heatsink: 0x34383e, accent: 0x54d9f4 };
  const { at, boardW, boardH } = layout;
  const heatsink = assets.brushed(s.heatsink, 0.36, 0.8, 2, 1);
  const plastic = assets.std(0x111214, 0.6, 0.1);
  const plasticGray = assets.std(0x4a4e54, 0.55, 0.1);
  const white = assets.std(0xe8e9eb, 0.55, 0.05);
  const steel = assets.brushed(0xc7cbd1, 0.26, 0.95);
  const gold = assets.std(0xc9a54b, 0.32, 0.9);
  const add = (mesh, u, v, z) => {
    mesh.position.copy(at(u, v, z));
    group.add(mesh);
    return mesh;
  };

  // PCB with traces, vias, silkscreen and mounting screws.
  add(box(boardW, boardH, 0.0016, assets.std(s.pcb, 0.7, 0.1)), boardW / 2, boardH / 2, -0.0008);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(boardW, boardH),
      assets.pcb(s.pcb, layout.boardForm, boardH),
    ),
    boardW / 2,
    boardH / 2,
    0.0001,
  );
  const screwGeometry = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0018, 16);
  screwGeometry.rotateX(Math.PI / 2);
  group.add(
    instanced(
      screwGeometry,
      assets.std(0xb9bdc3, 0.3, 0.9),
      boardHoles(boardH).map(([u, v]) => at(u, v, 0.0009)),
    ),
  );

  // Rear I/O shroud: angled cover with a light line and the series logo.
  const shroud = extrudeShape(
    polygonShape([
      [0, 0],
      [0.034, 0],
      [0.034, 0.026],
      [0.025, 0.038],
      [0, 0.038],
    ]),
    0.156,
    [X, Z, NEG(Y)],
    heatsink,
    0.0006,
  );
  add(shroud, 0, 0.001, 0);
  add(box(0.0015, 0.14, 0.0015, assets.glow(s.accent, 1.6)), 0.031, 0.08, 0.0335);
  const seriesName =
    board.brand === 'ASUS'
      ? 'TUF GAMING'
      : board.brand === 'MSI'
        ? 'MAG TOMAHAWK'
        : (board.brand || 'BOARD').toUpperCase();
  const ioLabel = add(
    plane(
      0.13,
      0.018,
      labelMaterial(seriesName, { bg: hex(s.heatsink), fg: hex(s.accent), height: 96 }),
    ),
    0.0125,
    0.08,
    0.0386,
  );
  ioLabel.rotation.z = Math.PI / 2;

  // VRM: chokes and capacitors under finned heatsinks.
  const chokes = [];
  for (let u = 0.062; u <= 0.146; u += 0.0105) chokes.push(at(u, 0.05, 0.003));
  for (let v = 0.062; v <= 0.142; v += 0.0105) chokes.push(at(0.064, v, 0.003));
  group.add(
    instanced(
      new THREE.BoxGeometry(0.0078, 0.0078, 0.006),
      assets.std(0x2d2f33, 0.5, 0.35),
      chokes,
    ),
  );
  const caps = [];
  for (let u = 0.066; u <= 0.142; u += 0.0125) caps.push(at(u, 0.0585, 0.0032));
  for (let v = 0.068; v <= 0.138; v += 0.0125) caps.push(at(0.0725, v, 0.0032));
  const capGeometry = new THREE.CylinderGeometry(0.0024, 0.0024, 0.0064, 12);
  capGeometry.rotateX(Math.PI / 2);
  group.add(instanced(capGeometry, assets.std(0x2a2c30, 0.35, 0.6), caps));
  add(box(0.104, 0.026, 0.008, heatsink), 0.098, 0.03, 0.004);
  const topFins = [];
  for (let i = 0; i < 15; i += 1) topFins.push(at(0.05 + i * 0.0068, 0.03, 0.0145));
  group.add(instanced(new THREE.BoxGeometry(0.0026, 0.026, 0.013), heatsink, topFins));
  add(box(0.022, 0.104, 0.008, heatsink), 0.046, 0.1, 0.004);
  const sideFins = [];
  for (let i = 0; i < 15; i += 1) sideFins.push(at(0.046, 0.052 + i * 0.0068, 0.0145));
  group.add(instanced(new THREE.BoxGeometry(0.022, 0.0026, 0.013), heatsink, sideFins));
  add(box(0.08, 0.002, 0.0008, assets.glow(s.accent, 0.8)), 0.098, 0.0425, 0.0212);

  // CPU socket with load plate, lever and cooler standoffs.
  const socket = layout.socket;
  const frame = roundedBox(0.056, 0.058, 0.0028, 0.003, steel);
  frame.position.copy(socket).add(new THREE.Vector3(0, 0, 0.0014));
  group.add(frame);
  const bed = box(0.042, 0.042, 0.004, assets.std(0x2c2e2a, 0.6, 0.2));
  bed.position.copy(socket).add(new THREE.Vector3(0, 0, 0.0026));
  group.add(bed);
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 0.062, 8), steel);
  lever.position.copy(socket).add(new THREE.Vector3(0.032, 0, 0.0032));
  group.add(lever);
  const hook = box(0.008, 0.0024, 0.0024, steel);
  hook.position.copy(socket).add(new THREE.Vector3(0.028, -0.031, 0.0032));
  group.add(hook);
  const standoffs = [];
  for (const [sx, sy] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    standoffs.push(socket.clone().add(new THREE.Vector3(sx * 0.036, sy * 0.039, 0.003)));
  }
  const standoffGeometry = new THREE.CylinderGeometry(0.0025, 0.0025, 0.006, 12);
  standoffGeometry.rotateX(Math.PI / 2);
  group.add(instanced(standoffGeometry, plastic, standoffs));

  // DIMM slots with latches.
  layout.ramU.forEach((u, i) => {
    add(
      box(0.0058, 0.133, 0.0075, i % 2 ? plasticGray : plastic),
      u,
      layout.ramV + 0.0665,
      0.00375,
    );
    add(box(0.0064, 0.006, 0.011, white), u, layout.ramV - 0.0015, 0.0055);
    add(box(0.0064, 0.005, 0.009, white), u, layout.ramV + 0.135, 0.0045);
  });

  // PCIe: reinforced x16, a short x1 and (ATX) a second x16.
  add(box(0.089, 0.0068, 0.0115, steel), 0.09, layout.pcieV, 0.00575);
  add(box(0.085, 0.0014, 0.0006, plastic), 0.09, layout.pcieV, 0.0118);
  add(box(0.007, 0.0078, 0.0125, plasticGray), 0.1385, layout.pcieV, 0.00625);
  add(box(0.025, 0.0062, 0.0105, plastic), 0.06, layout.pcieV + 0.04, 0.00525);
  if (layout.boardForm === 'ATX') {
    add(box(0.089, 0.0062, 0.0105, plastic), 0.09, layout.pcieV + 0.081, 0.00525);
    add(box(0.088, 0.024, 0.007, heatsink), 0.096, layout.pcieV + 0.06, 0.0035);
    add(
      plane(
        0.05,
        0.01,
        labelMaterial('M.2 SHIELD', { bg: hex(s.heatsink), fg: hex(s.accent), height: 64 }),
      ),
      0.096,
      layout.pcieV + 0.06,
      0.0071,
    );
  }

  // Bare top M.2 slot (the drive goes here): connector and standoff.
  add(box(0.004, 0.023, 0.0045, plastic), 0.052, layout.m2V, 0.00225);
  const standoff = add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 12), gold),
    0.137,
    layout.m2V,
    0.002,
  );
  standoff.rotation.x = Math.PI / 2;

  // Chipset heatsink with logo and light accent.
  add(roundedBox(0.054, 0.05, 0.009, 0.004, heatsink), 0.19, boardH - 0.075, 0.0045);
  add(
    plane(
      0.044,
      0.012,
      labelMaterial(board.socket || seriesName, {
        bg: hex(s.heatsink),
        fg: hex(s.accent),
        height: 96,
      }),
    ),
    0.19,
    boardH - 0.07,
    0.0108,
  );
  add(box(0.002, 0.044, 0.0016, assets.glow(s.accent, 1.2)), 0.216, boardH - 0.075, 0.0092);

  // Audio section, CMOS battery, connectors and headers.
  const audioCaps = [];
  for (let i = 0; i < 5; i += 1)
    audioCaps.push(at(0.012 + (i % 3) * 0.011, boardH - 0.04 + Math.floor(i / 3) * 0.013, 0.004));
  const audioCapGeometry = new THREE.CylinderGeometry(0.0032, 0.0032, 0.008, 16);
  audioCapGeometry.rotateX(Math.PI / 2);
  group.add(instanced(audioCapGeometry, gold, audioCaps));
  add(box(0.016, 0.016, 0.0022, heatsink), 0.05, boardH - 0.03, 0.0011);
  const battery = add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.0032, 28), steel),
    0.13,
    layout.pcieV + 0.05,
    0.0016,
  );
  battery.rotation.x = Math.PI / 2;
  add(box(0.0085, 0.052, 0.012, plastic), boardW - 0.008, 0.115, 0.006);
  add(box(0.002, 0.008, 0.004, plastic), boardW - 0.0025, 0.115, 0.012);
  add(box(0.007, 0.021, 0.009, plastic), boardW - 0.007, 0.168, 0.0045);
  const sata = [];
  for (let i = 0; i < 4; i += 1) sata.push(at(boardW - 0.007, boardH - 0.095 + i * 0.0135, 0.0045));
  group.add(instanced(new THREE.BoxGeometry(0.007, 0.0105, 0.009), plastic, sata));
  add(box(0.03, 0.008, 0.012, plastic), 0.045, 0.008, 0.006);
  add(box(0.014, 0.0045, 0.006, white), 0.155, 0.006, 0.003);
  add(box(0.014, 0.0045, 0.006, white), 0.214, 0.006, 0.003);
  const headers = [];
  for (let i = 0; i < 5; i += 1) headers.push(at(0.1 + i * 0.026, boardH - 0.006, 0.0035));
  group.add(instanced(new THREE.BoxGeometry(0.016, 0.006, 0.007), plastic, headers));
  add(box(0.004, 0.06, 0.003, assets.glow(s.accent, 0.9)), boardW - 0.01, boardH - 0.06, 0.0015);
  return group;
}

function buildBoardGhost(layout, style) {
  const group = new THREE.Group();
  const outline = new THREE.BoxGeometry(layout.boardW, 0.305, 0.002);
  const geometry = new THREE.EdgesGeometry(outline);
  outline.dispose();
  const material = new THREE.LineDashedMaterial({
    color: style.accent,
    dashSize: 0.008,
    gapSize: 0.006,
    transparent: true,
    opacity: 0.55,
  });
  material.userData.owned = true;
  const lines = new THREE.LineSegments(geometry, material);
  lines.computeLineDistances();
  lines.position.copy(layout.at(layout.boardW / 2, 0.305 / 2, 0));
  group.add(lines);
  return group;
}

/* ------------------------------------------------------------------ CPU */

function notchedSquare(width, height, notches) {
  // notches: [[side, offset, size, depth]] with side 0 bottom, 1 right, 2 top, 3 left.
  const points = [];
  const corners = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ];
  for (let side = 0; side < 4; side += 1) {
    const [ax, ay] = corners[side];
    const [bx, by] = corners[(side + 1) % 4];
    points.push([ax, ay]);
    const dir = [Math.sign(bx - ax), Math.sign(by - ay)];
    const inward = [-dir[1], dir[0]];
    const length = Math.abs(bx - ax) + Math.abs(by - ay);
    notches
      .filter((n) => n[0] === side)
      .sort((a, b) => a[1] - b[1])
      .forEach(([, offset, size, depth]) => {
        const start = length / 2 + offset - size / 2;
        const end = start + size;
        const p = (d, inset) => [
          ax + dir[0] * d + inward[0] * inset,
          ay + dir[1] * d + inward[1] * inset,
        ];
        points.push(p(start, 0), p(start, depth), p(end, depth), p(end, 0));
      });
  }
  return polygonShape(points);
}

function buildCpu(cpu, layout, assets) {
  const group = new THREE.Group();
  const intel = cpu.brand === 'Intel';
  const at = (x, y, z) => layout.socket.clone().add(new THREE.Vector3(x, y, z));
  const substrate = box(
    intel ? 0.0375 : 0.04,
    intel ? 0.045 : 0.04,
    0.0014,
    assets.std(0x1d4a2a, 0.6, 0.1),
  );
  substrate.position.copy(at(0, 0, 0.0052));
  group.add(substrate);
  const ihsMaterial = assets.brushed(0xc9cdd3, 0.22, 0.95, 1, 1);
  const shape = intel
    ? notchedSquare(0.03, 0.038, [
        [1, 0, 0.012, 0.002],
        [3, 0, 0.012, 0.002],
      ])
    : notchedSquare(
        0.034,
        0.034,
        [0, 1, 2, 3].flatMap((side) => [
          [side, -0.0085, 0.0045, 0.003],
          [side, 0.0085, 0.0045, 0.003],
        ]),
      );
  const ihs = extrudeShape(shape, 0.0026, [X, Y, Z], ihsMaterial, 0.0004);
  ihs.position.copy(at(0, 0, 0.0059));
  group.add(ihs);
  if (!intel) {
    const smd = [];
    for (let side = 0; side < 4; side += 1) {
      for (const offset of [-0.0085, 0.0085]) {
        const angle = (side * Math.PI) / 2;
        const along = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
        const out = new THREE.Vector2(along.y, -along.x);
        smd.push(at(along.x * offset + out.x * 0.0155, along.y * offset + out.y * 0.0155, 0.0062));
      }
    }
    group.add(
      instanced(new THREE.BoxGeometry(0.0018, 0.0018, 0.0008), assets.std(0xb8964a, 0.3, 0.9), smd),
    );
  }
  const model = (cpu.name || '').replace(/^(AMD|Intel)\s+/i, '').replace(/^(Ryzen|Core)\s+/i, '');
  const label = plane(
    0.026,
    0.013,
    canvasMaterial(
      256,
      128,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#3a3f46';
        ctx.textAlign = 'center';
        ctx.font = intel ? '700 44px "Segoe UI", sans-serif' : '800 40px "Segoe UI", sans-serif';
        ctx.fillText(intel ? 'intel. CORE' : 'AMD RYZEN', w / 2, h * 0.42, w * 0.92);
        ctx.font = '600 26px "JetBrains Mono", monospace';
        ctx.fillText(model, w / 2, h * 0.78, w * 0.92);
      },
      { transparent: true, metalness: 0.6, roughness: 0.4 },
    ),
  );
  label.position.copy(at(0, 0, 0.0092));
  group.add(label);
  return group;
}

/* ------------------------------------------------------------------ cooler */

function buildCooler(cooler, layout, style, assets) {
  const isLiquid = /liquid|aio|radiator/i.test(`${cooler.specs} ${cooler.name}`);
  return isLiquid
    ? buildAio(cooler, layout, style, assets)
    : buildAirCooler(cooler, layout, assets);
}

function buildAirCooler(cooler, layout, assets) {
  const group = new THREE.Group();
  const s = COOLER_STYLES[cooler.id] || {
    fins: 0xc4c8cd,
    cap: 0x1b1c1f,
    fan: 0x1b1c1f,
    blade: 0x26282c,
  };
  const height = Math.min((Number(cooler.height) || 155) / 1000, layout.W - 0.045);
  const base = layout.socket.clone().add(new THREE.Vector3(0, 0, 0.0088));
  const local = (x, y, z) => base.clone().add(new THREE.Vector3(x, y, z));
  const finMaterial = assets.std(s.fins, 0.3, 0.9);
  const copper = assets.std(0xc4733a, 0.24, 1);
  const nickel = assets.std(0xd9dbe0, 0.16, 1);

  // Base: copper contact, nickel block and mounting bar.
  const contact = box(0.036, 0.038, 0.002, copper);
  contact.position.copy(local(0, 0, 0.001));
  group.add(contact);
  const block = roundedBox(0.042, 0.046, 0.009, 0.003, nickel);
  block.position.copy(local(0, 0, 0.0065));
  group.add(block);
  const bar = roundedBox(0.012, 0.092, 0.003, 0.003, assets.brushed(0x9da2a8, 0.3, 0.9));
  bar.position.copy(local(0, 0, 0.0125));
  group.add(bar);
  for (const sy of [-1, 1]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 12), nickel);
    screw.rotation.x = Math.PI / 2;
    screw.position.copy(local(0, sy * 0.041, 0.016));
    group.add(screw);
  }

  // Two fin towers with a serrated intake edge.
  const towerThickness = 0.046;
  const towerWidth = 0.124;
  const gap = 0.03;
  const finStart = 0.042;
  const pitch = 0.0021;
  const finCount = Math.round((height - finStart - 0.006) / pitch);
  const outline = [
    [-towerThickness / 2, -towerWidth / 2],
    [towerThickness / 2, -towerWidth / 2],
  ];
  const teeth = 12;
  for (let k = 0; k <= teeth; k += 1) {
    outline.push([
      towerThickness / 2 - (k % 2 ? 0.003 : 0),
      -towerWidth / 2 + (k * towerWidth) / teeth,
    ]);
  }
  outline.push([-towerThickness / 2, towerWidth / 2]);
  for (let k = teeth; k >= 0; k -= 1) {
    outline.push([
      -towerThickness / 2 + (k % 2 ? 0.003 : 0),
      -towerWidth / 2 + (k * towerWidth) / teeth,
    ]);
  }
  const finGeometry = new THREE.ExtrudeGeometry(polygonShape(outline), {
    depth: 0.0005,
    bevelEnabled: false,
  });
  const towers = [-(gap / 2 + towerThickness / 2), gap / 2 + towerThickness / 2];
  for (const dx of towers) {
    const positions = [];
    for (let i = 0; i < finCount; i += 1) positions.push(local(dx, 0, finStart + i * pitch));
    group.add(instanced(finGeometry, finMaterial, positions));
    const cap = roundedBox(
      towerThickness + 0.002,
      towerWidth + 0.002,
      0.005,
      0.004,
      assets.brushed(s.cap, 0.4, 0.6, 1, 1),
    );
    cap.position.copy(local(dx, 0, height - 0.0025));
    group.add(cap);
  }

  // U-shaped heat pipes: up through one tower, across the base and up through the other.
  const pipeEnds = [];
  [-0.036, -0.012, 0.012, 0.036].forEach((oy, i) => {
    const ox = i % 2 ? 0.009 : -0.009;
    const ax = towers[0] + ox;
    const bx = towers[1] - ox;
    const curve = new THREE.CatmullRomCurve3(
      [
        local(ax, oy, height - 0.004),
        local(ax, oy, finStart),
        local(ax * 0.55, oy * 0.6, 0.02),
        local(-0.012, oy * 0.35, 0.009),
        local(0.012, oy * 0.35, 0.009),
        local(bx * 0.55, oy * 0.6, 0.02),
        local(bx, oy, finStart),
        local(bx, oy, height - 0.004),
      ],
      false,
      'centripetal',
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.003, 10), copper));
    pipeEnds.push(local(ax, oy, height + 0.0015), local(bx, oy, height + 0.0015));
  });
  const endGeometry = new THREE.CylinderGeometry(0.0034, 0.0034, 0.004, 16);
  endGeometry.rotateX(Math.PI / 2);
  group.add(instanced(endGeometry, nickel, pipeEnds));

  // Fans: one between the towers, one on the intake side.
  for (const fx of [0, gap / 2 + towerThickness + 0.0135]) {
    const fan = buildFan(0.12, assets, { frame: s.fan, blade: s.blade, depth: 0.025 });
    fan.rotation.y = Math.PI / 2;
    fan.position.copy(local(fx, 0, finStart + (height - finStart) / 2));
    group.add(fan);
  }
  const brandLabel = plane(
    towerThickness * 0.9,
    0.022,
    labelMaterial((cooler.brand || '').toUpperCase(), {
      bg: hex(s.cap),
      fg: '#e7eaee',
      width: 256,
      height: 96,
    }),
  );
  brandLabel.position.copy(local(towers[1], 0, height + 0.0016));
  group.add(brandLabel);
  return group;
}

function buildAio(cooler, layout, style, assets) {
  const group = new THREE.Group();
  const is360 = /360/.test(cooler.name);
  const base = layout.socket.clone().add(new THREE.Vector3(0, 0, 0.0095));
  const black = assets.std(0x141518, 0.5, 0.35);
  const brushedDark = assets.brushed(0x2b2e33, 0.32, 0.85, 4, 1);

  // Pump block: turned body, knurled ring, lit display and elbow fittings.
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.033, 0),
    new THREE.Vector2(0.0345, 0.004),
    new THREE.Vector2(0.034, 0.028),
    new THREE.Vector2(0.031, 0.034),
    new THREE.Vector2(0, 0.034),
  ];
  const pump = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), black);
  pump.rotation.x = Math.PI / 2;
  pump.position.copy(base);
  group.add(pump);
  const knurl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0347, 0.0347, 0.007, 48, 1, true),
    brushedDark,
  );
  knurl.rotation.x = Math.PI / 2;
  knurl.position.copy(base).add(new THREE.Vector3(0, 0, 0.022));
  group.add(knurl);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.0285, 0.0018, 10, 64),
    assets.glow(style.accent, 2.4),
  );
  ring.position.copy(base).add(new THREE.Vector3(0, 0, 0.0342));
  group.add(ring);
  const accent = `#${new THREE.Color(style.accent).getHexString()}`;
  const display = new THREE.Mesh(
    new THREE.CircleGeometry(0.026, 48),
    canvasMaterial(
      256,
      256,
      (ctx, w, h) => {
        const gradient = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
        gradient.addColorStop(0, '#1a1c22');
        gradient.addColorStop(0.75, '#0b0c0f');
        gradient.addColorStop(1, accent);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.36, Math.PI * 0.75, Math.PI * 2.05);
        ctx.stroke();
        ctx.fillStyle = '#eef2f6';
        ctx.textAlign = 'center';
        ctx.font = '800 40px "Segoe UI", sans-serif';
        ctx.fillText((cooler.brand || 'AIO').toUpperCase(), w / 2, h * 0.5, w * 0.7);
        ctx.font = '600 30px "JetBrains Mono", monospace';
        ctx.fillStyle = accent;
        ctx.fillText('34°C', w / 2, h * 0.68);
      },
      { emissive: true },
    ),
  );
  display.position.copy(base).add(new THREE.Vector3(0, 0, 0.0343));
  group.add(display);
  const fittingGeometry = new THREE.CylinderGeometry(0.0062, 0.0062, 0.012, 20);
  fittingGeometry.rotateZ(Math.PI / 2);
  for (const dy of [-0.012, 0.012]) {
    const fitting = new THREE.Mesh(fittingGeometry.clone(), black);
    fitting.position.copy(base).add(new THREE.Vector3(-0.037, dy, 0.022));
    group.add(fitting);
  }
  fittingGeometry.dispose();

  // Top-mounted radiator: finned core, end tanks and fans pulling air into the case.
  const desired = is360 ? 0.397 : 0.277;
  const radLength = Math.min(desired, layout.D - 0.07);
  const radThickness = 0.027;
  const radWidth = 0.12;
  const radX = -layout.D / 2 + 0.034 + radLength / 2;
  const radY = layout.H / 2 - 0.009 - radThickness / 2;
  const radZ = layout.W / 2 - 0.02 - radWidth / 2;
  const tank = 0.022;
  group.add(
    box(
      radLength - 2 * tank,
      radThickness - 0.004,
      radWidth,
      assets.fins(140, 1),
      radX,
      radY,
      radZ,
    ),
  );
  for (const side of [-1, 1]) {
    group.add(
      box(
        tank,
        radThickness,
        radWidth + 0.004,
        black,
        radX + side * (radLength / 2 - tank / 2),
        radY,
        radZ,
      ),
    );
  }
  group.add(
    box(
      radLength - 2 * tank,
      0.002,
      radWidth + 0.004,
      black,
      radX,
      radY + radThickness / 2 - 0.001,
      radZ,
    ),
  );
  group.add(
    plane(
      0.018,
      0.05,
      labelMaterial((cooler.brand || '').toUpperCase(), {
        bg: '#141518',
        fg: '#d6dbe0',
        width: 128,
        height: 320,
      }),
      radX - radLength / 2 + tank / 2,
      radY,
      radZ + radWidth / 2 + 0.0021,
    ),
  );
  const fans = is360 ? 3 : 2;
  const fanSize = Math.min(0.12, (radLength - 2 * tank) / fans);
  for (let i = 0; i < fans; i += 1) {
    const fan = buildFan(fanSize, assets, { ring: style.rgb ? style.accent : null });
    fan.rotation.x = Math.PI / 2;
    fan.position.set(
      radX - radLength / 2 + tank + fanSize / 2 + i * fanSize,
      radY - radThickness / 2 - 0.0135,
      radZ,
    );
    group.add(fan);
  }

  // Two sleeved tubes from the pump fittings to the rear end tank.
  const tubeMaterial = assets.sleeve(0x18191c, 30);
  for (const dy of [-0.012, 0.012]) {
    const start = base.clone().add(new THREE.Vector3(-0.043, dy, 0.022));
    const end = new THREE.Vector3(
      radX - radLength / 2 + tank / 2,
      radY - radThickness / 2,
      radZ - radWidth / 2 + 0.035 + dy,
    );
    const curve = new THREE.CatmullRomCurve3(
      [
        start,
        start.clone().add(new THREE.Vector3(-0.025, 0.015, 0.025)),
        new THREE.Vector3(end.x + 0.012, end.y - 0.055, end.z + 0.01),
        end,
      ],
      false,
      'centripetal',
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.0058, 12), tubeMaterial));
  }
  return group;
}

/* ------------------------------------------------------------------ RAM */

function buildRam(ram, layout, assets) {
  const group = new THREE.Group();
  const count = Number((ram.specs || '').match(/(\d+)\s*[×x]/)?.[1]) || 2;
  const indices = count >= 4 ? [0, 1, 2, 3] : [1, 3];
  const s = RAM_STYLES[ram.brand] || { spreader: 0x1d1e22, accent: 0xb9bec7 };
  const rgb = /rgb|trident|neo/i.test(`${ram.name} ${ram.specs}`);
  const spreader = assets.brushed(s.spreader, 0.38, 0.75, 1, 1);
  const accentMaterial = assets.std(s.accent, 0.4, 0.6);
  const length = 0.133;
  const height = rgb ? 0.04 : 0.034;
  const bodyTop = height - (rgb ? 0.008 : 0);
  const L = length / 2;
  // Heat-spreader silhouette with stepped shoulders and a chevron cut.
  const profile = polygonShape([
    [-L, 0.004],
    [L, 0.004],
    [L, bodyTop - 0.006],
    [L - 0.008, bodyTop],
    [0.012, bodyTop],
    [0.006, bodyTop - 0.004],
    [-0.006, bodyTop - 0.004],
    [-0.012, bodyTop],
    [-L + 0.008, bodyTop],
    [-L, bodyTop - 0.006],
  ]);
  const thickness = 0.0068;
  const label = labelMaterial((ram.brand || '').toUpperCase(), {
    bg: hex(s.spreader),
    fg: hex(s.accent),
    width: 512,
    height: 96,
  });
  for (const index of indices) {
    const u = layout.ramU[index];
    const stick = new THREE.Group();
    stick.add(box(0.0012, length, 0.03, assets.std(0x1e3b26, 0.6, 0.1), 0, 0, 0.015));
    stick.add(box(0.0013, length - 0.01, 0.003, assets.std(0xc9a54b, 0.3, 0.9), 0, 0, 0.0015));
    const body = extrudeShape(profile, thickness, [Y, Z, X], spreader, 0.0003);
    body.position.x = -thickness / 2;
    stick.add(body);
    // Inset panel with a brand stripe on both faces.
    for (const side of [-1, 1]) {
      const stripe = box(
        0.0004,
        length * 0.62,
        0.003,
        accentMaterial,
        side * (thickness / 2 + 0.0003),
        -0.01,
        bodyTop * 0.42,
      );
      stick.add(stripe);
      const tag = plane(
        length * 0.42,
        bodyTop * 0.28,
        label,
        side * (thickness / 2 + 0.00045),
        0.022,
        bodyTop * 0.62,
      );
      tag.rotation.set(0, (side * Math.PI) / 2, (side * Math.PI) / 2);
      stick.add(tag);
    }
    if (rgb) {
      const bar = box(0.006, length - 0.006, 0.008, rainbowMaterial());
      bar.position.z = bodyTop + 0.004;
      stick.add(bar);
    }
    stick.position.copy(layout.at(u, layout.ramV + 0.0665, 0.0045));
    group.add(stick);
  }
  return group;
}

function rainbowMaterial() {
  return canvasMaterial(
    256,
    8,
    (ctx, w, h) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const rainbow = ctx.createLinearGradient(0, 0, w, 0);
      ['#ff3b6b', '#ffb02e', '#4dff8b', '#2ed3ff', '#7a5cff', '#ff3bd5'].forEach((color, i, all) =>
        rainbow.addColorStop(i / (all.length - 1), color),
      );
      ctx.fillStyle = rainbow;
      ctx.fillRect(0, 0, w, h);
      gradient.addColorStop(0, 'rgba(255,255,255,0.35)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    },
    { emissive: true, roughness: 0.3 },
  );
}

/* ------------------------------------------------------------------ storage */

const STORAGE_ACCENTS = {
  Samsung: '#e9eaec',
  WD: '#ffffff',
  Crucial: '#3d7fe0',
  Kingston: '#d22d36',
};

function buildStorage(storage, layout, assets) {
  const group = new THREE.Group();
  const anchor = layout.at(0.095, layout.m2V, 0.0048);
  const local = (x, y, z) => anchor.clone().add(new THREE.Vector3(x, y, z));
  const stick = box(0.08, 0.022, 0.0008, assets.std(0x121314, 0.6, 0.15));
  stick.position.copy(local(0, 0, 0));
  group.add(stick);
  const fingers = box(0.0035, 0.019, 0.0009, assets.std(0xc9a54b, 0.3, 0.9));
  fingers.position.copy(local(-0.038, 0, 0));
  group.add(fingers);
  const chip = assets.std(0x15161a, 0.45, 0.2);
  [
    [-0.024, 0.013],
    [-0.008, 0.009],
    [0.009, 0.016],
    [0.027, 0.016],
  ].forEach(([x, w]) => {
    const part = box(w, 0.014, 0.0012, chip);
    part.position.copy(local(x, 0, 0.001));
    group.add(part);
  });
  const capacityTb = (Number(storage.capacity) || 1000) / 1000;
  const accent = STORAGE_ACCENTS[storage.brand] || '#c9ced4';
  const sticker = box(
    0.068,
    0.0205,
    0.0003,
    canvasMaterial(512, 154, (ctx, w, h) => {
      ctx.fillStyle = '#0e0f11';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = '#f0f2f4';
      ctx.font = '800 52px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText((storage.brand || '').toUpperCase(), 24, h * 0.34, w * 0.6);
      ctx.fillStyle = '#9aa3ad';
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText('NVMe · M.2 2280', 24, h * 0.68);
      ctx.fillStyle = accent;
      ctx.textAlign = 'right';
      ctx.font = '800 44px "Segoe UI", sans-serif';
      ctx.fillText(capacityTb >= 1 ? `${capacityTb}TB` : `${storage.capacity}GB`, w - 22, h * 0.42);
    }),
  );
  sticker.position.copy(local(0.004, 0, 0.0018));
  group.add(sticker);
  const screw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0025, 0.0025, 0.0018, 12),
    assets.std(0xcfd2d6, 0.3, 0.9),
  );
  screw.rotation.x = Math.PI / 2;
  screw.position.copy(local(0.042, 0, 0.0012));
  group.add(screw);
  return group;
}

/* ------------------------------------------------------------------ GPU */

function gpuGeometry(gpu, layout) {
  const length = Math.min((Number(gpu.length) || 300) / 1000, layout.D - 0.05);
  const fans = Number((gpu.specs || '').match(/(\d)-fan/)?.[1]) || (length > 0.29 ? 3 : 2);
  const thickness = length > 0.3 ? 0.058 : 0.042;
  const height = 0.122;
  const slot = layout.at(0.09, layout.pcieV, 0.011);
  const x0 = layout.x0 + 0.004;
  return { length, fans, thickness, height, slot, x0, top: slot.y - 0.004, z0: layout.zb + 0.006 };
}

function buildGpu(gpu, layout, assets) {
  const group = new THREE.Group();
  const s = GPU_STYLES[gpu.brand] || { shroud: 0x1d1f24, accent: 0x54d9f4 };
  const g = gpuGeometry(gpu, layout);
  const L = g.length;
  const T = g.thickness;
  const Hh = g.height;
  const cx = g.x0 + L / 2;
  const cz = g.z0 + Hh / 2;
  const yTop = g.top;
  const yBot = g.top - T;
  const edgeZ = g.z0 + Hh;
  const shroud = assets.std(s.shroud, 0.5, 0.45);
  const shroudDark = assets.std(shade(s.shroud, 0.6), 0.6, 0.35);
  const accent = assets.std(s.accent, 0.4, 0.6);
  const plateT = 0.0026;
  const deckT = 0.011;
  const amd = /radeon|rx\s/i.test(gpu.name);

  // Backplate with flow-through vent and logo.
  const backplate = roundedBox(
    L - 0.002,
    Hh - 0.002,
    plateT,
    0.004,
    assets.brushed(0x2a2d33, 0.34, 0.85, 3, 1),
  );
  backplate.rotation.x = -Math.PI / 2;
  backplate.position.set(cx, yTop - plateT / 2, cz);
  group.add(backplate);
  const vent = box(
    L * 0.24,
    0.0006,
    Hh * 0.7,
    assets.perforated(0x07080a, 'slots', 3, 10, 0.2),
    g.x0 + L * 0.84,
    yTop + 0.0002,
    cz,
  );
  group.add(vent);
  const logo = plane(
    0.11,
    0.02,
    labelMaterial(amd ? 'RADEON' : 'GEFORCE RTX', { bg: '#2a2d33', fg: '#dfe3e8', height: 96 }),
    g.x0 + 0.08,
    yTop + 0.0006,
    cz + 0.02,
  );
  logo.rotation.x = -Math.PI / 2;
  group.add(logo);

  // PCB and the fin stack between it and the fan deck.
  const pcbY = yTop - plateT - 0.004;
  group.add(
    box(
      L - 0.035,
      0.0016,
      Hh - 0.012,
      assets.std(0x10301e, 0.6, 0.15),
      g.x0 + (L - 0.035) / 2,
      pcbY,
      cz - 0.003,
    ),
  );
  const finTop = pcbY - 0.003;
  const finBottom = yBot + deckT;
  const finHeight = Math.max(0.006, finTop - finBottom);
  const finPositions = [];
  for (let x = g.x0 + 0.012; x < g.x0 + L - 0.012; x += 0.0018)
    finPositions.push(new THREE.Vector3(x, finBottom + finHeight / 2, cz));
  group.add(
    instanced(
      new THREE.BoxGeometry(0.0004, finHeight, Hh - 0.008),
      assets.std(0x9aa0a7, 0.35, 0.85),
      finPositions,
    ),
  );

  // Heat pipes bending out of the fin stack on the visible edge.
  const copper = assets.std(0xc4733a, 0.25, 1);
  for (let i = 0; i < 4; i += 1) {
    const x = g.x0 + 0.03 + i * 0.011;
    const y = finBottom + finHeight * (i % 2 ? 0.35 : 0.62);
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(x, y, edgeZ - 0.012),
        new THREE.Vector3(x, y, edgeZ + 0.0015),
        new THREE.Vector3(x + 0.022, y, edgeZ + 0.0015),
        new THREE.Vector3(x + 0.022, y, edgeZ - 0.012),
      ],
      false,
      'centripetal',
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0028, 10), copper));
  }

  // Fan deck: chamfered plate with fan openings.
  const fanSize = Math.min(0.096, (L - 0.024) / g.fans);
  const fansStart = g.x0 + (L - fanSize * g.fans) / 2 + fanSize / 2;
  const deckShape = polygonShape([
    [-L / 2, -Hh / 2 + 0.01],
    [-L / 2 + 0.01, -Hh / 2],
    [L / 2 - 0.018, -Hh / 2],
    [L / 2, -Hh / 2 + 0.018],
    [L / 2, Hh / 2 - 0.012],
    [L / 2 - 0.012, Hh / 2],
    [-L / 2, Hh / 2],
  ]);
  for (let i = 0; i < g.fans; i += 1) {
    const hole = new THREE.Path();
    hole.absarc(fansStart + i * fanSize - cx, 0, fanSize / 2 - 0.0012, 0, Math.PI * 2, true);
    deckShape.holes.push(hole);
  }
  const deck = extrudeShape(deckShape, deckT, [X, Z, NEG(Y)], shroud, 0.0008);
  deck.position.set(cx, yBot + deckT, cz);
  group.add(deck);

  // Visible edge: skirt panel, faceted accents, RGB blade and branding.
  const skirtH = finHeight * 0.42 + deckT;
  group.add(box(L, skirtH, 0.003, shroud, cx, yBot + skirtH / 2, edgeZ - 0.0015));
  const facet = (x1, x2, slant, material, inset) => {
    const shape = polygonShape([
      [x1, 0],
      [x2, 0],
      [x2 + slant, skirtH * 0.8],
      [x1 + slant, skirtH * 0.8],
    ]);
    const mesh = extrudeShape(shape, 0.0016, [X, Y, Z], material);
    mesh.position.set(g.x0, yBot + skirtH * 0.1, edgeZ + inset);
    group.add(mesh);
  };
  facet(0.012, L * 0.3, 0.008, shroudDark, 0.0001);
  facet(L * 0.62, L - 0.02, -0.008, shroudDark, 0.0001);
  const blade = polygonShape([
    [L * 0.32, 0],
    [L * 0.6, 0],
    [L * 0.62, 0.004],
    [L * 0.34, 0.004],
  ]);
  const bladeMesh = extrudeShape(blade, 0.0012, [X, Y, Z], assets.glow(s.accent, 1.8));
  bladeMesh.position.set(g.x0, yBot + skirtH * 0.55, edgeZ + 0.0016);
  group.add(bladeMesh);
  const brand = plane(
    Math.min(0.12, L * 0.36),
    skirtH * 0.34,
    labelMaterial(amd ? 'RADEON' : 'GEFORCE RTX', {
      bg: hex(shade(s.shroud, 0.6)),
      fg: '#eef1f4',
      width: 512,
      height: 96,
      emissive: true,
    }),
    g.x0 + 0.016 + Math.min(0.12, L * 0.36) / 2,
    yBot + skirtH * 0.42,
    edgeZ + 0.0018,
  );
  group.add(brand);
  group.add(
    box(L * 0.18, 0.0024, 0.0012, accent, g.x0 + L * 0.78, yBot + skirtH * 0.3, edgeZ + 0.0016),
  );
  group.add(box(L, skirtH, 0.003, shroud, cx, yBot + skirtH / 2, g.z0 + 0.0015));
  group.add(
    box(
      0.003,
      T - plateT,
      Hh * 0.55,
      shroud,
      g.x0 + L - 0.0015,
      yBot + (T - plateT) / 2,
      g.z0 + Hh * 0.275,
    ),
  );

  // Frameless fans under the deck.
  for (let i = 0; i < g.fans; i += 1) {
    const fan = buildFan(fanSize - 0.004, assets, {
      frame: s.shroud,
      blade: 0x141518,
      depth: 0.01,
      frameless: true,
      blades: 11,
    });
    fan.rotation.x = Math.PI / 2;
    fan.position.set(fansStart + i * fanSize, yBot + deckT / 2, cz);
    group.add(fan);
  }

  // I/O bracket with display outputs, and the gold edge connector.
  const bracketMaterial = assets.brushed(0xbfc3c9, 0.3, 0.9);
  group.add(
    box(0.0015, T + 0.004, 0.12, bracketMaterial, layout.x0 - 0.007, yTop - T / 2, g.z0 + 0.06),
  );
  const ports = [];
  for (let i = 0; i < 4; i += 1)
    ports.push(
      new THREE.Vector3(layout.x0 - 0.0082, yTop - T / 2 - 0.006, g.z0 + 0.022 + i * 0.019),
    );
  group.add(
    instanced(new THREE.BoxGeometry(0.0012, 0.008, 0.015), assets.std(0x050506, 0.8, 0.1), ports),
  );
  group.add(
    box(
      0.0015,
      0.012,
      0.0012 + 0.06,
      assets.perforated(0x050506, 'slots', 1, 5, 0.2),
      layout.x0 - 0.0081,
      yTop - 0.012,
      g.z0 + 0.075,
    ),
  );
  group.add(
    box(0.07, 0.004, 0.009, assets.std(0xd4a640, 0.3, 0.9), g.slot.x, g.slot.y, layout.zb + 0.006),
  );
  // Power socket on the visible edge near the front.
  group.add(
    box(
      0.026,
      0.011,
      0.006,
      assets.std(0x08090a, 0.8, 0.1),
      g.x0 + L - 0.06,
      yTop - T / 2 + 0.006,
      edgeZ + 0.003,
    ),
  );
  return group;
}

/* ------------------------------------------------------------------ cables */

function buildCables(hasBoard, gpu, layout, style, assets) {
  const group = new THREE.Group();
  const light = new THREE.Color(style.body).getHSL({}).l > 0.5;
  const sleeveColor = light ? 0xd8dbe0 : 0x2b2c30;
  const sleeve = assets.sleeve(sleeveColor);
  const comb = assets.std(light ? 0xf2f3f5 : 0x0f1012, 0.45, 0.1);
  const plug = assets.std(0x0d0e10, 0.6, 0.1);
  const trayZ = -layout.W / 2 + 0.006;
  if (hasBoard) {
    // 24-pin: 12 × 2 combed wires from the connector, out toward the glass and into the grommet.
    const connector = layout.at(layout.boardW, 0.115, 0.006);
    const grommetX = -layout.D / 2 + 0.29;
    const start = connector.clone().add(new THREE.Vector3(0.009, 0, 0));
    group.add(
      cableBundle(
        [
          start,
          start.clone().add(new THREE.Vector3(0.008, 0, 0.004)),
          new THREE.Vector3(grommetX + 0.002, start.y, start.z + 0.004),
          new THREE.Vector3(grommetX, start.y, trayZ - 0.012),
        ],
        { cols: 12, rows: 2, spread: Y, material: sleeve, combs: [0.35], comb, plug },
      ),
    );
    // EPS 8-pin + 4-pin: up from the board's top edge through the top grommet.
    const eps = layout.at(0.045, -0.004, 0.006);
    const topY = layout.H / 2 - 0.02;
    [
      [-0.007, 4],
      [0.0125, 2],
    ].forEach(([dx, cols]) => {
      const begin = eps.clone().add(new THREE.Vector3(dx, 0.002, 0));
      group.add(
        cableBundle(
          [
            begin,
            begin.clone().add(new THREE.Vector3(0, 0.008, 0.003)),
            new THREE.Vector3(begin.x, topY - 0.004, begin.z + 0.002),
            new THREE.Vector3(begin.x, topY, trayZ - 0.012),
          ],
          { cols, rows: 2, spread: X, material: sleeve, plug },
        ),
      );
    });
  }
  if (gpu) {
    // GPU power: wires from the card's edge socket down to the shroud cable slot.
    const g = gpuGeometry(gpu, layout);
    const socket = new THREE.Vector3(
      g.x0 + g.length - 0.06,
      g.top - g.thickness / 2 + 0.006,
      g.z0 + g.height + 0.006,
    );
    const amd = /radeon|rx\s/i.test(gpu.name);
    const plugs = amd
      ? [
          [-0.0095, 4],
          [0.0095, 4],
        ]
      : [[0, 6]];
    plugs.forEach(([dx, cols]) => {
      const begin = socket.clone().add(new THREE.Vector3(dx, 0, 0.007));
      const slotZ = Math.min(-layout.W / 2 + 0.165, layout.W / 2 - 0.045);
      group.add(
        cableBundle(
          [
            begin,
            begin.clone().add(new THREE.Vector3(0, -0.002, 0.012)),
            new THREE.Vector3(begin.x, begin.y - 0.03, Math.max(begin.z + 0.018, slotZ)),
            new THREE.Vector3(begin.x, layout.shroudTop + 0.012, slotZ),
            new THREE.Vector3(begin.x, layout.shroudTop - 0.015, slotZ),
          ],
          { cols, rows: 2, spread: X, material: sleeve, combs: amd ? [] : [0.45], comb, plug },
        ),
      );
    });
  }
  return group;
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
  const caseStyle = { ...DEFAULT_CASE_STYLE, ...(CASE_STYLES[product.id] || {}) };
  if (product.category === 'case' && product.formFactor === 'mATX' && !CASE_STYLES[product.id]) {
    caseStyle.depth = 0.41;
    caseStyle.height = 0.42;
  }
  const style = product.category === 'case' ? caseStyle : DEFAULT_CASE_STYLE;
  const layout = computeLayout(style, product.category === 'motherboard' ? product : null);
  switch (product.category) {
    case 'case':
      return buildCase(style, assets);
    case 'psu':
      return buildPsu(product, layout, assets);
    case 'motherboard':
      return buildMotherboard(product, layout, assets);
    case 'cpu':
      return buildCpu(product, layout, assets);
    case 'cooler':
      return buildCooler(product, layout, style, assets);
    case 'ram':
      return buildRam(product, layout, assets);
    case 'storage':
      return buildStorage(product, layout, assets);
    case 'gpu':
      return buildGpu(product, layout, assets);
    default:
      return null;
  }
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
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x1a1a1c, 0.7));
  const key = new THREE.DirectionalLight(0xfff8f0, 2.6);
  key.position.set(1.2, 1.6, 2.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d6ff, 0.8);
  rim.position.set(-1.8, 0.6, -2);
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 20);
  const assets = createAssets();

  const renderOne = (product) =>
    new Promise((resolve) => {
      const part = buildThumbnailPart(product, assets);
      if (!part) return resolve(null);
      // Fans spin in the live view only.
      part.traverse((object) => {
        if (object.userData.spin) object.rotation.z = Math.random() * Math.PI;
      });
      const bounds = new THREE.Box3().setFromObject(part);
      const center = bounds.getCenter(new THREE.Vector3());
      part.position.sub(center);
      scene.add(part);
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
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  })();

  return () => {
    cancelled = true;
  };
}
