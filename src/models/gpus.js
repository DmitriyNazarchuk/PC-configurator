// Graphics cards. Each one follows the shroud, fans and backplate of a real product line and is
// built around the circuit board, which lines up with the expansion slot of the case.
//
// Card axes: x from the bracket to the far end, y from the slot edge to the edge that faces the
// glass, z from the backplate to the fans. The card is drawn flat, then hung in its slot.
import * as THREE from 'three';
import { SLOT_PITCH } from './case-specs.js';
import { GPU_BOARD_DEPTH } from './part-specs.js';
import { addFans } from './fans.js';
import { canvasMaterial, hex, shade } from './kit.js';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const BACK = 0.0022; // backplate thickness
const DECK = 0.0105; // depth of the fan deck
const SANS = '"Segoe UI", Arial, sans-serif';

const move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export function buildGpu(gpu, layout, assets) {
  const g = layout.gpu(gpu);
  const { style } = g;
  const design = DESIGNS[style.model];
  const b = new PartBuilder();
  const amd = /radeon|rx\s/i.test(gpu.name || '');
  const c = {
    b,
    g,
    gpu,
    style,
    design,
    assets,
    amd,
    L: g.length,
    H: g.height,
    T: g.thickness,
    boardL: g.length * style.board,
    series: amd ? 'RADEON' : 'GEFORCE RTX',
    chip: (gpu.name || '').match(/(RTX|RX|GTX)\s*\d+\s*(XTX|XT|SUPER|Ti)?/i)?.[0] || 'GPU',
    m: {
      shroud: assets.coat(style.shroud, { rough: 0.5, metal: 0.3, grain: 0.1 }),
      deep: assets.coat(shade(style.shroud, 0.5), { rough: 0.6, metal: 0.2, grain: 0.1 }),
      trim: assets.satin(style.trim, { rough: 0.36, metal: 0.8 }),
      black: assets.std(0x0b0c0e, 0.7, 0.1),
      gold: assets.std(0xd1a349, 0.28, 0.95),
      steel: assets.std(0xb4b9bf, 0.3, 0.92),
      glow: assets.glow(style.light, 1.7),
    },
  };
  // Fan centres, evenly spread over the deck.
  const count = Number((gpu.specs || '').match(/(\d)-fan/)?.[1]) || (g.length > 0.29 ? 3 : 2);
  c.pitch = Math.min(c.H * 0.94, (c.L - 0.016) / count);
  c.fan = Math.min(c.pitch - 0.003, c.H - 0.013);
  c.fans = Array.from({ length: count }, (_, i) => [
    c.L / 2 + (i - (count - 1) / 2) * c.pitch,
    c.H / 2,
  ]);
  const place = g.upright
    ? { x: g.x0, y: g.bottom, z: g.z0 }
    : { x: g.x0, y: g.top, z: g.z0, rx: Math.PI / 2 };
  b.within(place, () => {
    board(c);
    heatsink(c);
    backplate(c);
    shell(c);
    design.draw(c);
    bracket(c);
  });
  if (g.upright) riser(c, layout.zb);
  return b.build();
}

/* ------------------------------------------------------------------ shared parts */

function board(c) {
  const { b, m, assets, boardL, H, g } = c;
  const z = GPU_BOARD_DEPTH;
  const pcb = assets.std(0x0f1613, 0.55, 0.15);
  b.plate('z', z + 0.0008, 0.0016, [0.002, 0.004, boardL, H - 0.004, 0.002], [], pcb);
  // Edge connector with its key notch, in line with the slot on the motherboard.
  const slot = 0.0415; // rear end of the x16 slot from the card's end of the shroud
  for (const [from, to] of [
    [slot, slot + 0.0115],
    [slot + 0.0135, slot + 0.0855],
  ]) {
    b.span([from, -0.0092, z - 0.0008], [to, 0.0045, z + 0.0008], pcb, { bevel: 0 });
    b.span([from + 0.0006, -0.0088, z - 0.001], [to - 0.0006, -0.0022, z + 0.001], m.gold, {
      bevel: 0,
    });
  }
  // Tall parts along the edge that faces the glass.
  for (let x = 0.03; x < boardL - 0.055; x += 0.0118) {
    b.box(0.0085, 0.006, 0.0032, m.black, x, H - 0.0105, z + 0.0024, { bevel: 0.0004 });
  }
  g.plugs.forEach(({ kind, x }) => powerSocket(c, kind, x - g.x0));
}

// Power sockets open toward the glass; the cable plugs land exactly on them.
function powerSocket(c, kind, x) {
  const { b, m, H } = c;
  const z = 0.0115;
  const w = kind === '16' ? 0.0205 : 0.0185;
  const h = kind === '16' ? 0.0082 : 0.0098;
  b.plate(
    'y',
    H + 0.001,
    0.013,
    [x - w / 2, z - h / 2, x + w / 2, z + h / 2, 0.0008],
    [[x - w / 2 + 0.0012, z - h / 2 + 0.0012, x + w / 2 - 0.0012, z + h / 2 - 0.0012, 0.0006]],
    m.black,
    { bevel: 0.0003 },
  );
  const cols = kind === '16' ? 6 : 4;
  for (let i = 0; i < cols; i += 1)
    for (const row of SIDES)
      b.box(
        0.0009,
        0.007,
        0.0009,
        m.gold,
        x + (i - (cols - 1) / 2) * (w / (cols + 0.9)),
        H - 0.006,
        z + row * h * 0.18,
        {
          bevel: 0,
          shadow: false,
        },
      );
}

