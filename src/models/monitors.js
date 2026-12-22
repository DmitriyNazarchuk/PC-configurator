// Three monitors with their own stands and pictures. A curved panel is drawn flat and then bent,
// so frame, screen and back always follow the same arc.
import * as THREE from 'three';
import { loftGeometry, sheetGeometry, smooth } from './loft.js';
import { PartBuilder } from './part-builder.js';

/* ------------------------------------------------------------------ panel */

/** Bends a finished geometry around a vertical axis `radius` metres in front of it. */
function bendGeometry(geometry, radius) {
  if (!radius) return geometry;
  const { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const angle = position.getX(i) / radius;
    const reach = radius - position.getZ(i);
    position.setX(i, Math.sin(angle) * reach);
    position.setZ(i, radius - Math.cos(angle) * reach);
    const [nx, nz] = [normal.getX(i), normal.getZ(i)];
    normal.setX(i, nx * Math.cos(angle) - nz * Math.sin(angle));
    normal.setZ(i, nx * Math.sin(angle) + nz * Math.cos(angle));
  }
  return geometry;
}

// Long bar with chamfered edges, cut into slices so that it can follow a curve.
function barGeometry([x0, y0, z0], [x1, y1, z1], { bevel = 0.0006, slices = 1 } = {}) {
  const c = Math.min(bevel, (y1 - y0) / 2.2, (z1 - z0) / 2.2);
  const section = [
    [y0 + c, z0],
    [y0, z0 + c],
    [y0, z1 - c],
    [y0 + c, z1],
    [y1 - c, z1],
    [y1, z1 - c],
    [y1, z0 + c],
    [y1 - c, z0],
  ].flatMap((p) => [p, p]);
  // Doubled corner points keep every face flat; the ring starts between two of them.
  section.push(section.shift());
  const rings = Array.from({ length: slices + 1 }, (_, i) =>
    section.map(([y, z]) => [x0 + ((x1 - x0) * i) / slices, y, z]),
  );
  return loftGeometry(rings.reverse(), { start: true, end: true });
}

/**
 * Screen with frame and back shell, centred on x = y = 0 with the glass at z = 0.
 * `active` is the lit area; `bulge` describes the thicker middle of the back.
 */
function panel(b, o, { frame, back, glass, picture }) {
  const [w, h] = o.active;
  const { side = 0.0022, top = 0.0022, chin = 0.014, border = 0.0055, radius = 0, bulge } = o;
  const slices = radius ? 40 : 1;
  const put = (geometry, material, options) =>
    b.add(bendGeometry(geometry, radius), material, options);
  const [x, y0, y1] = [w / 2 + border, -h / 2 - border, h / 2 + border];
  const depth = o.thickness;
  const rim = -depth + 0.0022; // the back shell curves forward to meet the frame
  // Lit area, black border under the same glass, and the frame around it.
  const flat = (x0, ya, x1, yb, z) =>
    sheetGeometry(slices, 1, (u, v) => [x0 + (x1 - x0) * u, ya + (yb - ya) * v, z]);
  put(flat(-x, y0, x, y1, 0), glass);
  put(flat(-w / 2, -h / 2, w / 2, h / 2, 0.0002), picture, { uv: 'keep', shadow: false });
  const bar = (from, to, bevel) => put(barGeometry(from, to, { slices, bevel }), frame);
  bar([-x - side, y1, rim], [x + side, y1 + top, 0.0012]);
  bar([-x - side, y0 - chin, rim], [x + side, y0, 0.0016], 0.0009);
  for (const s of [-1, 1]) {
    const edges = [s * x, s * (x + side)].sort((m, n) => m - n);
    put(barGeometry([edges[0], y0, rim], [edges[1], y1, 0.0012]), frame);
  }
  // Back shell: thin at the rim, thicker where the electronics are.
  const plateau = (t, inner, outer) => 1 - smooth(Math.abs(t), inner, outer);
  const behind = (px, py) =>
    -depth -
    bulge.depth *
      plateau(px / (x + side), bulge.x[0], bulge.x[1]) *
      plateau((py - bulge.cy) / (h / 2), bulge.y[0], bulge.y[1]);
  const [bottom, height] = [y0 - chin + 0.0006, y1 + top - y0 + chin - 0.0012];
  put(
    sheetGeometry(56, 40, (u, v) => {
      const px = (0.5 - u) * 2 * (x + side - 0.0006);
      const py = bottom + height * v;
      const atRim = u === 0 || u === 1 || v === 0 || v === 1;
      return [px, py, atRim ? rim : behind(px, py)];
    }),
    back,
    { uv: 'world' },
  );
  return { x: x + side, bottom: y0 - chin, top: y1 + top, behind, chinY: y0 - chin / 2 };
}

/** Runs `draw` on the back of the panel: x grows to the viewer's right as seen from behind. */
const onBack = (b, z, draw) => b.within({ z, ry: Math.PI }, draw);

function vents(b, material, { x0, x1, y, count, height, pitch = 0.0052, slant = 0 }) {
  for (let i = 0; i < count; i += 1) {
    const at = x0 + ((x1 - x0) * (i + 0.5)) / count;
    b.box(pitch * 0.42, height, 0.0008, material, at, y, 0.0002, {
      rz: slant,
      bevel: 0.0002,
      shadow: false,
    });
  }
}

