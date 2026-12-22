// Case dimensions and mounting seats. Pure data and arithmetic (no three.js), so the fit of every
// catalog part can be checked in tests.
//
// Scene axes: +x = case front, -x = rear (I/O), +y = up, +z = glass side, -z = right side panel.
// Units are metres; the case is centred on the origin and its height includes the feet.

export const SLOT_PITCH = 0.02032; // ATX expansion slot spacing
export const SLOT_COUNT = 7;
export const FIRST_SLOT_V = 0.1697; // board top edge -> centre line of expansion slot 1
export const STANDOFF = 0.0065;
export const PCB = 0.0016;
export const BOARD_WIDTH = 0.244;
export const BOARD_HEIGHTS = { ATX: 0.305, mATX: 0.244 };
export const PSU_SIZE = { width: 0.15, height: 0.086 };
export const RADIATOR = {
  width: 0.12,
  thickness: 0.027,
  tank: 0.022,
  lengths: { 240: 0.277, 360: 0.397 },
};
export const FAN_DEPTH = 0.025;
export const MAX_GPU_THICKNESS = 0.058;
// Height of the CPU lid above the board, plus the cooler's top cap.
export const COOLER_BASE = 0.0123;

export const CASE_STYLES = {
  // Dual-chamber showcase after the Lian Li O11 Dynamic EVO.
  'case-lian-li-o11-style': {
    model: 'evo',
    depth: 0.465,
    height: 0.459,
    width: 0.285,
    foot: 0.03,
    topInset: 0.062,
    rearSpace: 0.0915,
    dual: true,
    body: 0xb4b9bf,
    interior: 0x9aa0a7,
    accent: 0x6fd6ff,
    rgb: true,
    frontWall: 0.006,
    radiators: { top: [240, 360] },
  },
  // Compact dual-chamber case with an angled intake corner after the NZXT H6 Flow.
  'case-panoramic-gaming': {
    model: 'angled',
    depth: 0.415,
    height: 0.435,
    width: 0.287,
    foot: 0.028,
    topInset: 0.052,
    rearSpace: 0.0955,
    chamfer: 0.1,
    dual: true,
    body: 0x25272b,
    interior: 0x35383e,
    accent: 0xb05cff,
    rgb: true,
    frontWall: 0.006,
    radiators: { top: [240, 360] },
  },
  // Wood-slat tower after the Fractal Design North XL.
  'case-showcase-tower': {
    model: 'slats',
    depth: 0.48,
    height: 0.49,
    width: 0.235,
    foot: 0.022,
    topInset: 0.055,
    rearSpace: 0.0285,
    shroud: 0.098,
    shroudEnd: 0.17,
    body: 0x26272a,
    interior: 0x36383c,
    accent: 0xffb066,
    rgb: true,
    frontWall: 0.03,
    radiators: { top: [240, 360] },
  },
  // Airflow tower with a triangular steel grille after the Corsair 4000D Airflow.
  'case-cabinet-mid-tower': {
    model: 'airflow',
    depth: 0.453,
    height: 0.466,
    width: 0.23,
    foot: 0.018,
    topInset: 0.045,
    rearSpace: 0.026,
    shroud: 0.095,
    shroudEnd: 0.146,
    body: 0x43474d,
    interior: 0x3a3d43,
    accent: 0xeef2ff,
    rgb: true,
    frontWall: 0.022,
    radiators: { top: [240], front: [360] },
  },
  // Compact mATX tower with a honeycomb front and a coloured core after the Fractal Pop Mini Air.
  'case-basic-mesh': {
    model: 'honeycomb',
    depth: 0.445,
    height: 0.432,
    width: 0.215,
    foot: 0.018,
    topInset: 0.05,
    rearSpace: 0.024,
    shroud: 0.095,
    shroudEnd: 0.165,
    maxBoard: 'mATX',
    body: 0x2f3236,
    interior: 0x42464c,
    accent: 0x9be06a,
    rgb: false,
    frontWall: 0.018,
    radiators: { top: [240, 360] },
  },
  // White panoramic showcase after the HYTE Y70: a third pane cuts the front corner and the
  // graphics card stands upright on a raised floor, fans to the glass.
  'case-crystal-vertical': {
    model: 'crystal',
    depth: 0.47,
    height: 0.475,
    width: 0.32,
    foot: 0.05,
    topInset: 0.062,
    rearSpace: 0.0985,
    chamfer: 0.078,
    dual: true,
    verticalGpu: true,
    light: true,
    body: 0xdde1e6,
    interior: 0xc3c9d0,
    accent: 0x4fb4ff,
    rgb: true,
    frontWall: 0.006,
    radiators: { top: [240, 360] },
  },
  // Open display frame after the Thermaltake Core P6: a wall that carries every part, two feet
  // and one sheet of glass on posts.
  'case-open-frame': {
    model: 'stand',
    depth: 0.58,
    height: 0.6,
    width: 0.25,
    foot: 0.045,
    topInset: 0.042,
    rearSpace: 0.04,
    open: true,
    verticalGpu: true,
    body: 0x24262b,
    interior: 0x363a42,
    accent: 0x6f8dff,
    rgb: true,
    frontWall: 0,
    radiators: { panel: [240, 360] },
  },
};