function heatsink(c) {
  const { b, assets, m, L, H, T, boardL } = c;
  const top = T - DECK - 0.0012;
  const matrices = [];
  const turn = new THREE.Quaternion();
  for (let x = 0.005; x < L - 0.005; x += 0.0019) {
    // Past the end of the circuit board the fins reach right through to the backplate.
    const from = x < boardL + 0.002 ? 0.0104 : BACK + 0.0006;
    matrices.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, H / 2, (from + top) / 2),
        turn,
        new THREE.Vector3(1, 1, top - from),
      ),
    );
  }
  b.repeat(
    new THREE.BoxGeometry(0.00035, H - 0.0125, 1),
    assets.std(0xa7acb3, 0.34, 0.88),
    matrices,
  );
  // Nickel heat pipes hugging the visible side of the fin stack.
  const pipe = assets.std(0xc5c8cd, 0.2, 1);
  const y = H - 0.0062;
  [0.0148, 0.0215].forEach((z, i) => {
    if (z > T - 0.02) return;
    const x0 = L * (0.12 + i * 0.05);
    const x1 = L * (0.93 - i * 0.07);
    b.tube(
      [
        [x0, y - 0.02, z],
        [x0 + 0.004, y - 0.002, z],
        [x0 + 0.018, y, z],
        [(x0 + x1) / 2, y, z],
        [x1 - 0.018, y, z],
        [x1 - 0.004, y - 0.002, z],
        [x1, y - 0.02, z],
      ],
      0.0029,
      pipe,
      { segments: 40, sides: 8 },
    );
  });
  // Stiffening frame between the board and the fins.
  b.span([0.003, H - 0.0095, 0.0086], [boardL + 0.004, H - 0.0045, 0.0102], m.black);
}

// Steel-grey plate with a flow-through window, printed artwork and countersunk screws.
function backplate(c) {
  const { b, assets, L, H, boardL, design, style } = c;
  const material = assets.satin(shade(style.shroud, design.plate || 1.25), {
    rough: 0.42,
    metal: 0.75,
  });
  const holes = design.vents(c);
  b.plate('z', BACK, BACK, { points: design.backOutline(c), radius: 0.004 }, holes, material, {
    bevel: 0.0005,
    curve: 6,
  });
  const screws = [];
  for (const x of [0.012, boardL * 0.36, boardL * 0.62, boardL - 0.008, L - 0.012])
    for (const y of [0.011, H - 0.011]) screws.push(move(x, y, -0.0002));
  const screw = new THREE.CylinderGeometry(0.0021, 0.0021, 0.0008, 12);
  screw.rotateX(Math.PI / 2);
  b.repeat(screw, assets.std(0x3a3d42, 0.35, 0.9), screws, { shadow: false });
  // Spring plate over the graphics chip.
  const cx = boardL * 0.49;
  for (const s of SIDES)
    b.within({ x: cx, y: H / 2, z: -0.0006, rz: (s * Math.PI) / 4 }, () =>
      b.box(0.062, 0.007, 0.0012, c.m.deep, 0, 0, 0, { bevel: 0.0005 }),
    );
  // Artwork is drawn as seen from above the installed card.
  const print = canvasMaterial(
    1024,
    Math.round((1024 * H) / L),
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      design.print(c, ctx, w, h);
    },
    { transparent: true, roughness: 0.45, metalness: 0.4 },
  );
  b.add(new THREE.PlaneGeometry(L, H), print, {
    x: L / 2,
    y: H / 2,
    z: -0.0004,
    rx: Math.PI,
    uv: 'keep',
    shadow: false,
  });
}

// Fan deck with real openings, sloped rims and the skirts on both long edges.
function shell(c) {
  const { b, m, L, H, T, fans, fan, design, style, assets } = c;
  const r = fan / 2;
  const openings = fans.map(([x, y]) => ({ circle: [x, y, r] }));
  b.plate(
    'z',
    T - 0.0018,
    DECK - 0.0018,
    { points: design.outline(c), radius: 0.005 },
    openings,
    m.shroud,
    {
      bevel: 0.001,
      curve: 20,
    },
  );
  // Sloped lip that leads the air into the fan.
  const rim = new PartBuilder();
  rim.lathe(
    'z',
    [
      [r + 0.0024, T - 0.0014],
      [r - 0.0004, T - 0.0055],
      [r - 0.0004, T - DECK + 0.001],
    ],
    m.deep,
    0,
    0,
    0,
    { sides: 48 },
  );
  b.array(
    rim,
    fans.map(([x, y]) => move(x, y, 0)),
  );
  // Skirts: the visible one is cut to a profile, the one by the motherboard is plain.
  b.plate('y', H - 0.0004, 0.0022, { points: design.skirt(c), radius: 0.0025 }, [], m.shroud, {
    bevel: 0.0005,
  });
  b.span([0.003, 0.002, T - 0.028], [L - 0.004, 0.0044, T - 0.004], m.shroud);
  // Closed nose with a slot for the hot air.
  b.plate(
    'x',
    L - 0.0006,
    0.002,
    [T - 0.03, 0.006, T - 0.003, H - 0.006, 0.002],
    [[T - 0.025, 0.02, T - 0.014, H - 0.02, 0.003]],
    m.shroud,
    {
      bevel: 0.0004,
    },
  );
  const cap = canvasMaterial(128, 128, (ctx, w, h) => {
    ctx.fillStyle = hex(design.blade);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hex(style.trim);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#dfe3e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 24px ${SANS}`;
    ctx.fillText(design.hub(c), w / 2, h / 2, w * 0.66);
  });
  addFans(
    b,
    fan - 0.0016,
    assets,
    fans.map(([x, y]) => move(x, y, T - 0.0082)),
    {
      frame: 0x141518,
      blade: design.blade,
      depth: 0.0115,
      frameless: true,
      hub: 0.31,
      speed: 7,
      cap,
      ...design.rotor,
    },
  );
}

