// Motherboards and processors. Everything on the board is placed from the same socket, memory,
// slot and screw positions that the other parts and the case use.
//
// Board axes: x toward the front of the case, y up from the top edge (so parts sit at negative y)
// and z out of the board.
import * as THREE from 'three';
import { boardHoles } from './case-specs.js';
import { SOCKET, boardStyle } from './part-specs.js';
import { canvasMaterial, hex, seeded, shade } from './kit.js';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const SANS = '"Segoe UI", Arial, sans-serif';
const move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export function buildMotherboard(product, layout, assets) {
  const style = boardStyle(product);
  const b = new PartBuilder();
  const c = {
    b,
    assets,
    layout,
    style,
    socketType: product.socket || 'AM5',
    W: layout.boardW,
    H: layout.boardH,
    m: {
      black: assets.std(0x101113, 0.6, 0.1),
      grey: assets.std(0x55595f, 0.55, 0.1),
      white: assets.std(0xdfe1e4, 0.55, 0.05),
      steel: assets.std(0xb9bdc3, 0.28, 0.95),
      gold: assets.std(0xc9a54b, 0.32, 0.9),
      sink: assets.satin(style.sink, { rough: 0.4, metal: 0.8 }),
      cover: assets.coat(shade(style.sink, 0.55), { rough: 0.5, metal: 0.45, grain: 0.07 }),
      accent: assets.std(style.accent, 0.42, 0.35),
      glow: assets.glow(style.accent, 1.5),
    },
  };
  b.within({ x: layout.x0, y: layout.y0, z: layout.zb }, () => {
    circuitBoard(c);
    rearPorts(c);
    ioCover(c);
    powerStage(c);
    socket(c);
    memorySlots(c);
    expansion(c);
    chipset(c);
    connectors(c);
    smallParts(c);
  });
  return b.build();
}

/* ------------------------------------------------------------------ circuit board */

function circuitBoard(c) {
  const { b, assets, m, style, W, H, layout } = c;
  const holes = boardHoles(H).map(([u, v]) => ({ circle: [u, -v, 0.002] }));
  const rect = [0, -H, W, 0, 0.0015];
  b.plate('z', 0, 0.0016, rect, holes, assets.std(style.pcb, 0.6, 0.12), { curve: 5 });
  const print = assets.printed(
    `board-${style.title}-${style.line}-${layout.boardForm}`,
    1024,
    Math.round((1024 * H) / W),
    (ctx, w, h) => drawBoard(ctx, w, h, c),
  );
  b.shade('z', 0.00012, rect, holes, print);
  // Screws that hold the board on the standoffs of the case.
  const screw = new PartBuilder();
  screw.lathe(
    'z',
    [
      [0.0034, 0],
      [0.0034, 0.0009],
      [0.0024, 0.0018],
      [0.0001, 0.0018],
    ],
    m.steel,
    0,
    0,
    0,
    { sides: 14 },
  );
  screw.box(0.0034, 0.0007, 0.0003, m.black, 0, 0, 0.0018, { bevel: 0, shadow: false });
  screw.box(0.0007, 0.0034, 0.0003, m.black, 0, 0, 0.0018, { bevel: 0, shadow: false });
  b.array(
    screw,
    boardHoles(H).map(([u, v]) => move(u, -v, 0)),
  );
}

