// Detailed PC cases. Each model follows the proportions and signature details of a real product
// and is assembled around the seats from case-specs.js, so every part has a place to go.
import * as THREE from 'three';
import {
  rearPanel,
  motherboardTray,
  topRails,
  glassPane,
  rightPanel,
  towerTop,
  psuShroud,
  towerFloor,
  frontBulkhead,
  mountFans,
  ioPorts,
  wordmark,
  accentLight,
} from './case-parts.js';
import { caseSeats } from './case-specs.js';
import { PartBuilder, grilleCellGeometry } from './part-builder.js';
import { buildCrystal, buildOpenFrame } from './premium-cases.js';

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const SIDES = [-1, 1];

export function buildCase(style, assets) {
  const seats = caseSeats(style);
  const c = {
    ...seats,
    style,
    assets,
    b: new PartBuilder(),
    bodyY: -style.height / 2 + style.foot, // underside of the body, above the feet
    top: style.height / 2,
    m: caseMaterials(style, assets),
  };
  const model = MODELS[style.model];
  model.build(c);
  mountFans(c, model.fans?.(c) || {});
  const group = c.b.build();
  const covers = group.getObjectByName('slot-covers');
  // Expansion slots open up where the graphics card's bracket sits.
  group.userData.setOccupiedSlots = (slot, count) => {
    const first = seats.verticalGpu ? 0 : slot;
    covers.userData.matrices.forEach((matrix, i) =>
      covers.setMatrixAt(i, i >= first && i < first + count ? HIDDEN : matrix),
    );
    covers.instanceMatrix.needsUpdate = true;
  };
  return group;
}

function caseMaterials(style, assets) {
  const white = style.light && {
    cover: assets.coat(0xdfe3e7, { rough: 0.5, metal: 0.25 }),
    frit: assets.std(0xd4d9df, 0.35, 0.05, { side: THREE.DoubleSide }),
    fine: assets.mesh(0xe2e6ea, { pitch: 0.0026, hole: 0.7 }),
    hex: assets.mesh(0xd9dee3, { pattern: 'hex', pitch: 0.0068, hole: 0.84 }),
    filter: assets.mesh(0xa9afb7, { pitch: 0.0021, hole: 0.62 }),
    rubber: assets.std(0xaeb4bb, 0.9, 0),
    pane: assets.pane(0x1a2026, 0.1),
  };
  return {
    body: assets.coat(style.body, { rough: 0.46, metal: 0.35 }),
    inner: assets.coat(style.interior, { rough: 0.62, metal: 0.25 }),
    edge: assets.coat(0x101113, { rough: 0.45, metal: 0.4 }),
    dark: assets.std(0x08090a, 0.75, 0.15),
    rubber: assets.std(0x0c0d0f, 0.95, 0),
    steel: assets.std(0x9ea3a9, 0.28, 0.95),
    glassEdge: assets.std(0x6f8791, 0.18, 0.5),
    screw: assets.std(0x2b2d31, 0.32, 0.9),
    brass: assets.std(0xc79a4b, 0.26, 1),
    cover: assets.coat(0x1c1d20, { rough: 0.5, metal: 0.3 }),
    frit: assets.std(0x060708, 0.3, 0.1, { side: THREE.DoubleSide }),
    fine: assets.mesh(0x1d1e21, { pitch: 0.0026, hole: 0.7 }),
    hex: assets.mesh(0x222327, { pattern: 'hex', pitch: 0.0068, hole: 0.84 }),
    filter: assets.mesh(0x141517, { pitch: 0.0021, hole: 0.62 }),
    pane: assets.pane(0x0a0c0f, style.open ? 0.07 : 0.17),
    ...white,
  };
}

/* ------------------------------------------------------------------ Lian Li O11 Dynamic EVO style */

