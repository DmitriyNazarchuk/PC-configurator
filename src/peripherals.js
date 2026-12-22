// Peripheral showcase. Prices are demo values in GBP, like the component catalog.
export const PERIPHERAL_TYPES = ['keyboard', 'mouse', 'monitor'];

function item(id, type, name, price, accent, view, specs) {
  return {
    id,
    type,
    name,
    price,
    accent,
    specs,
    poster: `/peripherals/posters/${id}.webp`,
    view,
  };
}

const keyboard = { yaw: 0.4, pitch: 0.8 };
const mouse = { yaw: 0.75, pitch: 0.5 };
const monitor = { yaw: 0.42, pitch: 0.12 };

export const PERIPHERALS = [
  item('keyboard-gaming', 'keyboard', 'RGB Tenkeyless', 109, '#8f7cff', keyboard, {
    en: 'Magnetic switches · tenkeyless · RGB',
    sl: 'Magnetna stikala · brez numeričnega dela · RGB',
  }),
  item(
    'keyboard-aesthetic',
    'keyboard',
    'Pastel Mechanical',
    85,
    '#8fe3d0',
    { ...keyboard, exposure: 0.72 },
    {
      en: 'Mechanical · wireless · mint and cream keycaps',
      sl: 'Mehanska · brezžična · tipke v meta in kremni barvi',
    },
  ),
  item(
    'keyboard-mechanical',
    'keyboard',
    'Sakura Pink',
    79,
    '#f2a3b3',
    { ...keyboard, exposure: 0.74 },
    {
      en: 'Mechanical · wired · pink themed keycaps',
      sl: 'Mehanska · žična · rožnate tematske tipke',
    },
  ),
  item(
    'mouse-superstrike',
    'mouse',
    'Logitech G PRO X3 SUPERSTRIKE',
    179,
    '#ff5c9d',
    { yaw: 2.55, pitch: 0.72, exposure: 0.92 },
    {
      en: 'Flagship · 48,000 DPI · LIGHTSPEED wireless',
      sl: 'Paradna miška · 48.000 DPI · brezžična LIGHTSPEED',
    },
  ),
  item(
    'mouse-deathadder',
    'mouse',
    'Razer DeathAdder V4 Pro',
    159,
    '#6fe05a',
    { yaw: 0.72, pitch: 0.6, exposure: 1.15 },
    {
      en: 'Ergonomic gaming mouse · 56 g · 8,000 Hz',
      sl: 'Ergonomska igralna miška · 56 g · 8.000 Hz',
    },
  ),
  item(
    'mouse-rival-3',
    'mouse',
    'SteelSeries Rival 3 Gen 2',
    35,
    '#ffa35c',
    { yaw: 2.5, pitch: 0.62, exposure: 0.8 },
    {
      en: 'Affordable wired mouse · 3-zone RGB',
      sl: 'Ugodna žična miška · RGB v 3 conah',
    },
  ),
  item('monitor-flat', 'monitor', 'Flat Display', 149, '#5aa9ff', monitor, {
    en: '24″ IPS · 1920×1080 · 75 Hz',
    sl: '24″ IPS · 1920×1080 · 75 Hz',
  }),
  item('monitor-ultrawide', 'monitor', 'Ultrawide Display', 329, '#54d9f4', monitor, {
    en: '34″ IPS · 3440×1440 · 144 Hz',
    sl: '34″ IPS · 3440×1440 · 144 Hz',
  }),
  item('monitor-curved', 'monitor', 'Curved Display', 279, '#d0ef78', monitor, {
    en: '34″ curved VA · 3440×1440 · 165 Hz',
    sl: '34″ ukrivljen VA · 3440×1440 · 165 Hz',
  }),
];

// Demo specifications for the detail pages. Each row is [label key, English, Slovenian].
const WIRED = ['specConnection', 'Wired, USB', 'Žična, USB'];
const MECHANICAL = ['specSwitches', 'Mechanical', 'Mehanska'];
const same = (key, value) => [key, value, value];

const DETAILS = {
  'keyboard-gaming': [
    ['specSwitches', 'Magnetic (Hall effect)', 'Magnetna (Hallov učinek)'],
    ['specActuation', 'Adjustable, 0.1–4.0 mm', 'Nastavljiva, 0,1–4,0 mm'],
    ['specLayout', 'Tenkeyless with macro column', 'Brez numeričnega dela, z makro stolpcem'],
    WIRED,
    ['specBacklight', 'Per-key RGB', 'RGB na vsaki tipki'],
  ],
  'keyboard-aesthetic': [
    MECHANICAL,
    ['specLayout', 'Compact', 'Kompaktna'],
    ['specConnection', 'Wireless 2.4 GHz, Bluetooth, USB-C', 'Brezžična 2,4 GHz, Bluetooth, USB-C'],
    ['specKeycaps', 'PBT, mint and cream', 'PBT, meta in kremna'],
    ['specBacklight', 'White', 'Bela'],
  ],
  'keyboard-mechanical': [
    MECHANICAL,
    ['specLayout', 'Compact', 'Kompaktna'],
    WIRED,
    ['specKeycaps', 'Themed, pink', 'Tematske, rožnate'],
  ],
  'mouse-superstrike': [
    ['specConnection', 'Wireless LIGHTSPEED, USB-C', 'Brezžična LIGHTSPEED, USB-C'],
    ['specSwitches', 'Inductive with haptic click', 'Induktivna s haptičnim klikom'],
    same('specSensor', 'HERO 2'),
    ['specDpi', '48,000', '48.000'],
    ['specPolling', '8,000 Hz', '8.000 Hz'],
    ['specBattery', 'Up to 135 h', 'Do 135 h'],
    same('specWeight', '59 g'),
  ],
  'mouse-deathadder': [
    ['specConnection', 'Wireless 2.4 GHz, USB-C', 'Brezžična 2,4 GHz, USB-C'],
    same('specSensor', 'Focus Pro 45K'),
    ['specDpi', '45,000', '45.000'],
    ['specPolling', '8,000 Hz', '8.000 Hz'],
    ['specBattery', 'Up to 150 h at 1,000 Hz', 'Do 150 h pri 1.000 Hz'],
    same('specWeight', '56 g'),
  ],
  'mouse-rival-3': [
    WIRED,
    same('specSensor', 'TrueMove Core'),
    ['specDpi', '8,500', '8.500'],
    ['specPolling', '1,000 Hz', '1.000 Hz'],
    same('specButtons', '6'),
    ['specBacklight', '3-zone RGB', 'RGB v 3 conah'],
    same('specWeight', '77 g'),
  ],
  'monitor-flat': [
    same('specSize', '24″'),
    same('specPanel', 'IPS'),
    same('specResolution', '1920×1080'),
    same('specRefresh', '75 Hz'),
    same('specRatio', '16:9'),
    same('specResponse', '5 ms'),
  ],
  'monitor-ultrawide': [
    same('specSize', '34″'),
    same('specPanel', 'IPS'),
    same('specResolution', '3440×1440'),
    same('specRefresh', '144 Hz'),
    same('specRatio', '21:9'),
    same('specResponse', '1 ms'),
  ],
  'monitor-curved': [
    same('specSize', '34″'),
    same('specPanel', 'VA'),
    same('specResolution', '3440×1440'),
    same('specRefresh', '165 Hz'),
    same('specRatio', '21:9'),
    same('specCurve', '1500R'),
    same('specResponse', '1 ms'),
  ],
};

export function getPeripheral(id) {
  const found = PERIPHERALS.find((entry) => entry.id === id);
  return found ? { ...found, details: DETAILS[found.id] || [] } : null;
}
