// Building blocks that every case is made of: rear sheet, motherboard tray, glass, rails, ports.
import * as THREE from 'three';
import {
  BOARD_HEIGHTS,
  SLOT_COUNT,
  SLOT_PITCH,
  STANDOFF,
  boardHoles,
  slotV,
} from './case-specs.js';
import { addFans } from './fans.js';
import { PartBuilder } from './part-builder.js';

const FORWARD = new THREE.Vector3(0, 0, 1);
const SIDES = [-1, 1];

// Rear sheet with the I/O window, expansion slots, fan vent and PSU opening.
export function rearPanel(c) {
  const { b, m, W, rearX, zb, y0, bodyY, top, psu, fans, style } = c;
  const slots = style.maxBoard === 'mATX' ? 4 : SLOT_COUNT;
  const fan = fans.find((item) => item.id === 'rear');
  const [, fanY, fanZ] = fan.position;
  const slotY = (i) => y0 - slotV(i) - 0.0058;
  const slotEnd = slotY(slots - 1) - 0.0078;
  const vent = [zb + 0.126, slotEnd, W / 2 - 0.014, slotY(0) + 0.0078, 0.004];
  const [pu, pv] = psu.upright ? [0.0405, 0.0725] : [0.0725, 0.0405];
  const holes = [
    [zb - 0.0015, y0 - 0.1585, zb + 0.0435, y0 + 0.0015, 0.001],
    { circle: [fanZ, fanY, 0.0555] },
    [psu.z - pu, psu.y - pv, psu.z + pu, psu.y + pv, 0.003],
  ];
  for (let i = 0; i < slots; i += 1)
    holes.push([zb + 0.008, slotY(i) - 0.0076, zb + 0.114, slotY(i) + 0.0076, 0.0008]);
  // Cases for upright cards have a second set of slots where others have a vent.
  const upright = verticalSlots(c);
  const wide = !upright && vent[2] - vent[0] > 0.012;
  if (wide) holes.push(vent);
  upright?.holes.forEach((hole) => holes.push(hole));
  const zMin = -W / 2 + 0.0012;
  const zMax = W / 2 - 0.0045;
  b.plate('x', rearX, 0.001, [zMin, bodyY, zMax, top - 0.003], holes, m.inner, { curve: 20 });
  // The shell wraps round the recessed sheet.
  b.plate(
    'x',
    rearX - 0.001,
    0.006,
    [zMin, bodyY, zMax, top - 0.003, 0.002],
    [[zMin + 0.0055, bodyY + 0.0055, zMax - 0.006, top - 0.0085, 0.003]],
    m.body,
    { bevel: 0.0006 },
  );
  for (const dx of [0.0004, 0.0014]) {
    b.surface('x', rearX - dx, { circle: [fanZ, fanY, 0.0565] }, [], m.hex, { curve: 24 });
    if (wide) b.surface('x', rearX - dx, vent, [], m.hex);
  }
  // Stamped rims around the fan and the PSU opening.
  b.within({ x: rearX - 0.0008, y: fanY, z: fanZ }, () =>
    b.add(new THREE.TorusGeometry(0.0575, 0.0011, 6, 48), m.inner, { ry: Math.PI / 2 }),
  );
  b.plate(
    'x',
    rearX - 0.001,
    0.0012,
    [psu.z - pu - 0.0055, psu.y - pv - 0.0055, psu.z + pu + 0.0055, psu.y + pv + 0.0055, 0.005],
    [[psu.z - pu, psu.y - pv, psu.z + pu, psu.y + pv, 0.003]],
    m.inner,
  );
  const screws = [];
  for (const a of SIDES)
    for (const d of SIDES) {
      screws.push([rearX - 0.0018, fanY + a * 0.0525, fanZ + d * 0.0525]);
      screws.push([rearX - 0.0028, psu.y + a * (pv + 0.0028), psu.z + d * (pu + 0.0028)]);
    }
  for (let i = 0; i < slots; i += 1) screws.push([rearX - 0.0018, slotY(i), zb + 0.1195]);
  addScrews(c, 'x', screws);
  // Knurled thumbscrews that hold the panels.
  for (const [ty, tz] of [
    [top - 0.018, W / 2 - 0.0125],
    [bodyY + 0.02, W / 2 - 0.0125],
    [top - 0.018, -W / 2 + 0.0125],
    [bodyY + 0.02, -W / 2 + 0.0125],
  ]) {
    b.rod('x', 0.0042, 0.006, m.screw, rearX - 0.0085, ty, tz, { sides: 14 });
    b.rod('x', 0.0024, 0.0066, m.dark, rearX - 0.0085, ty, tz, { sides: 6 });
  }
  b.shade(
    'x',
    rearX + 0.0006,
    [zb - 0.006, c.shroudTop, zMax, c.topY],
    [holes[0], holes[1]],
    c.assets.corner(0.45),
  );

  slotCovers(
    c,
    Array.from({ length: slots }, (_, i) =>
      new THREE.Matrix4().makeTranslation(rearX + 0.0011, slotY(i), zb + 0.0615),
    ),
    upright ? 'fixed-covers' : 'slot-covers',
  );
  if (upright) slotCovers(c, upright.covers, 'slot-covers');
}