function buildEvo(c) {
  const { b, m, D, H, W, top, bodyY, trayZ, floorY, topY, frontX, assets, fans, chamberZ } = c;
  const alu = assets.satin(0xc9cdd2, { rough: 0.3, metal: 0.6 });
  const split = trayZ - 0.0012;
  const back = -D / 2;
  const front = D / 2;

  rearPanel(c);
  const side = fans.filter((fan) => fan.id.startsWith('side'));
  const screwSlots = side.flatMap(({ position: [x, y] }) =>
    SIDES.map((s) => [x + s * 0.0525 - 0.002, y - 0.05, x + s * 0.0525 + 0.002, y + 0.05, 0.002]),
  );
  motherboardTray(c, {
    end: frontX - 0.001,
    holes: [...side.map(({ position: [x, y] }) => ({ circle: [x, y, 0.0498] })), ...screwSlots],
  });

  // Hollow plinth with a filtered intake below the bottom fans.
  const well = [back + 0.03, trayZ + 0.014, front - 0.03, W / 2 - 0.016, 0.004];
  b.plate('y', bodyY, 0.018, [back, -W / 2, front, W / 2, 0.003], [well], m.body, {
    bevel: 0.0012,
  });
  b.surface('y', bodyY - 0.0165, well, [], m.filter);
  const bottom = fans.filter((fan) => fan.id.startsWith('bottom'));
  b.plate(
    'y',
    floorY,
    0.0012,
    [back + 0.006, -W / 2 + 0.0015, front - 0.0045, W / 2 - 0.0045],
    bottom.map(({ position: [x, , z] }) => ({ circle: [x, z, 0.0555] })),
    m.inner,
    { curve: 20 },
  );
  // Tapered feet.
  for (const sx of SIDES)
    for (const sz of SIDES) {
      const x = sx * (D / 2 - 0.004);
      const inner = x - sx * 0.062;
      const y = -H / 2 + 0.0015;
      const points = [
        [x, bodyY - 0.017],
        [x - sx * 0.003, y],
        [inner, y],
        [inner - sx * 0.014, bodyY - 0.017],
      ];
      const z = sz * (W / 2 - 0.004);
      b.plate(
        'z',
        Math.max(z, z - sz * 0.034),
        0.034,
        { points: sx > 0 ? points.reverse() : points },
        [],
        m.body,
        { bevel: 0.0008 },
      );
      b.box(0.05, 0.002, 0.026, m.rubber, x - sx * 0.032, -H / 2 + 0.001, sz * (W / 2 - 0.021), {
        bevel: 0.0005,
      });
    }
  // Chevron on the plinth with the front ports.
  const groove = (z0, z1, slant) =>
    b.plate(
      'x',
      front + 0.0001,
      0.0004,
      {
        points: [
          [z0, bodyY - 0.0004],
          [z0 + 0.0009, bodyY - 0.0004],
          [z0 + 0.0009 + slant, bodyY - 0.0176],
          [z0 + slant, bodyY - 0.0176],
        ],
      },
      [],
      m.dark,
      { shadow: false, z: z1 },
    );
  groove(chamberZ - 0.052, 0, 0.007);
  groove(chamberZ + 0.052, 0, -0.007);
  b.within({ x: front, y: bodyY - 0.009, z: chamberZ, rz: -Math.PI / 2 }, () =>
    b.within({ ry: Math.PI / 2 }, () =>
      ioPorts(c, [
        ['audio', -0.033],
        ['usb', -0.018],
        ['usb', 0.003],
        ['usbc', 0.022],
      ]),
    ),
  );

  // Brushed aluminium over the rear chamber: front strip, folded into the top.
  b.span([front - 0.003, bodyY + 0.0008, -W / 2], [front, top, split - 0.0008], alu, {
    bevel: 0.0008,
  });
  b.span([back, top - 0.003, -W / 2], [front - 0.0032, top, split - 0.0008], alu, {
    bevel: 0.0008,
  });
  b.span(
    [front - 0.0042, bodyY, split - 0.0012],
    [front - 0.0012, top - 0.0012, split + 0.0016],
    m.dark,
    { bevel: 0 },
  );
  // Chevron power button, reset and light switch on the strip.
  const by = top - 0.052;
  const bz = -W / 2 + 0.014;
  b.plate(
    'x',
    front + 0.0014,
    0.002,
    {
      points: [
        [bz - 0.0075, by + 0.0115],
        [bz - 0.0075, by - 0.0115],
        [bz + 0.0005, by - 0.017],
        [bz + 0.0075, by - 0.0115],
        [bz + 0.0075, by + 0.0115],
        [bz + 0.0005, by + 0.006],
      ],
    },
    [],
    alu,
    { bevel: 0.0006 },
  );
  b.box(0.0004, 0.0008, 0.0055, assets.glow(c.style.accent, 2), front + 0.0015, by - 0.004, bz, {
    bevel: 0,
    shadow: false,
  });
  b.box(0.0024, 0.0065, 0.0065, alu, front + 0.0002, by - 0.031, bz, { bevel: 0.0006 });
  b.box(0.0024, 0.031, 0.0045, alu, front + 0.0002, by - 0.059, bz, { bevel: 0.0008 });

  // Main chamber top: fine mesh in a slim frame.
  const mesh = [back + 0.013, split + 0.012, front - 0.013, W / 2 - 0.013, 0.004];
  b.plate('y', top, 0.003, [back, split + 0.0008, front, W / 2, 0.0015], [mesh], m.body, {
    bevel: 0.0007,
  });
  b.surface('y', top - 0.0008, mesh, [], m.fine);
  b.surface('y', top - 0.002, mesh, [], m.filter);
  topRails(c, back + 0.007, frontX - 0.001);

  // Slotted chassis post where the front glass meets the fan bracket.
  const postSlots = [];
  for (let y = floorY + 0.02; y < topY - 0.03; y += 0.031)
    postSlots.push([trayZ + 0.0035, y, trayZ + 0.0065, y + 0.022, 0.0015]);
  b.plate(
    'x',
    frontX,
    0.0012,
    [trayZ - 0.001, floorY, trayZ + 0.01, topY + 0.004],
    postSlots,
    m.inner,
  );
  b.span(
    [frontX - 0.0012, floorY, W / 2 - 0.0082],
    [front - 0.0045, floorY + 0.0045, W / 2 - 0.0056],
    m.inner,
  );
  b.span(
    [back + 0.007, floorY, W / 2 - 0.0082],
    [front - 0.0045, floorY + 0.0045, W / 2 - 0.0056],
    m.inner,
  );

  // Two panes meeting at a clear corner.
  glassPane(
    c,
    'z',
    W / 2,
    [back + 0.0025, bodyY + 0.0008, front - 0.0002, top - 0.0036],
    [0.013, 0.012, 0.0035, 0.012],
  );
  glassPane(
    c,
    'x',
    front,
    [split + 0.0022, bodyY + 0.0008, W / 2 - 0.0044, top - 0.0036],
    [0.013, 0.012, 0.0035, 0.012],
  );

  // Vented right panel: one field for the PSU, one for the side fans.
  rightPanel(c, back, front - 0.0035, bodyY + 0.0008, top - 0.0036, [
    [back + 0.028, bodyY + 0.02, back + 0.188, top - 0.026, 0.004],
    [front - 0.158, bodyY + 0.02, front - 0.03, top - 0.026, 0.004],
  ]);

  // Light strip along the foot of the glass.
  b.span(
    [front - 0.0068, floorY + 0.0002, trayZ + 0.014],
    [front - 0.0054, floorY + 0.0028, W / 2 - 0.012],
    assets.glow(c.style.accent, 2.2),
    { bevel: 0, shadow: false },
  );
  accentLight(c, [0.1, floorY + 0.08, chamberZ + 0.03]);
}