// Traces run where they do on real boards: memory lanes, slot lanes, chipset fan-out.
function drawBoard(ctx, w, h, { style, layout, H, W, socketType }) {
  const s = w / W;
  const rand = seeded(Math.round(H * 1000) + style.line.length);
  const base = new THREE.Color(style.pcb);
  const tone = (k) => `#${base.clone().lerp(new THREE.Color(0xffffff), k).getHexString()}`;
  ctx.fillStyle = tone(0);
  ctx.fillRect(0, 0, w, h);
  const line = (points, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([u, v], i) => (i ? ctx.lineTo(u * s, v * s) : ctx.moveTo(u * s, v * s)));
    ctx.stroke();
  };
  const [su, sv] = SOCKET;
  // Large quiet copper pours first, then the lanes.
  for (let i = 0; i < 26; i += 1) {
    ctx.fillStyle = tone(0.004 + rand() * 0.008);
    ctx.fillRect(rand() * w, rand() * h, (0.02 + rand() * 0.05) * s, (0.01 + rand() * 0.05) * s);
  }
  const lane = tone(0.06);
  // Memory lanes with length-matching wiggles.
  for (let i = 0; i < 46; i += 1) {
    const v = sv - 0.034 + i * 0.0015;
    const points = [[su + 0.02, v]];
    const wiggle = 0.006 + rand() * 0.012;
    for (let u = su + 0.032; u < su + 0.032 + wiggle; u += 0.0011)
      points.push([u, v], [u, v + 0.0008], [u + 0.00055, v + 0.0008], [u + 0.00055, v]);
    points.push([0.21, v + (i - 23) * 0.0004]);
    line(points, lane, 1.4);
  }
  // Lanes to the graphics slot and the M.2 connector.
  for (let i = 0; i < 34; i += 1) {
    const u = su - 0.024 + i * 0.0014;
    line(
      [
        [u, sv + 0.02],
        [u, sv + 0.048],
        [u - 0.008 + i * 0.0004, sv + 0.058],
        [u - 0.008 + i * 0.0004, layout.pcieV],
      ],
      lane,
      1.4,
    );
  }
  // Chipset fan-out.
  const cv = H - 0.075;
  for (let i = 0; i < 40; i += 1) {
    const v = cv - 0.028 + i * 0.0014;
    line(
      [
        [0.185, v],
        [0.15, v],
        [0.142, v + 0.006],
        [0.05 + rand() * 0.06, v + 0.006],
      ],
      lane,
      1.3,
    );
  }
  for (let i = 0; i < 24; i += 1) {
    const u = 0.172 + i * 0.0016;
    line(
      [
        [u, cv],
        [u, sv + 0.06],
        [u - 0.012, sv + 0.048],
        [u - 0.012, sv + 0.02],
      ],
      tone(0.06),
      1.3,
    );
  }
  // Vias.
  ctx.fillStyle = '#7d724f';
  for (let i = 0; i < 700; i += 1) {
    ctx.globalAlpha = 0.35 + rand() * 0.4;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 1 + rand() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Printed artwork of the product line.
  if (style.model === 'tuf') {
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i += 1) {
      const u = 0.012 + rand() * 0.22;
      const v = H * 0.55 + rand() * H * 0.42;
      const r = 0.004 + rand() * 0.005;
      ctx.strokeStyle = i % 6 ? tone(0.16) : '#a8851a';
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1)
        ctx.lineTo(
          (u + Math.cos((k * Math.PI) / 3) * r) * s,
          (v + Math.sin((k * Math.PI) / 3) * r) * s,
        );
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 7; i += 1)
      line(
        [
          [0.02 + i * 0.006, H],
          [0.09 + i * 0.006, H - 0.11],
        ],
        tone(0.2 - i * 0.02),
        5,
      );
    for (let i = 0; i < 5; i += 1)
      line(
        [
          [0.205 + i * 0.005, 0],
          [0.23 + i * 0.005, 0.04],
        ],
        tone(0.16),
        4,
      );
  }

  // Silkscreen: labels next to the parts they name.
  ctx.fillStyle = style.print;
  ctx.textBaseline = 'middle';
  const label = (text, u, v, size = 10, turn = 0) => {
    ctx.save();
    ctx.translate(u * s, v * s);
    ctx.rotate(turn);
    ctx.font = `600 ${size}px "JetBrains Mono", monospace`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  ['A1', 'A2', 'B1', 'B2'].forEach((name, i) =>
    label(`DIMM_${name}`, layout.ramU[i] + 0.0002, 0.168, 9, Math.PI / 2),
  );
  label('PCI_E1', 0.146, layout.pcieV + 0.007, 12);
  label('M2_1', 0.142, layout.m2V - 0.004, 12);
  label('CPU_FAN1', 0.146, 0.0125, 10);
  label('ATX_PWR1', 0.2295, 0.146, 10, -Math.PI / 2);
  label('CPU_PWR1', 0.026, 0.0118, 9);
  label('JFP1', 0.206, H - 0.0125, 10);
  label('JAUD1', 0.022, H - 0.0125, 10);
  label('JUSB1', 0.12, H - 0.0125, 10);
  label('JRGB1', 0.066, H - 0.0125, 10);
  label(socketType, su + 0.031, sv + 0.036, 12);
  label(`${style.line} ${style.title}`.trim(), 0.048, layout.pcieV - 0.0085, 15);
  ctx.strokeStyle = style.print;
  ctx.lineWidth = 1.4;
  for (const u of layout.ramU) ctx.strokeRect((u - 0.0038) * s, 0.016 * s, 0.0076 * s, 0.144 * s);
  ctx.strokeRect((su - 0.031) * s, (sv - 0.035) * s, 0.062 * s, 0.07 * s);
  // Separate ground of the audio section.
  ctx.strokeStyle = '#a98c4a';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  line(
    [
      [0, H - 0.062],
      [0.036, H - 0.062],
      [0.042, H - 0.056],
      [0.042, H],
    ],
    '#a98c4a',
    3,
  );
  ctx.setLineDash([]);
  // Copper rings under the screws.
  for (const [u, v] of boardHoles(H)) {
    ctx.fillStyle = '#b3964f';
    ctx.beginPath();
    ctx.arc(u * s, v * s, 0.0045 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ rear I/O */

// Integrated I/O shield; it fills the window in the case's rear panel.
function rearPorts(c) {
  const { b, m, assets, style } = c;
  const x = -0.0062;
  const deep = 0.017;
  const blue = assets.std(style.model === 'tuf' ? 0x1b7fb8 : 0xb3262b, 0.5, 0.05);
  const holes = [];
  const shellPort = (v, z, len, high, tongue) => {
    holes.push([z - high / 2, -v - len / 2, z + high / 2, -v + len / 2, 0.0005]);
    b.plate(
      'x',
      deep,
      deep - x + 0.0004,
      [z - high / 2, -v - len / 2, z + high / 2, -v + len / 2, 0.0006],
      [
        [
          z - high / 2 + 0.0005,
          -v - len / 2 + 0.0005,
          z + high / 2 - 0.0005,
          -v + len / 2 - 0.0005,
          0.0004,
        ],
      ],
      m.steel,
      { shadow: false },
    );
    b.span(
      [0.002, -v - len / 2 + 0.0004, z - high / 2 + 0.0004],
      [0.003, -v + len / 2 - 0.0004, z + high / 2 - 0.0004],
      m.black,
      { bevel: 0, shadow: false },
    );
    if (tongue)
      b.span(
        [x + 0.0008, -v - len * 0.38, z - 0.0009],
        [0.002, -v + len * 0.38, z + 0.0009],
        tongue,
        { bevel: 0, shadow: false },
      );
  };
  // Display outputs, stacked USB, network and USB-C.
  shellPort(0.0135, 0.0065, 0.0155, 0.0058, m.black);
  shellPort(0.0135, 0.0185, 0.0168, 0.0062, m.black);
  for (const [v, tongue] of [
    [0.0355, m.black],
    [0.0545, blue],
    [0.0735, blue],
  ])
    for (const z of [0.0068, 0.0162]) shellPort(v, z, 0.0142, 0.0068, tongue);
  shellPort(0.0938, 0.0235, 0.0163, 0.0136, null);
  for (const z of [0.0048, 0.0118]) shellPort(0.0938, z, 0.0142, 0.0062, blue);
  shellPort(0.0355, 0.0262, 0.0092, 0.0034, m.black);
  // Aerial sockets and audio jacks.
  for (const v of [0.1115, 0.1215]) {
    holes.push({ circle: [0.0085, -v, 0.0034] });
    b.rod('x', 0.0032, 0.0085, m.gold, x - 0.0022, -v, 0.0085, { sides: 12 });
    b.rod('x', 0.0016, 0.009, m.white, x - 0.0024, -v, 0.0085, { sides: 8, shadow: false });
  }
  [
    [0.1365, 0x79b84a],
    [0.1485, 0x2f6fb4],
    [0.1365, 0xc9696f],
  ].forEach(([v, color], i) => {
    const z = i === 2 ? 0.0205 : 0.008;
    holes.push({ circle: [z, -v, 0.0044] });
    b.lathe(
      'x',
      [
        [0.0019, -0.008],
        [0.0019, 0],
        [0.0043, 0],
        [0.0043, -0.01],
      ].map(([r, d]) => [r, d]),
      assets.std(color, 0.5, 0.05, { side: THREE.DoubleSide }),
      x + 0.0008,
      -v,
      z,
      { sides: 16, shadow: false },
    );
  });
  // Buttons.
  for (const v of [0.0545, 0.0735])
    b.rod('x', 0.0021, 0.002, m.white, x - 0.0004, -v, 0.0282, { sides: 12, shadow: false });
  b.plate('x', x + 0.0008, 0.0008, [-0.0008, -0.1565, 0.0425, 0.0004, 0.0008], holes, m.cover, {
    curve: 6,
  });
}

// Sculpted cover over the rear ports.
function ioCover(c) {
  const { b, m, style, assets } = c;
  const tuf = style.model === 'tuf';
  const top = 0.0405;
  const profile = tuf
    ? [
        [-0.004, 0.0425],
        [0.022, 0.0425],
        [0.034, 0.03],
        [0.034, 0.012],
        [0.0335, 0.0005],
        [0.029, 0.0005],
        [0.029, 0.026],
        [0.0195, 0.0355],
        [-0.004, 0.0355],
      ]
    : [
        [-0.004, 0.0425],
        [0.017, 0.0425],
        [0.0215, 0.0375],
        [0.0295, 0.0375],
        [0.035, 0.0325],
        [0.035, 0.0005],
        [0.0305, 0.0005],
        [0.0305, 0.028],
        [0.015, 0.0345],
        [-0.004, 0.0345],
      ];
  b.plate('y', -0.0015, 0.154, { points: profile }, [], m.cover, { bevel: 0.0006 });
  if (tuf) {
    // Slotted flank with a yellow edge and a raised name plate.
    for (let v = 0.02; v < 0.14; v += 0.0075)
      b.box(0.0009, 0.0036, 0.0105, m.black, 0.0337, -v, 0.0185, { bevel: 0, shadow: false });
    b.plate(
      'z',
      top + 0.0032,
      0.0014,
      {
        points: [
          [-0.0022, -0.01],
          [0.0165, -0.01],
          [0.0205, -0.016],
          [0.0205, -0.118],
          [0.0145, -0.126],
          [-0.0022, -0.126],
        ],
        radius: 0.0008,
      },
      [],
      m.sink,
      { bevel: 0.0004 },
    );
    b.within({ x: 0.028, y: -0.075, z: 0.0366, ry: Math.PI / 4 }, () =>
      b.box(0.0036, 0.112, 0.0008, m.accent, 0, 0, 0),
    );
  } else {
    // Two overlapping blades with a diagonal split.
    b.plate(
      'z',
      top + 0.0034,
      0.0016,
      {
        points: [
          [-0.0022, -0.004],
          [0.0155, -0.004],
          [0.0155, -0.074],
          [-0.0022, -0.094],
        ],
        radius: 0.0008,
      },
      [],
      m.sink,
      { bevel: 0.0005 },
    );
    b.plate(
      'z',
      top + 0.0034,
      0.0016,
      {
        points: [
          [-0.0022, -0.0985],
          [0.0155, -0.0785],
          [0.0155, -0.152],
          [-0.0022, -0.152],
        ],
        radius: 0.0008,
      },
      [],
      m.sink,
      { bevel: 0.0005 },
    );
    for (let i = 0; i < 9; i += 1)
      b.within({ x: 0.0255, y: -0.03 - i * 0.0062, z: 0.0378, rz: -0.5 }, () =>
        b.box(0.0085, 0.0018, 0.001, m.sink, 0, 0, 0, { bevel: 0.0003 }),
      );
    b.span([0.0225, -0.144, 0.0374], [0.0236, -0.098, 0.0384], m.glow, { shadow: false });
  }
  const plate = canvasMaterial(
    768,
    96,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hex(tuf ? style.accent : 0xe4e8ed);
      ctx.font = `800 ${tuf ? 62 : 58}px ${SANS}`;
      ctx.letterSpacing = '4px';
      ctx.fillText(tuf ? style.title : `${style.line} ${style.title}`, 8, h * 0.54, w - 16);
    },
    { transparent: true, roughness: 0.4, metalness: 0.3 },
  );
  b.add(new THREE.PlaneGeometry(tuf ? 0.094 : 0.062, tuf ? 0.0118 : 0.0078), plate, {
    x: 0.0068,
    y: tuf ? -0.068 : -0.0405,
    z: top + (tuf ? 0.0034 : 0.0036),
    rz: Math.PI / 2,
    uv: 'keep',
    shadow: false,
  });
  // Antenna and audio cables disappear under the lower end of the cover.
  b.span([0.004, -0.1565, 0.002], [0.028, -0.1548, 0.03], assets.std(0x08090a, 0.8, 0.1));
}

/* ------------------------------------------------------------------ power stages */

// Comb-shaped cross-section of a finned heatsink, from a to b, standing on `low`.
function finProfile(a, b, low, high, fins, deep) {
  const step = (b - a) / fins;
  const points = [[a, low]];
  for (let i = 0; i < fins; i += 1) {
    const x = a + i * step;
    const crest = high - Math.abs(i - (fins - 1) / 2) * 0.0006;
    points.push([x, crest], [x + step * 0.52, crest]);
    if (i < fins - 1) points.push([x + step * 0.52, deep], [x + step, deep]);
  }
  points.push([b, high - ((fins - 1) / 2) * 0.0006], [b, low]);
  return points;
}

function powerStage(c) {
  const { b, m, assets, style } = c;
  const tuf = style.model === 'tuf';
  const high = tuf ? 0.029 : 0.0315;
  // Top block runs along x, side block along y; their fins follow the airflow.
  const flip = (points) => points.map(([y, z]) => [z, y]); // plate 'x' draws in (z, y)
  b.plate(
    'x',
    0.152,
    0.094,
    { points: flip(finProfile(-0.0342, -0.0108, 0.0025, high, 5, 0.0135)) },
    [],
    m.sink,
    { bevel: 0.0003 },
  );
  b.plate(
    'y',
    -0.0425,
    0.104,
    { points: finProfile(0.0372, 0.0605, 0.0025, high, 5, 0.0135) },
    [],
    m.sink,
    { bevel: 0.0003 },
  );
  // Cross cuts and cover plates.
  for (const x of [0.074, 0.096, 0.118, 0.14])
    b.box(0.0016, 0.0238, high - 0.0145, m.black, x, -0.0225, 0.0008 + (high + 0.0145) / 2, {
      bevel: 0,
      shadow: false,
    });
  if (tuf) {
    b.plate(
      'z',
      high + 0.0014,
      0.0022,
      {
        points: [
          [0.098, -0.0098],
          [0.1535, -0.0098],
          [0.1535, -0.0265],
          [0.146, -0.0352],
          [0.111, -0.0352],
        ],
        radius: 0.001,
      },
      [],
      m.cover,
      { bevel: 0.0005 },
    );
    b.plate(
      'z',
      high + 0.0021,
      0.001,
      {
        points: [
          [0.1095, -0.0136],
          [0.112, -0.0136],
          [0.12, -0.0315],
          [0.1175, -0.0315],
        ],
      },
      [],
      m.accent,
    );
  } else {
    for (let i = 0; i < 3; i += 1)
      b.plate(
        'z',
        high + 0.0012,
        0.002,
        {
          points: [
            [0.066 + i * 0.0225, -0.0098],
            [0.081 + i * 0.0225, -0.0098],
            [0.0905 + i * 0.0225, -0.0352],
            [0.0755 + i * 0.0225, -0.0352],
          ],
          radius: 0.0008,
        },
        [],
        m.cover,
        { bevel: 0.0005 },
      );
    b.plate(
      'z',
      high + 0.0012,
      0.002,
      {
        points: [
          [0.0362, -0.055],
          [0.0615, -0.068],
          [0.0615, -0.098],
          [0.0362, -0.085],
        ],
        radius: 0.0008,
      },
      [],
      m.cover,
      { bevel: 0.0005 },
    );
  }
  // Heat pipe that joins the two blocks.
  b.tube(
    [
      [0.14, -0.0225, 0.0095],
      [0.07, -0.0225, 0.0095],
      [0.054, -0.026, 0.0095],
      [0.049, -0.036, 0.0095],
      [0.049, -0.06, 0.0095],
      [0.049, -0.14, 0.0095],
    ],
    0.0028,
    assets.std(0xb9bcc1, 0.24, 1),
    { segments: 32 },
  );
  // Chokes and polymer capacitors around the socket.
  const choke = new PartBuilder();
  choke.box(0.0076, 0.0072, 0.0052, assets.std(0x3a3c40, 0.5, 0.3), 0, 0, 0.0034, {
    bevel: 0.0007,
  });
  choke.box(0.0084, 0.0036, 0.001, m.steel, 0, 0, 0.0007, { bevel: 0, shadow: false });
  const cap = new PartBuilder();
  cap.lathe(
    'z',
    [
      [0.0029, 0],
      [0.0029, 0.0066],
      [0.0026, 0.0072],
      [0.0001, 0.0072],
    ],
    assets.std(0xa9adb3, 0.3, 0.85),
    0,
    0,
    0,
    { sides: 14 },
  );
  cap.add(new THREE.CircleGeometry(0.0026, 12, 0, Math.PI), m.black, { z: 0.0073, shadow: false });
  const chokes = [];
  const caps = [];
  for (let x = 0.0745; x < 0.153; x += 0.0096) chokes.push(move(x, -0.0385, 0));
  for (let y = -0.052; y > -0.146; y -= 0.0096)
    chokes.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.0652, y, 0));
  for (let y = -0.0615; y > -0.13; y -= 0.0068) caps.push(move(0.0722, y, 0));
  for (let x = 0.148; x < 0.16; x += 0.0068)
    for (const y of [-0.05, -0.0572]) caps.push(move(x, y, 0));
  b.array(choke, chokes);
  b.array(cap, caps);
}

