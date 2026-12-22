// Tower coolers and all-in-one liquid coolers.
import * as THREE from 'three';
import { FAN_DEPTH, RADIATOR, radiatorSeat } from './case-specs.js';
import { COOLER_SEAT, FIN_START, airCoolerGeometry, isLiquidCooler } from './part-specs.js';
import { addFans } from './fans.js';
import { canvasMaterial } from './kit.js';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const SANS = '"Segoe UI", Arial, sans-serif';
const FACE_FRONT = new THREE.Matrix4().makeRotationY(Math.PI / 2); // fans look toward +x

export function buildCooler(cooler, layout, style, assets) {
  return isLiquidCooler(cooler)
    ? buildLiquid(cooler, layout, style, assets)
    : buildTower(cooler, layout, assets);
}

/* ------------------------------------------------------------------ tower coolers */

// Axes: x along the airflow (toward the case front), y up, z away from the processor.
function buildTower(cooler, layout, assets) {
  const g = airCoolerGeometry(cooler, layout.maxCooler);
  const design = TOWERS[g.style.model];
  const { x, y, z } = layout.socket;
  const b = new PartBuilder();
  const c = {
    b,
    g,
    cooler,
    assets,
    design,
    m: {
      fin: assets.std(design.fin, 0.32, design.metal),
      pipe: assets.std(design.pipe, 0.2, design.metal),
      block: assets.std(design.block, 0.24, design.metal),
      dark: assets.std(0x111215, 0.5, 0.3),
      steel: assets.std(0xb9bdc3, 0.26, 0.95),
      copper: assets.std(0xc4733a, 0.24, 1),
    },
  };
  b.within({ x, y, z: z + COOLER_SEAT }, () => {
    coolerBase(c);
    finStacks(c);
    heatPipes(c);
    towerFans(c);
    design.top(c);
  });
  return b.build();
}

function coolerBase({ b, m }) {
  b.box(0.038, 0.038, 0.0014, m.copper, 0, 0, 0.0007, { bevel: 0.0003 });
  b.box(0.04, 0.044, 0.0075, m.block, 0, 0, 0.0052, { bevel: 0.0012 });
  b.box(0.036, 0.042, 0.006, m.block, 0, 0, 0.0135, { bevel: 0.0014 });
  // Mounting bar with sprung screws, and the rails it is bolted to.
  b.plate(
    'z',
    0.0198,
    0.0032,
    {
      points: [
        [-0.007, -0.047],
        [0.007, -0.047],
        [0.009, -0.02],
        [0.009, 0.02],
        [0.007, 0.047],
        [-0.007, 0.047],
        [-0.009, 0.02],
        [-0.009, -0.02],
      ],
      radius: 0.004,
    },
    [],
    m.steel,
    { bevel: 0.0005 },
  );
  for (const s of SIDES) {
    b.box(0.066, 0.0085, 0.0022, m.dark, 0, s * 0.0445, 0.0046, { bevel: 0.0006 });
    b.rod('z', 0.0042, 0.004, m.steel, 0, s * 0.0425, 0.0218, { sides: 16 });
    b.rod('z', 0.0024, 0.0006, m.dark, 0, s * 0.0425, 0.0239, { sides: 6, shadow: false });
    // Springs.
    const turns = Array.from({ length: 33 }, (_, i) => [
      Math.cos(i * 0.785) * 0.0033,
      s * 0.0425 + Math.sin(i * 0.785) * 0.0033,
      0.0066 + (i / 32) * 0.0098,
    ]);
    b.tube(turns, 0.0005, m.steel, { segments: 64, sides: 4 });
  }
}

