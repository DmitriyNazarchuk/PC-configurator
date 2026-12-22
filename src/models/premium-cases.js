// Two showpiece cases for the ready-made builds: a white panoramic tower with an upright graphics
// card, and an open display frame. Both take the same catalog parts as every other case.
import * as THREE from 'three';
import {
  accentLight,
  addScrews,
  glassPane,
  grommet,
  ioPorts,
  motherboardTray,
  rearPanel,
  rightPanel,
  slotCovers,
  verticalSlots,
  wordmark,
} from './case-parts.js';

const SIDES = [-1, 1];

/* ------------------------------------------------------------------ HYTE Y70 style */

export function buildCrystal(c) {
  const { b, m, D, H, W, top, bodyY, trayZ, floorY, topY, frontX, fans, assets, style } = c;
  const { gpuX, verticalGpu: seat, chamberZ } = c;
  const cut = style.chamfer;
  const back = -D / 2;
  const front = D / 2;
  const right = -W / 2;
  const glass = W / 2;
  const split = trayZ - 0.0012;
  const glow = assets.glow(style.accent, 2.2);
  // Plan view with the front glass corner cut at 45°, inset by i; z0 cuts off the rear chamber.
  const plan = (i = 0, z0 = right + i) => {
    const k = i * (Math.SQRT2 - 1);
    return {
      points: [
        [back + i, z0],
        [front - i, z0],
        [front - i, glass - cut - k],
        [front - cut - k, glass - i],
        [back + i, glass - i],
      ],
    };
  };

  rearPanel(c);
  const side = fans.filter((fan) => fan.id.startsWith('side'));
  motherboardTray(c, {
    end: frontX - 0.001,
    holes: side.map(({ position: [x, y] }) => ({ circle: [x, y, 0.0565] })),
  });

  // Raised floor over the intake fans, in a base set back from the body with a line of light.
  const bottom = fans.filter((fan) => fan.id.startsWith('bottom'));
  const openings = bottom.map(({ position: [x, , z] }) => ({ circle: [x, z, 0.0565] }));
  b.plate('y', floorY, 0.0014, plan(0.0052), openings, m.inner, { curve: 28 });
  bottom.forEach(({ position: [x, , z] }) => fanGuard(c, x, floorY - 0.0003, z));
  b.plate('y', bodyY + 0.0004, 0.0042, plan(), [plan(0.013)], m.body, { bevel: 0.001 });
  b.plate('y', bodyY - 0.0038, 0.0022, plan(0.0042), [plan(0.012)], glow, { shadow: false });
  const base = -H / 2 + 0.007;
  b.plate('y', bodyY - 0.006, bodyY - 0.006 - base, plan(0.0062), [plan(0.013)], m.body, {
    bevel: 0.0012,
  });
  b.surface('y', base + 0.002, plan(0.012), [], m.filter);
  for (const [x0, x1, z] of [
    [back + 0.02, front - 0.02, right + 0.03],
    [back + 0.02, front - cut, glass - 0.034],
  ])
    b.plate('y', base + 0.0004, 0.0074, [x0, z - 0.012, x1, z + 0.012, 0.006], [], m.rubber, {
      bevel: 0.001,
    });
  // Vent slots along the base feed the fans.
  for (let x = back + 0.034; x < front - cut - 0.03; x += 0.0118)
    b.box(0.0068, 0.021, 0.0006, m.dark, x, (bodyY + base) / 2 - 0.002, glass - 0.0061, {
      bevel: 0.0002,
      shadow: false,
    });
  b.within({ x: front - 0.0062, y: (bodyY + base) / 2 - 0.002, z: -0.006, rz: -Math.PI / 2 }, () =>
    b.within({ ry: Math.PI / 2 }, () =>
      ioPorts(c, [
        ['power', -0.036],
        ['audio', -0.018],
        ['usbc', -0.004],
        ['usb', 0.013],
        ['usb', 0.033],
      ]),
    ),
  );

  // Top: one sheet that follows the corner, open over the radiator.
  const vent = [
    [back + 0.02, trayZ + 0.014],
    [front - 0.02, trayZ + 0.014],
    [front - 0.02, glass - cut - 0.012],
    [front - cut - 0.012, glass - 0.02],
    [back + 0.02, glass - 0.02],
  ];
  b.plate('y', top, 0.0032, plan(), [{ points: vent, radius: 0.005 }], m.body, { bevel: 0.0009 });
  b.surface('y', top - 0.001, { points: vent, radius: 0.005 }, [], m.fine);
  b.surface('y', top - 0.0024, { points: vent, radius: 0.005 }, [], m.filter);
  const rail = c.radiators[0].z;
  b.plate(
    'y',
    topY + 0.0014,
    0.0012,
    plan(0.0068, trayZ - 0.001),
    [[back + 0.022, rail - 0.05, front - 0.052, rail + 0.05, 0.006]],
    m.inner,
    { curve: 5 },
  );

  // White cover over the rear chamber with a ribbed light panel in front of the side fans.
  b.span([front - 0.003, bodyY + 0.0008, right], [front, top - 0.0036, split - 0.0008], m.body, {
    bevel: 0.0009,
  });
  const middle = (right + split) / 2;
  for (let i = -3; i <= 3; i += 1)
    b.box(0.0016, H * 0.62, 0.0034, m.inner, front + 0.0005, 0.02, middle + i * 0.0098, {
      bevel: 0.0005,
    });
  b.box(0.0012, H * 0.62, 0.0016, glow, front + 0.0004, 0.02, split - 0.0085, {
    bevel: 0,
    shadow: false,
  });
  b.within({ x: front + 0.0002, ry: Math.PI / 2 }, () =>
    b.card(
      'z',
      0.0002,
      [-middle - 0.027, bodyY + 0.022, -middle + 0.027, bodyY + 0.0322],
      wordmark(c, '#8d959e'),
    ),
  );
  rightPanel(c, back, front - 0.0035, bodyY + 0.0008, top - 0.0036, [
    [back + 0.028, bodyY + 0.02, back + 0.188, top - 0.026, 0.004],
    [front - 0.142, bodyY + 0.02, front - 0.022, top - 0.026, 0.004],
  ]);

  // Three panes: side, corner and front, meeting without pillars.
  const y0 = bodyY + 0.0012;
  const y1 = top - 0.0036;
  const thin = 0.0028;
  glassPane(
    c,
    'z',
    glass,
    [back + 0.0025, y0, front - cut - 0.0008, y1],
    [0.013, 0.011, thin, 0.011],
  );
  glassPane(
    c,
    'x',
    front,
    [split + 0.0022, y0, glass - cut - 0.0008, y1],
    [0.012, 0.011, thin, 0.011],
  );
  const half = (cut * Math.SQRT2) / 2 - 0.0012;
  b.within({ x: front - cut / 2, z: glass - cut / 2, ry: Math.PI / 4 }, () =>
    glassPane(c, 'z', 0, [-half, y0, half, y1], [thin, 0.011, thin, 0.011]),
  );

  // Pedestal for the riser and a padded rest for the far end of the card.
  const slotZ = seat.z + 0.0066;
  b.plate(
    'y',
    seat.y - 0.0128,
    0.0016,
    [gpuX + 0.026, slotZ - 0.018, gpuX + 0.144, slotZ + 0.024, 0.003],
    [],
    m.body,
    { bevel: 0.0004 },
  );
  for (const x of [gpuX + 0.03, gpuX + 0.14])
    b.span(
      [x - 0.0012, floorY, slotZ - 0.016],
      [x + 0.0012, seat.y - 0.014, slotZ + 0.022],
      m.body,
    );
  b.box(0.018, 0.0022, 0.05, m.body, gpuX + 0.196, floorY + 0.0012, seat.z + 0.026);
  b.box(
    0.007,
    seat.y - floorY - 0.004,
    0.03,
    m.body,
    gpuX + 0.196,
    (seat.y + floorY) / 2 - 0.001,
    seat.z + 0.026,
    { bevel: 0.001 },
  );
  b.box(0.011, 0.003, 0.034, m.rubber, gpuX + 0.196, seat.y - 0.0017, seat.z + 0.026);

  // Light line at the foot of the glass, round the corner.
  const line = (from, to) => {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    b.within(
      {
        x: (from[0] + to[0]) / 2,
        y: floorY + 0.0014,
        z: (from[1] + to[1]) / 2,
        ry: -Math.atan2(dz, dx),
      },
      () => b.box(Math.hypot(dx, dz), 0.0026, 0.0014, glow, 0, 0, 0, { bevel: 0, shadow: false }),
    );
  };
  const inset = plan(0.0074).points;
  line([front - 0.0074, trayZ + 0.012], inset[2]);
  line(inset[2], inset[3]);
  line(inset[3], [back + 0.02, glass - 0.0074]);
  accentLight(c, [0.09, floorY + 0.1, chamberZ - 0.01], 0.06);
}