/* ------------------------------------------------------------------ socket */

function socket(c) {
  const { b, m, assets, socketType } = c;
  const amd = /^AM/.test(socketType);
  const [u, v] = SOCKET;
  b.within({ x: u, y: -v }, () => {
    const [w, h] = amd ? [0.0535, 0.0565] : [0.0515, 0.0665];
    const [ow, oh] = amd ? [0.0352, 0.0352] : [0.0312, 0.0385];
    b.plate(
      'z',
      0.0046,
      0.0046,
      [-w / 2 + 0.002, -h / 2 + 0.002, w / 2 - 0.002, h / 2 - 0.002, 0.002],
      [],
      m.black,
      { bevel: 0.0004 },
    );
    // Contact field, seen while no processor is fitted.
    const field = assets.printed(`contacts-${amd}`, 256, 256, (ctx, s) => {
      ctx.fillStyle = '#1c1d1b';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < 42; y += 1)
        for (let x = 0; x < 42; x += 1) {
          if (Math.abs(x - 20.5) < 6 && Math.abs(y - 20.5) < 6) continue;
          ctx.fillStyle = (x + y) % 2 ? '#c9a55a' : '#8d7440';
          ctx.fillRect(4 + x * 5.95, 4 + y * 5.95, 3.4, 2.6);
        }
    });
    b.card('z', 0.0049, [-ow / 2, -oh / 2, ow / 2, oh / 2], field, { shadow: false });
    // Load plate with a pressed step, its hinge, lever and screws.
    const opening = amd
      ? [-ow / 2, -oh / 2, ow / 2, oh / 2, 0.002]
      : [-ow / 2, -oh / 2, ow / 2, oh / 2, 0.0035];
    b.plate(
      'z',
      0.0074,
      0.0011,
      [-w / 2 + 0.0035, -h / 2 + 0.004, w / 2 - 0.0035, h / 2 - 0.005, 0.0035],
      [opening],
      m.steel,
      { bevel: 0.0003 },
    );
    b.plate(
      'z',
      0.0058,
      0.0012,
      [-w / 2, -h / 2, w / 2, h / 2, 0.004],
      [[-ow / 2 - 0.004, -oh / 2 - 0.004, ow / 2 + 0.004, oh / 2 + 0.004, 0.003]],
      m.steel,
      { bevel: 0.0003 },
    );
    b.rod('x', 0.0014, w * 0.72, m.steel, 0, h / 2 - 0.0028, 0.0068, { sides: 10 });
    b.box(w * 0.3, 0.0055, 0.0011, m.steel, 0, -h / 2 + 0.0015, 0.0078, { bevel: 0.0003 });
    b.tube(
      [
        [-0.012, h / 2 - 0.0028, 0.007],
        [w / 2 + 0.0005, h / 2 - 0.0028, 0.007],
        [w / 2 + 0.0026, h / 2 - 0.005, 0.007],
        [w / 2 + 0.0026, 0, 0.0074],
        [w / 2 + 0.0026, -h / 2 + 0.006, 0.0074],
        [w / 2 + 0.005, -h / 2 - 0.001, 0.0086],
      ],
      0.00095,
      m.steel,
      { segments: 30, sides: 6 },
    );
    for (const sx of SIDES)
      for (const sy of SIDES) {
        b.rod('z', 0.0022, 0.0014, m.steel, sx * (w / 2 - 0.0035), sy * (h / 2 - 0.0036), 0.0066, {
          sides: 12,
          shadow: false,
        });
        b.rod('z', 0.0011, 0.0004, m.black, sx * (w / 2 - 0.0035), sy * (h / 2 - 0.0036), 0.0074, {
          sides: 6,
          shadow: false,
        });
      }
    if (amd) {
      // Cooler brackets above and below the socket.
      for (const s of SIDES) {
        b.plate(
          'z',
          0.0062,
          0.0062,
          {
            points: [
              [-0.0335, s * 0.0412],
              [0.0335, s * 0.0412],
              [0.0335, s * 0.0487],
              [0.009, s * 0.0487],
              [0.007, s * 0.0465],
              [-0.007, s * 0.0465],
              [-0.009, s * 0.0487],
              [-0.0335, s * 0.0487],
            ],
            radius: 0.0012,
          },
          [],
          m.black,
          { bevel: 0.0005 },
        );
        b.box(0.0125, 0.0028, 0.0035, m.black, 0, s * 0.0438, 0.0076);
        for (const sx of SIDES)
          b.rod('z', 0.0031, 0.0016, m.steel, sx * 0.027, s * 0.045, 0.0068, { sides: 12 });
      }
    } else {
      for (const sx of SIDES)
        for (const sy of SIDES)
          b.add(new THREE.RingGeometry(0.0022, 0.0042, 18), m.steel, {
            x: sx * 0.039,
            y: sy * 0.039,
            z: 0.0002,
            shadow: false,
          });
    }
  });
}