/** Fins are drawn as instances; `shape(k)` gives the outline of every group of six. */
function finStacks({ b, g, design, m }) {
  const pitch = 0.00205;
  const top = g.height - (design.cap ? 0.0062 : 0.0016);
  const count = Math.floor((top - FIN_START) / pitch) + 1;
  const [t, w] = g.style.tower;
  const kinds = design.outlines(t, w);
  kinds.forEach((points, kind) => {
    const shape = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px, py)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.00045, bevelEnabled: false });
    const matrices = [];
    g.towers.forEach((x) => {
      const flip = x < 0 ? new THREE.Matrix4().makeRotationZ(Math.PI) : new THREE.Matrix4();
      for (let i = 0; i < count; i += 1)
        if (Math.floor(i / design.group) % kinds.length === kind)
          matrices.push(flip.clone().setPosition(x, 0, FIN_START + i * pitch));
    });
    b.repeat(geometry, m.fin, matrices);
  });
  // Folded side tabs that lock the fins together.
  for (const x of g.towers)
    for (const s of SIDES)
      for (const dx of [-0.3, 0.3])
        b.span(
          [x + dx * t - 0.0022, s * (w / 2 - 0.0003), FIN_START],
          [x + dx * t + 0.0022, s * (w / 2 + 0.0004), top],
          m.fin,
          { bevel: 0 },
        );
}

// U-shaped pipes: up through one tower, across the base and up through the other.
function heatPipes({ b, g, m, design }) {
  const { pipes } = g.style;
  const w = g.style.tower[1];
  const end = g.height + (design.cap ? -0.004 : 0.0022);
  const [left, right] = g.towers;
  for (let i = 0; i < pipes; i += 1) {
    const k = i - (pipes - 1) / 2;
    const y = k * ((w * 0.8) / (pipes - 1));
    const low = k * 0.0066;
    const dx = i % 2 ? 0.0085 : -0.0085;
    b.tube(
      [
        [left + dx, y, end],
        [left + dx, y, FIN_START + 0.02],
        [left + dx, y, FIN_START - 0.002],
        [left * 0.72, y * 0.72 + low * 0.28, 0.0225],
        [-0.017, low, 0.0095],
        [0, low, 0.0092],
        [0.017, low, 0.0095],
        [right * 0.72, y * 0.72 + low * 0.28, 0.0225],
        [right + dx, y, FIN_START - 0.002],
        [right + dx, y, FIN_START + 0.02],
        [right + dx, y, end],
      ],
      0.003,
      m.pipe,
      { segments: 60, sides: 8 },
    );
    if (!design.cap)
      for (const x of [left, right])
        b.lathe(
          'z',
          [
            [0.003, 0],
            [0.003, 0.0012],
            [0.0018, 0.0028],
            [0.0001, 0.0032],
          ],
          m.pipe,
          x + dx,
          y,
          end,
          { sides: 10 },
        );
  }
}

function towerFans({ b, g, assets, design, m }) {
  const place = ({ x, z }) => FACE_FRONT.clone().setPosition(x, 0, z);
  const [middle, intake] = g.fans;
  if (middle.size === intake.size)
    addFans(b, middle.size, assets, [place(middle), place(intake)], design.fan);
  else {
    addFans(b, middle.size, assets, [place(middle)], { ...design.fan, round: true });
    addFans(b, intake.size, assets, [place(intake)], design.fan);
  }
  // Wire hooks that hold the intake fan by its corners.
  const outer = g.towers[1] + g.style.tower[0] / 2;
  const half = intake.size / 2;
  const edge = Math.max(half, g.style.tower[1] / 2);
  for (const s of SIDES)
    for (const t of SIDES) {
      const z = intake.z + t * half * 0.875;
      b.tube(
        [
          [outer - 0.012, s * (edge + 0.0007), z],
          [outer + 0.004, s * (edge + 0.0009), z],
          [outer + 0.0235, s * (half + 0.0011), z],
          [outer + 0.0266, s * (half - 0.0006), z],
          [outer + 0.0268, s * (half - 0.0072), z],
        ],
        0.0008,
        m.steel,
        { segments: 20, sides: 5 },
      );
    }
}

