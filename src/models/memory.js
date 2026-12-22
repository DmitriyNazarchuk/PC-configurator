// Memory modules and M.2 drives.
import * as THREE from 'three';
import { RAM_LIFT, ramStyle } from './part-specs.js';
import { canvasMaterial } from './kit.js';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const HALF = 0.0665; // half the length of a module
const SANS = '"Segoe UI", Arial, sans-serif';

/* ------------------------------------------------------------------ memory */

// Module axes: x along the module, y from the contacts up, z out of its front face.
export function buildRam(ram, layout, assets) {
  const style = ramStyle(ram);
  const stick = new PartBuilder();
  const c = {
    b: stick,
    ram,
    style,
    assets,
    top: style.height,
    m: {
      pcb: assets.std(0x15181a, 0.55, 0.12),
      gold: assets.std(0xc9a54b, 0.3, 0.9),
      chip: assets.std(0x17181b, 0.45, 0.15),
      body: assets.coat(style.body, { rough: 0.44, metal: 0.45, grain: 0.05 }),
      deep: assets.std(0x0c0d0f, 0.6, 0.2),
      trim: assets.satin(style.trim, { rough: 0.34, metal: 0.8 }),
    },
  };
  circuit(c);
  SPREADERS[style.model](c);

  // Two sticks go into the second slot of each channel, four fill the board.
  const count = Number((ram.specs || '').match(/(\d+)\s*[×x]/)?.[1]) || 2;
  const slots = count >= 4 ? [0, 1, 2, 3] : [1, 3];
  const b = new PartBuilder();
  // Stand the module on the board: its length runs down the slot and its front faces the case front.
  const stand = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 0, 0),
  );
  b.array(
    stick,
    slots.map((slot) =>
      stand.clone().setPosition(layout.at(layout.ramU[slot], layout.ramV + HALF, RAM_LIFT)),
    ),
  );
  return b.build();
}

function circuit({ b, m, top }) {
  // DDR5 board with its off-centre key notch.
  const outline = [
    [-HALF, 0],
    [-0.0025, 0],
    [-0.0025, 0.0038],
    [-0.0003, 0.0038],
    [-0.0003, 0],
    [HALF, 0],
    [HALF, Math.min(top - 0.0045, 0.031)],
    [-HALF, Math.min(top - 0.0045, 0.031)],
  ];
  b.plate('z', 0.0006, 0.0012, { points: outline }, [], m.pcb);
  const contact = new THREE.BoxGeometry(0.0006, 0.0028, 0.0014);
  const contacts = [];
  for (let x = -HALF + 0.003; x < HALF - 0.002; x += 0.0017)
    if (x < -0.0032 || x > 0.0004) contacts.push(contact.clone().translate(x, 0.0016, 0));
  contacts.forEach((geometry) => b.add(geometry, m.gold, { shadow: false }));
  contact.dispose();
  // Memory chips and the power controller peek out below the spreader.
  for (const s of SIDES)
    for (let i = 0; i < 8; i += 1)
      b.box(
        0.0095,
        0.012,
        0.0011,
        m.chip,
        (i - 3.5) * 0.0152 + (i < 4 ? -0.0016 : 0.0016),
        0.0108,
        s * 0.0011,
        {
          bevel: 0.0002,
          shadow: false,
        },
      );
}

/** The same drawing on both faces of the module. */
function bothFaces({ b }, draw) {
  for (const ry of [0, Math.PI]) b.within({ ry }, () => draw(ry ? -1 : 1));
}

function lettering(
  c,
  rows,
  [x0, y0, x1, y1],
  color = '#eef1f4',
  { align = 'left', italic = false } = {},
) {
  const width = 512;
  const height = Math.round((width * (y1 - y0)) / (x1 - x0));
  const material = canvasMaterial(
    width,
    height,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      rows.forEach(([text, y, size, tone, weight = 800], i) => {
        ctx.fillStyle = tone || color;
        ctx.font = `${italic && !i ? 'italic ' : ''}${weight} ${Math.round(size * h)}px ${SANS}`;
        ctx.letterSpacing = `${Math.round(size * h * 0.05)}px`;
        ctx.fillText(text, align === 'left' ? 2 : w / 2, y * h, w - 4);
      });
    },
    { transparent: true, roughness: 0.4, metalness: 0.2 },
  );
  return (z) => bothFaces(c, () => c.b.card('z', z, [x0, y0, x1, y1], material, { shadow: false }));
}