/* ------------------------------------------------------------------ NZXT H6 Flow style */

function buildAngled(c) {
  const { b, m, D, H, W, top, bodyY, trayZ, floorY, topY, rearX, fans, assets, style } = c;
  const cut = style.chamfer;
  const back = -D / 2;
  const front = D / 2;
  const right = -W / 2;
  // Plan view with the front right corner cut at 45°, optionally inset.
  const plan = (i = 0) => {
    const k = i * (Math.SQRT2 - 1);
    return {
      points: [
        [back + i, right + i],
        [front - cut - k, right + i],
        [front - i, right + cut + k],
        [front - i, W / 2 - i],
        [back + i, W / 2 - i],
      ],
    };
  };

  rearPanel(c);
  const wall = 0.083;
  motherboardTray(c, { end: wall });
  // Partition that closes the rear chamber behind the angled fans, with a vertical vent.
  const strip = [right + 0.018, floorY + 0.03, trayZ - 0.014, topY - 0.03, 0.004];
  b.plate('x', wall, 0.0012, [right + 0.0015, floorY, trayZ, topY + 0.001], [strip], m.inner);
  b.surface('x', wall - 0.0006, strip, [], m.hex);

  // Plinth, floor with two 140 mm fan positions, round feet.
  const well = [back + 0.026, trayZ + 0.016, 0.142, W / 2 - 0.018, 0.005];
  b.plate('y', bodyY, 0.02, plan(), [well], m.body, { bevel: 0.0012 });
  b.surface('y', bodyY - 0.0185, well, [], m.filter);
  const mounts = [];
  for (const x of [-0.097, 0.05]) {
    mounts.push({ circle: [x, c.chamberZ, 0.0665] });
    for (const a of SIDES)
      for (const d of SIDES)
        mounts.push([
          x + a * 0.0625 - 0.0045,
          c.chamberZ + d * 0.0625 - 0.002,
          x + a * 0.0625 + 0.0045,
          c.chamberZ + d * 0.0625 + 0.002,
          0.002,
        ]);
  }
  b.plate('y', floorY, 0.0012, plan(0.0055), mounts, m.inner, { curve: 22 });
  b.surface(
    'y',
    floorY - 0.0004,
    [-0.17, c.chamberZ - 0.072, 0.123, c.chamberZ + 0.072],
    [],
    m.hex,
  );
  for (const [x, z] of [
    [back + 0.032, right + 0.03],
    [back + 0.032, W / 2 - 0.03],
    [front - 0.034, W / 2 - 0.03],
    [front - cut - 0.012, right + 0.03],
  ]) {
    b.lathe(
      'y',
      [
        [0.017, 0.0085],
        [0.017, 0.003],
        [0.015, 0.0015],
      ],
      m.edge,
      x,
      -H / 2,
      z,
      { sides: 32 },
    );
    b.rod('y', 0.0145, 0.002, m.rubber, x, -H / 2 + 0.001, z, { sides: 28 });
  }
  b.within({ x: front, y: bodyY - 0.01, z: 0.082, rz: -Math.PI / 2 }, () =>
    b.within({ ry: Math.PI / 2 }, () =>
      ioPorts(c, [
        ['power', -0.034],
        ['audio', -0.017],
        ['usbc', -0.004],
        ['usb', 0.013],
        ['usb', 0.034],
      ]),
    ),
  );

  // Fully perforated top that follows the cut corner.
  const inset = plan(0.011);
  b.plate('y', top, 0.003, plan(), [inset], m.body, { bevel: 0.0008 });
  b.surface('y', top - 0.0008, inset, [], m.fine);
  b.surface('y', top - 0.002, inset, [], m.filter);
  topRails(c, back + 0.007, front - 0.0068);
  b.plate('y', topY + 0.0014, 0.0012, [rearX, right + 0.002, wall, trayZ - 0.0012], [], m.inner);

  // Angled intake: outer mesh door and the fan bracket behind it.
  const span = cut * Math.SQRT2;
  const door = [-span / 2 + 0.0016, bodyY + 0.0008, span / 2 - 0.0016, top - 0.0036, 0.002];
  const grid = [door[0] + 0.0085, door[1] + 0.012, door[2] - 0.0085, door[3] - 0.012, 0.004];
  const corner = fans.filter((fan) => fan.id.startsWith('corner'));
  b.within({ x: front - cut / 2, z: right + cut / 2, ry: Math.PI * 0.75 }, () => {
    b.plate('z', 0, 0.0014, door, [grid], m.body, { bevel: 0.0005 });
    b.surface('z', -0.0004, grid, [], m.fine);
    b.surface('z', -0.0016, grid, [], m.filter);
    b.plate(
      'z',
      -0.0026,
      0.0012,
      [-span / 2 + 0.006, floorY, span / 2 - 0.006, topY + 0.002],
      corner.map(({ position: [, y] }) => ({ circle: [0, y, 0.0555] })),
      m.inner,
      { curve: 20 },
    );
  });

  // Wrap-around glass with no pillar at the corner.
  glassPane(
    c,
    'z',
    W / 2,
    [back + 0.0025, bodyY + 0.0008, front - 0.0002, top - 0.0036],
    [0.013, 0.01, 0.003, 0.01],
  );
  glassPane(
    c,
    'x',
    front,
    [right + cut + 0.003, bodyY + 0.0008, W / 2 - 0.0044, top - 0.0036],
    [0.009, 0.01, 0.003, 0.01],
  );
  b.span(
    [front - 0.0085, floorY, right + cut + 0.002],
    [front - 0.005, topY + 0.004, right + cut + 0.009],
    m.inner,
  );

  rightPanel(c, back, front - cut - 0.0015, bodyY + 0.0008, top - 0.0036, [
    [back + 0.024, bodyY + 0.022, back + 0.2, top - 0.03, 0.005],
  ]);
  b.card(
    'z',
    W / 2 + 0.0002,
    [back + 0.016, bodyY - 0.0145, back + 0.07, bodyY - 0.0045],
    wordmark(c),
  );
  accentLight(c, [0.1, 0.02, 0.03]);
}