/* ------------------------------------------------------------------ memory and slots */

function memorySlots(c) {
  const { b, m, assets, layout } = c;
  const slot = (material) => {
    const s = new PartBuilder();
    const half = 0.0665;
    // Channel with the notch key, end towers and the latch that locks the module.
    s.plate(
      'z',
      0.0082,
      0.0082,
      [-0.0032, -half - 0.001, 0.0032, half + 0.001, 0.0006],
      [
        [-0.001, -half + 0.002, 0.001, -0.002, 0.0002],
        [-0.001, 0.0005, 0.001, half - 0.002, 0.0002],
      ],
      material,
      { bevel: 0.0003, curve: 3 },
    );
    for (const x of SIDES)
      s.box(0.0004, 0.126, 0.0012, m.gold, x * 0.0009, 0, 0.0066, { bevel: 0, shadow: false });
    for (const y of SIDES) {
      s.box(0.0074, 0.0062, 0.0112, material, 0, y * (half + 0.0024), 0.0056, { bevel: 0.0006 });
      s.within({ y: y * (half + 0.0046), z: 0.0095, rx: y * 0.22 }, () =>
        s.box(0.0048, 0.0034, 0.0115, m.white, 0, 0, 0, { bevel: 0.0007 }),
      );
    }
    return s;
  };
  const places = layout.ramU.map((u) => move(u, -(layout.ramV + 0.0665), 0));
  b.array(slot(m.black), [places[0], places[2]]);
  b.array(slot(assets.std(0x34373c, 0.55, 0.15)), [places[1], places[3]]);
}