// Steel bracket: one tongue per slot, display outputs and an exhaust grille.
function bracket(c) {
  const { b, m, g, H } = c;
  const x = -0.0095;
  const first = GPU_BOARD_DEPTH + 0.0058; // centre line of the first slot opening
  const z0 = first - 0.0091;
  const z1 = first + (g.slots - 1) * SLOT_PITCH + 0.0091;
  const ports = [0.0175, 0.0385, 0.0595, 0.0805].map((y, i) => ({
    y,
    w: i === 2 ? 0.0152 : 0.0165,
  }));
  const holes = ports.map(({ y, w }) => [
    first - 0.0032,
    y - w / 2,
    first + 0.0032,
    y + w / 2,
    0.0008,
  ]);
  for (let slot = 1; slot < g.slots; slot += 1)
    for (let y = 0.004; y < 0.093; y += 0.0082) {
      const z = first + slot * SLOT_PITCH;
      holes.push({
        points: [
          [z - 0.0066, y],
          [z + 0.0066, y + 0.003],
          [z + 0.0066, y + 0.0076],
          [z - 0.0066, y + 0.0046],
        ],
      });
    }
  b.plate('x', x + 0.001, 0.001, [z0, -0.0055, z1, 0.1062, 0.0008], holes, m.steel, { curve: 3 });
  b.span([x - 0.0078, 0.1058, z0], [x + 0.001, 0.1068, z1], m.steel, { bevel: 0.0002 });
  b.span([x + 0.001, 0.006, 0.0055], [0.004, H - 0.012, 0.0082], m.black);
  ports.forEach(({ y, w }, i) => {
    // Metal shell, dark mouth and contact tongue of every output.
    b.plate(
      'x',
      x + 0.0012,
      0.013,
      [first - 0.0031, y - w / 2 + 0.0001, first + 0.0031, y + w / 2 - 0.0001, 0.0007],
      [[first - 0.0026, y - w / 2 + 0.0006, first + 0.0026, y + w / 2 - 0.0006, 0.0005]],
      i === 2 ? m.trim : m.black,
      {
        shadow: false,
      },
    );
    b.span(
      [x + 0.002, y - w / 2 + 0.0004, first - 0.0028],
      [x + 0.0028, y + w / 2 - 0.0004, first + 0.0028],
      m.black,
      { bevel: 0, shadow: false },
    );
    b.box(0.0022, w * 0.66, 0.0011, m.black, x + 0.0009, y, first + 0.0002, {
      bevel: 0,
      shadow: false,
    });
  });
}

// Riser for upright cards: a slot under the card and a shielded ribbon to the motherboard.
function riser(c, zb) {
  const { b, m, g, assets } = c;
  const from = g.x0 + 0.0385;
  const to = from + 0.093;
  const z = g.z0 + GPU_BOARD_DEPTH;
  const y = g.bottom;
  const pcb = assets.std(0x101214, 0.5, 0.2);
  // Slot with its steel armour, standing on a small circuit board.
  b.plate(
    'y',
    y - 0.0004,
    0.0108,
    [from, z - 0.0038, to, z + 0.0038, 0.0008],
    [[from + 0.0026, z - 0.0011, to - 0.0026, z + 0.0011]],
    m.black,
    { bevel: 0.0003 },
  );
  b.box(to - from - 0.004, 0.0065, 0.0084, m.steel, (from + to) / 2, y - 0.0066, z, {
    bevel: 0.0003,
  });
  b.span([from - 0.006, y - 0.0128, z - 0.013], [to + 0.006, y - 0.0112, z + 0.013], pcb);
  // Plug on the motherboard.
  b.span([from, g.slotY - 0.0046, zb + 0.0112], [to, g.slotY + 0.0046, zb + 0.0215], m.black, {
    bevel: 0.0008,
  });
  const curve = new THREE.CatmullRomCurve3(
    [
      [g.slotY, zb + 0.021],
      [g.slotY - 0.002, zb + 0.03],
      [g.slotY - 0.02, zb + 0.0345],
      [(g.slotY + y) / 2, (zb + z) / 2 + 0.002],
      [y - 0.004, z - 0.028],
      [y - 0.0126, z - 0.012],
    ].map(([v, w]) => new THREE.Vector3(w, v, 0)),
    false,
    'centripetal',
  );
  const near = [];
  const far = [];
  for (let i = 0; i <= 28; i += 1) {
    const point = curve.getPoint(i / 28);
    const { x: tx, y: ty } = curve.getTangent(i / 28);
    near.push([point.x - ty * 0.0009, point.y + tx * 0.0009]);
    far.push([point.x + ty * 0.0009, point.y - tx * 0.0009]);
  }
  const foil = assets.coat(0x17181b, { rough: 0.42, metal: 0.5, grain: 0.5 });
  b.plate('x', to - 0.004, 0.085, { points: [...near, ...far.reverse()] }, [], foil);
}