/* ------------------------------------------------------------------ Fractal Design North XL style */

function buildSlats(c) {
  const { b, m, D, H, W, top, bodyY, floorY, frontX, trayZ, assets } = c;
  const back = -D / 2;
  const front = D / 2;
  const wood = assets.wood();

  rearPanel(c);
  motherboardTray(c, { end: frontX });
  psuShroud(c, { label: wordmark(c) });
  towerFloor(c, front - 0.004);
  frontBulkhead(c);

  // Wood slats standing proud of a black mesh, held between rounded steel posts.
  const post = 0.0135;
  const inner = W / 2 - post;
  for (const s of SIDES) {
    const [z0, z1] = [s * inner, s * (W / 2)].sort((p, q) => p - q);
    b.plate('y', top, top - bodyY, [frontX + 0.0016, z0, front - 0.0012, z1, 0.0055], [], m.body, {
      bevel: 0.0009,
      curve: 6,
    });
  }
  b.surface('x', front - 0.0155, [-inner, bodyY + 0.004, inner, top - 0.003], [], m.fine);
  b.surface('x', front - 0.0168, [-inner, bodyY + 0.004, inner, top - 0.003], [], m.filter);
  for (const y of [bodyY + 0.005, top - 0.0065])
    b.span([frontX + 0.0016, y - 0.005, -inner], [front - 0.0135, y + 0.005, inner], m.body);
  const count = 7;
  const pitch = (inner * 2 - 0.004) / count;
  for (let i = 0; i < count; i += 1) {
    const z = (i - (count - 1) / 2) * pitch;
    const half = pitch * 0.355;
    b.plate(
      'y',
      top - 0.0016,
      top - bodyY - 0.0045,
      [front - 0.0128, z - half, front, z + half, 0.0038],
      [],
      wood,
      {
        bevel: 0.0007,
        curve: 5,
      },
    );
    // Steel carrier behind each slat.
    b.span(
      [front - 0.0148, bodyY + 0.006, z - 0.0025],
      [front - 0.0126, top - 0.006, z + 0.0025],
      m.dark,
      { bevel: 0 },
    );
  }

  // Top: mesh over the radiator, plain deck with a brass power button, leather pull at the back.
  const deck = frontX + 0.0012;
  towerTop(c, back, deck, [back + 0.018, -W / 2 + 0.016, frontX - 0.066, W / 2 - 0.016, 0.006]);
  topRails(c, back + 0.007, frontX);
  b.within({ x: frontX - 0.03, y: top, ry: -Math.PI / 2 }, () =>
    ioPorts(c, [
      ['usb', -0.066],
      ['usb', -0.045],
      ['usbc', -0.026],
      ['audio', -0.0115],
      ['power', 0.0105],
    ]),
  );
  const leather = assets.coat(0x9a6237, { rough: 0.78, metal: 0, grain: 0.9 });
  b.span([back - 0.0035, top - 0.0052, -0.016], [back + 0.016, top + 0.0008, 0.016], leather, {
    bevel: 0.0014,
  });
  b.rod('y', 0.0021, 0.0012, m.brass, back + 0.0105, top + 0.0012, 0, { sides: 18 });

  glassPane(
    c,
    'z',
    W / 2,
    [back + 0.0025, bodyY + 0.0008, frontX + 0.0012, top - 0.0042],
    [0.013, 0.011, 0.012, 0.011],
  );
  rightPanel(c, back, frontX + 0.0012, bodyY, top - 0.0042);

  // Machined feet with a brass collar.
  for (const sx of SIDES)
    for (const sz of SIDES) {
      const x = sx * (D / 2 - 0.05);
      const z = sz * (W / 2 - 0.03);
      const foot = (grow) => [
        x - 0.03 - grow,
        z - 0.013 - grow,
        x + 0.03 + grow,
        z + 0.013 + grow,
        0.013 + grow,
      ];
      b.plate('y', bodyY, 0.0045, foot(0.0012), [], m.body, { bevel: 0.0006 });
      b.plate('y', bodyY - 0.0045, 0.0018, foot(0.0002), [], m.brass, { bevel: 0.0004 });
      b.plate('y', bodyY - 0.0063, 0.0132, foot(-0.001), [], m.edge, { bevel: 0.001 });
      b.plate('y', -H / 2 + 0.0026, 0.0026, foot(-0.003), [], m.rubber);
    }
  accentLight(c, [0.02, c.y0 - 0.02, trayZ + 0.12], 0.05);
}