/** Openings and covers for the bracket of an upright card, or null where cards lie flat. */
export function verticalSlots({ verticalGpu: seat, rearX }, x = rearX) {
  if (!seat) return null;
  const middle = Array.from({ length: 3 }, (_, i) => seat.z + 0.0124 + i * SLOT_PITCH);
  return {
    holes: middle.map((z) => [z - 0.0076, seat.y - 0.0035, z + 0.0076, seat.y + 0.1035, 0.0008]),
    covers: middle.map((z) =>
      new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x + 0.0011, seat.y + 0.05, z),
    ),
  };
}

export function slotCovers(c, matrices, name) {
  const { b, m } = c;
  const width = 0.1115;
  const holes = [];
  for (let col = 0; col < 13; col += 1) {
    for (const row of SIDES) {
      const u = -width / 2 + 0.011 + col * 0.0072 + (row > 0 ? 0.0036 : 0);
      const points = [];
      for (let k = 0; k < 6; k += 1)
        points.push([
          u + Math.cos(Math.PI / 6 + (k * Math.PI) / 3) * 0.0029,
          row * 0.0031 + Math.sin(Math.PI / 6 + (k * Math.PI) / 3) * 0.0029,
        ]);
      holes.push({ points });
    }
  }
  const cover = new PartBuilder();
  cover.plate('x', 0, 0.0008, [-width / 2, -0.0088, width / 2, 0.0088, 0.0012], holes, m.cover);
  const mesh = cover.build().children[0];
  const covers = b.repeat(mesh.geometry, m.cover, matrices);
  covers.name = name;
  covers.userData.matrices = matrices;
}

export function addScrews(c, axis, positions) {
  const geometry = new THREE.CylinderGeometry(0.0021, 0.0026, 0.0014, 10);
  if (axis === 'x') geometry.rotateZ(Math.PI / 2);
  if (axis === 'z') geometry.rotateX(Math.PI / 2);
  c.b.repeat(
    geometry,
    c.m.screw,
    positions.map((p) => new THREE.Matrix4().makeTranslation(...p)),
    { shadow: false },
  );
}