const DEFAULT_CASE = 'case-cabinet-mid-tower';

export function caseStyle(product) {
  return CASE_STYLES[product?.id] || CASE_STYLES[DEFAULT_CASE];
}

/** Screw holes of a board, as [u, v] from its top rear corner (u toward the front, v down). */
export function boardHoles(boardHeight) {
  const rows = boardHeight < 0.25 ? [0.0103, 0.165, 0.232] : [0.0103, 0.165, 0.293];
  return [0.0065, 0.163, 0.2365].flatMap((u) => rows.map((v) => [u, v]));
}

export const slotV = (index) => FIRST_SLOT_V + index * SLOT_PITCH;

/** The expansion slot that holds the graphics card: the first on mATX, the second on ATX. */
export const gpuSlotIndex = (boardForm) => (boardForm === 'mATX' ? 0 : 1);

/**
 * Every mounting point of a case. Case models are built from these seats and parts are placed
 * into them, so both always agree.
 */
export function caseSeats(style) {
  if (style.open) return openFrameSeats(style);
  const { depth: D, height: H, width: W } = style;
  const x0 = -D / 2 + 0.014; // rear edge of the board
  const y0 = H / 2 - style.topInset; // top edge of the board
  const trayZ = -W / 2 + style.rearSpace; // front face of the motherboard tray
  const zb = trayZ + STANDOFF + PCB; // front face of the board
  const rearX = -D / 2 + 0.007; // inner face of the rear panel
  const glassZ = W / 2 - 0.005; // inner face of the side glass
  const topY = H / 2 - 0.012; // underside of the top mounting rails
  const floorY = -H / 2 + style.foot + 0.0015; // inner floor
  const shroudTop = style.dual ? floorY : floorY + style.shroud;
  const frontX = D / 2 - style.frontWall; // mounting plane behind the front panel
  const chamberZ = (trayZ + glassZ) / 2;

  const fans = [
    {
      id: 'rear',
      size: 0.12,
      position: [rearX + 0.0135, y0 - 0.055, Math.min(zb + 0.11, glassZ - 0.063)],
      normal: [1, 0, 0],
    },
  ];
  const recessed = style.model === 'crystal';
  if (style.model === 'evo' || recessed) {
    const middle = (topY + floorY) / 2;
    for (let i = 0; i < 3; i += 1) {
      fans.push({
        id: `side-${i}`,
        size: 0.12,
        // Recessed into the rear chamber, so long graphics cards pass in front of them.
        position: [frontX - 0.069, middle + (1 - i) * 0.122, trayZ - 0.0146],
        normal: [0, 0, 1],
      });
      fans.push({
        id: `bottom-${i}`,
        size: 0.12,
        // Below the raised floor where there is one, otherwise standing on it.
        position: [-0.005 + (i - 1) * 0.122, floorY + (recessed ? -0.0148 : 0.0138), chamberZ],
        normal: [0, 1, 0],
      });
    }
  } else if (style.model === 'angled') {
    const inset = (style.chamfer / 2) * Math.SQRT2; // corner -> chamfer face, along its normal
    const reach = (inset + 0.0165) / Math.SQRT2;
    for (let i = 0; i < 3; i += 1) {
      fans.push({
        id: `corner-${i}`,
        size: 0.12,
        position: [D / 2 - reach, (topY + floorY) / 2 + (1 - i) * 0.122, -W / 2 + reach],
        normal: [-Math.SQRT1_2, 0, Math.SQRT1_2],
      });
    }
  } else {
    const large = style.model === 'honeycomb';
    const size = large ? 0.14 : 0.12;
    const count = large ? 2 : 3;
    const top = large ? topY - 0.034 : (topY + floorY) / 2 + (count * 0.1215) / 2;
    for (let i = 0; i < count; i += 1) {
      fans.push({
        id: `front-${i}`,
        size,
        position: [frontX - 0.0128, top - (i + 0.5) * (size + 0.0015), chamberZ],
        normal: [-1, 0, 0],
      });
    }
  }

  const radiators = [];
  // How far x + z may reach before a part meets the pane across the front corner.
  const corner = recessed ? D / 2 + W / 2 - style.chamfer - 0.0085 : Infinity;
  if (style.radiators.top) {
    const start = -D / 2 + 0.0115;
    const longest = RADIATOR.lengths[Math.max(...style.radiators.top)];
    radiators.push({
      side: 'top',
      sizes: style.radiators.top,
      start,
      y: topY - RADIATOR.thickness / 2,
      z: Math.min(glassZ - 0.004, corner - start - longest) - RADIATOR.width / 2,
    });
  }
  if (style.radiators.front) {
    radiators.push({
      side: 'front',
      sizes: style.radiators.front,
      x: frontX - FAN_DEPTH - 0.0006 - RADIATOR.thickness / 2,
      y: (topY + floorY) / 2,
      z: chamberZ,
    });
  }

  const gpuX = x0 + 0.004; // rear end of the card's shroud
  // Furthest point a card can reach before it meets glass, a front fan or a front radiator.
  let gpuFrontX = style.dual ? frontX - 0.002 : frontX - FAN_DEPTH - 0.001;
  let upright = null;
  if (style.verticalGpu) {
    upright = { y: floorY + 0.024, z: glassZ - 0.032 - MAX_GPU_THICKNESS };
    gpuFrontX = Math.min(gpuFrontX, corner - upright.z - MAX_GPU_THICKNESS);
  }

  return {
    D,
    H,
    W,
    x0,
    y0,
    trayZ,
    zb,
    rearX,
    glassZ,
    topY,
    floorY,
    shroudTop,
    frontX,
    chamberZ,
    fans,
    radiators,
    psu: style.dual
      ? // On its side behind the tray, fan toward the vented right panel.
        { x: rearX + 0.001, y: floorY + 0.081, z: -W / 2 + 0.0448, upright: true }
      : { x: rearX + 0.001, y: floorY + 0.004 + PSU_SIZE.height / 2, z: 0, upright: false },
    psuMaxLength: 0.2,
    gpuX,
    maxGpu: gpuFrontX - gpuX,
    verticalGpu: upright,
    maxCooler: glassZ - 0.001 - zb - COOLER_BASE,
    // Cable pass-throughs.
    atxPort: { x: x0 + BOARD_WIDTH + 0.031, v: [0.05, 0.115, 0.18] },
    epsPort: { u: [0.038, 0.0575], y: y0 + 0.019 },
    gpuPort: style.verticalGpu
      ? // Straight from the upper edge of the card into the lowest grommet beside the board.
        { side: 'tray', shared: true, x: x0 + BOARD_WIDTH + 0.031, y: y0 - 0.18 }
      : style.dual
        ? { side: 'tray', x: x0 + BOARD_WIDTH + 0.031, y: y0 - 0.255 }
        : { side: 'shroud', x: 0.05, z: Math.min(zb + 0.145, glassZ - 0.03) },
  };
}

