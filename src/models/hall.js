// The workshop around the PC in the builder: a long room with steel columns, panelled walls, lamps
// under the ceiling and a window at the far end, through which the page background shows.
//
// Nothing in the room moves, so its light is worked out once per theme and stored in the vertices.
// The room is drawn into a small picture of its own, only when the camera moves, and that picture
// is put behind the PC slightly out of focus. The floor and the stand are part of the main scene.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { newCanvas } from './device.js';

// Half the width and length of the room and its height, in metres. It is smaller than a real one
// would be, which makes the PC look big.
const ROOM = { x: 2.35, z: 5, height: 1.36 };
const COLUMN_X = 1.78;
const BAYS = [-4.1, -2.5, -0.9, 0.7, 2.3, 3.9];
const WINDOW = { x: 1.25, bottom: 0.3, top: 1.08 };
const STAND_HEIGHT = 0.034;
const PICTURE_SCALE = 0.5;

const THEMES = {
  dark: {
    wall: '#737d80',
    steel: '#566063',
    dark: '#2c3233',
    box: '#8a7560',
    floor: '#435053',
    lamp: '#ffeedd',
    sky: '#8cc0c6',
    ambient: 0.03,
    lampPower: 0.3,
    skyPower: 0.55,
    haze: '#1b2b2c',
    hazeAmount: 0.4,
    glow: 0.13,
    floorOpacity: 0.86,
    lampLevel: 0.72,
    shadow: 0.42,
  },
  light: {
    wall: '#f3f0ea',
    steel: '#d5d0c8',
    dark: '#bdb8af',
    box: '#dccbb3',
    floor: '#efebe4',
    lamp: '#fff6e8',
    sky: '#f2f8fa',
    ambient: 0.62,
    lampPower: 0.12,
    skyPower: 0.2,
    haze: '#f1eee9',
    hazeAmount: 0.45,
    glow: 0.5,
    floorOpacity: 0.84,
    lampLevel: 1.6,
    shadow: 0.22,
  },
};

const LAMPS = BAYS.flatMap((z) => [-0.78, 0.78].map((x) => [x, ROOM.height - 0.215, z]));

// Always the same room: a small generator instead of Math.random().
function createRandom(seed) {
  let state = seed;
  return (min, max) => {
    state = (state * 16807) % 2147483647;
    return min + ((state - 1) / 2147483646) * (max - min);
  };
}