function capPrint(c, text, x, [w, h], z, color = '#e7eaee') {
  const material = canvasMaterial(
    512,
    Math.round((512 * h) / w),
    (ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = '6px';
      ctx.font = `700 ${Math.round(ch * 0.62)}px ${SANS}`;
      ctx.fillText(text, cw / 2, ch * 0.54, cw - 8);
    },
    { transparent: true, metalness: 0.3, roughness: 0.4 },
  );
  c.b.add(new THREE.PlaneGeometry(w, h), material, {
    x,
    y: 0,
    z,
    rz: Math.PI / 2,
    uv: 'keep',
    shadow: false,
  });
}

// Fin outline whose long edges follow `edge(k)` (depth of the cut at step k of n).
function finOutline(t, w, n, edge, corner = 0.004) {
  const side = (sign) =>
    Array.from({ length: n + 1 }, (_, k) => [
      sign * (t / 2 - edge(k)),
      sign * (-w / 2 + corner + (k * (w - corner * 2)) / n),
    ]);
  return [
    [-t / 2 + corner, -w / 2],
    [t / 2 - corner, -w / 2],
    ...side(1),
    [t / 2 - corner, w / 2],
    [-t / 2 + corner, w / 2],
    ...side(-1),
  ];
}

const TOWERS = {
  // After Thermalright Peerless Assassin: bare aluminium with sawtooth edges and open pipe tips.
  assassin: {
    fin: 0xc3c7cc,
    pipe: 0xd0d3d8,
    block: 0xcdd0d5,
    metal: 0.92,
    group: 1,
    outlines: (t, w) => [finOutline(t, w, 14, (k) => (k % 2 ? 0.0034 : 0))],
    fan: { frame: 0x1a1b1e, blade: 0x24262a, pads: 0x3a3c41, blades: 9 },
    top: (c) => {
      const { g, b, m } = c;
      for (const x of g.towers)
        b.box(0.012, 0.03, 0.0004, m.dark, x, 0, g.height + 0.0002, { bevel: 0, shadow: false });
      for (const x of g.towers)
        capPrint(c, 'THERMALRIGHT', x, [0.028, 0.0058], g.height + 0.0005, '#d9dde2');
    },
  },
  // After DeepCool AK620: fins alternate in blocks, which draws a checkerboard on the sides.
  matrix: {
    fin: 0xb4b8be,
    pipe: 0xc6c9ce,
    block: 0xc3c7cc,
    metal: 0.9,
    group: 6,
    cap: true,
    outlines: (t, w) => [
      finOutline(t, w, 40, (k) => (Math.floor(k / 5) % 2 ? 0.0034 : 0)),
      finOutline(t, w, 40, (k) => (Math.floor(k / 5) % 2 ? 0 : 0.0034)),
    ],
    fan: { frame: 0x17181b, blade: 0x1f2125, pads: 0x2c2e33, blades: 9 },
    top: (c) => {
      const { g, b, assets } = c;
      const [t, w] = g.style.tower;
      const cover = assets.coat(0x17181b, { rough: 0.5, metal: 0.2 });
      const gloss = assets.std(0x0c0d0f, 0.12, 0.3);
      for (const x of g.towers) {
        b.box(t + 0.0014, w + 0.0014, 0.0058, cover, x, 0, g.height - 0.0029, { bevel: 0.0008 });
        // Checkerboard of matt and gloss tiles.
        for (let i = 0; i < 4; i += 1)
          for (let k = 0; k < 12; k += 1)
            if ((i + k) % 2 && !(k > 4 && k < 7))
              b.box(
                0.0096,
                0.0096,
                0.0007,
                gloss,
                x + (i - 1.5) * 0.0104,
                (k - 5.5) * 0.0104,
                g.height + 0.0002,
                { bevel: 0.0002, shadow: false },
              );
      }
      capPrint(c, 'DEEPCOOL', g.towers[1], [0.034, 0.0074], g.height + 0.0008);
    },
  },
  // After Noctua NH-D15 chromax.black: broad black fins with a stepped edge and round fans.
  chromax: {
    fin: 0x26282c,
    pipe: 0x222428,
    block: 0x2b2d31,
    metal: 0.6,
    group: 1,
    outlines: (t, w) => [
      finOutline(
        t,
        w,
        24,
        (k) => [0, 0.0014, 0.0028, 0.0014][k % 4] + (k > 9 && k < 15 ? 0.0024 : 0),
        0.007,
      ),
    ],
    fan: { frame: 0x17181a, blade: 0x202225, pads: 0x121315, blades: 7 },
    top: (c) => {
      const { g, b, m } = c;
      for (const x of g.towers)
        b.box(0.014, 0.05, 0.0005, m.dark, x, 0, g.height, { bevel: 0, shadow: false });
      capPrint(c, 'noctua', g.towers[1], [0.036, 0.0092], g.height + 0.0006, '#b7bcc4');
    },
  },
};