/** Row of sockets that open downward under a small ledge. */
const SOCKETS = {
  power: [0.027, 0.019],
  hdmi: [0.0152, 0.0058],
  dp: [0.0166, 0.0056],
  usb: [0.0134, 0.0062],
  usbc: [0.0092, 0.0036],
  audio: [0.0066, 0.0066],
};

function socketBay(b, assets, { x, y, items }) {
  const spacing = 0.0068;
  const w = items.reduce((sum, kind) => sum + SOCKETS[kind][0] + spacing, spacing + 0.004);
  const dark = assets.std(0x050607, 0.7, 0.1);
  const steel = assets.std(0xa9aeb5, 0.3, 0.9);
  b.plate('z', 0.0008, 0.0022, [x - w / 2, y - 0.017, x + w / 2, y + 0.017, 0.003], [], dark, {
    bevel: 0.0003,
  });
  let at = x - w / 2 + spacing + 0.002;
  for (const kind of items) {
    const [width, height] = SOCKETS[kind];
    const cx = at + width / 2;
    b.plate(
      'z',
      0.0024,
      0.0018,
      [
        cx - width / 2,
        y - height / 2,
        cx + width / 2,
        y + height / 2,
        kind === 'audio' ? height / 2 : 0.0008,
      ],
      [
        [
          cx - width / 2 + 0.0008,
          y - height / 2 + 0.0008,
          cx + width / 2 - 0.0008,
          y + height / 2 - 0.0008,
          0.0005,
        ],
      ],
      kind === 'power' ? dark : steel,
      { bevel: 0.0001 },
    );
    if (kind === 'power')
      for (const [px, py] of [
        [-0.006, -0.002],
        [0.006, -0.002],
        [0, 0.004],
      ])
        b.box(0.0018, 0.0042, 0.003, steel, cx + px, y + py, 0.001, {
          bevel: 0.0002,
          shadow: false,
        });
    else if (kind !== 'audio')
      b.box(
        width * 0.66,
        0.0011,
        0.001,
        assets.std(kind === 'usb' ? 0x2f7bd6 : 0x202226, 0.5, 0.1),
        cx,
        y,
        0.0016,
        { bevel: 0, shadow: false },
      );
    at += width + spacing;
  }
}

function vesa(b, assets, size, material) {
  const screw = assets.std(0x55595f, 0.35, 0.9);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      b.rod('z', 0.0052, 0.0008, material, (sx * size) / 2, (sy * size) / 2, 0.0003, { sides: 24 });
      b.rod('z', 0.0028, 0.0006, screw, (sx * size) / 2, (sy * size) / 2, 0.0009, { sides: 6 });
    }
}

const badge = (b, assets, text, color, x, y, z, w = 0.036) =>
  b.card('z', z, [x - w / 2, y - w * 0.094, x + w / 2, y + w * 0.094], assets.decal(text, color), {
    shadow: false,
  });

/* ------------------------------------------------------------------ 24″ flat */

export function buildFlatMonitor(assets) {
  const b = new PartBuilder();
  const graphite = assets.coat(0x24272c, { rough: 0.5, metal: 0.25 });
  const back = assets.coat(0x2b2e34, { rough: 0.6, metal: 0.15, grain: 0.35 });
  const alu = assets.satin(0x8b939f, { rough: 0.34, metal: 0.88 });
  const dark = assets.std(0x0a0b0d, 0.7, 0.1);
  const o = {
    active: [0.5313, 0.2989],
    thickness: 0.0078,
    chin: 0.0155,
    bulge: { depth: 0.021, x: [0.42, 0.56], y: [0.42, 0.62], cy: -0.03 },
  };
  b.within({ y: 0.292, z: 0.022, rx: -0.045 }, () => {
    const p = panel(b, o, {
      frame: graphite,
      back,
      glass: assets.std(0x050607, 0.22, 0.1),
      picture: assets.screen('dawn', 1600, 900, drawDawn, { intensity: 1.0 }),
    });
    badge(b, assets, 'BUILDLAB', '#a5adb8', 0, p.chinY, 0.0018);
    b.box(0.006, 0.0012, 0.0006, assets.glow(0x5aa9ff, 2.4), p.x - 0.022, p.chinY, 0.0017, {
      bevel: 0.0002,
      shadow: false,
    });
    const deep = p.behind(0, o.bulge.cy);
    onBack(b, deep, () => {
      b.plate(
        'z',
        0.0062,
        0.0066,
        [-0.058, o.bulge.cy - 0.058, 0.058, o.bulge.cy + 0.058, 0.008],
        [],
        graphite,
        { bevel: 0.0012 },
      );
      b.within({ y: o.bulge.cy, z: 0.0062 }, () => vesa(b, assets, 0.1, dark));
      vents(b, dark, { x0: -0.105, x1: 0.105, y: 0.046, count: 40, height: 0.011 });
      for (const s of [-1, 1])
        socketBay(b, assets, {
          x: s * 0.088,
          y: -0.082,
          items: s < 0 ? ['power'] : ['hdmi', 'dp'],
        });
      badge(b, assets, 'BUILDLAB', '#6d747f', -0.062, 0.066, 0.0004, 0.05);
    });
    // Menu joystick under the frame.
    b.rod('y', 0.0036, 0.005, dark, p.x - 0.045, p.bottom - 0.0012, -0.004, { sides: 20 });
  });
  // Slim rectangular column with a cable window, on a flat plate.
  const column = [-0.0255, 0.008, 0.0255, 0.322, 0.005];
  b.within({ z: -0.046, rx: -0.03 }, () => {
    b.plate('z', 0.006, 0.013, column, [[-0.0135, 0.058, 0.0135, 0.098, 0.0135]], alu, {
      bevel: 0.0012,
    });
    b.plate(
      'z',
      0.0066,
      0.0012,
      [-0.0145, 0.057, 0.0145, 0.099, 0.0145],
      [[-0.0128, 0.0587, 0.0128, 0.0973, 0.0128]],
      graphite,
      { bevel: 0.0003 },
    );
  });
  b.box(0.045, 0.036, 0.022, graphite, 0, 0.262, -0.036, { bevel: 0.003 });
  b.plate('y', 0.0085, 0.0062, [-0.118, -0.108, 0.118, 0.082, 0.014], [], alu, {
    bevel: 0.0014,
    curve: 10,
  });
  b.plate('y', 0.0024, 0.0024, [-0.112, -0.102, 0.112, 0.076, 0.012], [], dark);
  b.plate('y', 0.0092, 0.0008, [-0.034, -0.066, 0.034, -0.028, 0.006], [], graphite, {
    bevel: 0.0002,
  });
  b.tube(
    [
      [0.07, 0.19, -0.034],
      [0.066, 0.15, -0.056],
      [0.03, 0.102, -0.068],
      [0.004, 0.08, -0.052],
      [0, 0.076, -0.03],
      [-0.004, 0.05, -0.062],
      [-0.03, 0.012, -0.09],
      [-0.05, 0.0035, -0.14],
    ],
    0.0026,
    assets.std(0x101114, 0.7, 0.05),
    { segments: 60 },
  );
  return b.build();
}