/** Collects boxes and merges them; each vertex remembers which paint it has and how worn it is. */
function buildRoom() {
  const random = createRandom(11);
  const shapes = [];
  const paints = [];
  const box = (paint, [w, h, d], [x, y, z], { cuts = [1, 1, 1], turn = 0 } = {}) => {
    const shape = new THREE.BoxGeometry(w, h, d, ...cuts);
    if (turn) shape.rotateY(turn);
    shape.translate(x, y, z);
    shape.deleteAttribute('uv');
    const wear = random(0.86, 1.1);
    for (let i = 0; i < shape.attributes.position.count; i += 1) paints.push([paint, wear]);
    shapes.push(shape);
  };

  const { x: wide, z: long, height } = ROOM;
  // Side walls: panels with real gaps between them, in front of a dark backing.
  const panel = { length: 0.8, height: 0.435 };
  for (const side of [-1, 1]) {
    box('dark', [0.04, height, long * 2], [side * (wide + 0.05), height / 2, 0]);
    for (let row = 0; row < 3; row += 1)
      for (let i = 0; i < 13; i += 1)
        box(
          'wall',
          [0.03, panel.height - 0.016, panel.length - 0.016],
          [side * wide, 0.05 + panel.height * (row + 0.5), -long + 0.2 + panel.length * i],
          { cuts: [1, 4, 5] },
        );
    box('steel', [0.05, 0.09, long * 2], [side * (wide - 0.03), 0.045, 0], { cuts: [1, 1, 40] });
    // A cable tray and two pipes.
    box('steel', [0.16, 0.035, long * 2], [side * (wide - 0.1), 1.06, 0], { cuts: [1, 1, 40] });
    box('dark', [0.04, 0.04, long * 2], [side * (wide - 0.05), 1.18, 0], { cuts: [1, 1, 40] });
    box('box', [0.03, 0.03, long * 2], [side * (wide - 0.05), 1.24, 0], { cuts: [1, 1, 40] });
  }

  // Steel frames: H-shaped columns with a beam across, and a lamp on each side of the beam.
  for (const z of BAYS) {
    const at = z - 0.8;
    for (const side of [-1, 1]) {
      const x = side * COLUMN_X;
      box('steel', [0.022, height, 0.17], [x - 0.075, height / 2, at], { cuts: [1, 10, 1] });
      box('steel', [0.022, height, 0.17], [x + 0.075, height / 2, at], { cuts: [1, 10, 1] });
      box('steel', [0.15, height, 0.024], [x, height / 2, at], { cuts: [2, 10, 1] });
      box('dark', [0.27, 0.03, 0.27], [x, 0.015, at]);
      box('steel', [0.09, 0.2, 0.09], [x - side * 0.13, height - 0.2, at]);
    }
    box('steel', [wide * 2, 0.025, 0.15], [0, height - 0.19, at], { cuts: [24, 1, 1] });
    box('steel', [wide * 2, 0.17, 0.025], [0, height - 0.1, at], { cuts: [24, 1, 1] });
    box('steel', [wide * 2, 0.025, 0.15], [0, height - 0.02, at], { cuts: [24, 1, 1] });
  }
  box('dark', [wide * 2, 0.04, long * 2], [0, height + 0.02, 0], { cuts: [12, 1, 30] });
  for (const x of [-1.3, -0.45, 0.45, 1.3])
    box('dark', [0.05, 0.07, long * 2], [x, height - 0.03, 0], { cuts: [1, 1, 40] });

  // The far wall with the window, and its frame.
  const beside = (wide - WINDOW.x) / 2;
  const cuts = [8, 8, 1];
  for (const side of [-1, 1])
    box('wall', [beside * 2, height, 0.06], [side * (WINDOW.x + beside), height / 2, -long], {
      cuts,
    });
  box('wall', [WINDOW.x * 2, WINDOW.bottom, 0.06], [0, WINDOW.bottom / 2, -long], { cuts });
  box('wall', [WINDOW.x * 2, height - WINDOW.top, 0.06], [0, (height + WINDOW.top) / 2, -long], {
    cuts,
  });
  const tall = WINDOW.top - WINDOW.bottom;
  for (let i = 0; i <= 6; i += 1)
    box(
      'dark',
      [i % 3 ? 0.022 : 0.05, tall, 0.09],
      [-WINDOW.x + (WINDOW.x * i) / 3, WINDOW.bottom + tall / 2, -long + 0.03],
    );
  for (const y of [WINDOW.bottom, WINDOW.bottom + tall * 0.62, WINDOW.top])
    box('dark', [WINDOW.x * 2 + 0.05, 0.035, 0.1], [0, y, -long + 0.03]);

  // The near end is a roller door, seen when the visitor turns the PC around.
  box('dark', [wide * 2, height, 0.04], [0, height / 2, long + 0.04]);
  for (let i = 0; i < 20; i += 1)
    box('wall', [3, 0.066, 0.03], [0, 0.04 + i * 0.07, long], { cuts: [12, 1, 1] });
  for (const side of [-1, 1])
    box('steel', [0.12, height, 0.1], [side * 1.55, height / 2, long - 0.02], { cuts: [1, 10, 1] });

  // Shelves with boxes stand between the columns.
  BAYS.forEach((z, bay) => {
    for (const side of [-1, 1]) {
      if ((bay + (side > 0 ? 1 : 0)) % 3 === 2) {
        // Here just a few crates on the floor.
        box('box', [0.3, 0.26, 0.34], [side * 2.08, 0.13, z + 0.2], { cuts: [3, 3, 3], turn: 0.1 });
        box('steel', [0.24, 0.17, 0.26], [side * 2.1, 0.345, z + 0.18], { turn: -0.15 });
        box('box', [0.26, 0.2, 0.28], [side * 2.1, 0.1, z - 0.2], { cuts: [3, 3, 3], turn: 0.2 });
        continue;
      }
      const x = side * 2.12;
      for (const [dx, dz] of [
        [-0.13, -0.5],
        [0.13, -0.5],
        [-0.13, 0.5],
        [0.13, 0.5],
      ])
        box('dark', [0.022, 0.98, 0.022], [x + dx, 0.49, z + dz]);
      for (const y of [0.08, 0.38, 0.68, 0.96]) {
        box('steel', [0.3, 0.018, 1.04], [x, y, z], { cuts: [2, 1, 8] });
        if (y > 0.9) continue;
        for (let along = -0.43; along < 0.4;) {
          const size = random(0.12, 0.27);
          const tallBox = random(0.09, 0.22);
          if (random(0, 1) < 0.82)
            box(
              random(0, 1) < 0.6 ? 'box' : 'dark',
              [random(0.18, 0.25), tallBox, size],
              [x, y + 0.009 + tallBox / 2, z + along + size / 2],
              { cuts: [2, 2, 2] },
            );
          along += size + random(0.015, 0.05);
        }
      }
    }
  });

  const geometry = mergeGeometries(shapes);
  shapes.forEach((shape) => shape.dispose());
  geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3),
  );
  return { geometry, paints };
}