// Concentric wire guard over a floor fan.
function fanGuard(c, x, y, z) {
  const { b, m } = c;
  for (const r of [0.0165, 0.0255, 0.0345, 0.0435, 0.0525])
    b.add(new THREE.TorusGeometry(r, 0.0008, 5, 40), m.steel, { rx: Math.PI / 2, x, y, z });
  for (let i = 0; i < 2; i += 1)
    b.within({ x, y: y - 0.001, z, ry: Math.PI / 4 + (i * Math.PI) / 2 }, () =>
      b.box(0.114, 0.0012, 0.0024, m.steel, 0, 0, 0, { bevel: 0.0003 }),
    );
}

/* ------------------------------------------------------------------ Thermaltake Core P6 style */

export function buildOpenFrame(c) {
  const { b, m, D, H, top, trayZ, floorY, glassZ, assets, style, radiators, psu, psuPort } = c;
  const alu = assets.satin(0xb7bdc5, { rough: 0.28, metal: 0.92 });
  const left = -D / 2;
  const right = D / 2;
  const edge = (i, r = 0.014 - i) => [left + i, floorY + i, right - i, top - i, Math.max(0.002, r)];

  // Wall: a deep frame closed at the back, with a bright front edge and a halo behind it.
  b.plate('z', trayZ + 0.003, 0.03, edge(0), [edge(0.006)], m.body, { bevel: 0.0014, curve: 10 });
  b.plate('z', trayZ - 0.0255, 0.0012, edge(0.004), [], m.inner);
  b.plate('z', trayZ + 0.0034, 0.001, edge(0.0016), [edge(0.0036)], alu, { shadow: false });
  b.plate(
    'z',
    trayZ - 0.0275,
    0.0014,
    edge(0.009),
    [edge(0.0125)],
    assets.glow(style.accent, 2.4),
    {
      shadow: false,
    },
  );

  const rad = radiators[0];
  const field = [rad.x - 0.05, rad.y - 0.178, rad.x + 0.05, rad.y + 0.178, 0.008];
  const slots = [];
  for (const s of SIDES)
    for (let y = rad.y - 0.19; y < rad.y + 0.17; y += 0.0345)
      slots.push([rad.x + s * 0.0565 - 0.0018, y, rad.x + s * 0.0565 + 0.0018, y + 0.026, 0.0018]);
  const portHole = [
    psuPort.x - 0.0125,
    psuPort.y - 0.05,
    psuPort.x + 0.0125,
    psuPort.y + 0.05,
    0.0125,
  ];
  motherboardTray(
    { ...c, rearX: left + 0.004, floorY: floorY + 0.004, topY: top - 0.006, shroudTop: floorY },
    { end: right - 0.004, holes: [field, portHole, ...slots] },
  );
  grommet(c, psuPort.x, psuPort.y, 0.025, 0.1);
  b.surface('z', trayZ - 0.0006, field, [], m.hex);
  b.surface('z', trayZ - 0.0016, field, [], m.filter);

  servicePlate(c, alu);
  cardFrame(c, alu);

  // Shelf that carries the power supply, folded up at the front.
  const shelfY = psu.y - 0.0755;
  const shelf = [psu.x + 0.012, psu.x + 0.13];
  b.span([shelf[0], shelfY - 0.0016, trayZ], [shelf[1], shelfY, trayZ + 0.09], m.body);
  b.span(
    [shelf[0], shelfY - 0.0016, trayZ + 0.09],
    [shelf[1], shelfY + 0.007, trayZ + 0.0916],
    m.body,
  );
  for (const x of shelf) gusset(c, x, shelfY - 0.0014, 0.06, 0.014);

  feet(c, alu);
  postsAndGlass(c, alu);

  // Controls on the upper edge.
  b.within({ x: 0.17, y: top, z: trayZ - 0.012 }, () =>
    ioPorts(c, [
      ['usb', -0.052],
      ['usb', -0.03],
      ['usbc', -0.011],
      ['audio', 0.003],
      ['power', 0.026],
    ]),
  );
  backCover(c, alu);
  accentLight(c, [0.085, H * 0.2, glassZ - 0.02], 0.05);
}