// A slot with a moulded rubber lip and a split membrane that cables push through.
export function grommet(c, x, y, w, h) {
  const { b, m, trayZ } = c;
  const r = Math.min(w, h) / 2;
  const rim = 0.0022;
  b.plate(
    'z',
    trayZ + 0.0014,
    0.0026,
    [x - w / 2 - rim, y - h / 2 - rim, x + w / 2 + rim, y + h / 2 + rim, r + rim],
    [[x - w / 2 + 0.0012, y - h / 2 + 0.0012, x + w / 2 - 0.0012, y + h / 2 - 0.0012, r]],
    m.rubber,
    { bevel: 0.0004, curve: 8 },
  );
  b.surface('z', trayZ - 0.0002, [x - w / 2, y - h / 2, x + w / 2, y + h / 2, r], [], m.rubber);
  const [sw, sh] = w < h ? [0.0008, h * 0.82] : [w * 0.82, 0.0008];
  b.box(sw, sh, 0.0006, m.dark, x, y, trayZ, { bevel: 0, shadow: false });
  const ribs = 5;
  for (let i = 0; i < ribs; i += 1) {
    const k = (i / (ribs - 1) - 0.5) * 0.7;
    if (w < h)
      b.box(w * 0.78, 0.0007, 0.0005, m.dark, x, y + k * h, trayZ, { bevel: 0, shadow: false });
    else b.box(0.0007, h * 0.78, 0.0005, m.dark, x + k * w, y, trayZ, { bevel: 0, shadow: false });
  }
}

// Motherboard tray: CPU cut-out, standoffs for every supported board, grommets and tie points.
export function motherboardTray(c, { end, holes: extra = [] }) {
  const { b, m, style, x0, y0, trayZ, rearX, topY, floorY, shroudTop, atxPort, epsPort, gpuPort } =
    c;
  const at = (u, v) => [x0 + u, y0 - v];
  const rect = (u0, v0, u1, v1, r) => [x0 + u0, y0 - v1, x0 + u1, y0 - v0, r];
  const boardH = BOARD_HEIGHTS[style.maxBoard || 'ATX'];
  const cpu = rect(0.036, 0.024, 0.152, 0.152, 0.006);
  const port = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2, Math.min(w, h) / 2];
  const ports = atxPort.v
    .filter((v) => y0 - v - 0.03 > shroudTop)
    .map((v) => [atxPort.x, y0 - v, 0.019, 0.054]);
  if (gpuPort.side === 'tray' && !gpuPort.shared) ports.push([gpuPort.x, gpuPort.y, 0.019, 0.05]);
  const [epsA, epsB] = epsPort.u;
  ports.push([x0 + (epsA + epsB) / 2, epsPort.y, epsB - epsA + 0.021, 0.0135]);
  const lower = y0 - boardH - 0.011;
  if (lower - 0.008 > shroudTop)
    for (const u of [0.06, 0.125, 0.19]) ports.push([x0 + u, lower, 0.026, 0.01]);
  b.plate(
    'z',
    trayZ,
    0.0012,
    [rearX, floorY, end, topY + 0.001],
    [cpu, ...ports.map((p) => port(...p)), ...extra],
    m.inner,
    { curve: 20 },
  );
  ports.forEach((p) => grommet(c, ...p));
  // Stamped steps that stiffen the sheet.
  b.plate('z', trayZ + 0.0008, 0.0009, rect(0.0305, 0.0185, 0.1575, 0.1575, 0.01), [cpu], m.inner, {
    bevel: 0.0004,
  });
  // Brass hex standoffs at the screw holes of ATX and mATX boards.
  const points = new Map();
  for (const form of ['ATX', 'mATX']) {
    if (BOARD_HEIGHTS[form] > boardH) continue;
    boardHoles(BOARD_HEIGHTS[form]).forEach(([u, v]) => points.set(`${u}|${v}`, at(u, v)));
  }
  const standoff = new THREE.CylinderGeometry(0.0031, 0.0031, STANDOFF - 0.0002, 6);
  standoff.rotateX(Math.PI / 2);
  b.repeat(
    standoff,
    m.brass,
    [...points.values()].map(([x, y]) =>
      new THREE.Matrix4().makeTranslation(x, y, trayZ + STANDOFF / 2),
    ),
  );
  // Cable tie bridges beside the grommets.
  const ties = [];
  for (let y = y0 - 0.02; y > Math.max(shroudTop, floorY) + 0.02; y -= 0.032) ties.push(y);
  ties.forEach((y) => {
    b.box(0.0075, 0.0026, 0.0012, m.inner, atxPort.x + 0.0165, y, trayZ + 0.0014, {
      bevel: 0.0004,
    });
    b.box(0.0065, 0.0042, 0.0003, m.dark, atxPort.x + 0.0165, y, trayZ + 0.0002, {
      bevel: 0,
      shadow: false,
    });
  });
  b.shade(
    'z',
    trayZ + 0.0004,
    [rearX, Math.max(shroudTop, floorY), end, topY],
    [cpu, ...extra],
    c.assets.corner(0.5),
  );
}