const speed = (ram) => (ram.specs || '').match(/DDR5-\d+/)?.[0] || 'DDR5';

const SPREADERS = {
  // After Kingston FURY Beast: a low spreader with stepped, angular cut-outs.
  fury(c) {
    const { b, m, top } = c;
    const outline = [
      [-HALF, 0.0062],
      [HALF, 0.0062],
      [HALF, top - 0.004],
      [HALF - 0.006, top],
      [0.036, top],
      [0.0325, top - 0.0034],
      [0.012, top - 0.0034],
      [0.0085, top],
      [-0.0085, top],
      [-0.012, top - 0.0034],
      [-0.0325, top - 0.0034],
      [-0.036, top],
      [-HALF + 0.006, top],
      [-HALF, top - 0.004],
    ];
    bothFaces(c, () => {
      b.plate('z', 0.0034, 0.0014, { points: outline, radius: 0.0008 }, [], m.body, {
        bevel: 0.0004,
      });
      b.plate(
        'z',
        0.0039,
        0.0009,
        {
          points: [
            [-0.058, 0.0095],
            [0.03, 0.0095],
            [0.0375, 0.018],
            [0.0315, 0.0275],
            [-0.052, 0.0275],
            [-0.058, 0.021],
          ],
          radius: 0.001,
        },
        [],
        m.body,
        { bevel: 0.0003 },
      );
      for (let i = 0; i < 4; i += 1)
        b.within({ x: 0.0425 + i * 0.0052, y: 0.0185, z: 0.0035, rz: -0.38 }, () =>
          b.box(0.0017, 0.0165, 0.0008, m.deep, 0, 0, 0, { bevel: 0, shadow: false }),
        );
    });
    b.span([-HALF + 0.004, top - 0.0072, -0.0022], [HALF - 0.004, top - 0.004, 0.0022], m.body);
    lettering(
      c,
      [
        ['FURY', 0.38, 0.62, '#f1f3f5', 900],
        ['Kingston  ·  Beast', 0.83, 0.22, '#a7adb5', 600],
      ],
      [-0.054, 0.0105, 0.0, 0.0265],
      '#f1f3f5',
      { italic: true },
    )(0.00395);
    lettering(
      c,
      [[speed(c.ram), 0.5, 0.8, '#a7adb5', 600]],
      [0.006, 0.0118, 0.031, 0.0148],
    )(0.00395);
  },

  // After G.Skill Flare X5: low and matte, with two offset blades.
  flare(c) {
    const { b, m, top } = c;
    bothFaces(c, () => {
      b.plate(
        'z',
        0.0032,
        0.0012,
        {
          points: [
            [-HALF, 0.006],
            [HALF, 0.006],
            [HALF, top - 0.001],
            [HALF - 0.001, top],
            [-HALF + 0.001, top],
            [-HALF, top - 0.001],
          ],
        },
        [],
        m.body,
        { bevel: 0.0003 },
      );
      b.plate(
        'z',
        0.0039,
        0.001,
        {
          points: [
            [-HALF + 0.002, 0.0085],
            [0.004, 0.0085],
            [0.019, top - 0.003],
            [-HALF + 0.002, top - 0.003],
          ],
          radius: 0.0007,
        },
        [],
        m.body,
        { bevel: 0.0003 },
      );
      b.plate(
        'z',
        0.0039,
        0.001,
        {
          points: [
            [0.0085, 0.0085],
            [HALF - 0.002, 0.0085],
            [HALF - 0.002, top - 0.003],
            [0.0235, top - 0.003],
          ],
          radius: 0.0007,
        },
        [],
        m.trim,
        { bevel: 0.0003 },
      );
      for (let i = 0; i < 6; i += 1)
        b.box(0.027, 0.0005, 0.0003, m.deep, 0.0465, 0.0125 + i * 0.0032, 0.0039, {
          bevel: 0,
          shadow: false,
        });
    });
    b.span([-HALF + 0.002, top - 0.0045, -0.002], [HALF - 0.002, top - 0.0006, 0.002], m.body);
    lettering(
      c,
      [
        ['G.SKILL', 0.34, 0.5],
        ['FLARE X5', 0.8, 0.28, '#9aa1aa', 600],
      ],
      [-0.059, 0.011, -0.015, 0.0265],
    )(0.00395);
  },

  // After Corsair Vengeance: a perforated triangular pattern and a champagne stripe.
  vengeance(c) {
    const { b, m, top } = c;
    const vents = [];
    for (let i = 0; i < 9; i += 1) {
      const x = 0.0155 + i * 0.0052;
      const up = i % 2 ? 1 : -1;
      vents.push({
        points: [
          [x - 0.0036, 0.0195 - up * 0.0052],
          [x + 0.0036, 0.0195 - up * 0.0052],
          [x, 0.0195 + up * 0.0056],
        ],
        radius: 0.0007,
      });
    }
    bothFaces(c, () => {
      b.plate(
        'z',
        0.0035,
        0.0014,
        {
          points: [
            [-HALF, 0.006],
            [HALF, 0.006],
            [HALF, top - 0.0075],
            [HALF - 0.0075, top],
            [-HALF + 0.0075, top],
            [-HALF, top - 0.0075],
          ],
          radius: 0.001,
        },
        vents,
        m.body,
        { bevel: 0.0004, curve: 3 },
      );
      b.surface('z', 0.0022, [0.01, 0.012, 0.062, 0.027], [], m.trim, { shadow: false });
      b.box(0.118, 0.0011, 0.0006, m.trim, 0, 0.0088, 0.0036, { bevel: 0.0002, shadow: false });
      for (const s of SIDES)
        b.within({ x: s * 0.0605, y: top - 0.0046, z: 0.0035, rz: -s * 0.78 }, () =>
          b.box(0.009, 0.0009, 0.0006, m.trim, 0, 0, 0, { bevel: 0.0002, shadow: false }),
        );
    });
    b.span([-HALF + 0.008, top - 0.005, -0.0024], [HALF - 0.008, top - 0.0008, 0.0024], m.body);
    lettering(
      c,
      [
        ['CORSAIR', 0.32, 0.4, '#c5cad1', 700],
        ['VENGEANCE', 0.74, 0.44, '#eef1f4', 800],
      ],
      [-0.058, 0.0125, 0.0055, 0.0275],
    )(0.0036);
  },

  // After T-Force Delta RGB: wings over a faceted, full-length diffuser.
  delta(c) {
    const { b, m, top } = c;
    const low = top - 0.0125;
    const light = assetsRainbow(c);
    bothFaces(c, () => {
      b.plate(
        'z',
        0.0034,
        0.0014,
        {
          points: [
            [-HALF, 0.006],
            [HALF, 0.006],
            [HALF, low + 0.0085],
            [HALF - 0.022, low + 0.0085],
            [0.0205, low - 0.0025],
            [-0.0205, low - 0.0025],
            [-HALF + 0.022, low + 0.0085],
            [-HALF, low + 0.0085],
          ],
          radius: 0.0006,
        },
        [],
        m.body,
        { bevel: 0.0004 },
      );
      // Stealth-wing facets.
      for (const s of SIDES)
        b.plate(
          'z',
          0.0041,
          0.0012,
          {
            points: [
              [s * 0.017, 0.0092],
              [s * (HALF - 0.0035), 0.0092],
              [s * (HALF - 0.0035), low + 0.0058],
              [s * (HALF - 0.0205), low + 0.0058],
              [s * 0.0265, low - 0.0022],
            ],
            radius: 0.0006,
          },
          [],
          s > 0 ? m.trim : m.body,
          { bevel: 0.0004 },
        );
    });
    // Diffuser: lit prism that shows through the V between the wings and along the top.
    const prism = new THREE.ExtrudeGeometry(
      new THREE.Shape(
        [
          [-0.0031, low - 0.001],
          [0.0031, low - 0.001],
          [0.0031, top - 0.0028],
          [0.0014, top],
          [-0.0014, top],
          [-0.0031, top - 0.0028],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
      { depth: HALF * 2 - 0.0016, bevelEnabled: false },
    );
    prism.rotateY(Math.PI / 2).translate(-HALF + 0.0008, 0, 0);
    const { position } = prism.attributes;
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i += 1)
      uv.set([position.getX(i) / (HALF * 2) + 0.5, 0.5], i * 2);
    prism.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    b.add(prism, light, { uv: 'keep' });
    lettering(c, [['T-FORCE', 0.5, 0.72]], [-0.056, 0.0115, -0.023, 0.0185])(0.00415);
    lettering(c, [['DELTA', 0.5, 0.72, '#23262a']], [0.027, 0.0115, 0.056, 0.0185])(0.00415);
  },

  // After G.Skill Trident Z5 Neo: brushed aluminium, a dark inlay and a finned crown.
  trident(c) {
    const { b, m, assets, top } = c;
    const gloss = assets.std(0x0d0e11, 0.16, 0.4);
    bothFaces(c, () => {
      b.plate(
        'z',
        0.0036,
        0.0016,
        {
          points: [
            [-HALF, 0.006],
            [HALF, 0.006],
            [HALF, top - 0.013],
            [HALF - 0.012, top - 0.0065],
            [-HALF + 0.012, top - 0.0065],
            [-HALF, top - 0.013],
          ],
          radius: 0.0008,
        },
        [],
        assets.satin(0xa3a8af, { rough: 0.32, metal: 0.88 }),
        { bevel: 0.0005 },
      );
      b.plate(
        'z',
        0.0041,
        0.0009,
        {
          points: [
            [-HALF + 0.0035, 0.0165],
            [HALF - 0.012, 0.0165],
            [HALF - 0.0035, 0.0225],
            [HALF - 0.0035, 0.0265],
            [-HALF + 0.012, 0.0265],
            [-HALF + 0.0035, 0.0205],
          ],
          radius: 0.0006,
        },
        [],
        gloss,
        { bevel: 0.0003 },
      );
      for (const s of SIDES)
        b.within({ x: s * 0.0575, y: 0.0115, z: 0.0037, rz: s * 0.7 }, () =>
          b.box(0.0011, 0.0095, 0.0006, m.trim, 0, 0, 0, { bevel: 0.0002, shadow: false }),
        );
    });
    // Crown with a split ridge.
    for (const s of SIDES)
      b.plate(
        'z',
        s * 0.0021 + 0.0011,
        0.0022,
        {
          points: [
            [-HALF + 0.009, top - 0.0095],
            [HALF - 0.009, top - 0.0095],
            [HALF - 0.013, top],
            [0.017, top],
            [0.0125, top - 0.0028],
            [-0.0125, top - 0.0028],
            [-0.017, top],
            [-HALF + 0.013, top],
          ],
          radius: 0.0006,
        },
        [],
        m.body,
        { bevel: 0.0004 },
      );
    b.span([-HALF + 0.014, top - 0.0075, -0.0011], [HALF - 0.014, top - 0.0022, 0.0011], gloss);
    lettering(
      c,
      [['TRIDENT Z5 NEO', 0.52, 0.62, '#e8ebef', 700]],
      [-0.053, 0.0175, 0.004, 0.0255],
    )(0.00415);
    lettering(c, [['G.SKILL', 0.52, 0.66, '#2c3036', 800]], [0.022, 0.0085, 0.05, 0.0145])(0.00365);
  },
};

function assetsRainbow({ assets }) {
  return assets.glowing('rainbow', 256, 4, (ctx, w, h) => {
    const rainbow = ctx.createLinearGradient(0, 0, w, 0);
    ['#ff2f62', '#ff9a1f', '#5dff86', '#22c8ff', '#6f55ff', '#ff36cc'].forEach((color, i, all) =>
      rainbow.addColorStop(i / (all.length - 1), color),
    );
    ctx.fillStyle = rainbow;
    ctx.fillRect(0, 0, w, h);
  });
}

/* ------------------------------------------------------------------ M.2 drives */

const DRIVES = {
  'ssd-samsung-990-evo-1tb': {
    maker: 'SAMSUNG',
    line: '990 EVO Plus',
    bg: '#17181b',
    band: '#2f6fd6',
    pcb: 0x0f1a14,
    layout: 'band',
  },
  'ssd-samsung-990-pro-4tb': {
    maker: 'SAMSUNG',
    line: '990 PRO',
    bg: '#0c0d0f',
    band: '#d4322c',
    pcb: 0x101113,
    layout: 'block',
  },
  'ssd-wd-sn850x-2tb': {
    maker: 'WD_BLACK',
    line: 'SN850X',
    bg: '#0d0e10',
    band: '#f0f1f3',
    pcb: 0x0e0f11,
    layout: 'frame',
  },
  'ssd-crucial-t500-2tb': {
    maker: 'crucial',
    line: 'T500',
    bg: '#111827',
    band: '#2aa6df',
    pcb: 0x0f1012,
    layout: 'wave',
  },
  'ssd-kingston-nv3-1tb': {
    maker: 'Kingston',
    line: 'NV3',
    bg: '#e9ebee',
    band: '#c8202f',
    pcb: 0x103a63,
    layout: 'light',
  },
};

// Drive axes: x from the connector to the screw, y across, z out of the motherboard.
export function buildStorage(storage, layout, assets) {
  const b = new PartBuilder();
  const drive = DRIVES[storage.id] || {
    maker: (storage.brand || 'NVMe').toUpperCase(),
    line: 'NVMe',
    bg: '#121317',
    band: '#8f959d',
    pcb: 0x101113,
    layout: 'band',
  };
  const origin = layout.at(0.0555, layout.m2V, 0.0036);
  const pcb = assets.std(drive.pcb, 0.5, 0.15);
  const gold = assets.std(0xc9a54b, 0.3, 0.9);
  const chip = assets.std(0x17181b, 0.45, 0.15);
  const steel = assets.std(0xb9bdc3, 0.28, 0.95);
  b.within({ x: origin.x, y: origin.y, z: origin.z }, () => {
    // 2280 board: M-key notch at one end, half-moon for the screw at the other.
    const end = [];
    for (let i = 0; i <= 8; i += 1) {
      const a = Math.PI / 2 + (i * Math.PI) / 8;
      end.push([0.08 + Math.cos(a) * 0.0027, -Math.sin(a) * -0.0027]);
    }
    const outline = [
      [0, -0.0099],
      [0.0008, -0.0105],
      [0.004, -0.0105],
      [0.004, -0.011],
      [0.08, -0.011],
      ...end.reverse(),
      [0.08, 0.011],
      [0.004, 0.011],
      [0.004, 0.0105],
      [0.0008, 0.0105],
      [0, 0.0099],
      [0, 0.0066],
      [0.0035, 0.0066],
      [0.0035, 0.0054],
      [0, 0.0054],
    ];
    b.plate('z', 0.0008, 0.0008, { points: outline }, [], pcb);
    for (let y = -0.0094; y < 0.0098; y += 0.00072)
      if (y < 0.005 || y > 0.0069)
        b.box(0.0024, 0.0004, 0.001, gold, 0.0016, y, 0.0004, { bevel: 0, shadow: false });
    // Controller, cache and flash; the label is stuck over them.
    b.box(0.0145, 0.0145, 0.0013, steel, 0.0175, 0, 0.0014, { bevel: 0.0003 });
    b.box(0.0085, 0.0125, 0.0011, chip, 0.0315, 0, 0.0013, { bevel: 0.0002 });
    for (const x of [0.0465, 0.0655])
      b.box(0.0165, 0.0135, 0.0013, chip, x, 0, 0.0014, { bevel: 0.0002 });
    for (let i = 0; i < 12; i += 1) {
      const y = -0.0092 + i * 0.00165;
      b.box(
        0.0011,
        0.0008,
        0.0007,
        i % 3 ? assets.std(0x9a7f5c, 0.6, 0.1) : chip,
        0.0062 + (i % 2) * 0.0018,
        y,
        0.0011,
        { bevel: 0, shadow: false },
      );
      b.box(0.0009, 0.0007, 0.0006, assets.std(0x9a7f5c, 0.6, 0.1), 0.0768, y, 0.0011, {
        bevel: 0,
        shadow: false,
      });
    }
    const label = canvasMaterial(
      1024,
      312,
      (ctx, w, h) => drawDriveLabel(ctx, w, h, storage, drive),
      { roughness: 0.42, metalness: 0.15 },
    );
    b.box(
      0.0655,
      0.0204,
      0.00022,
      assets.std(new THREE.Color(drive.bg).getHex(), 0.5, 0.1),
      0.0427,
      0,
      0.0022,
      { bevel: 0 },
    );
    b.card('z', 0.00235, [0.0101, -0.01, 0.0753, 0.01], label, { shadow: false });
    // Retaining screw.
    b.lathe(
      'z',
      [
        [0.0028, 0.0008],
        [0.0028, 0.0016],
        [0.002, 0.0023],
        [0.0001, 0.0023],
      ],
      steel,
      0.0797,
      0,
      0,
      { sides: 16 },
    );
    b.box(0.0026, 0.0006, 0.0003, chip, 0.0797, 0, 0.0023, { bevel: 0, shadow: false });
    b.box(0.0006, 0.0026, 0.0003, chip, 0.0797, 0, 0.0023, { bevel: 0, shadow: false });
  });
  return b.build();
}

function drawDriveLabel(ctx, w, h, storage, drive) {
  const light = drive.layout === 'light';
  const ink = light ? '#17191c' : '#f1f3f5';
  const soft = light ? '#5a6068' : '#9aa1aa';
  const terabytes = (Number(storage.capacity) || 1000) / 1000;
  const size = terabytes >= 1 ? `${terabytes}TB` : `${storage.capacity}GB`;
  const text = (
    value,
    x,
    y,
    px,
    color = ink,
    { weight = 700, align = 'left', family = SANS } = {},
  ) => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = `${weight} ${px}px ${family}`;
    ctx.fillText(value, x, y, w * 0.62);
  };
  ctx.fillStyle = drive.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = drive.band;
  if (drive.layout === 'band') ctx.fillRect(0, h * 0.9, w, h * 0.1);
  if (drive.layout === 'block') ctx.fillRect(w * 0.045, h * 0.62, h * 0.2, h * 0.2);
  if (drive.layout === 'light') ctx.fillRect(0, 0, w * 0.022, h);
  if (drive.layout === 'frame') {
    ctx.fillRect(w * 0.5, h * 0.12, w * 0.46, h * 0.045);
    for (let i = 0; i < 9; i += 1) ctx.fillRect(w * 0.94 - i * 16, h * 0.76, 7, h * 0.12);
  }
  if (drive.layout === 'wave') {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w * (0.6 + i * 0.045), h);
      ctx.lineTo(w * (0.74 + i * 0.045), 0);
      ctx.lineTo(w * (0.752 + i * 0.045), 0);
      ctx.lineTo(w * (0.612 + i * 0.045), h);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const indent = drive.layout === 'block' ? 0.14 : 0.045;
  text(drive.maker, w * 0.045, h * 0.24, 70, ink, { weight: 800 });
  text(drive.line, w * indent, h * 0.56, 62, light ? drive.band : ink, { weight: 600 });
  text(size, w * 0.965, h * 0.4, 92, ink, { weight: 800, align: 'right' });
  text('NVMe M.2 2280  ·  PCIe 4.0 ×4', w * indent, h * 0.8, 28, soft, { weight: 500 });
  // Serial number and bar code.
  const x0 = w * 0.555;
  if (drive.layout !== 'wave') {
    ctx.fillStyle = light ? '#17191c' : '#d9dde2';
    ctx.fillRect(x0, h * 0.62, w * 0.17, h * 0.2);
    ctx.fillStyle = light ? '#ffffff' : '#0c0d0f';
    for (let i = 0; i < 46; i += 1)
      if ((i * 7919) % 5 < 2) ctx.fillRect(x0 + 6 + i * 3.6, h * 0.64, 2.2, h * 0.16);
  }
}