// Back of the wall: a door with an air vent for the radiator, slanted ribs and a handle.
function backCover(c, alu) {
  const { b, m, D, top, trayZ, floorY, radiators } = c;
  const z = trayZ - 0.0282;
  const { x, y } = radiators[0];
  const vent = [x - 0.058, y - 0.178, x + 0.058, y + 0.178, 0.008];
  const door = [-D / 2 + 0.028, floorY + 0.028, D / 2 - 0.028, top - 0.028, 0.012];
  b.plate('z', z + 0.0008, 0.0026, door, [vent], m.body, { bevel: 0.0008, curve: 8 });
  b.surface('z', z + 0.0006, vent, [], m.fine);
  // Ribs run at 30° and stop at the door's edge.
  const [x0, y0, x1, y1] = [door[0] + 0.016, door[1] + 0.05, x - 0.078, door[3] - 0.016];
  const slope = 0.577;
  for (let lift = y0 - (x1 - x0) * slope; lift < y1; lift += 0.022) {
    const from = Math.max(x0, x0 + (y0 - lift) / slope);
    const to = Math.min(x1, x0 + (y1 - lift) / slope);
    if (to - from < 0.03) continue;
    const length = (to - from) * Math.hypot(1, slope);
    b.box(
      length,
      0.0034,
      0.0016,
      m.edge,
      (from + to) / 2,
      lift + ((from + to) / 2 - x0) * slope,
      z - 0.002,
      { rz: Math.atan(slope), bevel: 0.0006, shadow: false },
    );
  }
  b.box(x1 - x0, 0.0012, 0.0008, alu, (x0 + x1) / 2, y0 - 0.008, z - 0.002, { shadow: false });
  b.within({ ry: Math.PI }, () =>
    b.card('z', -z + 0.0022, [-x0 - 0.1, y0 - 0.034, -x0, y0 - 0.0152], wordmark(c, '#d9dee5')),
  );
  const screws = [door[0] + 0.0085, door[2] - 0.0085].flatMap((sx) =>
    [door[1] + 0.0085, door[3] - 0.0085].map((sy) => [sx, sy]),
  );
  for (const [sx, sy] of screws) {
    b.rod('z', 0.0046, 0.006, alu, sx, sy, z - 0.0044, { sides: 20 });
    b.rod('z', 0.0026, 0.0004, m.dark, sx, sy, z - 0.0076, { sides: 6 });
  }
}