/* ------------------------------------------------------------------ liquid coolers */

function buildLiquid(cooler, layout, style, assets) {
  const size = Number(cooler.radiator) || (/360/.test(cooler.name) ? 360 : 240);
  const seat = radiatorSeat(layout, size);
  const length = RADIATOR.lengths[size];
  const b = new PartBuilder();
  const c = {
    b,
    cooler,
    layout,
    style,
    assets,
    seat,
    length,
    size,
    m: {
      shell: assets.coat(0x17181b, { rough: 0.5, metal: 0.25 }),
      black: assets.std(0x0c0d0f, 0.6, 0.15),
      steel: assets.std(0xb9bdc3, 0.26, 0.95),
      copper: assets.std(0xc4733a, 0.24, 1),
      dark: assets.std(0x24262a, 0.35, 0.75),
    },
  };
  const { x, y, z } = layout.socket;
  b.within({ x, y, z: z + COOLER_SEAT }, () => pumpBlock(c));
  const { x: sx, y: sy, z: sz } = seat;
  const places = {
    top: { x: seat.start + length / 2, y: sy, z: sz },
    front: { x: sx, y: sy, z: sz, rz: Math.PI / 2 },
    // Upright on the wall of an open frame, fans to the viewer.
    panel: { x: sx, y: sy, z: sz, ry: -Math.PI / 2, rz: Math.PI / 2 },
  };
  b.within(places[seat.side], () => radiator(c));
  hoses(c);
  const group = b.build();
  group.userData.radiatorSide = seat.side;
  return group;
}