// Chassis sheet under the top cover: openings and long screw slots for fans or a radiator.
export function topRails(c, x0, x1) {
  const { b, m, topY, trayZ, glassZ, radiators, W } = c;
  const seat = radiators.find((item) => item.side === 'top');
  const z = seat.z;
  const holes = [[x0 + 0.014, z - 0.0505, x1 - 0.014, z + 0.0505, 0.006]];
  for (const side of SIDES)
    for (let x = x0 + 0.02; x + 0.026 < x1 - 0.01; x += 0.0335)
      holes.push([x, z + side * 0.0565 - 0.002, x + 0.026, z + side * 0.0565 + 0.002, 0.002]);
  b.plate('y', topY + 0.0014, 0.0012, [x0, trayZ - 0.001, x1, glassZ], holes, m.inner, {
    curve: 5,
  });
  // Folded lip behind the glass.
  b.span([x0, topY - 0.005, W / 2 - 0.0082], [x1, topY + 0.0085, W / 2 - 0.0056], m.inner);
}

// Tempered glass with a printed border. `rect` is in the pane's own two axes.
export function glassPane(c, facing, at, rect, border) {
  const { b, m } = c;
  const [u0, v0, u1, v1] = rect;
  const [left, bottom, right, top] = border;
  b.plate(facing, at, 0.004, [...rect, 0.0025], [], m.pane, {
    bevel: 0.0007,
    curve: 4,
    shadow: false,
  });
  b.surface(
    facing,
    at - 0.0044,
    [u0 + 0.0008, v0 + 0.0008, u1 - 0.0008, v1 - 0.0008],
    [[u0 + left, v0 + bottom, u1 - right, v1 - top, 0.004]],
    m.frit,
    { shadow: false },
  );
}

// Right side panel, with optional perforated fields.
export function rightPanel(c, x0, x1, y0, y1, vents = []) {
  const { b, m, W } = c;
  b.plate('z', -W / 2 + 0.0012, 0.0012, [x0, y0, x1, y1, 0.0015], vents, m.body, { bevel: 0.0004 });
  vents.forEach((vent) => b.surface('z', -W / 2 + 0.0006, vent, [], m.fine));
}

// Top cover of the tower cases: a magnetic mesh filter set flush in a steel cap.
export function towerTop(c, x0, x1, opening) {
  const { b, m, W, top } = c;
  b.plate('y', top, 0.0035, [x0, -W / 2, x1, W / 2, 0.005], [opening], m.body, { bevel: 0.0009 });
  const [a, z0, d, z1, r = 0.004] = opening;
  b.surface('y', top - 0.0009, [a, z0, d, z1, r], [], m.fine);
  b.surface('y', top - 0.0021, [a, z0, d, z1, r], [], m.filter);
  b.plate(
    'y',
    top - 0.0002,
    0.0016,
    [a + 0.0006, z0 + 0.0006, d - 0.0006, z1 - 0.0006, r],
    [[a + 0.0034, z0 + 0.0034, d - 0.0034, z1 - 0.0034, r - 0.002]],
    m.edge,
    { bevel: 0.0003 },
  );
}