// Triangular brace under a shelf.
function gusset({ b, m, trayZ }, x, y, depth, drop) {
  b.plate(
    'x',
    x + 0.0008,
    0.0016,
    {
      points: [
        [trayZ, y],
        [trayZ, y - drop],
        [trayZ + 0.004, y - drop],
        [trayZ + depth, y],
      ],
    },
    [],
    m.body,
  );
}

// Raised cover for two drives between the power supply and the radiator, with a slanted vent.
function servicePlate(c, alu) {
  const { b, m, trayZ, floorY, psuPort } = c;
  const x0 = psuPort.x + 0.026;
  const x1 = 0.128;
  const y0 = floorY + 0.024;
  const y1 = psuPort.y + 0.046;
  const vents = [];
  for (let x = x0 + 0.014; x < x1 - 0.026; x += 0.0088)
    vents.push({
      points: [
        [x, y0 + 0.036],
        [x + 0.0044, y0 + 0.036],
        [x + 0.0164, y1 - 0.012],
        [x + 0.012, y1 - 0.012],
      ],
    });
  b.plate('z', trayZ + 0.0064, 0.0062, [x0, y0, x1, y1, 0.006], vents, m.body, { bevel: 0.001 });
  b.surface('z', trayZ + 0.0006, [x0 + 0.004, y0 + 0.004, x1 - 0.004, y1 - 0.004], [], m.dark);
  b.box(x1 - x0 - 0.02, 0.0009, 0.0006, alu, (x0 + x1) / 2, y0 + 0.0285, trayZ + 0.0065, {
    bevel: 0.0002,
    shadow: false,
  });
  const middle = (x0 + x1) / 2;
  b.card(
    'z',
    trayZ + 0.0067,
    [middle - 0.045, y0 + 0.0075, middle + 0.045, y0 + 0.0244],
    wordmark(c, '#d9dee5'),
  );
  addScrews(
    c,
    'z',
    [x0 + 0.0065, x1 - 0.0065].flatMap((x) =>
      [y0 + 0.0065, y1 - 0.0065].map((y) => [x, y, trayZ + 0.0068]),
    ),
  );
}