function expansion(c) {
  const { b, m, layout, style } = c;
  const atx = layout.boardForm === 'ATX';
  const slot = (v, u0, length, high, armoured) => {
    const key = u0 + 0.0135;
    const holes = [
      [u0 + 0.0015, -v - 0.0011, key - 0.0012, -v + 0.0011, 0.0002],
      [key + 0.0004, -v - 0.0011, u0 + length - 0.0015, -v + 0.0011, 0.0002],
    ];
    b.plate(
      'z',
      high - 0.0004,
      high - 0.0004,
      [u0, -v - 0.0036, u0 + length, -v + 0.0036, 0.0006],
      holes,
      m.black,
      { bevel: 0.0002, curve: 3 },
    );
    if (armoured) {
      // Folded steel sleeve with stamped anchor tabs.
      for (const s of SIDES) {
        b.span(
          [u0 + 0.0004, -v + s * 0.0036, 0.0012],
          [u0 + length - 0.0004, -v + s * 0.0044, high],
          m.steel,
          { bevel: 0.0002 },
        );
        b.span(
          [u0 + 0.0004, -v + s * 0.0026, high - 0.0003],
          [u0 + length - 0.0004, -v + s * 0.0044, high + 0.0003],
          m.steel,
          { bevel: 0.0002 },
        );
        for (let i = 0; i < 5; i += 1)
          b.box(0.0045, 0.0002, 0.0024, m.black, u0 + 0.012 + i * 0.016, -v + s * 0.0045, 0.0062, {
            bevel: 0,
            shadow: false,
          });
      }
    }
    if (length > 0.05) {
      // Retention latch at the front end.
      b.plate(
        'z',
        high + 0.002,
        high + 0.0014,
        {
          points: [
            [u0 + length, -v - 0.004],
            [u0 + length + 0.0055, -v - 0.004],
            [u0 + length + 0.0095, -v - 0.001],
            [u0 + length + 0.0095, -v + 0.004],
            [u0 + length, -v + 0.004],
          ],
          radius: 0.0008,
        },
        [],
        c.assets.std(0x3c3f44, 0.55, 0.1),
        { bevel: 0.0004 },
      );
    }
  };
  slot(layout.pcieV, 0.0435, 0.0898, 0.0112, true);
  slot(layout.pcieV + 0.0203 * (atx ? 2 : 1), 0.0435, 0.0255, 0.0108, false);
  slot(layout.pcieV + 0.0203 * (atx ? 4 : 3), 0.0435, 0.0898, 0.0108, false);

  // M.2 slot for the chosen drive: connector, standoff and a pad on the board.
  const y = -layout.m2V;
  b.plate('z', 0.0044, 0.0044, [0.0485, y - 0.0115, 0.0552, y + 0.0115, 0.0005], [], m.black, {
    bevel: 0.0003,
  });
  b.box(0.0004, 0.0195, 0.0008, m.gold, 0.0553, y, 0.0038, { bevel: 0, shadow: false });
  b.rod('z', 0.0026, 0.0036, m.gold, 0.1352, y, 0.0018, { sides: 6 });

  // Heatsinks over the other M.2 slots.
  const shield = (v, from, to) => {
    const k = 0.0098;
    b.plate(
      'z',
      0.0092,
      0.0068,
      {
        points: [
          [from, -v - k],
          [to - 0.006, -v - k],
          [to, -v - k + 0.006],
          [to, -v + k],
          [from + 0.006, -v + k],
          [from, -v + k - 0.006],
        ],
        radius: 0.0008,
      },
      [],
      m.sink,
      { bevel: 0.0006 },
    );
    b.box(to - from - 0.006, 0.014, 0.0026, m.black, (from + to) / 2, -v, 0.0013, { bevel: 0 });
    for (let i = 0; i < 6; i += 1) {
      const x = from + 0.052 + i * 0.0062;
      if (style.model === 'tuf')
        b.box(0.0014, 0.0145, 0.0006, m.black, x, -v, 0.0092, { bevel: 0, shadow: false });
      else
        b.within({ x, y: -v, z: 0.0092, rz: -0.5 }, () =>
          b.box(0.0014, 0.0165, 0.0006, m.black, 0, 0, 0, { bevel: 0, shadow: false }),
        );
    }
    b.rod('z', 0.0021, 0.0008, m.steel, to - 0.0062, -v, 0.0095, { sides: 12, shadow: false });
    const print = canvasMaterial(
      320,
      64,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.textBaseline = 'middle';
        ctx.fillStyle = style.model === 'tuf' ? hex(style.accent) : '#e2e6eb';
        ctx.font = `700 34px ${SANS}`;
        ctx.letterSpacing = '3px';
        ctx.fillText(style.model === 'tuf' ? 'TUF GAMING' : 'M.2 SHIELD', 4, h / 2, w - 8);
      },
      { transparent: true },
    );
    b.card('z', 0.0094, [from + 0.007, -v - 0.0042, from + 0.049, -v + 0.0042], print, {
      shadow: false,
    });
  };
  if (atx) {
    shield(layout.pcieV + 0.0203, 0.05, 0.146);
    shield(layout.pcieV + 0.0609, 0.05, 0.146);
  } else shield(layout.pcieV + 0.0406, 0.05, 0.146);
}