// After ARCTIC Liquid Freezer III: a tall block with its own small fan for the voltage regulators.
function pumpBlock(c) {
  const { b, m, assets, cooler, style } = c;
  b.box(0.04, 0.04, 0.0022, m.copper, 0, 0, 0.0011, { bevel: 0.0004 });
  for (const s of SIDES) {
    b.box(0.012, 0.094, 0.0026, m.steel, s * 0.027, 0, 0.0038, { bevel: 0.0005 });
    for (const t of SIDES)
      b.rod('z', 0.0036, 0.005, m.steel, s * 0.027, t * 0.043, 0.0068, { sides: 14 });
  }
  const outline = [
    [-0.041, -0.03],
    [-0.031, -0.04],
    [0.031, -0.04],
    [0.041, -0.03],
    [0.041, 0.03],
    [0.031, 0.047],
    [-0.031, 0.047],
    [-0.041, 0.03],
  ];
  b.plate('z', 0.0205, 0.0165, { points: outline, radius: 0.006 }, [], m.shell, { bevel: 0.001 });
  // Vents on the flanks that blow over the board.
  for (const s of SIDES)
    for (let i = 0; i < 9; i += 1)
      b.box(0.0008, 0.0026, 0.008, m.black, s * 0.0408, -0.02 + i * 0.005, 0.0122, {
        bevel: 0,
        shadow: false,
      });
  const lid = outline.map(([x, y]) => [x * 0.94, y * 0.94 + 0.0002]);
  const fan = 0.0405;
  b.plate(
    'z',
    0.0335,
    0.0125,
    { points: lid, radius: 0.007 },
    [{ circle: [0, 0.0145, fan / 2 + 0.0008] }],
    m.shell,
    { bevel: 0.0012, curve: 20 },
  );
  b.surface('z', 0.0212, { circle: [0, 0.0145, fan / 2 + 0.001] }, [], m.black, { curve: 16 });
  addFans(b, fan, assets, [new THREE.Matrix4().makeTranslation(0, 0.0145, 0.0282)], {
    frame: 0x111214,
    blade: 0x2a2d32,
    depth: 0.0085,
    frameless: true,
    blades: 9,
    speed: 12,
  });
  if (style.rgb)
    b.add(
      new THREE.TorusGeometry(fan / 2 + 0.0024, 0.0009, 6, 48),
      assets.glow(style.accent, 1.8),
      { y: 0.0145, z: 0.0335, shadow: false },
    );
  else
    b.add(new THREE.TorusGeometry(fan / 2 + 0.0024, 0.0007, 6, 48), m.dark, {
      y: 0.0145,
      z: 0.0335,
    });
  // Name on the lower half of the lid.
  const print = canvasMaterial(
    512,
    150,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#eceff2';
      ctx.letterSpacing = '10px';
      ctx.font = `700 66px ${SANS}`;
      ctx.fillText((cooler.brand || 'AIO').toUpperCase(), w / 2 + 5, h * 0.36, w - 10);
      ctx.letterSpacing = '4px';
      ctx.fillStyle = '#8d949d';
      ctx.font = `500 30px ${SANS}`;
      ctx.fillText('LIQUID FREEZER III', w / 2, h * 0.78, w - 10);
    },
    { transparent: true },
  );
  b.card('z', 0.0338, [-0.026, -0.0315, 0.026, -0.0163], print, { shadow: false });
  for (const s of [-0.012, 0.012]) {
    b.rod('x', 0.0072, 0.006, m.dark, -0.0415, s, 0.0135, { sides: 18 });
    b.rod('x', 0.0062, 0.012, m.steel, -0.0465, s, 0.0135, { sides: 18 });
  }
}

// Radiator along x with its fans underneath; the front seat uses the fans of the case.
function radiator(c) {
  const { b, m, assets, cooler, style, seat, length, size } = c;
  const { thickness: T, width: W, tank } = RADIATOR;
  const core = length - 2 * tank;
  // Flat water channels with folded fins between them.
  const channels = 13;
  const step = (W - 0.008) / channels;
  b.box(core, T - 0.0055, W - 0.005, assets.louvre(), 0, 0, 0, { bevel: 0 });
  for (let i = 0; i <= channels; i += 1)
    b.box(core, T - 0.0042, 0.0019, m.dark, 0, 0, -W / 2 + 0.004 + i * step, { bevel: 0.0003 });
  for (const s of SIDES) {
    b.plate(
      'z',
      s * (W / 2 - 0.0008) + 0.0008,
      0.0016,
      [-core / 2 - 0.002, -T / 2, core / 2 + 0.002, T / 2, 0.0008],
      [],
      m.shell,
      { bevel: 0.0003 },
    );
    // Folded flanges with the screw holes for the fans.
    for (const y of SIDES)
      b.box(core + 0.002, 0.0011, 0.0075, m.shell, 0, y * (T / 2 - 0.0006), s * (W / 2 - 0.0038), {
        bevel: 0.0002,
      });
    b.plate(
      'y',
      T / 2 - 0.0004,
      T - 0.0008,
      [
        s > 0 ? length / 2 - tank : -length / 2,
        -W / 2 + 0.0004,
        s > 0 ? length / 2 : -length / 2 + tank,
        W / 2 - 0.0004,
        0.005,
      ],
      [],
      m.shell,
      { bevel: 0.0014, curve: 5 },
    );
  }
  const fans = size / 120;
  const pitch = core / fans;
  const screws = [];
  for (let i = 0; i < fans; i += 1)
    for (const dx of SIDES)
      for (const dz of SIDES)
        screws.push(
          new THREE.Matrix4().makeTranslation(
            (i - (fans - 1) / 2) * pitch + dx * 0.0525,
            T / 2 + 0.0004,
            dz * 0.0525,
          ),
        );
  b.repeat(new THREE.CylinderGeometry(0.0026, 0.0028, 0.0012, 12), m.steel, screws, {
    shadow: false,
  });
  const name = canvasMaterial(
    384,
    80,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#d6dbe0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = '8px';
      ctx.font = `700 50px ${SANS}`;
      ctx.fillText((cooler.brand || '').toUpperCase(), w / 2 + 4, h * 0.54, w - 10);
    },
    { transparent: true },
  );
  b.within({ ry: seat.side === 'panel' ? Math.PI : 0 }, () =>
    b.card('z', W / 2 + 0.0004, [-0.026, -0.0054, 0.026, 0.0054], name, { shadow: false }),
  );
  if (seat.side === 'front') return;
  const down = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  addFans(
    b,
    Math.min(0.12, pitch),
    assets,
    Array.from({ length: fans }, (_, i) =>
      down.clone().setPosition((i - (fans - 1) / 2) * pitch, -(T + FAN_DEPTH) / 2, 0),
    ),
    {
      frame: 0x17181a,
      blade: style.rgb ? 0x5d626a : 0x1f2124,
      blades: 5,
      ring: style.rgb ? style.accent : null,
      chord: 0.84,
      sweep: 0.6,
    },
  );
}