/** Returns a function that gives the light at a point of a surface as [r, g, b]. */
function createLighting(theme) {
  const lamp = new THREE.Color(theme.lamp);
  const sky = new THREE.Color(theme.sky);
  const result = [0, 0, 0];
  const windowY = (WINDOW.top + WINDOW.bottom) / 2;
  return (x, y, z, nx, ny, nz) => {
    let level = 0;
    for (const [lx, ly, lz] of LAMPS) {
      const [dx, dy, dz] = [lx - x, ly - y, lz - z];
      const square = dx * dx + dy * dy + dz * dz;
      const facing = (dx * nx + dy * ny + dz * nz) / Math.sqrt(square);
      // Lamps shine down; what is above them gets only a little.
      if (facing > 0) level += (facing * (dy > 0 ? 1 : 0.18)) / (square + 0.12);
    }
    level *= theme.lampPower;
    const [dx, dy, dz] = [-x * 0.6, windowY - y, -ROOM.z - z];
    const square = dx * dx + dy * dy + dz * dz;
    const facing = Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(square));
    const day = (theme.skyPower * (0.15 + facing)) / (square * 0.5 + 0.6);
    // Corners by the floor are darker.
    const open = theme.ambient * (0.55 + 0.45 * Math.min(1, y / 0.35)) + 0.02 * theme.ambient;
    result[0] = open + level * lamp.r + day * sky.r;
    result[1] = open + level * lamp.g + day * sky.g;
    result[2] = open + level * lamp.b + day * sky.b;
    return result;
  };
}

const toByte = (value) =>
  255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * Math.min(1, value) ** (1 / 2.4) - 0.055);

