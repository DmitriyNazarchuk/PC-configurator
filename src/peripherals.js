// Peripheral showcase. Prices are demo values in GBP, like the component catalog.
export const PERIPHERAL_TYPES = ['keyboard', 'mouse', 'monitor'];

const BY = 'CC BY 4.0';
const BY_URL = 'https://creativecommons.org/licenses/by/4.0/';
const SKETCHFAB = 'https://sketchfab.com/3d-models/';

function item(id, type, name, price, accent, view, [title, author, slug], specs) {
  return {
    id,
    type,
    name,
    price,
    accent,
    specs,
    model: `/peripherals/${id}.glb`,
    poster: `/peripherals/posters/${id}.webp`,
    view: { fullBounds: true, fill: 1.15, ...view },
    credit: { title, author, url: SKETCHFAB + slug, license: BY, licenseUrl: BY_URL },
  };
}

const keyboard = { yaw: 0.4, pitch: 0.8 };
const monitor = { yaw: 0.4, pitch: 0.12 };

export const PERIPHERALS = [
  item(
    'keyboard-gaming',
    'keyboard',
    'RGB Tenkeyless',
    109,
    '#8f7cff',
    keyboard,
    ['Gaming keyboard', 'ZxTulz', 'gaming-keyboard-c1e5e07153d84978a1ad7256d720220a'],
    {
      en: 'Magnetic switches · tenkeyless · RGB',
      sl: 'Magnetna stikala · brez numeričnega dela · RGB',
    },
  ),
  item(
    'keyboard-aesthetic',
    'keyboard',
    'Pastel Mechanical',
    85,
    '#8fe3d0',
    keyboard,
    [
      'Mechanical Keyboard - Aesthetic',
      'M.Reslan',
      'mechanical-keyboard-aesthetic-44bb12d306864e2cb4256a61d4168942',
    ],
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
    { ...keyboard, tilt: Math.PI },
    [
      'Mechanical keyboard',
      'virtualtimecapsule',
      'mechanical-keyboard-0161b6232216457aa8f4f3393960ec85',
    ],
    {
      en: 'Mechanical · wired · pink themed keycaps',
      sl: 'Mehanska · žična · rožnate tematske tipke',
    },
  ),
  item(
    'mouse-bloody',
    'mouse',
    'A4Tech Bloody V7',
    29,
    '#ff6a5e',
    { yaw: 3.6, pitch: 0.6 },
    [
      'Computer mouse A4Tech bloody V7',
      'Prokyovec',
      'computer-mouse-a4tech-bloody-v7-69e3f3ec5cc44b14afaa85c53db09c1f',
    ],
    { en: 'Wired gaming mouse · side buttons', sl: 'Žična igralna miška · stranski gumbi' },
  ),
  item(
    'mouse-lowpoly',
    'mouse',
    'Stealth Black',
    39,
    '#54d9f4',
    { yaw: 2.3, pitch: 0.55 },
    [
      'Computer Mouse (low-poly)',
      'LagzDesign',
      'computer-mouse-low-poly-95eb7d0363bb4db79bd50168280ea1c7',
    ],
    {
      en: '2.4 GHz wireless · textured grip',
      sl: 'Brezžična 2,4 GHz · hrapav oprijem',
    },
  ),
  item(
    'mouse-type-r',
    'mouse',
    'Type-R',
    35,
    '#8ee35a',
    { yaw: 5.3, pitch: 0.55 },
    ['PC Mouse type-R', 'rubykamen', 'pc-mouse-type-r-b782768a5ec1453fb2587bd9d82aaf7e'],
    {
      en: 'Wireless and Bluetooth · ergonomic shape',
      sl: 'Radijska povezava in Bluetooth · ergonomska',
    },
  ),
  item(
    'monitor-flat',
    'monitor',
    'Flat Display',
    149,
    '#5aa9ff',
    monitor,
    ['Monitor', 'portgl16', 'monitor-9f6f9018f14a4dbea1ad1aea0ce89e7c'],
    { en: '24″ IPS · 1920×1080 · 75 Hz', sl: '24″ IPS · 1920×1080 · 75 Hz' },
  ),
  item(
    'monitor-ultrawide',
    'monitor',
    'Ultrawide Display',
    329,
    '#54d9f4',
    { ...monitor, yaw: 0.35 },
    ['Ultrawide Monitor', 'dylanheyes', 'ultrawide-monitor-f84d24b6df3648d884fd9be9c8007dd4'],
    { en: '34″ IPS · 3440×1440 · 144 Hz', sl: '34″ IPS · 3440×1440 · 144 Hz' },
  ),
  item(
    'monitor-curved',
    'monitor',
    'Curved Display',
    279,
    '#d0ef78',
    { yaw: 1.95, pitch: 0.12 },
    ['Curved Monitor', 'Arnau Rocher Alcayde', 'curved-monitor-5aeacd0cc5f649a4b92ce90bca6917e7'],
    { en: '34″ curved VA · 3440×1440 · 165 Hz', sl: '34″ ukrivljen VA · 3440×1440 · 165 Hz' },
  ),
];

// Demo specifications for the detail pages. Each row is [label key, English, Slovenian].
const WIRED = ['specConnection', 'Wired, USB', 'Žična, USB'];
const RADIO = ['specConnection', 'Wireless, 2.4 GHz receiver', 'Brezžična, sprejemnik 2,4 GHz'];
const MECHANICAL = ['specSwitches', 'Mechanical', 'Mehanska'];
const OPTICAL = ['specSensor', 'Optical', 'Optični'];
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
  'mouse-bloody': [WIRED, OPTICAL, ['specButtons', 'Side buttons', 'Stranski gumbi']],
  'mouse-lowpoly': [RADIO, OPTICAL, same('specDpi', '26,000'), same('specWeight', '63 g')],
  'mouse-type-r': [
    ['specConnection', 'Wireless 2.4 GHz and Bluetooth', 'Brezžična 2,4 GHz in Bluetooth'],
    OPTICAL,
    same('specDpi', '12,000'),
    same('specWeight', '89 g'),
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