/* ------------------------------------------------------------------ chipset, connectors */

function chipset(c) {
  const { b, m, H, W, style } = c;
  const tuf = style.model === 'tuf';
  const [x0, x1] = [0.1585, 0.2255];
  const y0 = -H + 0.0425;
  const y1 = y0 + 0.062;
  b.span([x0 + 0.004, y0 + 0.004, 0], [x1 - 0.004, y1 - 0.004, 0.0034], m.black, { bevel: 0 });
  const outline = tuf
    ? [
        [x0, y0 + 0.012],
        [x0 + 0.012, y0],
        [x1, y0],
        [x1, y1 - 0.018],
        [x1 - 0.01, y1],
        [x0, y1],
      ]
    : [
        [x0, y0],
        [x1 - 0.022, y0],
        [x1, y0 + 0.018],
        [x1, y1],
        [x0 + 0.022, y1],
        [x0, y1 - 0.018],
      ];
  b.plate('z', 0.0092, 0.0062, { points: outline, radius: 0.0015 }, [], m.sink, { bevel: 0.0007 });
  if (tuf) {
    // Grooves with a yellow corner.
    for (let i = 0; i < 6; i += 1)
      b.box(0.0012, 0.02, 0.0005, m.black, x0 + 0.03 + i * 0.0052, y1 - 0.016, 0.0092, {
        bevel: 0,
        shadow: false,
      });
    b.plate(
      'z',
      0.0098,
      0.0008,
      {
        points: [
          [x0 + 0.003, y0 + 0.0135],
          [x0 + 0.0135, y0 + 0.003],
          [x0 + 0.021, y0 + 0.003],
          [x0 + 0.003, y0 + 0.021],
        ],
      },
      [],
      m.accent,
    );
  } else {
    b.plate(
      'z',
      0.0104,
      0.0014,
      {
        points: [
          [x0 + 0.004, y0 + 0.004],
          [x1 - 0.024, y0 + 0.004],
          [x1 - 0.013, y0 + 0.013],
          [x0 + 0.004, y0 + 0.036],
        ],
        radius: 0.001,
      },
      [],
      m.cover,
      { bevel: 0.0004 },
    );
    for (let i = 0; i < 5; i += 1)
      b.within(
        { x: x1 - 0.022 + i * 0.0044, y: y1 - 0.017 - i * 0.0012, z: 0.0092, rz: -0.75 },
        () =>
          b.box(0.0014, 0.024 - i * 0.002, 0.0005, m.black, 0, 0, 0, { bevel: 0, shadow: false }),
      );
  }
  const print = canvasMaterial(
    384,
    160,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = tuf ? '#d9dde2' : '#e6eaef';
      ctx.font = `800 58px ${SANS}`;
      ctx.fillText(style.chipset, 6, h * 0.34, w - 12);
      ctx.font = `600 30px ${SANS}`;
      ctx.fillStyle = tuf ? hex(style.accent) : '#a4abb4';
      ctx.fillText(style.title, 6, h * 0.74, w - 12);
    },
    { transparent: true },
  );
  b.card(
    'z',
    0.0106,
    tuf
      ? [x0 + 0.024, y0 + 0.006, x0 + 0.06, y0 + 0.021]
      : [x0 + 0.0065, y0 + 0.0065, x0 + 0.0405, y0 + 0.0207],
    print,
    { shadow: false },
  );
  // Accent lighting shines out from under the edge.
  b.span([W - 0.0145, y0 + 0.006, 0.001], [W - 0.0135, y1 - 0.006, 0.0026], m.glow, {
    shadow: false,
    bevel: 0,
  });
}

function connectors(c) {
  const { b, m, layout, H, W } = c;
  const atx = layout.boardForm === 'ATX';
  // Open pin housings with individual cells.
  const housing = (x, y, cols, rows, high, material = m.black, pitch = 0.0042) => {
    const w = cols * pitch + 0.0012;
    const h = rows * pitch + 0.0012;
    const holes = [];
    for (let i = 0; i < cols; i += 1)
      for (let k = 0; k < rows; k += 1) {
        const cx = x + (i - (cols - 1) / 2) * pitch;
        const cy = y + (k - (rows - 1) / 2) * pitch;
        const s = pitch * 0.4;
        holes.push([cx - s, cy - s, cx + s, cy + s, 0.0003]);
        b.box(0.0009, 0.0009, high * 0.7, m.gold, cx, cy, high * 0.36, { bevel: 0, shadow: false });
      }
    b.plate(
      'z',
      high,
      high,
      [x - w / 2, y - h / 2, x + w / 2, y + h / 2, 0.0005],
      holes,
      material,
      { bevel: 0.0002, curve: 2 },
    );
  };
  housing(W - 0.0062, -0.115, 2, 12, 0.0118);
  b.box(0.0014, 0.0062, 0.009, m.black, W - 0.0006, -0.115, 0.0075);
  layout.epsPort.u.forEach((u, i) => housing(u, -0.0052, i ? 2 : 4, 2, 0.0118));
  // Fan and lighting headers.
  const header = (x, y, pins, material, turned = false) => {
    const w = pins * 0.00254 + 0.001;
    b.box(turned ? 0.0052 : w, turned ? w : 0.0052, 0.0024, material, x, y, 0.0012, {
      bevel: 0.0003,
    });
    b.box(
      turned ? 0.0008 : w * 0.6,
      turned ? w * 0.6 : 0.0008,
      0.0068,
      material,
      x + (turned ? 0.0022 : 0),
      y + (turned ? 0 : 0.0022),
      0.0034,
      { bevel: 0.0002 },
    );
    for (let i = 0; i < pins; i += 1) {
      const k = (i - (pins - 1) / 2) * 0.00254;
      b.box(0.0006, 0.0006, 0.0072, m.gold, x + (turned ? 0 : k), y + (turned ? k : 0), 0.0036, {
        bevel: 0,
        shadow: false,
      });
    }
  };
  header(0.1625, -0.0052, 4, m.grey);
  header(0.179, -0.0052, 4, m.grey);
  header(0.2065, -0.0052, 4, m.white);
  header(W - 0.0055, -0.03, 4, m.black, true);
  header(W - 0.0055, -0.046, 3, m.white, true);
  // Bottom edge: audio, lighting, USB and front-panel pins.
  for (const [x, pins] of [
    [0.03, 5],
    [0.072, 4],
    [0.1, 4],
    [0.126, 5],
    [0.148, 5],
    [0.175, 4],
    [0.2125, 5],
  ])
    header(x, -H + 0.0058, pins, m.black);
  // Right-angle SATA ports, USB 3 and USB-C headers along the front edge.
  const sata = new PartBuilder();
  sata.plate(
    'x',
    0,
    0.0125,
    [0.0004, -0.0065, 0.0088, 0.0065, 0.0005],
    [[0.0024, -0.0048, 0.0068, 0.0048, 0.0004]],
    m.black,
    { bevel: 0.0003 },
  );
  sata.box(0.006, 0.0072, 0.0011, m.black, -0.004, 0, 0.0042, { bevel: 0 });
  const from = atx ? H - 0.066 : H - 0.0655;
  b.array(
    sata,
    [0, 1, 2].map((i) => move(W + 0.0006, -from - i * 0.0142, 0)),
  );
  if (atx) {
    b.plate(
      'z',
      0.0092,
      0.0092,
      [W - 0.0098, -0.205, W - 0.0024, -0.1835, 0.0006],
      [[W - 0.0086, -0.2038, W - 0.0036, -0.1847, 0.0004]],
      m.black,
      { bevel: 0.0003 },
    );
    for (let i = 0; i < 9; i += 1)
      for (const s of SIDES)
        b.box(
          0.0006,
          0.0006,
          0.0062,
          m.gold,
          W - 0.0061 + s * 0.0011,
          -0.1945 + (i - 4) * 0.002,
          0.0032,
          { bevel: 0, shadow: false },
        );
    b.plate(
      'z',
      0.0112,
      0.0112,
      [W - 0.0088, -0.2215, W - 0.0036, -0.2105, 0.0016],
      [[W - 0.0078, -0.2205, W - 0.0046, -0.2115, 0.0012]],
      m.steel,
      { bevel: 0.0003 },
    );
  }
}