/* ------------------------------------------------------------------ 34″ ultrawide */

export function buildUltrawideMonitor(assets) {
  const b = new PartBuilder();
  const silver = assets.satin(0xc3c9d1, { rough: 0.3, metal: 0.9 });
  const back = assets.coat(0xb7bdc6, { rough: 0.48, metal: 0.35, grain: 0.2 });
  const black = assets.coat(0x17181b, { rough: 0.5, metal: 0.2 });
  const dark = assets.std(0x0a0b0d, 0.7, 0.1);
  const o = {
    active: [0.7998, 0.3348],
    thickness: 0.0086,
    side: 0.0016,
    top: 0.0016,
    chin: 0.0105,
    bulge: { depth: 0.026, x: [0.34, 0.62], y: [0.3, 0.82], cy: 0 },
  };
  b.within({ y: 0.318, z: 0.03, rx: -0.035 }, () => {
    const p = panel(b, o, {
      frame: black,
      back,
      glass: assets.std(0x050607, 0.2, 0.1),
      picture: assets.screen('aurora', 2048, 857, drawAurora, { intensity: 1.05 }),
    });
    badge(b, assets, 'BUILDLAB', '#8b929c', 0, p.chinY, 0.0018, 0.034);
    onBack(b, p.behind(0, 0), () => {
      // Round hub that takes the arm, with a fine turned ring.
      b.lathe(
        'z',
        [
          [0.064, 0],
          [0.064, 0.0036],
          [0.0625, 0.005],
          [0.0001, 0.005],
        ].flatMap((q) => [q, q]),
        silver,
        0,
        0,
        0,
        { sides: 64 },
      );
      b.add(new THREE.TorusGeometry(0.0665, 0.0011, 8, 72), assets.glow(0x54d9f4, 1.6), {
        z: 0.0006,
        shadow: false,
      });
      vents(b, dark, { x0: -0.13, x1: 0.13, y: 0.098, count: 46, height: 0.012 });
      for (const s of [-1, 1])
        socketBay(b, assets, {
          x: s * 0.105,
          y: -0.06,
          items: s < 0 ? ['power', 'audio'] : ['hdmi', 'dp', 'usbc'],
        });
      badge(b, assets, 'BUILDLAB', '#5b616b', 0.13, 0.062, 0.0006, 0.06);
      b.rod('z', 0.0052, 0.004, dark, -0.23, -0.115, -0.018, { sides: 24 });
    });
  });
  // Arm, round column and two slender legs that open into a V toward the viewer.
  b.box(0.044, 0.05, 0.03, silver, 0, 0.318, -0.03, { bevel: 0.004 });
  b.rod('y', 0.0185, 0.352, silver, 0, 0.19, -0.062, { sides: 48 });
  b.rod('y', 0.0195, 0.004, black, 0, 0.3675, -0.062, { sides: 48 });
  b.box(0.05, 0.058, 0.044, silver, 0, 0.318, -0.06, { bevel: 0.006 });
  // Cable loop on the column.
  b.lathe(
    'y',
    [
      [0.0186, -0.011],
      [0.0205, -0.011],
      [0.0205, 0.011],
      [0.0186, 0.011],
    ].flatMap((q) => [q, q]),
    black,
    0,
    0.12,
    -0.062,
    { sides: 40 },
  );
  b.add(new THREE.TorusGeometry(0.0125, 0.0024, 8, 30), black, {
    x: 0,
    y: 0.12,
    z: -0.0925,
    rx: Math.PI / 2,
  });
  const leg = (s) => ({
    points: [
      [s * 0.004, -0.086],
      [s * 0.026, -0.078],
      [s * 0.212, 0.112],
      [s * 0.204, 0.126],
      [s * 0.19, 0.124],
      [-s * 0.004, -0.036],
      [-s * 0.012, -0.06],
    ],
    radius: 0.008,
  });
  for (const s of [-1, 1]) {
    b.plate('y', 0.0125, 0.0098, leg(s), [], silver, { bevel: 0.002, curve: 6 });
    b.rod('y', 0.0075, 0.0026, dark, s * 0.196, 0.0013, 0.113, { sides: 20 });
  }
  b.lathe(
    'y',
    [
      [0.031, 0],
      [0.031, 0.013],
      [0.0285, 0.0165],
      [0.0186, 0.019],
    ].flatMap((q) => [q, q]),
    silver,
    0,
    0.0012,
    -0.062,
    { sides: 48 },
  );
  b.rod('y', 0.0075, 0.0026, dark, 0, 0.0013, -0.074, { sides: 20 });
  b.tube(
    [
      [0.09, 0.246, -0.036],
      [0.085, 0.2, -0.075],
      [0.03, 0.14, -0.1],
      [0.002, 0.12, -0.094],
      [-0.003, 0.09, -0.096],
      [-0.016, 0.02, -0.106],
      [-0.05, 0.004, -0.13],
      [-0.09, 0.0035, -0.15],
    ],
    0.0027,
    assets.std(0x101114, 0.7, 0.05),
    { segments: 60 },
  );
  return b.build();
}

