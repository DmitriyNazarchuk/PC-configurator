// Sizes and styling of the catalog parts that go into a case. Pure data and arithmetic (no
// three.js), like case-specs.js, so fits can be checked in tests.
import { SLOT_PITCH } from './case-specs.js';

const mm = (value) => value / 1000;

/* ------------------------------------------------------------------ graphics cards */

// height: from the slot edge to the edge that faces the glass; thickness: backplate to fans.
// board: circuit board length as a share of the card; plugs: power sockets on the visible edge.
export const GPU_STYLES = {
  'gpu-rtx-4060-dual': {
    model: 'dual',
    height: 0.118,
    thickness: 0.047,
    board: 0.76,
    plugs: ['8'],
    shroud: 0x26282c,
    trim: 0x8b9097,
    light: 0xe6ecf4,
  },
  'gpu-rtx-4070-super': {
    model: 'ventus',
    height: 0.12,
    thickness: 0.043,
    board: 0.78,
    plugs: ['16'],
    shroud: 0x2b2d31,
    trim: 0x7f858d,
    light: 0xdfe5ec,
  },
  'gpu-rtx-5070': {
    model: 'windforce',
    height: 0.126,
    thickness: 0.055,
    board: 0.62,
    plugs: ['16'],
    shroud: 0x33363c,
    trim: 0xa3a9b1,
    light: 0x4fc8ff,
  },
  'gpu-rtx-5080': {
    model: 'trio',
    height: 0.132,
    thickness: 0.058,
    board: 0.6,
    plugs: ['16'],
    shroud: 0x202226,
    trim: 0x666b73,
    light: 0x9a5cff,
  },
  'gpu-rx-9070-xt': {
    model: 'pulse',
    height: 0.124,
    thickness: 0.052,
    board: 0.68,
    plugs: ['8', '8'],
    shroud: 0x232529,
    trim: 0x5d6269,
    light: 0xe3262e,
  },
};

/** Style of a card; cards without their own model borrow the closest one. */
export function gpuStyle(gpu) {
  if (GPU_STYLES[gpu.id]) return GPU_STYLES[gpu.id];
  if (/radeon|rx\s/i.test(gpu.name || '')) return GPU_STYLES['gpu-rx-9070-xt'];
  return GPU_STYLES[(Number(gpu.length) || 300) > 290 ? 'gpu-rtx-5070' : 'gpu-rtx-4060-dual'];
}

// Centre of the card's circuit board behind the backplate; this is what sits in the slot.
export const GPU_BOARD_DEPTH = 0.0066;
export const GPU_LIFT = 0.0115; // the card's lower edge rests on top of the slot

/** Card size and position in a case. `slotY` is the height of its expansion slot. */
export function gpuGeometry(gpu, seats, slotY) {
  const style = gpuStyle(gpu);
  const length = Math.min(mm(Number(gpu.length) || 300), seats.maxGpu);
  const { height, thickness } = style;
  // An upright card stands on its slot edge with the fans to the glass, fed by a riser cable.
  const upright = seats.verticalGpu;
  const top = upright ? upright.y + height : slotY + GPU_BOARD_DEPTH;
  const z0 = upright ? upright.z : seats.zb + GPU_LIFT;
  const plug = {
    x: seats.gpuX + length * style.board - 0.02,
    y: upright ? top : top - 0.0115,
    z: upright ? z0 + 0.0115 : z0 + height,
  };
  return {
    style,
    length,
    height,
    thickness,
    upright: Boolean(upright),
    slotY,
    top,
    bottom: upright ? upright.y : top - thickness,
    x0: seats.gpuX,
    z0,
    // Side of the card that is nearest to the glass.
    edgeZ: upright ? z0 + thickness : z0 + height,
    // Power sockets, side by side from the front end of the circuit board.
    plugs: style.plugs.map((kind, i) => ({
      kind,
      cols: kind === '16' ? 6 : 4,
      x: plug.x - i * 0.0215,
      y: plug.y,
      z: plug.z,
    })),
    slots: Math.ceil((thickness - 0.004) / SLOT_PITCH),
  };
}

/* ------------------------------------------------------------------ power supplies */

export const PSU_STYLES = {
  'psu-corsair-rm650e': { model: 'rme', length: 0.14, grille: 'slats', accent: 0xf2c230 },
  'psu-bequiet-purepower-750': { model: 'pure', length: 0.16, grille: 'rings', accent: 0xf07d1a },
  'psu-msi-mag-850gl': { model: 'mag', length: 0.15, grille: 'hex', accent: 0xd8dde3 },
  'psu-corsair-rm1000x': { model: 'rmx', length: 0.16, grille: 'facets', accent: 0xf2c230 },
  'psu-bequiet-darkpower-1200': { model: 'dark', length: 0.175, grille: 'rings', accent: 0xc9cdd3 },
};

export function psuStyle(psu) {
  if (PSU_STYLES[psu.id]) return PSU_STYLES[psu.id];
  return {
    model: 'mag',
    length: (Number(psu.capacity) || 750) >= 1000 ? 0.18 : 0.15,
    grille: 'hex',
    accent: 0xd8dde3,
  };
}

/* ------------------------------------------------------------------ memory */