function smallParts(c) {
  const { b, m, assets, layout, H } = c;
  const chip = assets.std(0x17181b, 0.45, 0.15);
  const { pcieV } = layout;
  // Audio corner: codec under a shield, gold capacitors.
  b.box(0.0135, 0.0135, 0.002, m.steel, 0.032, -H + 0.036, 0.001, { bevel: 0.0004 });
  const cap = new PartBuilder();
  cap.lathe(
    'z',
    [
      [0.0031, 0],
      [0.0031, 0.0078],
      [0.0027, 0.0084],
      [0.0001, 0.0084],
    ],
    m.gold,
    0,
    0,
    0,
    { sides: 14 },
  );
  const spots = [
    [0.0085, 0.02],
    [0.0085, 0.0285],
    [0.0165, 0.02],
    [0.0085, 0.037],
    [0.0165, 0.0285],
  ];
  b.array(
    cap,
    spots.map(([x, y]) => move(x, -H + y, 0)),
  );
  // Clock battery in its holder.
  const by = -(pcieV + 0.03);
  b.lathe(
    'z',
    [
      [0.0112, 0],
      [0.0112, 0.0026],
      [0.0102, 0.0026],
    ],
    m.black,
    0.0212,
    by,
    0,
    { sides: 26 },
  );
  b.lathe(
    'z',
    [
      [0.01, 0.0004],
      [0.01, 0.0034],
      [0.0094, 0.0038],
      [0.0001, 0.0038],
    ],
    m.steel,
    0.0212,
    by,
    0,
    { sides: 26 },
  );
  // Controllers: firmware, I/O, network, clock.
  for (const [x, y, w, h] of [
    [0.022, -pcieV - 0.0025, 0.0095, 0.0095],
    [0.0325, -pcieV + 0.0125, 0.0062, 0.0062],
    [0.156, -pcieV + 0.004, 0.0072, 0.0052],
    [0.2045, -0.1695, 0.0085, 0.0085],
    [0.2165, -0.151, 0.005, 0.0062],
    [0.156, -0.022, 0.0062, 0.0062],
    [0.2135, -0.03, 0.0052, 0.0052],
  ])
    b.box(w, h, 0.0012, chip, x, y, 0.0007, { bevel: 0.0002, shadow: false });
  // Status lights by the memory.
  for (let i = 0; i < 4; i += 1)
    b.box(
      0.0018,
      0.001,
      0.0007,
      i ? m.white : c.assets.glow(0x7dffb0, 1.6),
      0.2175,
      -0.058 - i * 0.0034,
      0.0004,
      { bevel: 0, shadow: false },
    );
  // A scatter of resistors and ceramic capacitors in the free areas.
  const rand = seeded(17);
  const areas = [
    [0.079, 0.145, -0.0505, -0.0555, 26],
    [0.202, 0.2275, -0.01, -0.085, 34],
    [0.146, 0.16, -0.0635, -0.13, 30],
    [0.155, 0.226, -0.165, -0.182, 40],
    [0.004, 0.036, -pcieV + 0.02, -pcieV - 0.012, 34],
    [0.15, 0.158, -H + 0.02, -H + 0.09, 24],
    [0.05, 0.146, -H + 0.0135, -H + 0.018, 30],
    [0.082, 0.142, -0.1295, -0.132, 24],
  ];
  const parts = [[], []];
  for (const [x0, x1, y0, y1, count] of areas)
    for (let i = 0; i < count; i += 1) {
      const turned = rand() < 0.5;
      const size = 0.75 + rand() * 0.75;
      parts[rand() < 0.62 ? 0 : 1].push(
        new THREE.Matrix4()
          .makeRotationZ(turned ? Math.PI / 2 : 0)
          .scale(new THREE.Vector3(size, size, size))
          .setPosition(x0 + rand() * (x1 - x0), y0 + rand() * (y1 - y0), 0.0004),
      );
    }
  const body = new THREE.BoxGeometry(0.0016, 0.0009, 0.0007);
  b.repeat(body, assets.std(0x9a7f5c, 0.6, 0.1), parts[0], { shadow: false });
  b.repeat(body.clone(), assets.std(0x2b2d31, 0.5, 0.2), parts[1], { shadow: false });
}

/** Dashed outline that marks where a motherboard goes. */
export function buildBoardGhost(layout, style) {
  const group = new THREE.Group();
  const outline = new THREE.BoxGeometry(layout.boardW, layout.boardH, 0.002);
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
  lines.position.copy(layout.at(layout.boardW / 2, layout.boardH / 2, 0));
  group.add(lines);
  return group;
}

/* ------------------------------------------------------------------ processor */