/* ------------------------------------------------------------------ Corsair 4000D Airflow style */

// Fill a rectangle (z, y) on a +x facing panel with interlocking triangular cells.
function triangleGrille(c, x, [z0, y0, z1, y1], edge, depth, material) {
  const rise = (edge * Math.sqrt(3)) / 2;
  const radius = edge / Math.sqrt(3);
  const up = [];
  const down = [];
  const rows = Math.ceil((y1 - y0) / rise);
  const columns = Math.ceil((z1 - z0) / edge) + 1;
  // The sheet around the opening hides the rims of the outermost cells.
  const reach = 0.0022;
  const place = (list, z, y) => {
    if (z < z0 - reach || z > z1 + reach || y < y0 - reach || y > y1 + reach) return;
    list.push(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, y, z));
  };
  const startY = (y0 + y1) / 2 - (rows * rise) / 2;
  const middle = (z0 + z1) / 2;
  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 ? edge / 2 : 0;
    for (let col = 0; col < columns; col += 1) {
      const z = middle + (col - (columns - 1) / 2) * edge + offset - edge / 4;
      place(up, z, startY + row * rise + rise / 3);
      place(down, z + edge / 2, startY + row * rise + (rise * 2) / 3);
    }
  }
  const cell = (turn) =>
    grilleCellGeometry(3, radius * 1.01, radius * 0.77, depth, { turn, round: 0.36 });
  c.b.repeat(cell(Math.PI / 2), material, up, { shadow: false });
  c.b.repeat(cell(-Math.PI / 2), material, down, { shadow: false });
}