/* ------------------------------------------------------------------ shared drawing */

// Raised panel on the fan deck; the fan openings are cut out of it with `gap` to spare.
function panel(
  c,
  points,
  material,
  { rise = 0.0016, gap = 0.0032, radius = 0.003, from = 0 } = {},
) {
  const { b, T, fans, fan, pitch } = c;
  const bevel = Math.min(0.0005, rise * 0.4);
  // The bevel widens every opening, and neighbours must not run into each other.
  const r = Math.min(fan / 2 + gap, pitch / 2 - bevel - 0.0003);
  const reaches = ([x, y]) => {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    return (
      x - r > Math.min(...xs) &&
      x + r < Math.max(...xs) &&
      y - r > Math.min(...ys) &&
      y + r < Math.max(...ys)
    );
  };
  const holes = gap === null ? [] : fans.filter(reaches).map(([x, y]) => ({ circle: [x, y, r] }));
  b.plate('z', T - 0.0018 + from + rise, rise + 0.0004, { points, radius }, holes, material, {
    bevel,
    curve: 20,
  });
}

/** Region of the deck between fan i and i + 1, following both openings; [x, y] outline. */
function bridge(c, i, { gap = 0.004, low = 0.12, high = 0.88, steps = 7 } = {}) {
  const { fans, fan, H } = c;
  const r = fan / 2 + gap;
  const side = (index, sign) => {
    const [cx, cy] = fans[index];
    return Array.from({ length: steps + 1 }, (_, k) => {
      const y = H * (low + ((high - low) * k) / steps);
      const dy = y - cy;
      const reach = Math.abs(dy) < r ? Math.sqrt(r * r - dy * dy) : 0;
      return [cx + sign * reach, y];
    });
  };
  const left = side(i, 1);
  const right = side(i + 1, -1);
  const middle = (left[0][0] + right[0][0]) / 2;
  // Fans that nearly touch leave no room in the middle: keep a hair's breadth there.
  return [
    ...left.map(([x, y]) => [Math.min(x, middle - 0.0004), y]),
    ...right.map(([x, y]) => [Math.max(x, middle + 0.0004), y]).reverse(),
  ];
}

// Lettering on the edge that faces the glass.
function edgeText(
  c,
  [x0, x1],
  [z0, z1],
  text,
  { glow = false, color = '#e8ebef', weight = 700, align = 'left' } = {},
) {
  const { b, H } = c;
  const width = 768;
  const height = Math.round((width * (z1 - z0)) / (x1 - x0));
  const material = canvasMaterial(
    width,
    height,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      ctx.font = `${weight} ${Math.round(h * 0.78)}px ${SANS}`;
      ctx.letterSpacing = `${Math.round(h * 0.06)}px`;
      ctx.fillText(text, align === 'left' ? 2 : w / 2, h * 0.54, w - 4);
    },
    { transparent: true, emissive: glow, roughness: 0.4 },
  );
  b.card('y', H + 0.0004, [x0, z0, x1, z1], material, { shadow: false });
}

