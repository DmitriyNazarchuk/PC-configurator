// Three keyboards. All keycaps of a board are one mesh with one picture over the whole set, seen
// from above, so legends, colours and artwork cost a single draw call.
import * as THREE from 'three';
import { loftGeometry, roundedRing, smooth } from './loft.js';
import { PartBuilder } from './part-builder.js';

const U = 0.01905; // one key unit
const CAP_LIFT = 0.0042; // from the plate to the lower edge of a cap
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/* ------------------------------------------------------------------ key layouts */

const row = (y, x, keys) => {
  let at = x;
  return keys.flatMap((key) => {
    if (typeof key === 'number') {
      at += key;
      return [];
    }
    const [label, w = 1, kind] = Array.isArray(key) ? key : [key];
    at += w;
    return [{ label, w, kind, x: at - w, y }];
  });
};
const NUMBERS = ['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+'];
const LETTERS = [
  [...'QWERTYUIOP', '[{', ']}'],
  [...'ASDFGHJKL', ';:', '\'"'],
  [...'ZXCVBNM', ',<', '.>', '/?'],
];
const F = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => [`F${from + i}`, 1, 'function']);
const mod = (label, w = 1) => [label, w, 'mod'];

// The 15 units that every board shares, from the number row down to the shift row.
const mainBlock = (x, y, shift) => [
  ...row(y, x, [...NUMBERS, mod('Back', 2)]),
  ...row(y + 1, x, [mod('Tab', 1.5), ...LETTERS[0], mod('\\|', 1.5)]),
  ...row(y + 2, x, [mod('Caps', 1.75), ...LETTERS[1], ['Enter', 2.25, 'accent']]),
  ...row(y + 3, x, [mod('Shift', 2.25), ...LETTERS[2], mod('Shift', shift)]),
];

const tenkeyless = () => {
  const x = 1.25;
  const nav = x + 15.25;
  return {
    units: [19.5, 6.25],
    keys: [
      ...row(0, x, [['Esc', 1, 'accent'], 1, ...F(1, 4), 0.5, ...F(5, 8), 0.5, ...F(9, 12)]),
      ...['M1', 'M2', 'M3', 'M4', 'M5'].flatMap((name, i) =>
        row(1.25 + i, 0, [[name, 1, 'macro']]),
      ),
      ...mainBlock(x, 1.25, 2.75),
      ...row(5.25, x, [
        mod('Ctrl', 1.25),
        mod('Win', 1.25),
        mod('Alt', 1.25),
        ['', 6.25, 'space'],
        mod('Alt', 1.25),
        mod('Fn', 1.25),
        mod('Menu', 1.25),
        mod('Ctrl', 1.25),
      ]),
      ...row(1.25, nav, [mod('Ins'), mod('Home'), mod('PgUp')]),
      ...row(2.25, nav, [mod('Del'), mod('End'), mod('PgDn')]),
      ...row(4.25, nav + 1, [['↑', 1, 'arrow']]),
      ...row(
        5.25,
        nav,
        ['←', '↓', '→'].map((name) => [name, 1, 'arrow']),
      ),
    ],
  };
};

// 65% and 75% boards: a column of navigation keys right beside the main block.
const compact = (functionRow) => {
  const top = functionRow ? 1.25 : 0;
  return {
    units: [16, 5 + top],
    keys: [
      ...(functionRow
        ? row(0, 0, [
            ['Esc', 1, 'accent'],
            0.25,
            ...F(1, 4),
            0.25,
            ...F(5, 8),
            0.25,
            ...F(9, 12),
            0.25,
            mod('Del'),
          ])
        : []),
      ...mainBlock(0, top, 1.75).map((key) =>
        !functionRow && key.label === '`~' ? { ...key, label: 'Esc', kind: 'accent' } : key,
      ),
      ...['Home', 'PgUp', 'PgDn', 'End'].flatMap((name, i) =>
        row(top + i, 15, [mod(functionRow || i ? name : 'Del')]),
      ),
      ...row(top + 3, 14, [['↑', 1, 'arrow']]),
      ...row(top + 4, 0, [
        mod('Ctrl', 1.25),
        mod('Win', 1.25),
        mod('Alt', 1.25),
        ['', 6.25, 'space'],
        mod('Alt'),
        mod('Fn'),
        mod('Ctrl'),
        ...['←', '↓', '→'].map((name) => [name, 1, 'arrow']),
      ]),
    ],
  };
};

/* ------------------------------------------------------------------ keycaps */

// Rows are sculpted: the far ones are taller and lean toward the fingers.
const SCULPT = [
  { h: 0.0098, tilt: 0.13 },
  { h: 0.0094, tilt: 0.11 },
  { h: 0.0082, tilt: 0.05 },
  { h: 0.0077, tilt: 0 },
  { h: 0.008, tilt: -0.07 },
  { h: 0.0082, tilt: -0.09 },
];

// Outline of a cap with extra points along the near and far edge, which follow the dish.
function capRing(w, d, r) {
  const ring = [];
  const corner = (sx, sz, from) => {
    for (let i = 0; i <= 2; i += 1) {
      const angle = from + (i * Math.PI) / 4;
      ring.push([sx * (w / 2 - r) + Math.cos(angle) * r, sz * (d / 2 - r) - Math.sin(angle) * r]);
    }
  };
  const edge = (sz, direction) =>
    [0.5, 0, -0.5].forEach((f) => ring.push([direction * f * (w - 2 * r), (sz * d) / 2]));
  corner(1, -1, 0);
  edge(-1, 1);
  corner(-1, -1, Math.PI / 2);
  corner(-1, 1, Math.PI);
  edge(1, -1);
  corner(1, 1, Math.PI * 1.5);
  return ring;
}