function buildAirflow(c) {
  const { b, m, D, H, W, top, bodyY, floorY, frontX, assets } = c;
  const back = -D / 2;
  const front = D / 2;

  rearPanel(c);
  motherboardTray(c, { end: frontX });
  psuShroud(c, { label: wordmark(c) });
  towerFloor(c, front - 0.004);
  frontBulkhead(c);

  // Front: a flat steel grille floating between two bevelled side posts.
  const panel = W / 2 - 0.0245;
  for (const s of SIDES) {
    const points = [
      [frontX + 0.0014, s * (W / 2)],
      [front - 0.0045, s * (W / 2)],
      [front, s * (W / 2 - 0.0045)],
      [front - 0.0135, s * (panel + 0.0035)],
      [frontX + 0.0014, s * (panel + 0.0035)],
    ];
    b.plate(
      'y',
      top - 0.0003,
      top - bodyY - 0.0006,
      { points: s > 0 ? points : points.reverse() },
      [],
      m.body,
      {
        bevel: 0.0008,
      },
    );
  }
  for (const [y0, y1] of [
    [bodyY, bodyY + 0.017],
    [top - 0.0165, top - 0.0036],
  ])
    b.span([frontX + 0.0014, y0, -panel - 0.0036], [front - 0.0128, y1, panel + 0.0036], m.body, {
      bevel: 0.0012,
    });
  const sheet = [-panel, bodyY + 0.0185, panel, top - 0.018, 0.005];
  const opening = [sheet[0] + 0.0105, sheet[1] + 0.02, sheet[2] - 0.0105, sheet[3] - 0.0105, 0.003];
  b.plate('x', front, 0.0016, sheet, [opening], m.body, { bevel: 0.0005 });
  b.plate(
    'x',
    front - 0.0014,
    0.009,
    [sheet[0] + 0.001, sheet[1] + 0.001, sheet[2] - 0.001, sheet[3] - 0.001, 0.004],
    [opening],
    m.edge,
  );
  triangleGrille(c, front - 0.0005, opening, 0.0142, 0.0016, m.body);
  b.surface('x', front - 0.0095, opening, [], m.filter);
  b.card('x', front + 0.0002, [-0.03, sheet[1] + 0.0045, 0.03, sheet[1] + 0.0155], wordmark(c));

  // Top: long mesh field, ports in a row, woven tag at the back.
  towerTop(c, back, front - 0.0012, [
    back + 0.014,
    -W / 2 + 0.018,
    frontX - 0.062,
    W / 2 - 0.018,
    0.007,
  ]);
  topRails(c, back + 0.007, frontX);
  b.within({ x: frontX - 0.03, y: top, ry: -Math.PI / 2 }, () =>
    ioPorts(c, [
      ['reset', -0.052],
      ['audio', -0.036],
      ['usbc', -0.02],
      ['usb', -0.001],
      ['power', 0.024],
    ]),
  );
  const tag = assets.std(0xe3f04a, 0.7, 0);
  b.span([back - 0.0045, top - 0.0045, -0.019], [back + 0.013, top + 0.0007, 0.019], tag, {
    bevel: 0.0011,
  });
  b.within({ x: back + 0.0045, y: top + 0.0009, ry: -Math.PI / 2 }, () =>
    b.card('y', 0, [-0.0165, -0.0035, 0.0165, 0.0035], assets.decal('BUILDLAB', '#1a1d10')),
  );

  glassPane(
    c,
    'z',
    W / 2,
    [back + 0.0025, bodyY + 0.0008, frontX + 0.001, top - 0.0042],
    [0.016, 0.011, 0.02, 0.011],
  );
  rightPanel(c, back, frontX + 0.001, bodyY, top - 0.0042);

  // Splayed trapezoid feet.
  for (const sx of SIDES)
    for (const sz of SIDES) {
      const x = sx * (D / 2 - 0.0035);
      const points = [
        [x, bodyY + 0.0004],
        [x - sx * 0.0045, -H / 2 + 0.002],
        [x - sx * 0.029, -H / 2 + 0.002],
        [x - sx * 0.047, bodyY + 0.0004],
      ];
      const z = sz * (W / 2 - 0.003);
      b.plate(
        'z',
        Math.max(z, z - sz * 0.03),
        0.03,
        { points: sx > 0 ? points.reverse() : points },
        [],
        m.body,
        { bevel: 0.0009 },
      );
      b.box(
        0.022,
        0.0024,
        0.022,
        m.rubber,
        x - sx * 0.0168,
        -H / 2 + 0.0012,
        sz * (W / 2 - 0.018),
        { bevel: 0.0005 },
      );
    }
  accentLight(c, [0.1, 0.05, 0.04], 0.05);
}