// height: from the slot contacts to the top edge.
export const RAM_STYLES = {
  'ram-kingston-fury-32-6000': { model: 'fury', height: 0.035, body: 0x1b1c1f, trim: 0xd6dade },
  'ram-gskill-flare-32-6000': { model: 'flare', height: 0.033, body: 0x212327, trim: 0x8d939b },
  'ram-corsair-vengeance-64-6000': {
    model: 'vengeance',
    height: 0.035,
    body: 0x1d1e21,
    trim: 0xb9a35a,
  },
  'ram-teamgroup-tforce-rgb-32': { model: 'delta', height: 0.041, body: 0x1a1b1e, trim: 0xc3c8cf },
  'ram-gskill-trident-96-6000': { model: 'trident', height: 0.041, body: 0x3a3d43, trim: 0xb9bec6 },
};

export function ramStyle(ram) {
  if (RAM_STYLES[ram.id]) return RAM_STYLES[ram.id];
  return RAM_STYLES[
    /rgb/i.test(`${ram.name} ${ram.specs}`)
      ? 'ram-teamgroup-tforce-rgb-32'
      : 'ram-gskill-flare-32-6000'
  ];
}

export const RAM_LIFT = 0.0045; // contacts sit this far above the board
export const DIMM_U = [0.168, 0.1775, 0.187, 0.1965];
export const SOCKET = [0.112, 0.092];

/* ------------------------------------------------------------------ air coolers */

// tower: [thickness along the airflow, width]; fans: sizes of the middle and intake fans.
export const AIR_COOLERS = {
  'cooler-thermalright-pa120': {
    model: 'assassin',
    tower: [0.042, 0.125],
    pipes: 6,
    fans: [0.12, 0.12],
  },
  'cooler-deepcool-ak620': { model: 'matrix', tower: [0.044, 0.127], pipes: 6, fans: [0.12, 0.12] },
  // A 120 mm fan at the front keeps clear of tall memory, as Noctua suggests.
  'cooler-noctua-nhd15': { model: 'chromax', tower: [0.045, 0.14], pipes: 6, fans: [0.14, 0.12] },
};

export const airCoolerStyle = (cooler) =>
  AIR_COOLERS[cooler.id] || AIR_COOLERS['cooler-thermalright-pa120'];

export const COOLER_SEAT = 0.0088; // lid of the processor above the board
export const COOLER_GAP = 0.0285; // room for the middle fan
export const FIN_START = 0.045; // first fin above the processor

/** Where an air cooler's towers and fans end up, in metres from the socket centre. */
export function airCoolerGeometry(cooler, maxCooler) {
  const style = airCoolerStyle(cooler);
  const height = Math.min(mm(Number(cooler.height) || 155), maxCooler);
  const [thickness] = style.tower;
  const middle = COOLER_GAP / 2 + thickness / 2;
  const [centreFan, intakeFan] = style.fans;
  const outer = COOLER_GAP / 2 + thickness + 0.0131;
  // Flush with the top cap, which leaves the most room above the memory.
  const fanZ = (size) => height + 0.002 - size / 2;
  return {
    style,
    height,
    towers: [-middle, middle],
    fans: [
      { size: centreFan, x: 0, z: fanZ(centreFan) },
      { size: intakeFan, x: outer, z: fanZ(intakeFan) },
    ],
  };
}

export const isLiquidCooler = (cooler) =>
  Boolean(cooler.radiator) || /liquid|aio|radiator/i.test(`${cooler.specs} ${cooler.name}`);

/* ------------------------------------------------------------------ motherboards */

export const BOARD_STYLES = {
  'board-msi-b650-tomahawk': {
    model: 'tomahawk',
    pcb: 0x15171a,
    sink: 0x33363b,
    accent: 0xb4bac2,
    print: '#8d949d',
    title: 'TOMAHAWK',
    line: 'MAG',
    chipset: 'B650',
  },
  'board-msi-z790-tomahawk': {
    model: 'tomahawk',
    pcb: 0x141518,
    sink: 0x6e747c,
    accent: 0xdde2e8,
    print: '#a4abb4',
    title: 'TOMAHAWK MAX',
    line: 'MAG',
    chipset: 'Z790',
  },
  'board-asus-tuf-b650m-plus': {
    model: 'tuf',
    pcb: 0x131416,
    sink: 0x2c2e32,
    accent: 0xe0b01c,
    print: '#8a8d92',
    title: 'TUF GAMING',
    line: 'B650M-PLUS',
    chipset: 'B650',
  },
  'board-asus-tuf-z790-plus': {
    model: 'tuf',
    pcb: 0x131416,
    sink: 0x34373c,
    accent: 0xe0b01c,
    print: '#94989e',
    title: 'TUF GAMING',
    line: 'Z790-PLUS',
    chipset: 'Z790',
  },
  'board-asus-tuf-z890-plus': {
    model: 'tuf',
    pcb: 0x111214,
    sink: 0x565b62,
    accent: 0xe9c04a,
    print: '#a3a7ad',
    title: 'TUF GAMING',
    line: 'Z890-PLUS',
    chipset: 'Z890',
  },
};

export function boardStyle(board) {
  if (BOARD_STYLES[board.id]) return BOARD_STYLES[board.id];
  const base =
    BOARD_STYLES[
      /asus/i.test(board.brand || '') ? 'board-asus-tuf-z790-plus' : 'board-msi-b650-tomahawk'
    ];
  return {
    ...base,
    title: (board.brand || 'BOARD').toUpperCase(),
    line: '',
    chipset: board.socket || '',
  };
}