// PSU shroud with a cable slot, vents and a window onto the power supply label.
export function psuShroud(c, { material = c.m.inner, label } = {}) {
  const { b, m, W, trayZ, rearX, floorY, shroudTop, psu, gpuPort, style } = c;
  const end = style.shroudEnd;
  const face = W / 2 - 0.0125;
  const z = gpuPort.z;
  const slot = [-0.088, z - 0.0075, 0.104, z + 0.0075, 0.0075];
  const field = [-0.055, trayZ + 0.026, end - 0.014, z - 0.02, 0.004];
  b.plate('y', shroudTop, 0.0012, [rearX, trayZ, end, face], [slot, field], material, { curve: 8 });
  b.surface('y', shroudTop - 0.0003, field, [], m.hex);
  b.plate(
    'y',
    shroudTop + 0.0012,
    0.0022,
    [slot[0] - 0.002, slot[1] - 0.002, slot[2] + 0.002, slot[3] + 0.002, 0.0095],
    [[slot[0] + 0.001, slot[1] + 0.001, slot[2] - 0.001, slot[3] - 0.001, 0.0065]],
    m.rubber,
    { bevel: 0.0004 },
  );
  b.surface('y', shroudTop - 0.0014, slot, [], m.dark);
  const window = [rearX + 0.014, psu.y - 0.03, rearX + 0.152, psu.y + 0.04, 0.006];
  const slats = [];
  for (let i = 0; i < 7; i += 1)
    slats.push([
      end - 0.062 + i * 0.0075,
      floorY + 0.02,
      end - 0.0585 + i * 0.0075,
      shroudTop - 0.02,
      0.0017,
    ]);
  b.plate('z', face, 0.0012, [rearX, floorY, end, shroudTop], [window, ...slats], material, {
    bevel: 0.0004,
  });
  b.plate(
    'z',
    face + 0.0007,
    0.0014,
    [window[0] - 0.0025, window[1] - 0.0025, window[2] + 0.0025, window[3] + 0.0025, 0.008],
    [window],
    m.edge,
    { bevel: 0.0004 },
  );
  // Rolled front corner, front wall.
  b.rod('x', 0.0016, end - rearX, material, (rearX + end) / 2, shroudTop - 0.0014, face - 0.001, {
    sides: 10,
  });
  b.plate('x', end, 0.0012, [trayZ, floorY, face, shroudTop], [], material);
  if (label) {
    const cx = (window[2] + end - 0.064) / 2;
    b.card('z', face + 0.0004, [cx - 0.036, psu.y - 0.0068, cx + 0.036, psu.y + 0.0068], label);
  }
  b.card('y', shroudTop + 0.0004, [rearX, trayZ, end, face], c.assets.corner(0.4));
}

// Floor sheet, PSU rests and a filtered intake underneath.
export function towerFloor(c, x1) {
  const { b, m, W, floorY, bodyY, psu, rearX } = c;
  const intake = [psu.x + 0.018, -0.056, psu.x + 0.145, 0.056, 0.006];
  b.plate('y', floorY, 0.0015, [rearX, -W / 2 + 0.001, x1, W / 2 - 0.0045], [intake], m.body);
  b.surface('y', bodyY + 0.0003, intake, [], m.filter);
  b.plate(
    'y',
    bodyY + 0.0002,
    0.002,
    [intake[0] - 0.006, intake[1] - 0.006, intake[2] + 0.006, intake[3] + 0.006, 0.008],
    [intake],
    m.edge,
    { bevel: 0.0004 },
  );
  for (const dx of [0.012, 0.125])
    for (const side of SIDES)
      b.box(0.018, 0.0036, 0.01, m.rubber, psu.x + dx + 0.008, floorY + 0.002, side * 0.0665, {
        bevel: 0.0008,
      });
}

// Bulkhead behind the front panel that carries the intake fans.
export function frontBulkhead(c) {
  const { b, m, frontX, W, floorY, topY, fans } = c;
  const intake = fans.filter((fan) => fan.id.startsWith('front'));
  const holes = [];
  intake.forEach(({ size, position: [, y, z] }) => {
    holes.push({ circle: [z, y, size * 0.472] });
    for (const a of SIDES)
      for (const d of SIDES) {
        const s = size * 0.4375;
        holes.push([
          z + a * s - 0.002,
          y + d * s - 0.0055,
          z + a * s + 0.002,
          y + d * s + 0.0055,
          0.002,
        ]);
      }
  });
  b.plate(
    'x',
    frontX + 0.0013,
    0.0012,
    [-W / 2 + 0.002, floorY, W / 2 - 0.0055, topY + 0.006],
    holes,
    m.inner,
    {
      curve: 20,
    },
  );
}