/* ------------------------------------------------------------------ Fractal Design Pop Mini Air style */

// Fill a rectangle (z, y) on a +x facing panel with hexagonal cells.
function hexGrille(c, x, [z0, y0, z1, y1], radius, depth, material) {
  const stepZ = radius * Math.sqrt(3);
  const stepY = radius * 1.5;
  const rows = Math.ceil((y1 - y0) / stepY) + 1;
  const columns = Math.ceil((z1 - z0) / stepZ) + 1;
  const cells = [];
  const reach = 0.0052;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const y = (y0 + y1) / 2 + (row - (rows - 1) / 2) * stepY;
      const z =
        (z0 + z1) / 2 + (col - (columns - 1) / 2) * stepZ + ((row % 2 ? 1 : -1) * stepZ) / 4;
      if (z < z0 - reach || z > z1 + reach || y < y0 - reach || y > y1 + reach) continue;
      cells.push(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, y, z));
    }
  }
  const cell = grilleCellGeometry(6, radius * 1.01, radius * 0.83, depth, {
    turn: Math.PI / 2,
    round: 0.2,
  });
  c.b.repeat(cell, material, cells, { shadow: false });
}

function buildHoneycomb(c) {
  const { b, m, D, H, W, top, bodyY, floorY, frontX, assets, style } = c;
  const back = -D / 2;
  const front = D / 2;
  const core = assets.coat(style.accent, { rough: 0.55, metal: 0.05 });

  rearPanel(c);
  motherboardTray(c, { end: frontX });
  psuShroud(c, { label: wordmark(c) });
  towerFloor(c, front - 0.004);
  frontBulkhead(c);

  // Front: deep honeycomb above a pull-out drawer, split by a shadow gap.
  const splitY = bodyY + 0.078;
  const face = [-W / 2 + 0.0004, splitY + 0.0012, W / 2 - 0.0004, top - 0.0004, 0.006];
  const opening = [face[0] + 0.0145, face[1] + 0.013, face[2] - 0.0145, face[3] - 0.0155, 0.005];
  b.plate('x', front, front - frontX - 0.0016, face, [opening], m.body, {
    bevel: 0.0014,
    curve: 6,
  });
  hexGrille(c, front - 0.0016, opening, 0.0088, 0.0055, m.body);
  b.surface('x', front - 0.0085, opening, [], m.filter);
  b.plate(
    'x',
    front - 0.0004,
    front - frontX - 0.003,
    [face[0], bodyY + 0.0002, face[2], splitY - 0.0012, 0.006],
    [],
    m.body,
    { bevel: 0.0014, curve: 6 },
  );
  b.span(
    [frontX + 0.0016, bodyY + 0.004, -W / 2 + 0.003],
    [front - 0.003, top - 0.004, -W / 2 + 0.005],
    m.dark,
    { bevel: 0 },
  );
  b.span(
    [frontX + 0.0016, splitY - 0.002, -W / 2 + 0.003],
    [front - 0.004, splitY + 0.002, W / 2 - 0.003],
    m.dark,
    { bevel: 0 },
  );
  // Drawer outline, coloured pull and name.
  const drawer = [-0.084, bodyY + 0.02, 0.084, splitY - 0.013, 0.005];
  b.plate(
    'x',
    front - 0.0002,
    0.0006,
    drawer,
    [[drawer[0] + 0.0009, drawer[1] + 0.0009, drawer[2] - 0.0009, drawer[3] - 0.0009, 0.0042]],
    m.dark,
    { shadow: false },
  );
  b.box(0.0016, 0.0042, 0.03, core, front + 0.0002, drawer[3] - 0.0046, 0, { bevel: 0.0006 });
  b.card('x', front + 0.0001, [-0.034, bodyY + 0.0335, 0.034, bodyY + 0.0465], wordmark(c));

  towerTop(c, back, front - 0.0002, [
    back + 0.016,
    -W / 2 + 0.016,
    frontX - 0.058,
    W / 2 - 0.016,
    0.008,
  ]);
  topRails(c, back + 0.007, frontX);
  b.within({ x: frontX - 0.026, y: top, ry: -Math.PI / 2 }, () =>
    ioPorts(c, [
      ['usb', -0.05],
      ['usb', -0.028],
      ['audio', -0.011],
      ['power', 0.012],
    ]),
  );

  glassPane(
    c,
    'z',
    W / 2,
    [back + 0.0025, bodyY + 0.0008, frontX + 0.001, top - 0.0042],
    [0.013, 0.011, 0.013, 0.011],
  );
  rightPanel(c, back, frontX + 0.001, bodyY, top - 0.0042);

  for (const sx of SIDES)
    for (const sz of SIDES) {
      const x = sx * (D / 2 - 0.042);
      const z = sz * (W / 2 - 0.026);
      b.plate(
        'y',
        bodyY + 0.0002,
        0.0155,
        [x - 0.034, z - 0.014, x + 0.034, z + 0.014, 0.012],
        [],
        m.edge,
        { bevel: 0.0012 },
      );
      b.plate(
        'y',
        -H / 2 + 0.0028,
        0.0028,
        [x - 0.029, z - 0.01, x + 0.029, z + 0.01, 0.009],
        [],
        core,
      );
    }
}