// An open frame has one mounting wall: board and card on the left, the power supply below them
// with its fan to the viewer, and an upright radiator on the right.
function openFrameSeats(style) {
  const { depth: D, height: H, width: W } = style;
  const x0 = -D / 2 + 0.03;
  const y0 = H / 2 - style.topInset;
  const trayZ = -W / 2 + style.rearSpace;
  const zb = trayZ + STANDOFF + PCB;
  const rearX = -D / 2;
  const glassZ = W / 2 - 0.005;
  const topY = H / 2 - 0.001;
  const floorY = -H / 2 + style.foot;
  const gpuX = x0 + 0.004;
  const radiatorX = D / 2 - 0.022 - RADIATOR.width / 2;
  const atxX = x0 + BOARD_WIDTH + 0.031;
  return {
    D,
    H,
    W,
    x0,
    y0,
    trayZ,
    zb,
    rearX,
    glassZ,
    topY,
    floorY,
    shroudTop: floorY,
    frontX: D / 2,
    chamberZ: (trayZ + glassZ) / 2,
    fans: [],
    radiators: [
      {
        side: 'panel',
        sizes: style.radiators.panel,
        x: radiatorX,
        y: (topY + floorY) / 2,
        z: trayZ + 0.0025 + RADIATOR.thickness / 2,
      },
    ],
    psu: {
      x: rearX + 0.04,
      y: floorY + 0.018 + PSU_SIZE.width / 2,
      z: trayZ + 0.003 + PSU_SIZE.height / 2,
      upright: true,
      facing: 'glass',
    },
    psuMaxLength: 0.2,
    psuPort: { x: rearX + 0.264, y: floorY + 0.018 + PSU_SIZE.width / 2 },
    gpuX,
    maxGpu: radiatorX - RADIATOR.width / 2 - 0.008 - gpuX,
    verticalGpu: { y: y0 - 0.311, z: zb + 0.05 },
    maxCooler: glassZ - 0.001 - zb - COOLER_BASE,
    atxPort: { x: atxX, v: [0.05, 0.115, 0.18] },
    epsPort: { u: [0.038, 0.0575], y: y0 + 0.019 },
    gpuPort: { side: 'tray', shared: true, x: atxX, y: y0 - 0.18 },
  };
}

/** The radiator seat for a 240 or 360 mm cooler; the first that takes it wins. */
export function radiatorSeat(seats, size) {
  return seats.radiators.find((seat) => seat.sizes.includes(size)) || seats.radiators[0];
}