/* ------------------------------------------------------------------ 34″ curved gaming */

export function buildCurvedMonitor(assets) {
  const b = new PartBuilder();
  const black = assets.coat(0x191a1e, { rough: 0.48, metal: 0.25 });
  const back = assets.coat(0x202126, { rough: 0.55, metal: 0.2, grain: 0.3 });
  const gun = assets.satin(0x565c66, { rough: 0.34, metal: 0.85 });
  const dark = assets.std(0x08090b, 0.7, 0.1);
  const lime = assets.glow(0xb9f03a, 1.9);
  const o = {
    active: [0.7972, 0.3337],
    radius: 1.5,
    thickness: 0.0105,
    chin: 0.017,
    bulge: { depth: 0.034, x: [0.3, 0.7], y: [0.34, 0.92], cy: 0.01 },
  };
  b.within({ y: 0.318, z: -0.006, rx: -0.035 }, () => {
    const p = panel(b, o, {
      frame: black,
      back,
      glass: assets.std(0x050607, 0.2, 0.1),
      picture: assets.screen('neon-drive', 2048, 857, drawNeonDrive, { intensity: 1.15 }),
    });
    // Chin with an angular badge and a light under it.
    b.plate(
      'z',
      0.0034,
      0.004,
      {
        points: [
          [-0.05, p.chinY + 0.0082],
          [0.05, p.chinY + 0.0082],
          [0.036, p.bottom - 0.006],
          [-0.036, p.bottom - 0.006],
        ],
        radius: 0.002,
      },
      [],
      black,
      { bevel: 0.0007 },
    );
    badge(b, assets, 'BUILDLAB', '#c9ced6', 0, p.chinY - 0.0006, 0.0036, 0.042);
    b.box(0.056, 0.0014, 0.003, lime, 0, p.bottom - 0.0064, 0.0008, {
      bevel: 0.0003,
      shadow: false,
    });
    onBack(b, p.behind(0, o.bulge.cy), () => {
      const cy = o.bulge.cy;
      // Halo of light around the hub, broken into segments.
      b.lathe(
        'z',
        [
          [0.092, -0.002],
          [0.092, 0.003],
          [0.089, 0.0052],
          [0.06, 0.0052],
        ].flatMap((q) => [q, q]),
        black,
        0,
        cy,
        0,
        { sides: 72 },
      );
      for (let i = 0; i < 12; i += 1)
        b.add(
          new THREE.RingGeometry(
            0.075,
            0.0812,
            14,
            1,
            (i * Math.PI) / 6 + 0.045,
            Math.PI / 6 - 0.09,
          ),
          lime,
          { y: cy, z: 0.0056, shadow: false },
        );
      b.lathe(
        'z',
        [
          [0.0665, 0.003],
          [0.0665, 0.0075],
          [0.0645, 0.0092],
          [0.0001, 0.0092],
        ].flatMap((q) => [q, q]),
        gun,
        0,
        cy,
        0,
        { sides: 64 },
      );
      b.within({ y: cy, z: 0.0092 }, () => vesa(b, assets, 0.075, dark));
      for (const s of [-1, 1]) {
        // Slanted fins beside the halo.
        for (let i = 0; i < 9; i += 1)
          b.box(
            0.003,
            0.074 - i * 0.004,
            0.0016,
            dark,
            s * (0.112 + i * 0.0082),
            cy + 0.012,
            0.0001,
            { rz: -s * 0.42, bevel: 0.0004, shadow: false },
          );
      }
      socketBay(b, assets, {
        x: 0.098,
        y: -0.094,
        items: ['power', 'hdmi', 'dp', 'usb', 'audio'],
      });
    });
    // Edge light on the wings of the back.
    for (const s of [-1, 1]) {
      const wing = sheetGeometry(10, 1, (u, v) => {
        const x = -s * (0.29 + 0.085 * (s > 0 ? u : 1 - u));
        const y = 0.09 + 0.034 * ((Math.abs(x) - 0.29) / 0.085) + v * 0.0034;
        return [x, y, p.behind(x, y) - 0.0006];
      });
      b.add(bendGeometry(wing, o.radius), lime, { uv: 'keep', shadow: false });
    }
  });
  // Column: a forked, slanted spine with a cut-out, on three blades.
  const spine = {
    points: [
      [-0.03, 0.01],
      [0.03, 0.01],
      [0.021, 0.2],
      [0.03, 0.36],
      [0.02, 0.378],
      [-0.02, 0.378],
      [-0.03, 0.36],
      [-0.021, 0.2],
    ],
    radius: 0.01,
  };
  b.within({ z: -0.112, rx: 0.045 }, () => {
    b.plate(
      'z',
      0.01,
      0.021,
      spine,
      [
        {
          points: [
            [-0.009, 0.07],
            [0.009, 0.07],
            [0.0065, 0.15],
            [-0.0065, 0.15],
          ],
          radius: 0.004,
        },
      ],
      gun,
      { bevel: 0.0022 },
    );
    b.plate(
      'z',
      0.0112,
      0.0016,
      {
        points: [
          [-0.0045, 0.2],
          [0.0045, 0.2],
          [0.0035, 0.29],
          [-0.0035, 0.29],
        ],
        radius: 0.002,
      },
      [],
      black,
      { bevel: 0.0004 },
    );
    b.box(0.0024, 0.066, 0.0006, lime, 0, 0.246, 0.0114, { bevel: 0.0002, shadow: false });
  });
  b.box(0.05, 0.052, 0.062, black, 0, 0.327, -0.076, { bevel: 0.006 });
  b.lathe(
    'y',
    [
      [0.04, 0],
      [0.04, 0.014],
      [0.036, 0.019],
      [0.026, 0.022],
    ].flatMap((q) => [q, q]),
    black,
    0,
    0.0016,
    -0.11,
    { sides: 48 },
  );
  const blade = (points) => {
    b.plate('y', 0.0145, 0.0115, { points, radius: 0.006 }, [], gun, { bevel: 0.0024 });
  };
  for (const s of [-1, 1]) {
    blade([
      [s * 0.006, -0.128],
      [s * 0.032, -0.118],
      [s * 0.252, 0.062],
      [s * 0.246, 0.086],
      [s * 0.226, 0.084],
      [-s * 0.004, -0.088],
    ]);
    b.rod('y', 0.008, 0.003, dark, s * 0.232, 0.0015, 0.068, { sides: 20 });
    // Accent line along the blade.
    b.within({ x: s * 0.14, y: 0.0146, z: -0.0165, ry: -s * 0.6865 }, () =>
      b.box(0.17, 0.0007, 0.0022, lime, 0, 0, 0, { bevel: 0.0002, shadow: false }),
    );
  }
  blade([
    [-0.017, -0.105],
    [0.017, -0.105],
    [0.011, -0.2],
    [-0.011, -0.2],
  ]);
  b.rod('y', 0.008, 0.003, dark, 0, 0.0015, -0.188, { sides: 20 });
  return b.build();
}