const strokes = (ctx, color, width, lines, alpha = 1) => {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  lines.forEach((line) => {
    ctx.beginPath();
    line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
};

const write = (
  ctx,
  text,
  x,
  y,
  size,
  color,
  { weight = 800, align = 'left', spacing = 0, italic = false } = {},
) => {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${spacing}px`;
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${SANS}`;
  ctx.fillText(text, x, y);
  ctx.letterSpacing = '0px';
};

/** Slanted slots filling a window; the usual flow-through pattern. */
function slantedVents(x0, x1, y0, y1, pitch, slant, width = 0.55) {
  const holes = [];
  for (let x = x0; x + pitch * width < x1; x += pitch)
    holes.push({
      points: [
        [x, y0],
        [x + pitch * width, y0],
        [x + pitch * width + slant, y1],
        [x + slant, y1],
      ],
      radius: 0.001,
    });
  return holes;
}

/* ------------------------------------------------------------------ designs */

const DESIGNS = {
  // After ASUS Dual: two large fans, a folded centre and quiet diagonal lines.
  dual: {
    blade: 0x17181b,
    plate: 1.15,
    rotor: { hoop: true, blades: 11, sweep: 0.55 },
    hub: () => 'ASUS',
    outline: ({ L, H }) => [
      [0.002, 0.002],
      [L - 0.014, 0.002],
      [L - 0.001, 0.015],
      [L - 0.001, H - 0.024],
      [L - 0.02, H - 0.001],
      [0.002, H - 0.001],
    ],
    skirt: ({ L, T }) => [
      [0.002, T - 0.004],
      [0.002, T - 0.027],
      [L * 0.3, T - 0.027],
      [L * 0.34, T - 0.02],
      [L * 0.68, T - 0.02],
      [L * 0.73, T - 0.028],
      [L - 0.014, T - 0.028],
      [L - 0.004, T - 0.018],
      [L - 0.004, T - 0.004],
    ],
    backOutline: ({ L, H }) => [
      [0, 0.001],
      [L - 0.012, 0.001],
      [L, 0.013],
      [L, H - 0.001],
      [0, H - 0.001],
    ],
    vents: ({ L, H }) => slantedVents(L * 0.79, L - 0.018, H * 0.2, H * 0.8, 0.0066, 0.006),
    print: (c, ctx, w, h) => {
      write(ctx, 'ASUS', w * 0.05, h * 0.26, h * 0.13, '#c9ced5', { italic: true, spacing: 3 });
      write(ctx, 'DUAL', w * 0.05, h * 0.42, h * 0.085, '#7f858d', { weight: 600, spacing: 8 });
      const lines = [];
      for (let i = 0; i < 5; i += 1)
        lines.push([
          [w * (0.5 + i * 0.03), 0],
          [w * (0.26 + i * 0.03), h],
        ]);
      strokes(ctx, '#5b6067', 3, lines, 0.8);
      strokes(ctx, '#aab0b8', 4, [
        [
          [w * 0.05, h * 0.78],
          [w * 0.2, h * 0.78],
          [w * 0.24, h * 0.9],
          [w * 0.7, h * 0.9],
        ],
      ]);
    },
    draw: (c) => {
      const { b, m, L, H, T, fans } = c;
      panel(c, bridge(c, 0, { gap: 0.0055 }), m.deep, { gap: null, rise: 0.0022, radius: 0.0012 });
      const mid = (fans[0][0] + fans[1][0]) / 2;
      // Triangular facets above and below the centre fold.
      for (const s of SIDES) {
        const y = H / 2 + s * H * 0.47;
        panel(
          c,
          [
            [mid - 0.024, y],
            [mid + 0.024, y],
            [mid + 0.004, y - s * 0.024],
            [mid - 0.004, y - s * 0.024],
          ],
          m.trim,
          {
            gap: null,
            rise: 0.0008,
            from: s > 0 ? 0.0016 : 0.0016,
            radius: 0.0015,
          },
        );
      }
      for (const [x, s] of [
        [0.0065, 1],
        [L - 0.0065, -1],
      ])
        panel(
          c,
          [
            [x, H * 0.08],
            [x + s * 0.018, H * 0.08],
            [x + s * 0.001, H * 0.3],
            [x, H * 0.3],
          ],
          m.deep,
          { gap: null, radius: 0.001 },
        );
      b.span([L * 0.34, H - 0.0006, T - 0.0215], [L * 0.68, H + 0.0002, T - 0.0202], m.trim);
      edgeText(c, [L * 0.06, L * 0.32], [T - 0.0195, T - 0.0095], c.series);
      edgeText(c, [L * 0.8, L * 0.94], [T - 0.0205, T - 0.0105], 'DUAL', {
        color: '#aab0b8',
        align: 'center',
      });
    },
  },

  // After MSI Ventus: a ribbed two-tone shroud and blades linked in pairs.
  ventus: {
    blade: 0x1b1c1f,
    plate: 1.3,
    rotor: { links: true, blades: 14, sweep: 0.5, chord: 0.86 },
    hub: () => 'MSI',
    outline: ({ L, H }) => [
      [0.002, 0.012],
      [0.012, 0.002],
      [L * 0.42, 0.002],
      [L * 0.45, 0.005],
      [L * 0.55, 0.005],
      [L * 0.58, 0.002],
      [L - 0.012, 0.002],
      [L - 0.001, 0.012],
      [L - 0.001, H - 0.012],
      [L - 0.012, H - 0.001],
      [0.012, H - 0.001],
      [0.002, H - 0.012],
    ],
    skirt: ({ L, T }) => [
      [0.003, T - 0.004],
      [0.003, T - 0.019],
      [0.012, T - 0.025],
      [L * 0.42, T - 0.025],
      [L * 0.45, T - 0.017],
      [L * 0.55, T - 0.017],
      [L * 0.58, T - 0.025],
      [L - 0.014, T - 0.025],
      [L - 0.005, T - 0.017],
      [L - 0.005, T - 0.004],
    ],
    backOutline: ({ L, H }) => [
      [0, 0.001],
      [L, 0.001],
      [L, H - 0.012],
      [L - 0.011, H - 0.001],
      [0, H - 0.001],
    ],
    vents: ({ L, H }) => {
      const holes = [];
      for (let y = H * 0.17; y < H * 0.82; y += 0.0074)
        holes.push([L * 0.81, y, L - 0.016, y + 0.0042, 0.002]);
      return holes;
    },
    print: (c, ctx, w, h) => {
      write(ctx, 'VENTUS', w * 0.05, h * 0.84, h * 0.12, '#b9bec6', { spacing: 4 });
      write(ctx, c.series, w * 0.05, h * 0.16, h * 0.075, '#8b9199', { weight: 600, spacing: 2 });
      const lines = [];
      for (let i = 0; i < 9; i += 1)
        lines.push([
          [w * (0.62 + i * 0.012), h * 0.08],
          [w * (0.56 + i * 0.012), h * 0.92],
        ]);
      strokes(ctx, '#666b73', 3, lines, 0.8);
    },
    draw: (c) => {
      const { b, m, L, H, T, fans } = c;
      panel(c, bridge(c, 0, { gap: 0.0045, low: 0.05, high: 0.95 }), m.trim, {
        gap: null,
        rise: 0.0014,
        radius: 0.0015,
      });
      const mid = (fans[0][0] + fans[1][0]) / 2;
      // Short ribs fill the corners between the openings.
      for (const s of SIDES)
        for (let i = -3; i <= 3; i += 1) {
          const h = 0.019 - Math.abs(i) * 0.0045;
          b.box(0.0019, h, 0.0016, m.deep, mid + i * 0.0046, H / 2 + s * (H * 0.462 - h / 2), T, {
            bevel: 0.0004,
          });
        }
      for (const x of [0.0058, L - 0.0052])
        b.box(0.0022, H * 0.46, 0.0014, m.trim, x, H / 2, T - 0.0012);
      b.span([L * 0.455, H - 0.0008, T - 0.0155], [L * 0.545, H + 0.0002, T - 0.006], m.trim);
      edgeText(c, [L * 0.07, L * 0.36], [T - 0.0195, T - 0.0095], c.series);
      edgeText(c, [L * 0.66, L * 0.9], [T - 0.0195, T - 0.0095], 'VENTUS 2X', { color: '#a5abb3' });
    },
  },

  // After Gigabyte Windforce: light rings around every fan and angular grey armour.
  windforce: {
    blade: 0x1d1f23,
    plate: 1.1,
    rotor: { blades: 11, sweep: 0.38, chord: 0.8 },
    hub: () => 'GB',
    outline: ({ L, H }) => [
      [0.002, 0.008],
      [0.01, 0.002],
      [L - 0.026, 0.002],
      [L - 0.001, 0.02],
      [L - 0.001, H - 0.032],
      [L - 0.014, H - 0.001],
      [0.002, H - 0.001],
    ],
    skirt: ({ L, T }) => [
      [0.002, T - 0.004],
      [0.002, T - 0.031],
      [L * 0.24, T - 0.031],
      [L * 0.27, T - 0.024],
      [L * 0.58, T - 0.024],
      [L * 0.62, T - 0.033],
      [L * 0.88, T - 0.033],
      [L - 0.006, T - 0.02],
      [L - 0.006, T - 0.004],
    ],
    backOutline: ({ L, H }) => [
      [0, 0.001],
      [L - 0.02, 0.001],
      [L, 0.02],
      [L, H - 0.03],
      [L - 0.014, H - 0.001],
      [0, H - 0.001],
    ],
    vents: ({ L, H }) => {
      // One large window split by two struts.
      const [x0, x1, y0, y1] = [L * 0.68, L - 0.02, H * 0.16, H * 0.84];
      const third = (x1 - x0) / 3;
      return [0, 1, 2].map((i) => ({
        points: [
          [x0 + i * third + (i ? 0.002 : 0), y0],
          [x0 + (i + 1) * third - 0.005, y0],
          [x0 + (i + 1) * third - (i < 2 ? 0 : 0.004), y1],
          [x0 + i * third + 0.007, y1],
        ],
        radius: 0.003,
      }));
    },
    print: (c, ctx, w, h) => {
      write(ctx, 'GIGABYTE', w * 0.05, h * 0.2, h * 0.115, '#d3d8de', { spacing: 2 });
      write(ctx, 'WINDFORCE', w * 0.05, h * 0.84, h * 0.07, '#8e949c', { weight: 600, spacing: 6 });
      strokes(
        ctx,
        '#767c85',
        5,
        [
          [
            [w * 0.36, 0],
            [w * 0.42, h * 0.3],
            [w * 0.62, h * 0.3],
            [w * 0.66, 0],
          ],
          [
            [w * 0.36, h],
            [w * 0.42, h * 0.7],
            [w * 0.62, h * 0.7],
            [w * 0.66, h],
          ],
        ],
        0.75,
      );
    },
    draw: (c) => {
      const { b, m, L, H, T, fans, fan } = c;
      // Light rings sit in the lip of every opening.
      const halo = new PartBuilder();
      halo.add(new THREE.TorusGeometry(fan / 2 + 0.0008, 0.0011, 6, 64), m.glow, { shadow: false });
      b.array(
        halo,
        fans.map(([x, y]) => move(x, y, T - 0.0016)),
      );
      for (let i = 0; i < fans.length - 1; i += 1) {
        const mid = (fans[i][0] + fans[i + 1][0]) / 2;
        panel(c, bridge(c, i, { gap: 0.0045, low: 0.03, high: 0.97 }), m.deep, {
          gap: null,
          radius: 0.001,
        });
        for (const s of SIDES) {
          const y = H / 2 + s * H * 0.465;
          panel(
            c,
            [
              [mid - 0.026, y],
              [mid + 0.026, y],
              [mid + 0.013, y - s * 0.0125],
              [mid + 0.002, y - s * 0.027],
              [mid - 0.002, y - s * 0.027],
              [mid - 0.013, y - s * 0.0125],
            ],
            m.trim,
            { gap: null, from: 0.0014, rise: 0.001, radius: 0.0012 },
          );
        }
      }
      panel(
        c,
        [
          [L - 0.0045, H * 0.24],
          [L - 0.0045, H * 0.7],
          [L - 0.0105, H * 0.86],
          [L - 0.0105, H * 0.12],
        ],
        m.trim,
        { gap: null, rise: 0.0012, radius: 0.001 },
      );
      panel(
        c,
        [
          [0.0045, H * 0.1],
          [0.009, H * 0.1],
          [0.009, H * 0.9],
          [0.0045, H * 0.9],
        ],
        m.deep,
        { gap: null, radius: 0.001 },
      );
      // Light panel with the brand on the edge.
      b.span([L * 0.285, H - 0.0008, T - 0.0215], [L * 0.565, H + 0.0002, T - 0.0075], m.deep);
      b.span([L * 0.285, H - 0.0006, T - 0.0068], [L * 0.565, H + 0.0006, T - 0.0056], m.glow, {
        shadow: false,
      });
      edgeText(c, [L * 0.31, L * 0.54], [T - 0.02, T - 0.0095], 'GIGABYTE', {
        glow: true,
        align: 'center',
      });
      edgeText(c, [L * 0.03, L * 0.22], [T - 0.0225, T - 0.0135], c.series);
      edgeText(c, [L * 0.67, L * 0.86], [T - 0.0225, T - 0.0145], 'GAMING OC', {
        color: '#a9afb7',
      });
    },
  },

  // After MSI Gaming Trio: a thick rounded shroud with light bars either side of the middle fan.
  trio: {
    blade: 0x141518,
    plate: 1.35,
    rotor: { hoop: true, blades: 9, sweep: 0.62, chord: 0.84 },
    hub: () => 'MSI',
    outline: ({ L, H }) => [
      [0.002, 0.004],
      [L * 0.3, 0.002],
      [L * 0.33, 0.006],
      [L * 0.67, 0.006],
      [L * 0.7, 0.002],
      [L - 0.02, 0.002],
      [L - 0.001, 0.024],
      [L - 0.001, H - 0.024],
      [L - 0.02, H - 0.001],
      [0.002, H - 0.001],
    ],
    skirt: ({ L, T }) => [
      [0.002, T - 0.004],
      [0.002, T - 0.036],
      [L * 0.14, T - 0.036],
      [L * 0.2, T - 0.026],
      [L * 0.33, T - 0.026],
      [L * 0.38, T - 0.036],
      [L * 0.76, T - 0.036],
      [L * 0.82, T - 0.028],
      [L - 0.02, T - 0.028],
      [L - 0.007, T - 0.016],
      [L - 0.007, T - 0.004],
    ],
    backOutline: ({ L, H }) => [
      [0, 0.001],
      [L - 0.018, 0.001],
      [L, 0.02],
      [L, H - 0.02],
      [L - 0.018, H - 0.001],
      [0, H - 0.001],
    ],
    vents: ({ L, H }) => [
      ...slantedVents(L * 0.65, L * 0.95, H * 0.14, H * 0.48, 0.0078, 0.008),
      ...slantedVents(L * 0.65 + 0.009, L * 0.95 + 0.009, H * 0.54, H * 0.86, 0.0078, -0.008),
    ],
    print: (c, ctx, w, h) => {
      write(ctx, 'MSI', w * 0.05, h * 0.2, h * 0.16, '#d9dde3', { spacing: 2 });
      write(ctx, 'GAMING TRIO', w * 0.05, h * 0.84, h * 0.075, '#9198a1', {
        weight: 600,
        spacing: 5,
      });
      // Three claw marks across the middle.
      const claws = [0, 1, 2].map((i) => [
        [w * (0.5 + i * 0.035), h * 0.06],
        [w * (0.45 + i * 0.035), h * 0.4],
        [w * (0.47 + i * 0.035), h * 0.52],
        [w * (0.41 + i * 0.035), h * 0.94],
      ]);
      strokes(ctx, '#7f8690', 9, claws, 0.6);
    },
    draw: (c) => {
      const { b, m, L, H, T, fans, fan } = c;
      const last = fans.length - 1;
      for (let i = 0; i < last; i += 1) {
        const mid = (fans[i][0] + fans[i + 1][0]) / 2;
        const lean = i === 0 ? 1 : -1;
        for (const s of SIDES) {
          // Light bars that follow the middle fan, framed by dark facets.
          const y = H / 2 + s * H * 0.47;
          panel(
            c,
            [
              [mid - 0.03, y],
              [mid + 0.03, y],
              [mid + 0.006, y - s * 0.03],
              [mid - 0.006, y - s * 0.03],
            ],
            m.deep,
            { gap: null, radius: 0.002 },
          );
          const x = mid + lean * 0.004;
          const inner = x + lean * 0.0145;
          panel(
            c,
            [
              [x, y - s * 0.026],
              [x + lean * 0.0028, y - s * 0.026],
              [inner + lean * 0.0034, y - s * 0.004],
              [inner - lean * 0.001, y - s * 0.004],
            ],
            c.m.glow,
            { gap: null, rise: 0.0009, from: 0.0016, radius: 0.0006 },
          );
        }
      }
      // Rounded collars around the outer fans.
      const collar = new PartBuilder();
      collar.lathe(
        'z',
        [
          [fan / 2 + 0.0046, -0.0004],
          [fan / 2 + 0.0042, 0.0012],
          [fan / 2 + 0.0026, 0.0012],
          [fan / 2 + 0.0022, -0.0004],
        ],
        m.trim,
        0,
        0,
        0,
        { sides: 56 },
      );
      b.array(
        collar,
        fans.map(([x, y]) => move(x, y, T - 0.0018)),
      );
      for (const s of SIDES)
        panel(
          c,
          [
            [L - 0.005, H / 2 + s * 0.012],
            [L - 0.005, H / 2 + s * 0.036],
            [L - 0.0165, H / 2 + s * 0.055],
            [L - 0.0165, H / 2 + s * 0.051],
          ],
          m.trim,
          { gap: null, radius: 0.0008, rise: 0.0012 },
        );
      // Edge: light bar under the lettering.
      b.span([L * 0.4, H - 0.0008, T - 0.0335], [L * 0.75, H + 0.0004, T - 0.0318], m.glow, {
        shadow: false,
      });
      b.span([L * 0.4, H - 0.0008, T - 0.0302], [L * 0.75, H + 0.0001, T - 0.0085], m.deep);
      edgeText(c, [L * 0.42, L * 0.72], [T - 0.0255, T - 0.0125], c.series, {
        glow: true,
        align: 'center',
      });
      edgeText(c, [L * 0.03, L * 0.13], [T - 0.028, T - 0.0125], 'MSI', { color: '#dfe3e8' });
      edgeText(c, [L * 0.83, L * 0.95], [T - 0.0215, T - 0.014], c.chip.replace(/^RTX\s*/i, ''), {
        color: '#9198a1',
        align: 'center',
      });
    },
  },

  // After Sapphire Pulse: a sober ribbed shroud with a red pulse line.
  pulse: {
    blade: 0x1a1b1e,
    plate: 1.2,
    rotor: { hoop: true, blades: 10, sweep: 0.45 },
    hub: () => 'PULSE',
    outline: ({ L, H }) => [
      [0.002, 0.002],
      [L - 0.008, 0.002],
      [L - 0.001, 0.009],
      [L - 0.001, H - 0.009],
      [L - 0.008, H - 0.001],
      [0.002, H - 0.001],
    ],
    skirt: ({ L, T }) => [
      [0.002, T - 0.004],
      [0.002, T - 0.026],
      [L * 0.2, T - 0.026],
      [L * 0.23, T - 0.03],
      [L * 0.52, T - 0.03],
      [L * 0.55, T - 0.026],
      [L - 0.006, T - 0.026],
      [L - 0.006, T - 0.004],
    ],
    backOutline: ({ L, H }) => [
      [0, 0.001],
      [L, 0.001],
      [L, H - 0.001],
      [0, H - 0.001],
    ],
    vents: ({ L, H }) => {
      const holes = [];
      for (let row = 0; row < 8; row += 1)
        for (let col = 0; col < 7; col += 1) {
          const x = L * 0.74 + col * 0.0112 + (row % 2) * 0.0056;
          const y = H * 0.16 + row * 0.0112;
          if (x + 0.005 < L - 0.01)
            holes.push({
              points: Array.from({ length: 6 }, (_, k) => [
                x + Math.sin((k * Math.PI) / 3) * 0.0052,
                y + Math.cos((k * Math.PI) / 3) * 0.0052,
              ]),
            });
        }
      return holes;
    },
    print: (c, ctx, w, h) => {
      write(ctx, 'SAPPHIRE', w * 0.05, h * 0.18, h * 0.1, '#c9ced5', { weight: 700, spacing: 5 });
      write(ctx, 'RADEON', w * 0.05, h * 0.85, h * 0.085, '#8f959d', { weight: 600, spacing: 3 });
      const y = h * 0.52;
      strokes(
        ctx,
        hex(c.style.light),
        7,
        [
          [
            [0, y],
            [w * 0.27, y],
            [w * 0.29, y - h * 0.09],
            [w * 0.31, y + h * 0.28],
            [w * 0.335, y - h * 0.36],
            [w * 0.36, y + h * 0.15],
            [w * 0.375, y],
            [w * 0.7, y],
          ],
        ],
        0.95,
      );
    },
    draw: (c) => {
      const { b, m, L, H, T, fans } = c;
      const inset = 0.0062;
      panel(
        c,
        [
          [inset, inset],
          [L - inset, inset],
          [L - inset, H - inset],
          [inset, H - inset],
        ],
        m.deep,
        { gap: 0.0026, rise: 0.0012, radius: 0.005 },
      );
      const red = c.assets.std(c.style.light, 0.4, 0.2);
      for (let i = 0; i < fans.length - 1; i += 1) {
        const mid = (fans[i][0] + fans[i + 1][0]) / 2;
        for (const s of SIDES) {
          const y = H / 2 + s * H * 0.38;
          // Ventilation ribs in the corners between the fans, one of them red.
          for (let k = -3; k <= 3; k += 1) {
            const h = 0.017 - Math.abs(k) * 0.0036;
            b.box(
              0.0016,
              h,
              0.0016,
              k === (s > 0 ? 1 : -1) ? red : m.trim,
              mid + k * 0.0042,
              y + (s * (0.017 - h)) / 2,
              T - 0.0002,
              { bevel: 0.0004 },
            );
          }
        }
      }
      b.span([L * 0.235, H - 0.0008, T - 0.0284], [L * 0.515, H + 0.0001, T - 0.0065], m.deep);
      b.span([L * 0.2, H - 0.0006, T - 0.0056], [L * 0.55, H + 0.0004, T - 0.0044], red);
      edgeText(c, [L * 0.26, L * 0.49], [T - 0.0245, T - 0.0105], 'SAPPHIRE', { align: 'center' });
      edgeText(c, [L * 0.03, L * 0.17], [T - 0.0195, T - 0.0105], c.series);
      edgeText(c, [L * 0.82, L * 0.96], [T - 0.0195, T - 0.0105], 'PULSE', {
        color: hex(c.style.light),
        align: 'center',
      });
    },
  },
};