// Slotted end plate for the card's bracket and the shelf below its riser.
function cardFrame(c, alu) {
  const { b, m, trayZ, gpuX, verticalGpu: seat } = c;
  const x = gpuX - 0.011;
  const { holes, covers } = verticalSlots(c, x);
  const reach = seat.z + 0.069;
  const low = seat.y - 0.0145;
  b.plate(
    'x',
    x,
    0.0016,
    {
      points: [
        [trayZ, low],
        [reach, low],
        [reach, seat.y + 0.112],
        [seat.z - 0.004, seat.y + 0.112],
        [trayZ, seat.y + 0.07],
      ],
      radius: 0.006,
    },
    [...holes, [trayZ + 0.01, low + 0.012, seat.z - 0.009, seat.y + 0.052, 0.005]],
    m.body,
    { bevel: 0.0004 },
  );
  slotCovers(c, covers, 'slot-covers');
  b.span([x - 0.0016, low, trayZ], [x + 0.014, seat.y + 0.066, trayZ + 0.0014], m.body);
  addScrews(
    c,
    'z',
    [low + 0.01, seat.y + 0.055].map((y) => [x + 0.008, y, trayZ + 0.002]),
  );
  const shelfY = seat.y - 0.0128;
  const [a, z] = [gpuX + 0.024, seat.z + 0.022];
  const slots = [];
  for (let sx = a + 0.012; sx < a + 0.1; sx += 0.022)
    slots.push([sx, trayZ + 0.012, sx + 0.014, seat.z - 0.012, 0.004]);
  b.plate('y', shelfY, 0.0016, [a, trayZ, a + 0.122, z, 0.003], slots, m.body, { bevel: 0.0004 });
  for (const gx of [a + 0.004, a + 0.118]) gusset(c, gx, shelfY - 0.0014, 0.07, 0.0085);
  b.span([a, shelfY - 0.0066, z - 0.0014], [a + 0.122, shelfY, z], alu, { bevel: 0.0004 });
}