/* ------------------------------------------------------------------ models */

const MODELS = {
  crystal: {
    build: buildCrystal,
    fans: ({ style }) => ({
      frame: 0xe6e9ed,
      blade: 0xdce6ee,
      pads: 0xc4cad1,
      ring: style.accent,
      light: 'halo',
      blades: 9,
    }),
  },
  stand: { build: buildOpenFrame },
  evo: {
    build: buildEvo,
    fans: ({ style }) => ({
      frame: 0xb9bec4,
      blade: 0x8fa3ad,
      pads: 0x868c93,
      ring: style.accent,
      light: 'halo',
    }),
  },
  angled: {
    build: buildAngled,
    fans: ({ style }) => ({ frame: 0x17181a, blade: 0x4a4d55, ring: style.accent, light: 'rim' }),
  },
  slats: {
    build: buildSlats,
    fans: () => ({ frame: 0x17181a, blade: 0x26272a, pads: 0x3a3b3e, blades: 9 }),
  },
  airflow: {
    build: buildAirflow,
    fans: ({ style }) => ({
      frame: 0x1b1c1f,
      blade: 0x6a6e76,
      ring: style.accent,
      light: 'hub',
      blades: 9,
    }),
  },
  honeycomb: {
    build: buildHoneycomb,
    fans: ({ style }) => ({ frame: 0x17181a, blade: style.accent, pads: 0x2c2e32 }),
  },
};