/* ------------------------------------------------------------------ pictures on the screens */

// Ridge line made of a few waves; always the same for the same seed.
const ridge = (seed, x) =>
  Math.sin(x * 3.1 + seed) * 0.5 +
  Math.sin(x * 7.3 + seed * 2.1) * 0.27 +
  Math.sin(x * 17.9 + seed * 3.7) * 0.13 +
  Math.sin(x * 41 + seed * 5.3) * 0.055 +
  Math.sin(x * 83 + seed * 1.9) * 0.025;

function fillRidge(ctx, w, base, height, seed, floor) {
  ctx.beginPath();
  ctx.moveTo(0, floor);
  for (let x = 0; x <= w; x += 4) ctx.lineTo(x, base - (ridge(seed, x / w) * 0.5 + 0.5) * height);
  ctx.lineTo(w, floor);
  ctx.closePath();
  ctx.fill();
}

const gradient = (ctx, y0, y1, stops) => {
  const fill = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => fill.addColorStop(at, color));
  return fill;
};

const speck = (i) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

// Misty mountains at dawn, with a clock and a dock.
function drawDawn(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, h * 0.75, [
    [0, '#17305e'],
    [0.4, '#5a7fb0'],
    [0.72, '#f0b48c'],
    [1, '#ffd9a8'],
  ]);
  ctx.fillRect(0, 0, w, h);
  const [sx, sy] = [w * 0.66, h * 0.5];
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, h * 0.5);
  halo.addColorStop(0, 'rgba(255,240,205,0.95)');
  halo.addColorStop(0.12, 'rgba(255,220,165,0.65)');
  halo.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff6df';
  ctx.beginPath();
  ctx.arc(sx, sy, h * 0.055, 0, Math.PI * 2);
  ctx.fill();
  [
    ['#b98d94', '#e3b7a0', 0.66, 0.2, 1.2],
    ['#7f7492', '#c39c9c', 0.74, 0.2, 4.4],
    ['#4d5c82', '#8f86a0', 0.83, 0.2, 7.9],
    ['#27406a', '#54688e', 0.92, 0.17, 2.6],
    ['#112444', '#1f3a62', 1.02, 0.17, 9.3],
  ].forEach(([top, foot, base, height, seed]) => {
    ctx.fillStyle = gradient(ctx, h * (base - height), h * Math.min(1, base), [
      [0, top],
      [1, foot],
    ]);
    fillRidge(ctx, w, h * base, h * height, seed, h);
  });
  // Pines on the nearest slope.
  ctx.fillStyle = '#0a1830';
  for (let i = 0; i < 90; i += 1) {
    const x = speck(i) * w;
    const y = h * 1.02 - (ridge(9.3, x / w) * 0.5 + 0.5) * h * 0.17 + 8;
    const size = h * (0.028 + speck(i + 200) * 0.04);
    ctx.beginPath();
    for (let k = 0; k < 4; k += 1) {
      const top = y - size + (k * size) / 5;
      ctx.moveTo(x, top);
      ctx.lineTo(x + size * (0.1 + k * 0.055), top + size * 0.34);
      ctx.lineTo(x - size * (0.1 + k * 0.055), top + size * 0.34);
    }
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.textAlign = 'left';
  ctx.font = `300 ${h * 0.15}px "Segoe UI", sans-serif`;
  ctx.fillText('10:24', w * 0.055, h * 0.2);
  ctx.font = `400 ${h * 0.034}px "Segoe UI", sans-serif`;
  ctx.fillText('Saturday, 24 October', w * 0.06, h * 0.255);
  // Dock.
  const icons = ['#5aa9ff', '#f2b45a', '#7fd6a0', '#e8708a', '#a58bff', '#54d9f4', '#d0ef78'];
  const size = h * 0.05;
  const width = icons.length * size * 1.35 + size * 0.5;
  ctx.fillStyle = 'rgba(12,22,42,0.62)';
  ctx.beginPath();
  ctx.roundRect((w - width) / 2, h * 0.9, width, size * 1.5, size * 0.42);
  ctx.fill();
  icons.forEach((color, i) => {
    const x = (w - width) / 2 + size * 0.42 + i * size * 1.35;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, h * 0.9 + size * 0.25, size, size, size * 0.26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    if (i % 3 === 0) ctx.arc(x + size / 2, h * 0.9 + size * 0.75, size * 0.2, 0, Math.PI * 2);
    else if (i % 3 === 1)
      ctx.roundRect(x + size * 0.28, h * 0.9 + size * 0.56, size * 0.44, size * 0.38, size * 0.07);
    else {
      ctx.moveTo(x + size * 0.36, h * 0.9 + size * 0.52);
      ctx.lineTo(x + size * 0.72, h * 0.9 + size * 0.75);
      ctx.lineTo(x + size * 0.36, h * 0.9 + size * 0.98);
    }
    ctx.fill();
  });
}