/** Concrete slabs with the light of the lamps on them. */
function paintFloor(canvas, theme, light) {
  const [columns, rows] = [60, 120];
  const small = newCanvas(columns, rows);
  const smallContext = small.getContext('2d');
  const pixels = smallContext.createImageData(columns, rows);
  const paint = new THREE.Color(theme.floor);
  for (let row = 0; row < rows; row += 1)
    for (let column = 0; column < columns; column += 1) {
      const x = ((column + 0.5) / columns - 0.5) * 2 * ROOM.x;
      const z = ((row + 0.5) / rows - 0.5) * 2 * ROOM.z;
      const [r, g, b] = light(x, 0.2, z, 0, 1, 0);
      const i = (row * columns + column) * 4;
      pixels.data[i] = toByte(paint.r * r);
      pixels.data[i + 1] = toByte(paint.g * g);
      pixels.data[i + 2] = toByte(paint.b * b);
      pixels.data[i + 3] = 255;
    }
  smallContext.putImageData(pixels, 0, 0);

  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.imageSmoothingQuality = 'high';
  context.drawImage(small, 0, 0, width, height);
  const random = createRandom(5);
  const slab = width / 4;
  for (let i = 0; i < 4; i += 1)
    for (let j = 0; j * slab < height; j += 1) {
      context.fillStyle = random(0, 1) < 0.5 ? '#000000' : '#ffffff';
      context.globalAlpha = random(0, 0.03);
      context.fillRect(i * slab, j * slab, slab, slab);
    }
  for (let i = 0; i < 900; i += 1) {
    const size = random(1, 14);
    context.globalAlpha = random(0.004, 0.03);
    context.fillStyle = random(0, 1) < 0.55 ? '#000000' : '#ffffff';
    context.beginPath();
    context.ellipse(random(0, width), random(0, height), size, size * 0.6, i, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = '#000000';
  context.lineWidth = 2;
  context.beginPath();
  for (let i = 1; i < 4; i += 1) {
    context.moveTo(i * slab, 0);
    context.lineTo(i * slab, height);
  }
  for (let j = 1; j * slab < height; j += 1) {
    context.moveTo(0, j * slab);
    context.lineTo(width, j * slab);
  }
  context.globalAlpha = 0.28;
  context.stroke();
  context.globalAlpha = 1;
}

function createGlowTexture() {
  const canvas = newCanvas(128, 128);
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.4)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// Points of a sunflower: an even disc, like the blur of a lens.
const BLUR_POINTS = Array.from({ length: 27 }, (_, i) =>
  new THREE.Vector2(Math.sqrt((i + 1) / 28), 0).rotateAround(
    new THREE.Vector2(),
    (i + 1) * 2.39996,
  ),
);

/** A rectangle over the whole picture, drawn by a shader of its own. */
function createSheet(uniforms, fragmentShader) {
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 spot;
      void main() {
        spot = uv;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  return mesh;
}

const BLUR = /* glsl */ `
  uniform sampler2D picture;
  uniform vec2 blur;
  uniform vec2 points[27];
  varying vec2 spot;
  void main() {
    vec4 sum = texture2D(picture, spot);
    for (int i = 0; i < 27; i++) sum += texture2D(picture, spot + blur * points[i]);
    gl_FragColor = sum / 28.0;
  }`;

const SHOW = /* glsl */ `
  uniform sampler2D picture;
  varying vec2 spot;
  void main() {
    vec4 color = texture2D(picture, spot);
    float alpha = min(color.a, 1.0);
    gl_FragColor = vec4(min(color.rgb / max(alpha, 0.001), 1.0), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
  }`;

/** `yaw` is the direction the camera looks from at first; the room is turned to face it. */
export function createHall({ yaw }) {
  const group = new THREE.Group(); // what belongs to the main scene
  const ground = new THREE.Group();
  group.add(ground);

  /* ---- the room, in a scene of its own ---- */
  const room = new THREE.Scene();
  const interior = new THREE.Group();
  interior.rotation.y = yaw;
  room.add(interior);
  const { geometry, paints } = buildRoom();
  const flat = (options) => new THREE.MeshBasicMaterial({ toneMapped: false, ...options });
  const materials = {
    solid: flat({ vertexColors: true }),
    lamp: flat(),
    glow: flat({ transparent: true, depthWrite: false }),
    window: flat({ transparent: true, depthWrite: false }),
    floor: flat({ transparent: true, depthWrite: false }),
    shine: flat({ transparent: true, depthWrite: false }),
    rim: flat(),
    line: flat({ transparent: true, depthWrite: false, opacity: 0.22 }),
    stand: new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.2 }),
    shadow: new THREE.ShadowMaterial(),
  };
  const glowMap = createGlowTexture();
  materials.glow.map = glowMap;
  materials.shine.map = glowMap;

  const tube = new THREE.BoxGeometry(0.62, 0.02, 0.07);
  const lamps = mergeGeometries(LAMPS.map((at) => tube.clone().translate(...at)));
  tube.dispose();
  const halo = new THREE.PlaneGeometry(1.5, 0.62);
  const halos = mergeGeometries(
    LAMPS.map(([x, y, z]) => halo.clone().translate(x, y - 0.02, z + 0.05)),
  );
  halo.dispose();
  const pane = new THREE.PlaneGeometry(WINDOW.x * 2, WINDOW.top - WINDOW.bottom);
  pane.translate(0, (WINDOW.top + WINDOW.bottom) / 2, -ROOM.z);

  const inside = new THREE.Group();
  inside.add(
    new THREE.Mesh(geometry, materials.solid),
    new THREE.Mesh(lamps, materials.lamp),
    new THREE.Mesh(pane, materials.window),
    new THREE.Mesh(halos, materials.glow),
  );
  // The floor is polished: the same room again, upside down, shows through it.
  const mirrored = inside.clone();
  mirrored.scale.y = -1;
  interior.add(inside, mirrored);

  const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  // The same picture, a little out of focus: blurred once, then shown as it is.
  const soft = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const lens = createSheet(
    {
      picture: { value: picture.texture },
      blur: { value: new THREE.Vector2() },
      points: { value: BLUR_POINTS },
    },
    BLUR,
  );
  const backdrop = createSheet({ picture: { value: soft.texture } }, SHOW);
  backdrop.renderOrder = -20;
  group.add(backdrop);
  const roomCamera = new THREE.PerspectiveCamera();
  const lastView = { matrix: new THREE.Matrix4(), projection: new THREE.Matrix4(), size: '' };
  let stale = true;

  /* ---- the floor and the stand ---- */
  const floorCanvas = newCanvas(768, 1632);
  const floorMap = new THREE.CanvasTexture(floorCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.anisotropy = 8;
  materials.floor.map = floorMap;
  const lay = (parent, shape, material, order, lift = 0) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = lift;
    mesh.renderOrder = order;
    parent.add(mesh);
    return mesh;
  };
  const floor = lay(ground, new THREE.PlaneGeometry(ROOM.x * 2, ROOM.z * 2), materials.floor, -9);
  floor.rotation.set(-Math.PI / 2, 0, yaw);
  lay(ground, new THREE.PlaneGeometry(3, 3), materials.shadow, -7, 0.002).receiveShadow = true;

  // The stand is made for a radius of one metre and scaled to the case.
  const stand = new THREE.Group();
  ground.add(stand);
  lay(stand, new THREE.PlaneGeometry(3.4, 3.4), materials.shine, -8, 0.001);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.012, STAND_HEIGHT - 0.008, 128),
    materials.stand,
  );
  disc.position.y = (STAND_HEIGHT + 0.008) / 2;
  disc.receiveShadow = true;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.985, 0.985, 0.008, 128, 1, true),
    materials.rim,
  );
  rim.position.y = 0.004;
  stand.add(disc, rim);
  lay(stand, new THREE.RingGeometry(0.93, 0.934, 128), materials.line, -6, STAND_HEIGHT + 0.0006);

  return {
    group,

    /** `accent` is a CSS colour; `light` is true in the light theme. */
    paint({ accent, light }) {
      const theme = light ? THEMES.light : THEMES.dark;
      const lightAt = createLighting(theme);
      const colors = Object.fromEntries(
        ['wall', 'steel', 'dark', 'box'].map((name) => [name, new THREE.Color(theme[name])]),
      );
      const haze = new THREE.Color(theme.haze);
      const { position, normal, color } = geometry.attributes;
      for (let i = 0; i < position.count; i += 1) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        const [r, g, b] = lightAt(x, y, z, normal.getX(i), normal.getY(i), normal.getZ(i));
        const [paint, wear] = paints[i];
        const { r: pr, g: pg, b: pb } = colors[paint];
        // The air makes the far end paler.
        const far = theme.hazeAmount * Math.min(1, Math.max(0, Math.abs(z) - 0.8) / ROOM.z);
        color.setXYZ(
          i,
          pr * wear * r * (1 - far) + haze.r * far,
          pg * wear * g * (1 - far) + haze.g * far,
          pb * wear * b * (1 - far) + haze.b * far,
        );
      }
      color.needsUpdate = true;
      paintFloor(floorCanvas, theme, lightAt);
      floorMap.needsUpdate = true;

      materials.floor.opacity = theme.floorOpacity;
      materials.lamp.color.set(theme.lamp).multiplyScalar(theme.lampLevel);
      materials.glow.color.set(theme.lamp);
      materials.glow.opacity = theme.glow;
      materials.window.color.set(theme.sky);
      materials.window.opacity = light ? 0.6 : 0.16;
      materials.shadow.opacity = theme.shadow;
      materials.stand.color.set(light ? '#dcd6cd' : '#1f2526');
      materials.rim.color.set(accent);
      materials.shine.color.set(accent);
      materials.shine.opacity = light ? 0.1 : 0.16;
      materials.line.color.set(light ? '#66584f' : '#f3efe8');
      stale = true;
    },

    /** Puts the stand under a case and fits it around its corners. */
    place(style) {
      ground.position.y = -style.height / 2 - 0.0005 - STAND_HEIGHT;
      interior.position.y = ground.position.y;
      const radius = Math.hypot(style.depth, style.width) / 2 + 0.05;
      stand.scale.set(radius, 1, radius);
      stale = true;
    },

    /** Compiles everything here ahead of the first picture. */
    async prepare(renderer, camera, scene) {
      renderer.setRenderTarget(picture);
      const inRoom = [room, lens].map((scene) => renderer.compileAsync(scene, roomCamera));
      renderer.setRenderTarget(null);
      await Promise.all([...inRoom, renderer.compileAsync(group, camera, scene)]);
    },

    /** Height of the floor, below which the camera must not go. */
    get floorY() {
      return ground.position.y;
    },

    /** Draws the room for this camera, unless the last picture is still right. */
    draw(renderer, camera, distance) {
      const canvas = renderer.domElement;
      const width = Math.max(1, Math.round(canvas.width * PICTURE_SCALE));
      const height = Math.max(1, Math.round(canvas.height * PICTURE_SCALE));
      const size = `${width}x${height}`;
      camera.updateMatrixWorld();
      if (
        !stale &&
        size === lastView.size &&
        camera.matrixWorld.equals(lastView.matrix) &&
        camera.projectionMatrix.equals(lastView.projection)
      )
        return;
      if (size !== lastView.size)
        [picture, soft].forEach((target) => target.setSize(width, height));
      stale = false;
      lastView.size = size;
      lastView.matrix.copy(camera.matrixWorld);
      lastView.projection.copy(camera.projectionMatrix);
      lens.material.uniforms.blur.value.set((height / width) * 0.0065, 0.0065);

      roomCamera.copy(camera);
      // Leaves out columns and walls between the camera and the PC.
      roomCamera.near = Math.max(0.05, distance - 1.45);
      roomCamera.updateProjectionMatrix();
      const { autoUpdate, needsUpdate } = renderer.shadowMap;
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.render(room, roomCamera);
      renderer.setRenderTarget(soft);
      renderer.render(lens, roomCamera);
      renderer.setRenderTarget(null);
      Object.assign(renderer.shadowMap, { autoUpdate, needsUpdate });
    },

    dispose() {
      [room, group].forEach((scene) => scene.traverse((object) => object.geometry?.dispose()));
      Object.values(materials).forEach((material) => material.dispose());
      [lens, backdrop].forEach((sheet) => sheet.material.dispose());
      lens.geometry.dispose();
      [picture, soft].forEach((target) => target.dispose());
      floorMap.dispose();
      glowMap.dispose();
    },
  };
}