function capsGeometry(keys, style, at) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (const key of keys) {
    const { x, z } = at(key);
    const sculpt = SCULPT[Math.min(5, key.sculpt)];
    const { h, tilt } = style.flat ? { h: 0.0078, tilt: 0.02 } : sculpt;
    const w = key.w * U - 0.0009;
    const d = U - 0.0009;
    const [narrow, shallow] = [w - style.taper, d - style.taper * 0.82];
    const space = key.kind === 'space';
    const back = style.flat ? 0 : -0.0007;
    const first = positions.length / 3;
    const rings = [
      [w, d, 0.0011, 0, 0],
      [narrow + 0.0011, shallow + 0.0011, 0.0022, h - 0.0013, 0.9],
      [narrow + 0.0003, shallow + 0.0003, 0.0024, h - 0.0003, 1],
      [narrow - 0.0011, shallow - 0.0011, 0.0022, h, 1],
      [narrow * 0.62, shallow * 0.62, 0.0016, h, 1],
      [narrow * 0.3, shallow * 0.3, 0.001, h, 1],
      [0, 0, 0, h, 1],
    ];
    for (const [rw, rd, r, y, follow] of rings) {
      for (const [px, pz] of capRing(rw, rd, r)) {
        const [fx, fz] = [
          Math.min(1, Math.abs(px / narrow) * 2),
          Math.min(1, Math.abs(pz / shallow) * 2),
        ];
        let dish = -style.dish * (1 - fx ** 2);
        if (space) dish = -0.0009 * fz ** 2;
        else if (style.spherical) dish = -style.dish * Math.max(0, 1 - (fx ** 2 + fz ** 2) * 0.75);
        const cz = pz + back * follow;
        positions.push(x + px, CAP_LIFT + y + follow * (dish - cz * Math.tan(tilt)), z + cz);
        uvs.push(...style.uv(x + px, z + cz));
      }
    }
    const count = capRing(1, 1, 0.1).length;
    for (let i = 0; i + 1 < rings.length; i += 1)
      for (let j = 0; j < count; j += 1) {
        const next = (j + 1) % count;
        const a = first + i * count;
        const b = a + count;
        index.push(a + j, a + next, b + next, a + j, b + next, b + j);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------ lighting */

// Colours that travel over whatever a material's glow map lets through.
function addWave(material, clock, { scale = 1, speed = 0.09, tint = 0.9 } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      waveTime: clock,
      waveScale: { value: scale },
      waveSpeed: { value: speed },
      waveTint: { value: tint },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float waveTime;
        uniform float waveScale;
        uniform float waveSpeed;
        uniform float waveTint;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float waveHue = vEmissiveMapUv.x * waveScale + vEmissiveMapUv.y * 0.22 - waveTime * waveSpeed;
        vec3 waveColor = clamp(abs(mod(waveHue * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        totalEmissiveRadiance *= mix(vec3(1.0), waveColor, waveTint);`,
      );
  };
  return material;
}

/* ------------------------------------------------------------------ shared construction */

/**
 * Lays out a board and returns drawing helpers. The board is drawn flat, with the plate at y = 0,
 * and then tilted; `ground(z)` tells where the desk is in that drawing.
 */
function board(assets, id, layout, style) {
  const [columns, rows] = layout.units;
  const [w, d] = [columns * U, rows * U];
  const { margin, tilt, thickness } = style;
  const [caseW, caseD] = [w + margin.x * 2, d + margin.front + margin.back];
  const cz = (margin.front - margin.back) / 2; // middle of the case; the keys are centred on 0
  const frontZ = cz + caseD / 2;
  const lift = (frontZ * Math.tan(tilt) + thickness) * Math.cos(tilt);
  const ground = (z) => z * Math.tan(tilt) - lift / Math.cos(tilt);
  const lastRow = Math.max(...layout.keys.map((key) => key.y));
  const at = (key) => ({ x: (key.x + key.w / 2) * U - w / 2, z: (key.y + 0.5) * U - d / 2 });
  const keys = layout.keys.map((key) => ({
    ...key,
    sculpt: Math.round(5 - (lastRow - key.y) - (lastRow - key.y > 4.5 ? 0.25 : 0)),
  }));
  const uv = (x, z) => [x / w + 0.5, 0.5 - z / d];
  // Picture of the whole set: `paint(ctx, key, rect)` draws one key in pixels.
  const picture = (name, width, paint, background) => {
    const height = Math.round((width * d) / w);
    const scale = width / w;
    return [
      `${id}-${name}`,
      width,
      height,
      (ctx) => {
        background(ctx, width, height, scale);
        for (const key of keys) {
          const { x, z } = at(key);
          ctx.save();
          paint(
            ctx,
            key,
            {
              x: (x + w / 2 - (key.w * U) / 2) * scale,
              y: (z + d / 2 - U / 2) * scale,
              w: key.w * U * scale,
              h: U * scale,
            },
            scale / 1000, // pixels per millimetre
          );
          ctx.restore();
        }
      },
    ];
  };
  return { ...style, w, d, caseW, caseD, cz, frontZ, lift, ground, keys, at, uv, picture };
}

// Rings of a case: each entry is [inset, height or function of z, corner radius].
function shell(k, entries, steps = 5) {
  return entries.map(([inset, y, r = k.corner - inset]) =>
    roundedRing(k.caseW - inset * 2, k.caseD - inset * 2, r, steps, 0, k.cz).map(([x, z]) => [
      x,
      typeof y === 'function' ? y(z) : y,
      z,
    ]),
  );
}
const creased = (rings, ...edges) =>
  rings.flatMap((ring, i) => (edges.includes(i) ? [ring, ring] : [ring]));

function drawSwitches(b, assets, k, { housing, stem }) {
  const part = new PartBuilder();
  part.box(0.0139, 0.0036, 0.0139, housing, 0, 0.0018, 0, { bevel: 0.0009 });
  part.box(0.0104, 0.0022, 0.0098, housing, 0, 0.0045, 0, { bevel: 0.0008 });
  part.box(0.0052, 0.0034, 0.0058, stem, 0, 0.0066, 0, { bevel: 0.0004 });
  b.array(
    part,
    k.keys.map((key) => {
      const { x, z } = k.at(key);
      return new THREE.Matrix4().makeTranslation(x, 0, z);
    }),
  );
  // Stabilisers beside the long keys.
  const { steel } = k;
  for (const key of k.keys.filter(({ w }) => w >= 2)) {
    const { x, z } = k.at(key);
    const reach = key.w > 5 ? 0.05 : 0.0119;
    b.rod('x', 0.0008, reach * 2, steel, x, 0.003, z + 0.0068, { sides: 8 });
    for (const s of [-1, 1]) b.box(0.0062, 0.0064, 0.0128, housing, x + s * reach, 0.0032, z);
  }
}

function caps(b, assets, k, material) {
  b.add(capsGeometry(k.keys, { ...k.caps, uv: k.uv }, k.at), material, { uv: 'keep' });
}

/** USB-C socket in the back wall; the opening looks to -z. */
function usbSocket(b, assets, x, y, z) {
  b.within({ x, y, z, ry: Math.PI }, () => {
    b.plate(
      'z',
      0.0004,
      0.0022,
      [-0.0072, -0.0036, 0.0072, 0.0036, 0.0036],
      [[-0.0047, -0.0017, 0.0047, 0.0017, 0.0017]],
      assets.std(0xb9bec5, 0.3, 0.9),
      { bevel: 0.0002, curve: 6 },
    );
    b.box(0.0068, 0.0007, 0.001, assets.std(0x15171a, 0.6, 0.1), 0, 0, -0.0006, { bevel: 0 });
  });
}

function usbPlug(b, assets, body, x, y, z) {
  const metal = assets.std(0xc4c9d0, 0.28, 0.95);
  b.box(0.0124, 0.0068, 0.021, body, x, y, z - 0.0128, { bevel: 0.0016 });
  b.box(0.0088, 0.003, 0.004, metal, x, y, z - 0.001, { bevel: 0.0008 });
  b.rod('z', 0.0031, 0.009, body, x, y, z - 0.0265, { sides: 14, top: 0.0024 });
}

const rounded = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

/** End of a cable on the desk: a USB-A plug pointing along `turn` (0 = to +x). */
export function usbEnd(b, assets, body, x, z, turn = 0) {
  b.within({ x, y: 0.0046, z, ry: turn }, () => {
    const metal = assets.std(0xc4c9d0, 0.3, 0.9);
    b.rod('x', 0.0034, 0.01, body, 0.005, 0, 0, { sides: 16, top: 0.0028 });
    b.box(0.024, 0.0084, 0.0158, body, 0.0215, 0, 0, { bevel: 0.0018 });
    b.box(0.0125, 0.0045, 0.012, metal, 0.0392, 0, 0, { bevel: 0.0004 });
    for (const s of [-1, 1])
      b.box(0.0022, 0.0002, 0.002, assets.std(0x15171a, 0.6, 0.1), 0.0412, 0.0023, s * 0.0028, {
        bevel: 0,
        shadow: false,
      });
    b.box(0.001, 0.0018, 0.0104, assets.std(0x2f6fd0, 0.5, 0), 0.0452, -0.0008, 0, { bevel: 0 });
  });
}

/* ------------------------------------------------------------------ legends */

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = '"JetBrains Mono", "Segoe UI", monospace';

// Symbols that would depend on the fonts of a device are drawn instead.
function drawSymbol(ctx, label, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = size * 0.13;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const turn = { '↑': 0, '→': 1, '↓': 2, '←': 3 }[label];
  if (turn !== undefined) {
    ctx.rotate((turn * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, size * 0.17);
    ctx.lineTo(0, -size * 0.19);
    ctx.lineTo(size * 0.34, size * 0.17);
    ctx.stroke();
  } else if (label === 'Win') {
    const s = size * 0.3;
    for (const [dx, dy] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ])
      ctx.fillRect(dx * s * 1.12 + s * 0.06, dy * s * 1.12 + s * 0.06, s, s);
  } else if (label === 'Menu') {
    for (const dy of [-0.26, 0, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.32, dy * size);
      ctx.lineTo(size * 0.32, dy * size);
      ctx.stroke();
    }
  }
  ctx.restore();
}
const isSymbol = (label) => ['↑', '→', '↓', '←', 'Win', 'Menu'].includes(label);

/* ------------------------------------------------------------------ RGB Tenkeyless */

export function buildGamingKeyboard(assets) {
  const b = new PartBuilder();
  const clock = { value: 0 };
  const k = {
    ...board(assets, 'gaming', tenkeyless(), {
      margin: { x: 0.0072, front: 0.0085, back: 0.0085 },
      tilt: 0.085,
      thickness: 0.0135,
      corner: 0.0055,
      caps: { taper: 0.0053, dish: 0.0008 },
    }),
    steel: assets.std(0x9aa0a8, 0.3, 0.9),
  };
  const black = assets.coat(0x17181b, { rough: 0.55, metal: 0.2 });
  const deck = assets.satin(0x2f3238, { rough: 0.36, metal: 0.85 });
  const trim = assets.satin(0x8f98a5, { rough: 0.24, metal: 0.95 });
  const rubber = assets.std(0x0d0e10, 0.95, 0);
  const width = coarse() ? 2048 : 3072;

  const legend = (ctx, key, r, mm, color) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const { label } = key;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const left = r.x + mm * 4.1;
    const top = r.y + mm * 5.5;
    if (isSymbol(label)) return drawSymbol(ctx, label, r.x + r.w / 2, r.y + mm * 8, mm * 6.2);
    if (label.length === 2 && !/[A-Z]/.test(label)) {
      ctx.font = `600 ${mm * 3.6}px ${FONT}`;
      ctx.fillText(label[1], left, top - mm * 0.2);
      ctx.font = `600 ${mm * 3.9}px ${FONT}`;
      ctx.fillText(label[0], left, top + mm * 4.7);
    } else if (label.length === 1) {
      ctx.font = `600 ${mm * 5.2}px ${FONT}`;
      ctx.fillText(label, left, top + mm * 0.5);
    } else {
      ctx.font = `600 ${mm * 3.1}px ${FONT}`;
      ctx.fillText(label, left, top + mm * 0.2);
    }
    return null;
  };
  const face = {
    accent: '#3b3558',
    mod: '#1b1c20',
    macro: '#25262c',
    arrow: '#1b1c20',
  };
  const capMaterial = assets.custom('gaming-caps', (texture) =>
    addWave(
      new THREE.MeshStandardMaterial({
        map: texture(
          ...k.picture(
            'caps',
            width,
            (ctx, key, r, mm) => {
              ctx.fillStyle = face[key.kind] || '#25272c';
              ctx.fillRect(r.x, r.y, r.w, r.h);
              legend(ctx, key, r, mm, '#dfe4ec');
            },
            () => {},
          ),
        ),
        emissive: 0xffffff,
        emissiveMap: texture(
          ...k.picture(
            'glow',
            width,
            (ctx, key, r, mm) => {
              legend(ctx, key, r, mm, '#ffffff');
              if (key.kind === 'space') {
                ctx.fillStyle = '#ffffff';
                rounded(ctx, r.x + r.w / 2 - mm * 13, r.y + mm * 11.3, mm * 26, mm * 0.9, mm * 0.4);
              }
            },
            (ctx, w, h) => {
              ctx.fillStyle = '#000000';
              ctx.fillRect(0, 0, w, h);
            },
          ),
        ),
        emissiveIntensity: 1.5,
        roughness: 0.62,
        metalness: 0,
      }),
      clock,
    ),
  );
  const underglow = assets.custom('gaming-underglow', (texture) =>
    addWave(
      new THREE.MeshStandardMaterial({
        color: 0x101114,
        emissive: 0xffffff,
        emissiveMap: texture(
          ...k.picture(
            'under',
            768,
            (ctx, key, r) => {
              const [x, y] = [r.x + r.w / 2, r.y + r.h / 2];
              const reach = r.h * 0.95;
              const spot = ctx.createRadialGradient(x, y, r.h * 0.2, x, y, reach);
              spot.addColorStop(0, 'rgba(255,255,255,0.9)');
              spot.addColorStop(1, 'rgba(255,255,255,0)');
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = spot;
              ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
            },
            (ctx, w, h) => {
              ctx.fillStyle = '#161616';
              ctx.fillRect(0, 0, w, h);
            },
          ),
        ),
        emissiveIntensity: 0.85,
        roughness: 0.7,
      }),
      clock,
    ),
  );
  const lightBar = assets.custom('gaming-bar', (texture) =>
    addWave(
      new THREE.MeshStandardMaterial({
        color: 0x222222,
        emissive: 0xffffff,
        emissiveMap: texture('gaming-white', 4, 4, (ctx) => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 4, 4);
        }),
        emissiveIntensity: 1.5,
        roughness: 0.4,
      }),
      clock,
      { scale: 1, speed: 0.09 },
    ),
  );

  b.within({ y: k.lift, rx: k.tilt }, () => {
    // Body: a black tub, a line of light all the way round and a brushed deck.
    b.add(
      loftGeometry(
        creased(
          shell(k, [
            [0.006, (z) => k.ground(z) + 0.0022],
            [0.0012, (z) => k.ground(z) + 0.0052],
            [0, (z) => k.ground(z) + 0.0068],
            [0, -0.0062],
            [0.0008, -0.0054],
          ]),
          1,
          3,
        ),
        { start: true },
      ),
      black,
    );
    const bar = loftGeometry(
      shell(k, [
        [0.0011, -0.0055],
        [0.0011, -0.0034],
      ]),
    );
    const { position } = bar.attributes;
    const uv = [];
    for (let i = 0; i < position.count; i += 1)
      uv.push(position.getX(i) / k.w + 0.5, 0.5 - position.getZ(i) / k.d);
    bar.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    b.add(bar, lightBar, { uv: 'keep', shadow: false });
    b.add(
      loftGeometry(
        creased(
          shell(k, [
            [0.0006, -0.0035],
            [0, -0.003],
            [0, -0.0009],
            [0.0008, 0],
          ]),
          2,
          3,
        ),
        { end: true },
      ),
      deck,
    );
    const glowZone = [-k.w / 2 + 0.001, -k.d / 2 + 0.001, k.w / 2 - 0.001, k.d / 2 - 0.001];
    b.card('y', 0.00025, glowZone, underglow, { shadow: false });
    // The display corner stays dark metal.
    const [cx, cy] = [k.w / 2 - 1.5 * U, -k.d / 2 + 0.5 * U];
    b.plate(
      'y',
      0.0022,
      0.0024,
      [cx - 1.5 * U + 0.0006, cy - 0.0101, k.w / 2 + 0.0036, cy + 0.0101, 0.0026],
      [],
      black,
      { bevel: 0.0005 },
    );
    b.plate(
      'y',
      0.0052,
      0.0034,
      [cx - 0.0262, cy - 0.0082, cx + 0.0152, cy + 0.0082, 0.002],
      [],
      assets.std(0x050607, 0.12, 0.1),
      { bevel: 0.0005 },
    );
    b.card(
      'y',
      0.00526,
      [cx - 0.0245, cy - 0.0068, cx + 0.0135, cy + 0.0068],
      assets.screen('oled', 512, 184, drawOled, { intensity: 1.5, rough: 0.2 }),
      { shadow: false },
    );
    // Volume roller and media key.
    const roller = cx + 0.0238;
    b.rod('x', 0.0066, 0.0126, trim, roller, 0.0026, cy - 0.0022, { sides: 36 });
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      b.box(
        0.0112,
        0.0007,
        0.0007,
        k.steel,
        roller,
        0.0026 + Math.sin(a) * 0.0067,
        cy - 0.0022 + Math.cos(a) * 0.0067,
        { rx: -a, bevel: 0, shadow: false },
      );
    }
    b.box(0.0118, 0.0026, 0.0036, trim, roller, 0.003, cy + 0.0074, { bevel: 0.0006 });
    // Round profile button above the macro keys.
    const [mx, mz] = [-k.w / 2 + U / 2, -k.d / 2 + U / 2];
    b.lathe(
      'y',
      [
        [0.0082, 0],
        [0.0082, 0.0032],
        [0.0074, 0.004],
        [0.0001, 0.004],
      ],
      black,
      mx,
      0,
      mz,
      { sides: 40 },
    );
    b.add(new THREE.TorusGeometry(0.0086, 0.0005, 6, 48), assets.glow(0x8f7cff, 2.4), {
      rx: Math.PI / 2,
      x: mx,
      y: 0.0018,
      z: mz,
      shadow: false,
    });
    b.card(
      'y',
      0.00406,
      [mx - 0.005, mz - 0.005, mx + 0.005, mz + 0.005],
      assets.artwork('hex-logo', 128, 128, (ctx) => drawHexLogo(ctx, '#b9adff'), { glow: 1.2 }),
      { shadow: false },
    );

    drawSwitches(b, assets, k, {
      housing: assets.std(0x2a2c31, 0.5, 0.05),
      stem: assets.std(0x9b8cff, 0.5, 0),
    });
    caps(b, assets, k, capMaterial);

    // Front edge lettering, back socket, folding feet.
    b.card(
      'z',
      k.frontZ + 0.0003,
      [-0.021, -0.0125, 0.021, -0.0066],
      assets.decal('BUILDLAB', '#8b919b'),
      { shadow: false },
    );
    const backZ = k.cz - k.caseD / 2;
    usbSocket(b, assets, -0.06, k.ground(backZ) / 2 - 0.0035, backZ);
    for (const s of [-1, 1])
      b.span(
        [s * 0.14 - 0.02, k.ground(backZ + 0.02) + 0.0004, backZ + 0.012],
        [s * 0.14 + 0.02, k.ground(backZ + 0.02) + 0.005, backZ + 0.024],
        rubber,
        { bevel: 0.0008 },
      );
    for (const s of [-1, 1])
      b.span(
        [s * 0.15 - 0.016, k.ground(k.frontZ - 0.012) + 0.0001, k.frontZ - 0.018],
        [s * 0.15 + 0.016, k.ground(k.frontZ - 0.012) + 0.004, k.frontZ - 0.009],
        rubber,
        { bevel: 0.0008 },
      );
  });

  // Magnetic wrist rest with a stitched soft top.
  const z0 = k.frontZ + 0.0035;
  const depth = 0.066;
  const pad = (inset, y, r = 0.012 - inset) =>
    roundedRing(
      k.caseW - inset * 2,
      depth - inset * 2,
      Math.max(0.002, r),
      6,
      0,
      z0 + depth / 2,
    ).map(([x, z]) => [x, y(z), z]);
  const crown = (z) => 0.0165 - smooth(z, z0 + depth * 0.35, z0 + depth) * 0.0075;
  b.add(
    loftGeometry(
      creased(
        [
          pad(0.002, () => 0.0005),
          pad(0, () => 0.002),
          pad(0, () => 0.005),
          pad(0.0012, () => 0.0058),
        ],
        2,
      ),
      { start: true },
    ),
    black,
  );
  const leather = assets.grip('leather', 0x1d1e22, [0.012, 0.012], drawLeather, {
    rough: 0.78,
    relief: 1.1,
  });
  b.add(
    loftGeometry(
      [
        pad(0.0014, () => 0.0056),
        pad(0.0006, (z) => 0.0056 + (crown(z) - 0.0056) * 0.4),
        pad(0.0014, (z) => crown(z) - 0.0022),
        pad(0.0042, (z) => crown(z) - 0.0005),
        pad(0.0085, crown),
        pad(0.02, (z) => crown(z) + 0.0004),
      ],
      { end: true },
    ),
    leather,
  );
  const stitches = [];
  const seam = pad(0.0062, (z) => crown(z) + 0.0002, 0.006);
  seam.forEach((from, i) => {
    const to = seam[(i + 1) % seam.length];
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const count = Math.floor(length / 0.0042);
    for (let j = 0; j < count; j += 1) {
      const t = (j + 0.5) / count;
      const p = from.map((v, axis) => v + (to[axis] - v) * t);
      stitches.push(
        new THREE.Matrix4()
          .makeRotationY(-Math.atan2(to[2] - from[2], to[0] - from[0]))
          .setPosition(p[0], crown(p[2]) + 0.0002, p[2]),
      );
    }
  });
  b.repeat(new THREE.BoxGeometry(0.0027, 0.0006, 0.0006), assets.std(0x8f7cff, 0.7, 0), stitches, {
    shadow: false,
  });
  const logoZ = z0 + depth * 0.42;
  b.within({ y: 0.0171, z: logoZ, rx: 0.05 }, () =>
    b.card('y', 0.0001, [-0.026, -0.005, 0.026, 0.005], assets.decal('BUILDLAB', '#55585f'), {
      shadow: false,
    }),
  );

  // Braided cable.
  const plugZ = -k.d / 2 - k.margin.back;
  const plugY = 0.0175;
  usbPlug(b, assets, black, -0.06, plugY, plugZ);
  b.tube(
    [
      [-0.06, plugY, plugZ - 0.026],
      [-0.0595, 0.0125, plugZ - 0.045],
      [-0.045, 0.0028, plugZ - 0.066],
      [0.01, 0.0025, plugZ - 0.072],
      [0.07, 0.0025, plugZ - 0.05],
      [0.108, 0.003, plugZ - 0.044],
      [0.121, 0.0046, plugZ - 0.044],
    ],
    0.0024,
    assets.sleeve(0x2b2d33, 60),
    { segments: 60, sides: 10 },
  );
  usbEnd(b, assets, black, 0.12, plugZ - 0.044);
  const group = b.build();
  group.userData.tick = (time) => {
    clock.value = time;
  };
  return group;
}

function drawHexLogo(ctx, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  const at = (i, r) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    return [64 + Math.cos(a) * r, 64 + Math.sin(a) * r];
  };
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) ctx.lineTo(...at(i, 48));
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  for (const i of [1, 3, 5]) {
    ctx.moveTo(64, 64);
    ctx.lineTo(...at(i, 48));
  }
  ctx.stroke();
}

function drawOled(ctx, w, h) {
  ctx.fillStyle = '#020203';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e9f2ff';
  ctx.font = `700 46px ${MONO}`;
  ctx.fillText('0.4 mm', 26, 66);
  ctx.font = `500 25px ${MONO}`;
  ctx.fillStyle = '#9fb2cc';
  ctx.fillText('ACTUATION', 28, 106);
  ctx.fillText('PROFILE 2', 28, 150);
  // Travel of the last key presses.
  for (let i = 0; i < 17; i += 1) {
    const height = 18 + Math.abs(Math.sin(i * 1.3) * 74 + Math.cos(i * 0.6) * 26);
    ctx.fillStyle = i > 11 ? '#a797ff' : '#dfe9f8';
    ctx.fillRect(268 + i * 13, 152 - height, 8, height);
  }
}

function drawLeather(ctx, w, h) {
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i += 1)
    for (let j = 0; j < 9; j += 1) {
      const x = ((i + 0.5 + Math.sin(j * 5.1 + i * 2.3) * 0.28) * w) / 9;
      const y = ((j + 0.5 + Math.cos(i * 4.7 + j * 1.9) * 0.28) * h) / 9;
      const cell = ctx.createRadialGradient(x, y, 1, x, y, 8.5);
      cell.addColorStop(0, 'rgba(255,255,255,0.85)');
      cell.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cell;
      ctx.fillRect(x - 9, y - 9, 18, 18);
    }
}

/* ------------------------------------------------------------------ gasket-mounted compact boards */

// Case with walls around the keys, as on enthusiast boards; the plate lies in a deep opening.
function trayCase(b, k, { body, plate, rim = 0.0075, chamfer = 0.0022 }) {
  const opening = [k.margin.x - 0.0008, k.margin.back - 0.0008];
  const inner = (y, grow = 0) =>
    roundedRing(
      k.caseW - 2 * (opening[0] - grow),
      k.d + 0.0016 + grow * 2,
      0.0024 + grow,
      5,
      0,
      0,
    ).map(([x, z]) => [x, y, z]);
  const outer = shell(k, [
    [0.007, (z) => k.ground(z) + 0.0018],
    [0.0012, (z) => k.ground(z) + 0.0056],
    [0, (z) => k.ground(z) + 0.0072],
    [0, rim - chamfer],
    [chamfer, rim],
  ]);
  b.add(
    loftGeometry(
      creased([...outer, inner(rim, 0.0008), inner(rim - 0.0008), inner(-0.0002)], 1, 3, 4, 5, 6),
      {
        start: true,
      },
    ),
    body,
  );
  b.plate(
    'y',
    0,
    0.0014,
    [-k.w / 2 - 0.001, -k.d / 2 - 0.001, k.w / 2 + 0.001, k.d / 2 + 0.001, 0.002],
    [],
    plate,
  );
  return { opening };
}

/* ------------------------------------------------------------------ Pastel Mechanical */

export function buildPastelKeyboard(assets) {
  const b = new PartBuilder();
  const layout = compact(true);
  const k = {
    ...board(assets, 'pastel', layout, {
      margin: { x: 0.0098, front: 0.0098, back: 0.0112 },
      tilt: 0.1,
      thickness: 0.0128,
      corner: 0.0135,
      caps: { taper: 0.0046, dish: 0.0011, spherical: true },
    }),
    steel: assets.std(0xc9b48a, 0.3, 0.9),
  };
  const cream = assets.coat(0xe9e2d1, { rough: 0.5, metal: 0.05 });
  const mint = assets.coat(0x7fcdbb, { rough: 0.42, metal: 0.25 });
  const brass = assets.satin(0xe0b866, { rough: 0.34, metal: 0.82 });
  const rubber = assets.std(0x4b5450, 0.9, 0);
  const width = coarse() ? 2048 : 3072;
  const palette = {
    letters: ['#f3ecdc', '#4f7f75'],
    mod: ['#84cdbc', '#f7f3e6'],
    function: ['#b9e2d6', '#3f7468'],
    accent: ['#f2a07c', '#fff6ea'],
    arrow: ['#f6cf83', '#7b5a20'],
    space: ['#a9dccf', '#ffffff'],
  };
  const legend = (ctx, key, r, mm, color) => {
    const { label } = key;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const [x, y] = [r.x + r.w / 2, r.y + r.h * 0.46];
    if (isSymbol(label)) return drawSymbol(ctx, label, x, y, mm * 5.4);
    const pair = label.length === 2 && !/[A-Z]/.test(label);
    if (pair) {
      ctx.font = `700 ${mm * 3.7}px ${FONT}`;
      ctx.fillText(label[1], x, y - mm * 2.5);
      ctx.fillText(label[0], x, y + mm * 2.4);
    } else {
      ctx.font = `700 ${mm * (label.length === 1 ? 5.4 : 3.1)}px ${FONT}`;
      ctx.fillText(label.length > 1 && !/^F\d/.test(label) ? label.toLowerCase() : label, x, y);
    }
    return null;
  };
  const style = (key) => palette[key.kind] || palette.letters;
  const capMaterial = assets.custom('pastel-caps', (texture) => {
    const paint = (ctx, key, r, mm) => {
      const [face, ink] = style(key);
      ctx.fillStyle = face;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (key.kind === 'space') drawHills(ctx, r, mm);
      else legend(ctx, key, r, mm, ink);
    };
    return new THREE.MeshStandardMaterial({
      map: texture(...k.picture('caps', width, paint, () => {})),
      roughness: 0.68,
      metalness: 0,
    });
  });

  b.within({ y: k.lift, rx: k.tilt }, () => {
    trayCase(b, k, {
      body: cream,
      plate: assets.std(0xf6f1e4, 0.5, 0.1),
      rim: 0.0078,
      chamfer: 0.0026,
    });
    // Mint waistline between the two halves of the case.
    b.add(
      loftGeometry(
        creased(
          shell(k, [
            [0.0004, -0.0052],
            [-0.0005, -0.0048],
            [-0.0005, -0.0026],
            [0.0004, -0.0022],
          ]),
          1,
          2,
        ),
      ),
      mint,
    );
    b.card(
      'y',
      0.0002,
      [-k.w / 2, -k.d / 2, k.w / 2, k.d / 2],
      assets.screen(
        'pastel-under',
        512,
        200,
        (ctx, w, h) => {
          ctx.fillStyle = '#c9b99a';
          ctx.fillRect(0, 0, w, h);
        },
        { intensity: 0.8, rough: 0.7 },
      ),
      { shadow: false },
    );
    drawSwitches(b, assets, k, {
      housing: assets.std(0xe7efe9, 0.35, 0),
      stem: assets.std(0xf2a07c, 0.5, 0),
    });
    caps(b, assets, k, capMaterial);
    knob(b, assets, k, brass, mint);
    // Badge on the front lip, switch and socket at the back.
    b.card(
      'y',
      0.00805,
      [-k.caseW / 2 + 0.016, k.d / 2 + 0.0024, -k.caseW / 2 + 0.044, k.d / 2 + 0.0076],
      assets.decal('BUILDLAB', '#8c9c93'),
      { shadow: false },
    );
    const backZ = k.cz - k.caseD / 2;
    const portY = k.ground(backZ) * 0.42;
    usbSocket(b, assets, -0.098, portY, backZ);
    b.span(
      [-0.076, portY - 0.0032, backZ - 0.0003],
      [-0.056, portY + 0.0032, backZ + 0.004],
      rubber,
      { bevel: 0.0004 },
    );
    b.box(0.008, 0.0044, 0.003, mint, -0.071, portY, backZ - 0.0012, { bevel: 0.0005 });
    // Receiver parked in its slot.
    b.box(0.0155, 0.0076, 0.004, mint, -0.03, portY, backZ - 0.0008, { bevel: 0.0009 });
    for (const s of [-1, 1])
      for (const z of [k.frontZ - 0.016, backZ + 0.016])
        b.rod('y', 0.0052, 0.003, rubber, s * (k.caseW / 2 - 0.022), k.ground(z) + 0.0016, z, {
          sides: 24,
          rx: 0,
        });
  });
  return b.build();
}

// Machined volume knob in the corner of the function row.
function knob(b, assets, k, brass, ring) {
  const x = k.w / 2 - U / 2;
  const z = -k.d / 2 + U / 2;
  const profile = [
    [0.0084, 0],
    [0.0088, 0.0006],
    [0.0088, 0.0112],
    [0.008, 0.0122],
    [0.0062, 0.0122],
    [0.0052, 0.0116],
    [0.0001, 0.0116],
  ];
  // Profiles are listed twice where an edge should stay crisp.
  b.lathe(
    'y',
    [
      [0.0096, 0],
      [0.0096, 0.0012],
      [0.0088, 0.0016],
    ],
    ring,
    x,
    0.0006,
    z,
    { sides: 44 },
  );
  b.lathe(
    'y',
    profile.flatMap((p, i) => (i === 3 || i === 4 ? [p, p] : [p])),
    brass,
    x,
    0.002,
    z,
    { sides: 44 },
  );
  const ridges = [];
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    ridges.push(
      new THREE.Matrix4()
        .makeRotationY(-a)
        .setPosition(x + Math.cos(a) * 0.0088, 0.0083, z + Math.sin(a) * 0.0088),
    );
  }
  b.repeat(new THREE.BoxGeometry(0.0007, 0.0086, 0.0006), brass, ridges);
  b.box(0.0008, 0.0003, 0.0036, assets.std(0xfffaf0, 0.5, 0), x, 0.0142, z - 0.0066, {
    bevel: 0,
    shadow: false,
  });
}

// Rolling hills with a low sun, printed on the space bar.
function drawHills(ctx, r, mm) {
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  sky.addColorStop(0, '#fbe9cf');
  sky.addColorStop(1, '#f7c9a6');
  ctx.fillStyle = sky;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#f2a07c';
  ctx.beginPath();
  ctx.arc(r.x + r.w * 0.7, r.y + r.h * 0.44, mm * 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  for (const [x, y, s] of [
    [0.16, 0.3, 1],
    [0.42, 0.24, 0.8],
    [0.88, 0.26, 0.9],
  ])
    for (const [dx, radius] of [
      [-2.3, 1.1],
      [0, 1.7],
      [2.2, 1.2],
    ]) {
      ctx.beginPath();
      ctx.arc(r.x + r.w * x + dx * mm * s, r.y + r.h * y, radius * mm * s, Math.PI, 0);
      ctx.fill();
    }
  [
    ['#bfe5da', 0.52, 0.09, 2.1, 0.4],
    ['#8fd3c3', 0.62, 0.08, 3.1, 1.7],
    ['#62b5a3', 0.74, 0.06, 4.3, 3.1],
  ].forEach(([color, base, height, waves, phase]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + r.h);
    for (let i = 0; i <= 60; i += 1)
      ctx.lineTo(
        r.x + (r.w * i) / 60,
        r.y + r.h * (base + Math.sin((i / 60) * Math.PI * waves + phase) * height),
      );
    ctx.lineTo(r.x + r.w, r.y + r.h);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------ Sakura Pink */

const KANA = Object.fromEntries(
  [...'QWERTYUIOPASDFGHJKLZXCVBNM'].map((letter, i) => [
    letter,
    'たていすかんなにらせちとしはきくまのりつさそひこみも'[i],
  ]),
);

export function buildSakuraKeyboard(assets) {
  const b = new PartBuilder();
  const layout = compact(false);
  const k = {
    ...board(assets, 'sakura', layout, {
      margin: { x: 0.0092, front: 0.0092, back: 0.0092 },
      tilt: 0.115,
      thickness: 0.0132,
      corner: 0.0042,
      caps: { taper: 0.0055, dish: 0.0009 },
    }),
    steel: assets.std(0xd9b6a8, 0.3, 0.9),
  };
  const pink = assets.coat(0xe59fb0, { rough: 0.36, metal: 0.45, grain: 0.12 });
  const gold = assets.satin(0xe8b295, { rough: 0.34, metal: 0.82 });
  const rubber = assets.std(0x6b4650, 0.9, 0);
  const width = coarse() ? 2048 : 3072;
  const mods = new Set(['mod', 'arrow']);
  const paint = (ctx, key, r, mm) => {
    const { label } = key;
    const dark = mods.has(key.kind);
    if (dark) {
      ctx.fillStyle = 'rgba(224,122,148,0.72)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    if (key.kind === 'accent') {
      ctx.fillStyle = '#c9415f';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    const ink = dark || key.kind === 'accent' ? '#fff4f3' : '#8c3550';
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const left = r.x + mm * 4.1;
    const top = r.y + mm * 5.3;
    if (label === 'Enter') {
      drawBlossom(ctx, r.x + r.w - mm * 9.5, r.y + r.h * 0.45, mm * 4.6, '#ffd9df', '#c9415f', 0.3);
    }
    if (isSymbol(label)) drawSymbol(ctx, label, r.x + r.w / 2, r.y + mm * 8, mm * 5.8);
    else if (label.length === 2 && !/[A-Z]/.test(label)) {
      ctx.font = `600 ${mm * 3.6}px ${FONT}`;
      ctx.fillText(label[1], left, top);
      ctx.fillText(label[0], left, top + mm * 4.8);
    } else if (label.length === 1) {
      ctx.font = `600 ${mm * 4.9}px ${FONT}`;
      ctx.fillText(label, left, top + mm * 0.4);
      ctx.font = `500 ${mm * 3.5}px "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(KANA[label] || '', r.x + r.w - mm * 4, top + mm * 5.6);
    } else {
      ctx.font = `600 ${mm * 3}px ${FONT}`;
      ctx.fillText(label, left, top);
    }
  };
  const capMaterial = assets.custom(
    'sakura-caps',
    (texture) =>
      new THREE.MeshStandardMaterial({
        map: texture(...k.picture('caps', width, paint, drawSakuraBranch)),
        roughness: 0.64,
        metalness: 0,
      }),
  );

  b.within({ y: k.lift, rx: k.tilt }, () => {
    trayCase(b, k, { body: pink, plate: gold, rim: 0.0072, chamfer: 0.0018 });
    drawSwitches(b, assets, k, {
      housing: assets.std(0xf6dfe2, 0.35, 0),
      stem: assets.std(0xc9415f, 0.5, 0),
    });
    caps(b, assets, k, capMaterial);
    // Rose-gold line inlaid round the case, and an engraved badge at the back edge.
    b.add(
      loftGeometry(
        creased(
          shell(k, [
            [0.0003, -0.0008],
            [-0.0003, -0.0005],
            [-0.0003, 0.0006],
            [0.0003, 0.0009],
          ]),
          1,
          2,
        ),
      ),
      gold,
    );
    const backZ = k.cz - k.caseD / 2;
    b.card(
      'y',
      0.00745,
      [k.caseW / 2 - 0.05, backZ + 0.0022, k.caseW / 2 - 0.022, backZ + 0.0074],
      assets.decal('BUILDLAB', '#b3566f'),
      { shadow: false },
    );
    // Weight in the underside.
    const weight = (z) => k.ground(z) + 0.0012;
    b.add(
      loftGeometry(
        creased(
          [
            roundedRing(0.2, 0.05, 0.006, 5, 0, k.cz).map(([x, z]) => [x, weight(z), z]),
            roundedRing(0.202, 0.052, 0.007, 5, 0, k.cz).map(([x, z]) => [x, weight(z) + 0.002, z]),
          ],
          0,
        ),
        { start: true },
      ),
      gold,
    );
    for (const s of [-1, 1])
      for (const z of [k.frontZ - 0.014, backZ + 0.014])
        b.rod('y', 0.0052, 0.003, rubber, s * (k.caseW / 2 - 0.02), k.ground(z) + 0.0016, z, {
          sides: 24,
        });
  });
  coiledCable(b, assets, k, gold);
  return b.build();
}

// Coiled cable with a metal connector, lying behind the board.
function coiledCable(b, assets, k, metal) {
  const backZ = k.cz - k.caseD / 2;
  const y = 0.0165;
  const sleeve = assets.sleeve(0xe89aac, 260);
  usbPlug(b, assets, metal, -0.09, y, backZ - 0.001);
  const coilZ = backZ - 0.047;
  const radius = 0.0068;
  const wire = 0.0021;
  const [from, to] = [-0.052, 0.062];
  const turns = 24;
  const floor = radius + wire;
  const points = [
    [-0.09, y, backZ - 0.03],
    [-0.0895, y - 0.002, backZ - 0.041],
    [-0.08, floor + 0.0045, coilZ - 0.004],
    [-0.064, floor + radius * 0.96, coilZ - 0.0012],
  ];
  const steps = turns * 14;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    points.push([
      from + ((to - from) * i) / steps,
      floor + Math.cos(a) * radius,
      coilZ + Math.sin(a) * radius,
    ]);
  }
  points.push([to + 0.008, floor + radius * 0.5, coilZ], [to + 0.017, floor, coilZ]);
  b.tube(points, wire, sleeve, { segments: steps + 40, sides: 7 });
  // Aviator connector: two knurled halves.
  const cx = to + 0.017;
  const ring = (r, h) => [r, h];
  b.lathe(
    'x',
    [
      ring(0.0024, 0),
      ring(0.0042, 0.002),
      ring(0.0056, 0.004),
      ring(0.0062, 0.0042),
      ring(0.0062, 0.0145),
      ring(0.0052, 0.015),
      ring(0.0052, 0.017),
      ring(0.0066, 0.0174),
      ring(0.0066, 0.0275),
      ring(0.0054, 0.029),
      ring(0.0034, 0.0345),
      ring(0.0024, 0.036),
    ].flatMap((p) => [p, p]),
    metal,
    cx,
    floor,
    coilZ,
    { sides: 28 },
  );
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    b.box(
      0.0082,
      0.0006,
      0.0006,
      metal,
      cx + 0.0225,
      floor + Math.sin(a) * 0.0066,
      coilZ + Math.cos(a) * 0.0066,
      { rx: -a, bevel: 0, shadow: false },
    );
  }
  b.tube(
    [
      [cx + 0.035, floor, coilZ],
      [cx + 0.043, floor - 0.0015, coilZ - 0.001],
      [cx + 0.053, 0.0028, coilZ - 0.008],
      [cx + 0.055, 0.0024, coilZ - 0.02],
      [cx + 0.045, 0.0024, coilZ - 0.031],
      [cx + 0.028, 0.0026, coilZ - 0.034],
      [cx + 0.012, 0.0036, coilZ - 0.0335],
      [cx + 0.002, 0.0046, coilZ - 0.0335],
    ],
    0.002,
    assets.sleeve(0xe89aac, 40),
    { segments: 50, sides: 8 },
  );
  usbEnd(b, assets, metal, cx + 0.003, coilZ - 0.0335, Math.PI);
}

function drawBlossom(ctx, x, y, size, petal, heart, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i += 1) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(size * 0.62, -size * 0.25, size * 0.5, -size * 0.95, size * 0.13, -size);
    ctx.lineTo(0, -size * 0.82);
    ctx.lineTo(-size * 0.13, -size);
    ctx.bezierCurveTo(-size * 0.5, -size * 0.95, -size * 0.62, -size * 0.25, 0, 0);
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.strokeStyle = heart;
  ctx.lineWidth = Math.max(1, size * 0.05);
  for (let i = 0; i < 10; i += 1) {
    ctx.rotate(Math.PI / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -size * 0.38, size * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// One picture across all keycaps: a blossoming branch over a pale pink sky.
function drawSakuraBranch(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, w * 0.35, h);
  sky.addColorStop(0, '#fff3f1');
  sky.addColorStop(0.55, '#fde2e4');
  sky.addColorStop(1, '#f9c5cf');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Mount Fuji, wide and low, mostly on the space bar.
  ctx.fillStyle = '#eba4b5';
  ctx.beginPath();
  ctx.moveTo(w * 0.17, h);
  ctx.quadraticCurveTo(w * 0.33, h * 0.94, w * 0.39, h * 0.8);
  ctx.lineTo(w * 0.45, h * 0.8);
  ctx.quadraticCurveTo(w * 0.51, h * 0.94, w * 0.67, h);
  ctx.fill();
  ctx.fillStyle = '#fff8f6';
  ctx.beginPath();
  ctx.moveTo(w * 0.375, h * 0.845);
  ctx.lineTo(w * 0.39, h * 0.8);
  ctx.lineTo(w * 0.45, h * 0.8);
  ctx.lineTo(w * 0.466, h * 0.85);
  ctx.lineTo(w * 0.442, h * 0.838);
  ctx.lineTo(w * 0.425, h * 0.872);
  ctx.lineTo(w * 0.41, h * 0.842);
  ctx.lineTo(w * 0.394, h * 0.866);
  ctx.fill();
  const branch = (points, from, to) => {
    ctx.strokeStyle = '#8a4350';
    ctx.lineCap = 'round';
    for (let i = 0; i + 1 < points.length; i += 1) {
      ctx.lineWidth = w * (from + ((to - from) * i) / points.length);
      ctx.beginPath();
      ctx.moveTo(points[i][0] * w, points[i][1] * h);
      ctx.lineTo(points[i + 1][0] * w, points[i + 1][1] * h);
      ctx.stroke();
    }
  };
  branch(
    [
      [1.02, 0.02],
      [0.92, 0.1],
      [0.82, 0.13],
      [0.72, 0.25],
      [0.6, 0.29],
      [0.5, 0.42],
      [0.4, 0.45],
    ],
    0.009,
    0.0025,
  );
  branch(
    [
      [0.82, 0.13],
      [0.74, 0.08],
      [0.64, 0.1],
      [0.56, 0.05],
    ],
    0.005,
    0.002,
  );
  branch(
    [
      [0.72, 0.25],
      [0.7, 0.4],
      [0.62, 0.55],
      [0.6, 0.66],
    ],
    0.0045,
    0.0018,
  );
  const flowers = [
    [0.93, 0.13, 1.1],
    [0.84, 0.05, 0.9],
    [0.86, 0.22, 1],
    [0.76, 0.17, 1.25],
    [0.69, 0.28, 1.1],
    [0.64, 0.09, 0.85],
    [0.56, 0.06, 0.8],
    [0.59, 0.33, 1.2],
    [0.7, 0.43, 0.95],
    [0.5, 0.41, 1],
    [0.63, 0.55, 1.05],
    [0.41, 0.46, 0.85],
    [0.6, 0.68, 0.8],
    [0.8, 0.36, 0.75],
  ];
  flowers.forEach(([x, y, s], i) =>
    drawBlossom(
      ctx,
      x * w,
      y * h,
      s * w * 0.025,
      i % 3 ? '#ee8fa6' : '#f8b4c2',
      '#c9415f',
      i * 1.3,
    ),
  );
  // Loose petals drifting to the left.
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 0.377) % 1) * w * 0.6;
    const y = ((i * 0.618) % 1) * h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i * 2.1);
    ctx.fillStyle = i % 2 ? '#f09db0' : '#e8869d';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.0062, w * 0.0034, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