// Two sculpted feet: a tall rib between two lower ones, on rubber pads.
function feet(c, alu) {
  const { b, m, D, H, trayZ, floorY } = c;
  const ground = -H / 2 + 0.003;
  const profile = (rise, toe, heel) => ({
    points: [
      [heel, ground],
      [toe, ground],
      [toe, ground + 0.007],
      [toe - 0.075, ground + 0.0155 + rise * 0.3],
      [trayZ + 0.036, floorY + rise],
      [trayZ - 0.03, floorY + rise],
      [heel + 0.028, ground + 0.013 + rise * 0.3],
      [heel, ground + 0.007],
    ],
    radius: 0.007,
  });
  for (const s of SIDES) {
    const x = s * (D / 2 - 0.085);
    b.plate('x', x + 0.007, 0.014, profile(0.012, 0.166, -0.162), [], m.body, { bevel: 0.0014 });
    for (const side of SIDES)
      b.plate('x', x + side * 0.0125 + 0.0045, 0.009, profile(0.002, 0.158, -0.155), [], m.body, {
        bevel: 0.0014,
      });
    b.box(0.0024, 0.0012, 0.07, alu, x, ground + 0.0162, 0.082, { rx: 0.115, bevel: 0.0003 });
    for (const z of [0.128, -0.128])
      b.plate(
        'y',
        ground + 0.0006,
        0.0036,
        [x - 0.0125, z - 0.02, x + 0.0125, z + 0.02, 0.006],
        [],
        m.rubber,
        { bevel: 0.0006 },
      );
    // Bolts through the frame.
    for (const dx of [-0.026, 0.026])
      b.rod('y', 0.0042, 0.003, alu, x + dx, floorY - 0.0012, trayZ - 0.011, { sides: 18 });
    b.box(0.068, 0.0022, 0.022, m.body, x, floorY - 0.0009, trayZ - 0.011);
  }
}

// One clear sheet held off the wall by four posts with knurled caps.
function postsAndGlass(c, alu) {
  const { b, m, D, W, top, trayZ, floorY } = c;
  const corners = SIDES.flatMap((s) =>
    [top - 0.0235, floorY + 0.0235].map((y) => [s * (D / 2 - 0.0235), y]),
  );
  const front = W / 2;
  b.plate(
    'z',
    front,
    0.005,
    [-D / 2 + 0.002, floorY + 0.002, D / 2 - 0.002, top - 0.002, 0.012],
    corners.map(([x, y]) => ({ circle: [x, y, 0.0062] })),
    m.pane,
    { bevel: 0.0009, curve: 8, shadow: false },
  );
  // Polished edge, which catches the light where the sheet itself is clear.
  const outline = (i) => [
    -D / 2 + 0.002 + i,
    floorY + 0.002 + i,
    D / 2 - 0.002 - i,
    top - 0.002 - i,
    0.012 - i,
  ];
  b.plate('z', front - 0.0008, 0.0034, outline(-0.0003), [outline(0.0009)], m.glassEdge, {
    curve: 8,
    shadow: false,
  });
  for (const [x, y] of corners) {
    const length = front - 0.0056 - trayZ;
    b.rod('z', 0.0058, length, alu, x, y, trayZ + length / 2, { sides: 24 });
    b.lathe(
      'z',
      [
        [0.0115, 0],
        [0.0115, 0.004],
        [0.0075, 0.009],
        [0.0058, 0.01],
      ],
      m.body,
      x,
      y,
      trayZ + 0.003,
      { sides: 28 },
    );
    b.rod('z', 0.0098, 0.0014, m.rubber, x, y, front - 0.0058, { sides: 24 });
    b.rod('z', 0.0098, 0.0012, m.rubber, x, y, front + 0.0006, { sides: 24 });
    b.lathe(
      'z',
      [
        [0.0104, 0],
        [0.0108, 0.0008],
        [0.0108, 0.0086],
        [0.0098, 0.0098],
        [0.0062, 0.0098],
        [0.0056, 0.0088],
        [0.0001, 0.0088],
      ],
      alu,
      x,
      y,
      front + 0.0012,
      { sides: 32 },
    );
    // Knurling.
    for (let i = 0; i < 20; i += 1) {
      const a = (i * Math.PI) / 10;
      b.box(
        0.0007,
        0.0009,
        0.0062,
        m.steel,
        x + Math.cos(a) * 0.0109,
        y + Math.sin(a) * 0.0109,
        front + 0.0058,
        {
          rz: a,
          bevel: 0,
          shadow: false,
        },
      );
    }
  }
}