// Northern lights over a mountain lake.
function drawAurora(ctx, w, h) {
  const shore = h * 0.7;
  ctx.fillStyle = gradient(ctx, 0, shore, [
    [0, '#040919'],
    [0.6, '#0a2240'],
    [1, '#1a4a63'],
  ]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i += 1) {
    const bright = speck(i + 900);
    ctx.fillStyle = `rgba(225,238,255,${0.2 + bright * 0.8})`;
    const r = 0.5 + bright ** 6 * 2;
    ctx.fillRect(speck(i) * w, speck(i + 300) * shore, r, r);
  }
  ctx.globalCompositeOperation = 'lighter';
  [
    ['70,255,170', '50,130,255', 0.5, 0.34, 0.4, 1.3],
    ['60,240,215', '160,80,255', 0.42, 0.28, 3.1, 0.9],
    ['110,255,140', '40,190,255', 0.58, 0.24, 5.6, 0.8],
  ].forEach(([low, high, base, tall, seed, power]) => {
    for (let x = 0; x < w; x += 3) {
      const t = x / w;
      const y =
        h * (base + Math.sin(t * 5.2 + seed) * 0.09 + Math.sin(t * 12.7 + seed * 2) * 0.028);
      const reach =
        h * tall * (0.65 + 0.35 * Math.sin(t * 31 + seed) + 0.16 * Math.sin(t * 97 + seed));
      const strength =
        power *
        0.17 *
        (0.55 + 0.45 * Math.sin(t * 3.7 + seed * 1.7)) *
        (0.75 + 0.25 * Math.sin(t * 140 + seed));
      if (strength <= 0.005 || reach <= 0) continue;
      const ray = ctx.createLinearGradient(0, y - reach, 0, y + h * 0.035);
      ray.addColorStop(0, `rgba(${high},0)`);
      ray.addColorStop(0.45, `rgba(${high},${strength * 0.6})`);
      ray.addColorStop(0.85, `rgba(${low},${strength * 1.6})`);
      ray.addColorStop(1, `rgba(${low},0)`);
      ctx.fillStyle = ray;
      ctx.fillRect(x, y - reach, 5, reach + h * 0.035);
    }
  });
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = gradient(ctx, h * 0.42, shore, [
    [0, '#7fa9bd'],
    [0.5, '#2a5068'],
    [1, '#0d2436'],
  ]);
  fillRidge(ctx, w, shore + h * 0.01, h * 0.26, 3.4, shore);
  ctx.fillStyle = gradient(ctx, h * 0.52, shore, [
    [0, '#1b3a50'],
    [1, '#071523'],
  ]);
  fillRidge(ctx, w, shore + h * 0.02, h * 0.17, 8.2, shore);
  // The lake mirrors the sky, darker and stretched by the ripples.
  ctx.save();
  ctx.translate(0, shore * 2);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.72;
  ctx.drawImage(
    ctx.canvas,
    0,
    shore - (h - shore),
    w,
    h - shore,
    0,
    shore - (h - shore),
    w,
    h - shore,
  );
  ctx.restore();
  ctx.fillStyle = gradient(ctx, shore, h, [
    [0, 'rgba(4,14,28,0.15)'],
    [1, 'rgba(3,8,18,0.78)'],
  ]);
  ctx.fillRect(0, shore, w, h - shore);
  for (let i = 0; i < 230; i += 1) {
    const depth = speck(i + 40) ** 1.5;
    ctx.fillStyle = `rgba(150,240,220,${0.05 + speck(i + 77) * 0.12})`;
    ctx.fillRect(
      speck(i + 11) * w,
      shore + depth * (h - shore),
      20 + depth * 150 * speck(i + 5),
      1 + depth * 1.5,
    );
  }
  // Cabin with a lit window.
  ctx.fillStyle = '#050d17';
  const [cx, cy, s] = [w * 0.2, shore + 3, h * 0.045];
  ctx.fillRect(cx, cy - s, s * 1.7, s);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.25, cy - s);
  ctx.lineTo(cx + s * 0.85, cy - s * 1.75);
  ctx.lineTo(cx + s * 1.95, cy - s);
  ctx.fill();
  ctx.fillStyle = '#ffc46b';
  ctx.fillRect(cx + s * 0.3, cy - s * 0.72, s * 0.36, s * 0.36);
  ctx.fillRect(cx + s * 1.0, cy - s * 0.72, s * 0.36, s * 0.36);
  ctx.fillStyle = 'rgba(255,190,100,0.35)';
  ctx.fillRect(cx + s * 0.3, cy + s * 0.2, s * 0.36, s * 1.1);
  ctx.fillRect(cx + s * 1.0, cy + s * 0.2, s * 0.36, s * 1.1);
}