export function mountFans(c, options) {
  const sizes = new Map();
  for (const { size, position, normal } of c.fans) {
    const turn = new THREE.Quaternion().setFromUnitVectors(FORWARD, new THREE.Vector3(...normal));
    const matrix = new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(...position);
    if (!sizes.has(size)) sizes.set(size, []);
    sizes.get(size).push(matrix);
  }
  sizes.forEach((matrices, size) => addFans(c.b, size, c.assets, matrices, options));
}

// Front-panel connectors on a surface facing +y, laid out along x.
export function ioPorts(c, items) {
  const { b, m, assets, style } = c;
  const ring = (w, d, wall, r) =>
    b.plate(
      'y',
      0.0006,
      0.0012,
      [-w / 2 - wall, -d / 2 - wall, w / 2 + wall, d / 2 + wall, r + wall],
      [[-w / 2, -d / 2, w / 2, d / 2, r]],
      m.steel,
      { bevel: 0.0002, shadow: false },
    );
  for (const [kind, x] of items) {
    b.within({ x }, () => {
      if (kind === 'usb') {
        ring(0.0132, 0.0056, 0.0005, 0.0004);
        b.surface('y', 0.0002, [-0.0066, -0.0028, 0.0066, 0.0028], [], m.dark);
        b.box(0.0112, 0.0005, 0.0019, assets.std(0x2f6fd0, 0.5, 0), 0, 0.0002, -0.0009, {
          bevel: 0.0001,
          shadow: false,
        });
      } else if (kind === 'usbc') {
        ring(0.0086, 0.0028, 0.0005, 0.0014);
        b.surface('y', 0.0002, [-0.0043, -0.0014, 0.0043, 0.0014, 0.0014], [], m.dark);
        b.box(0.006, 0.0005, 0.0006, m.screw, 0, 0.0002, 0, { bevel: 0.0001, shadow: false });
      } else if (kind === 'audio') {
        b.add(new THREE.TorusGeometry(0.0027, 0.0005, 8, 24), m.steel, {
          rx: Math.PI / 2,
          y: 0.0002,
          shadow: false,
        });
        b.surface('y', 0.0002, { circle: [0, 0, 0.0024] }, [], m.dark, { curve: 16 });
      } else {
        const big = kind === 'power';
        const r = big ? 0.0072 : 0.0032;
        const cap = big && style.model === 'slats' ? m.brass : assets.satin(0x3b3e43);
        b.lathe(
          'y',
          [
            [r + 0.0014, -0.0002],
            [r + 0.0012, 0.0004],
            [r + 0.0004, 0.0004],
            [r + 0.0003, -0.0004],
          ],
          m.dark,
          0,
          0,
          0,
          { sides: 32, shadow: false },
        );
        b.lathe(
          'y',
          [
            [r, -0.0004],
            [r, 0.0011],
            [r - 0.0005, 0.0015],
            [0.0001, 0.0012],
          ],
          cap,
          0,
          0,
          0,
          { sides: 32, shadow: false },
        );
        if (big && style.model !== 'slats')
          b.add(
            new THREE.TorusGeometry(r + 0.0009, 0.0004, 6, 36),
            assets.glow(style.accent, 1.6),
            {
              rx: Math.PI / 2,
              y: 0.0005,
              shadow: false,
            },
          );
      }
    });
  }
}

export function wordmark(c, color) {
  return c.assets.decal('BUILDLAB', color ?? '#c3c8cf');
}

// The viewer owns a single lamp and moves it to where the case wants it.
export function accentLight(c, position, intensity = 0.07) {
  c.b.group.userData.lamp = { color: c.style.accent, intensity, position };
}