// Outline of a heat spreader; notches are [side, offset, size, depth], side 0 bottom, 1 right,
// 2 top, 3 left.
function notchedOutline(width, height, notches) {
  const corners = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ];
  return corners.flatMap(([ax, ay], side) => {
    const [bx, by] = corners[(side + 1) % 4];
    const dir = [Math.sign(bx - ax), Math.sign(by - ay)];
    const length = Math.abs(bx - ax) + Math.abs(by - ay);
    const p = (along, inset) => [
      ax + dir[0] * along - dir[1] * inset,
      ay + dir[1] * along + dir[0] * inset,
    ];
    return [
      [ax, ay],
      ...notches
        .filter((notch) => notch[0] === side)
        .sort((a, b) => a[1] - b[1])
        .flatMap(([, offset, size, depth]) => {
          const start = length / 2 + offset - size / 2;
          return [p(start, 0), p(start, depth), p(start + size, depth), p(start + size, 0)];
        }),
    ];
  });
}

export function buildCpu(cpu, layout, assets) {
  const b = new PartBuilder();
  const intel = cpu.brand === 'Intel';
  const { x, y, z } = layout.socket;
  const metal = assets.satin(0xc3c7cc, { rough: 0.27, metal: 0.95 });
  const gold = assets.std(0xc9a34e, 0.3, 0.9);
  const [w, h] = intel ? [0.0375, 0.045] : [0.04, 0.04];
  b.within({ x, y, z }, () => {
    b.plate(
      'z',
      0.0062,
      0.0012,
      [-w / 2, -h / 2, w / 2, h / 2, 0.0006],
      [],
      assets.std(intel ? 0x1d5136 : 0x1f4a35, 0.45, 0.15),
      { bevel: 0.0001 },
    );
    // Contact pads on the underside, visible while the processor is out of its socket.
    const pads = assets.printed(`pads-${intel}`, 256, 256, (ctx, s) => {
      ctx.fillStyle = '#1c4631';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#d2ab55';
      for (let i = 0; i < 40; i += 1)
        for (let k = 0; k < 40; k += 1)
          if (Math.abs(i - 19.5) > 6 || Math.abs(k - 19.5) > 6)
            ctx.fillRect(6 + i * 6.15, 6 + k * 6.15, 4, 4);
    });
    b.add(new THREE.PlaneGeometry(w * 0.94, h * 0.94), pads, {
      z: 0.0049,
      rx: Math.PI,
      uv: 'keep',
      shadow: false,
    });
    if (intel) {
      // Stepped lid with the ears that the load plate presses on.
      b.plate(
        'z',
        0.0072,
        0.001,
        {
          points: notchedOutline(0.0345, 0.0375, [
            [0, 0, 0.012, 0.002],
            [2, 0, 0.012, 0.002],
          ]),
          radius: 0.001,
        },
        [],
        metal,
        { bevel: 0.0002 },
      );
      b.plate('z', 0.0088, 0.0017, [-0.0142, -0.0174, 0.0142, 0.0174, 0.0014], [], metal, {
        bevel: 0.0004,
      });
      for (const side of SIDES)
        for (let i = 0; i < 7; i += 1)
          b.box(0.0014, 0.0007, 0.0006, gold, -0.012 + i * 0.004, side * 0.0208, 0.0065, {
            bevel: 0,
            shadow: false,
          });
      // Orientation mark.
      b.plate(
        'z',
        0.0063,
        0.0002,
        {
          points: [
            [-w / 2 + 0.001, -h / 2 + 0.001],
            [-w / 2 + 0.0035, -h / 2 + 0.001],
            [-w / 2 + 0.001, -h / 2 + 0.0035],
          ],
        },
        [],
        gold,
        { shadow: false },
      );
    } else {
      // Eight-legged lid; the capacitors sit in the gaps between its legs.
      const gaps = [0, 1, 2, 3].flatMap((side) => [
        [side, -0.0088, 0.0058, 0.0042],
        [side, 0.0088, 0.0058, 0.0042],
      ]);
      b.plate(
        'z',
        0.0076,
        0.0014,
        { points: notchedOutline(0.0368, 0.0368, gaps), radius: 0.0009 },
        [],
        metal,
        { bevel: 0.0003 },
      );
      b.plate(
        'z',
        0.0088,
        0.0014,
        {
          points: notchedOutline(
            0.0338,
            0.0338,
            gaps.map(([side, at, size, deep]) => [side, at, size + 0.0008, deep - 0.0012]),
          ),
          radius: 0.0012,
        },
        [],
        metal,
        { bevel: 0.0005 },
      );
      for (let side = 0; side < 4; side += 1)
        b.within({ rz: (side * Math.PI) / 2 }, () => {
          for (const at of [-0.0088, 0.0088])
            for (let i = -1; i <= 1; i += 1)
              b.box(0.0009, 0.0017, 0.0009, gold, at + i * 0.0015, -0.0163, 0.0066, {
                bevel: 0,
                shadow: false,
              });
        });
    }
    // Laser marking, a touch darker than the bare metal.
    const [family, model] = [
      (cpu.name || '').replace(/^(AMD|Intel)\s+/i, '').replace(/\s*\S+$/, ''),
      (cpu.name || '').split(' ').at(-1),
    ];
    const marking = canvasMaterial(
      384,
      384,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        ctx.fillStyle = '#4a4e55';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.font = `800 ${intel ? 54 : 60}px ${SANS}`;
        ctx.fillText(intel ? 'intel' : 'AMD', s / 2, s * 0.2, s * 0.8);
        ctx.font = `700 40px ${SANS}`;
        ctx.fillText(family.toUpperCase(), s / 2, s * 0.37, s * 0.88);
        ctx.font = `600 38px ${SANS}`;
        ctx.fillText(model, s / 2, s * 0.5, s * 0.88);
        ctx.font = '500 21px "JetBrains Mono", monospace';
        const lot = seeded(cpu.name?.length * 97 || 1);
        const code = (n) =>
          Array.from(
            { length: n },
            () => 'ABCDEFGHKLMNPRSTUXY0123456789'[Math.floor(lot() * 29)],
          ).join('');
        ctx.fillText(`${intel ? 'SR' : '100-'}${code(9)}`, s / 2, s * 0.65);
        ctx.fillText(`${code(2)} ${code(6)}${intel ? '' : ' PGT'}`, s / 2, s * 0.73);
        ctx.textAlign = 'left';
        ctx.fillText(intel ? 'e4' : '© 2023', s * 0.12, s * 0.87);
        for (let i = 0; i < 12; i += 1)
          for (let k = 0; k < 12; k += 1)
            if (lot() < 0.5) ctx.fillRect(s * 0.74 + i * 4.4, s * 0.8 + k * 4.4, 4.4, 4.4);
      },
      { transparent: true, metalness: 0.7, roughness: 0.5 },
    );
    b.card('z', 0.00885, [-0.0135, -0.0135, 0.0135, 0.0135], marking, { shadow: false });
  });
  return b.build();
}