// A night race toward a striped sun, with the dashboard of a game.
function drawNeonDrive(ctx, w, h) {
  const horizon = h * 0.56;
  ctx.fillStyle = gradient(ctx, 0, horizon, [
    [0, '#0a0620'],
    [0.55, '#3a0f5c'],
    [0.85, '#a3246f'],
    [1, '#ff7a4d'],
  ]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.2 + speck(i + 50) * 0.7})`;
    ctx.fillRect(speck(i) * w, speck(i + 400) * horizon * 0.6, 1.6, 1.6);
  }
  const r = h * 0.27;
  const [sx, sy] = [w / 2, horizon - r * 0.42];
  const halo = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 2.4);
  halo.addColorStop(0, 'rgba(255,120,120,0.55)');
  halo.addColorStop(1, 'rgba(255,60,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, horizon);
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const y = sy - r + (i < 4 ? 0 : 0);
    const from = i === 0 ? y : sy - r * 0.12 + (i - 1) * r * 0.13;
    const to = i === 0 ? sy - r * 0.12 : from + r * (0.115 - i * 0.0095);
    ctx.rect(sx - r, from + (i ? r * 0.015 : 0), r * 2, to - from);
  }
  ctx.clip();
  ctx.fillStyle = gradient(ctx, sy - r, sy + r, [
    [0, '#ffe36b'],
    [0.5, '#ff7a59'],
    [1, '#ff2e93'],
  ]);
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // City skyline on both sides of the road.
  for (let i = 0; i < 64; i += 1) {
    const x = (i / 64) * w;
    const near = Math.abs(i / 63 - 0.5) * 2;
    if (near < 0.2) continue;
    const tall = h * (0.03 + near * 0.2 * (0.35 + speck(i) * 0.75));
    const width = w / 64 + 2;
    ctx.fillStyle = gradient(ctx, horizon - tall, horizon, [
      [0, '#1c0b38'],
      [1, '#4a1259'],
    ]);
    ctx.fillRect(x, horizon - tall, width, tall);
    ctx.fillStyle = speck(i + 9) > 0.5 ? '#54e4ff' : '#ffb14d';
    for (let k = 0; k < 26; k += 1)
      if (speck(i * 31 + k) > 0.48)
        ctx.fillRect(
          x + 4 + (k % 4) * (width / 4.6),
          horizon - tall + 7 + Math.floor(k / 4) * 13,
          3,
          5,
        );
  }
  // Ground grid.
  ctx.fillStyle = gradient(ctx, horizon, h, [
    [0, '#3d0f52'],
    [0.3, '#170a2e'],
    [1, '#080416'],
  ]);
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.strokeStyle = '#ff3fa4';
  ctx.lineWidth = 2;
  for (let i = -26; i <= 26; i += 1) {
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * w * 0.02, horizon);
    ctx.lineTo(w / 2 + i * w * 0.17, h);
    ctx.stroke();
  }
  for (let i = 1; i < 13; i += 1) {
    const y = horizon + (h - horizon) * (i / 12) ** 2.3;
    ctx.globalAlpha = 0.25 + i * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Road with glowing edges.
  const road = (from, to) => {
    ctx.beginPath();
    ctx.moveTo(w / 2 + from * w * 0.024, horizon);
    ctx.lineTo(w / 2 + to * w * 0.024, horizon);
    ctx.lineTo(w / 2 + to * w * 0.33, h);
    ctx.lineTo(w / 2 + from * w * 0.33, h);
    ctx.fill();
  };
  ctx.fillStyle = '#0c0818';
  road(-1, 1);
  ctx.fillStyle = '#48e6ff';
  road(-1.03, -0.98);
  road(0.98, 1.03);
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 9; i += 1) {
    const [a, c] = [(i / 9) ** 2.2, ((i + 0.5) / 9) ** 2.2];
    const y = (t) => horizon + (h - horizon) * t;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 1 - a * 7, y(a));
    ctx.lineTo(w / 2 + 1 + a * 7, y(a));
    ctx.lineTo(w / 2 + 1 + c * 7, y(c));
    ctx.lineTo(w / 2 - 1 - c * 7, y(c));
    ctx.fill();
  }
  drawCar(ctx, w / 2 + w * 0.055, h * 0.905, h * 0.2);
  // Head-up display.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(8,4,22,0.55)';
  ctx.beginPath();
  ctx.roundRect(w * 0.03, h * 0.07, w * 0.15, h * 0.17, 10);
  ctx.roundRect(w * 0.82, h * 0.07, w * 0.15, h * 0.17, 10);
  ctx.fill();
  const text = (value, x, y, size, color, weight = 700) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${h * size}px "Segoe UI", sans-serif`;
    ctx.fillText(value, x * w, y * h);
  };
  text('POSITION', 0.04, 0.115, 0.026, '#9be9ff', 600);
  text('2 / 12', 0.04, 0.2, 0.075, '#ffffff');
  text('LAP 3', 0.83, 0.115, 0.026, '#9be9ff', 600);
  text('1:24.08', 0.83, 0.2, 0.075, '#ffffff');
  const [gx, gy, gr] = [w * 0.9, h * 0.76, h * 0.15];
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.018;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  const sweep = ctx.createLinearGradient(gx - gr, 0, gx + gr, 0);
  sweep.addColorStop(0, '#48e6ff');
  sweep.addColorStop(1, '#ff3fa4');
  ctx.strokeStyle = sweep;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 1.98);
  ctx.stroke();
  ctx.textAlign = 'center';
  text('287', gx / w, gy / h + 0.028, 0.1, '#ffffff');
  text('KM/H', gx / w, gy / h + 0.075, 0.028, '#9be9ff', 600);
}