// Two sleeved hoses from the block to the end tank of the radiator.
function hoses(c) {
  const { b, m, layout, seat, length, assets } = c;
  const { thickness, tank } = RADIATOR;
  const sleeve = assets.sleeve(0x1d1e22, 26);
  const { x, y, z } = layout.socket;
  for (const dy of [-0.012, 0.012]) {
    const start = [x - 0.051, y + dy, z + COOLER_SEAT + 0.0135];
    const path = [start, [start[0] - 0.006, start[1], start[2]]];
    let end;
    if (seat.side === 'top') {
      end = [seat.start + tank / 2, seat.y - thickness / 2, seat.z - 0.018 + dy];
      path.push(
        [start[0] - 0.022, start[1] + 0.012, start[2] + 0.022],
        [end[0] + 0.012, end[1] - 0.055, end[2] + 0.006],
        [end[0], end[1] - 0.016, end[2]],
        end,
      );
      b.rod('y', 0.0078, 0.009, m.dark, end[0], end[1] - 0.0035, end[2], { sides: 16 });
    } else if (seat.side === 'panel') {
      end = [seat.x + dy, seat.y + length / 2 - tank / 2, seat.z + thickness / 2];
      path.push(
        [start[0] - 0.018, start[1] + 0.03 + dy, start[2] + 0.012],
        [start[0] + 0.012, start[1] + 0.074 + dy, start[2] + 0.03],
        [(start[0] + end[0]) / 2 + 0.02, end[1] + 0.022 + dy, start[2] + 0.052],
        [end[0] - 0.03, end[1] + 0.006, end[2] + 0.044],
        [end[0], end[1], end[2] + 0.02],
        end,
      );
      b.rod('z', 0.0078, 0.009, m.dark, end[0], end[1], end[2] + 0.0035, { sides: 16 });
    } else {
      end = [seat.x - thickness / 2, seat.y + length / 2 - tank / 2, seat.z + 0.02 + dy];
      path.push(
        [start[0] - 0.012, start[1] + 0.016 + dy, start[2] + 0.026],
        [start[0] + 0.02, start[1] + 0.05 + dy, start[2] + 0.05],
        [end[0] - 0.05, end[1] - 0.004, end[2]],
        [end[0] - 0.016, end[1], end[2]],
        end,
      );
      b.rod('x', 0.0078, 0.009, m.dark, end[0] - 0.0035, end[1], end[2], { sides: 16 });
    }
    b.tube(path, 0.0061, sleeve, { segments: 48, sides: 10 });
  }
}