// Low sports car seen from behind.
function drawCar(ctx, x, y, s) {
  const poly = (points, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(([px, py]) => ctx.lineTo(x + px * s, y + py * s));
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.05, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#07060d';
    ctx.beginPath();
    ctx.roundRect(x + side * s * 0.76 - s * 0.14, y - s * 0.27, s * 0.28, s * 0.28, s * 0.05);
    ctx.fill();
  }
  poly(
    [
      [-0.93, -0.12],
      [-0.96, -0.36],
      [-0.8, -0.5],
      [0.8, -0.5],
      [0.96, -0.36],
      [0.93, -0.12],
      [0.7, -0.05],
      [-0.7, -0.05],
    ],
    '#2a1450',
  );
  poly(
    [
      [-0.62, -0.5],
      [-0.42, -0.79],
      [0.42, -0.79],
      [0.62, -0.5],
    ],
    '#160a2c',
  );
  poly(
    [
      [-0.53, -0.52],
      [-0.38, -0.75],
      [0.38, -0.75],
      [0.53, -0.52],
    ],
    '#ff8f6a',
  );
  poly(
    [
      [-0.92, -0.6],
      [0.92, -0.6],
      [0.9, -0.54],
      [-0.9, -0.54],
    ],
    '#3d1d70',
  );
  poly(
    [
      [-0.88, -0.42],
      [0.88, -0.42],
      [0.86, -0.35],
      [-0.86, -0.35],
    ],
    '#ff2f6d',
  );
  poly(
    [
      [-0.5, -0.2],
      [0.5, -0.2],
      [0.44, -0.06],
      [-0.44, -0.06],
    ],
    '#0d071c',
  );
  const glow = ctx.createRadialGradient(x, y - s * 0.38, 0, x, y - s * 0.38, s * 1.3);
  glow.addColorStop(0, 'rgba(255,50,120,0.42)');
  glow.addColorStop(1, 'rgba(255,50,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - s * 1.4, y - s * 1.6, s * 2.8, s * 2);
}
