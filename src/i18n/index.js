import en from './en.js';
import sl from './sl.js';

const messages = { en, sl };

const exactSlovenianMessages = {
  'This shared link is invalid. Your own build is shown instead.':
    'Povezava za deljenje ni veljavna. Prikazana je tvoja sestava.',
  'Choose a case first to unlock component selection.':
    'Najprej izberi ohišje, da odkleneš izbiro komponent.',
  'Choose a case before sharing a build.': 'Pred deljenjem sestave izberi ohišje.',
  'Share link copied.': 'Povezava do sestave je kopirana.',
  'Could not create a share link.': 'Povezave do sestave ni bilo mogoče ustvariti.',
  'Choose a case first to start your build.': 'Najprej izberi ohišje za začetek sestave.',
  'Could not load the catalog.': 'Kataloga ni bilo mogoče naložiti.',
  'Could not load component options.': 'Možnosti komponent ni bilo mogoče naložiti.',
  'Compatibility check failed.': 'Preverjanje združljivosti ni uspelo.',
  'Choose up to eight known components.': 'Izberi največ osem znanih komponent.',
  'The build contains an unknown component.': 'Sestava vsebuje neznano komponento.',
  'Choose a case before saving a build.': 'Pred shranjevanjem sestave izberi ohišje.',
  'The shared build does not include a case.': 'Deljena sestava ne vsebuje ohišja.',
  'Invalid build ID.': 'ID sestave ni veljaven.',
  'Invalid build token.': 'Žeton deljene sestave ni veljaven.',
  'Build not found.': 'Sestave ni bilo mogoče najti.',
  'Request body is too large.': 'Zahteva je prevelika.',
  'Request body must be a JSON object.': 'Vsebina zahteve mora biti objekt JSON.',
  'Request body must be valid JSON.': 'Vsebina zahteve ni veljaven JSON.',
  'Could not save this build.': 'Sestave ni bilo mogoče shraniti.',
  'Unexpected server error.': 'Prišlo je do nepričakovane napake strežnika.',
};

const slovenianCategories = {
  case: 'ohišje',
  cpu: 'procesor',
  motherboard: 'matična plošča',
  gpu: 'grafična kartica',
  ram: 'pomnilnik',
  storage: 'shramba',
  psu: 'napajalnik',
  cooler: 'hladilnik procesorja',
};

export function createTranslator(language = 'en') {
  const locale = language === 'sl' ? 'sl' : 'en';
  return (key, values = {}) => {
    const template = messages[locale][key] ?? messages.en[key] ?? key;
    return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
  };
}

const slovenianWarnings = {
  NO_CASE: () => 'Za začetek sestave najprej izberi ohišje.',
  SOCKET_MISMATCH: (p) => `Procesor uporablja ${p.cpu}; matična plošča uporablja ${p.board}.`,
  FORM_FACTOR: (p) => `Matična plošča ${p.formFactor} ne ustreza temu ohišju.`,
  GPU_TOO_LONG: (p) => `Grafična kartica meri ${p.length} mm; ohišje omogoča največ ${p.max} mm.`,
  COOLER_TOO_TALL: (p) =>
    `Hladilnik procesorja meri ${p.height} mm; ohišje omogoča največ ${p.max} mm.`,
  MEMORY_TYPE: (p) => `Matična plošča ne podpira pomnilnika ${p.type}.`,
  COOLER_SOCKET: (p) => `Hladilnik procesorja ne podpira podnožja ${p.socket}.`,
  PSU_TOO_WEAK: (p) => `Ocenjena poraba (${p.draw} W) presega zmogljivost izbranega napajalnika.`,
};

export function translateMessage(message, language = 'en') {
  if (message?.code) {
    const translate = language === 'sl' && slovenianWarnings[message.code];
    return translate ? translate(message.params) : message.message;
  }
  if (language !== 'sl' || typeof message !== 'string') return message;
  if (exactSlovenianMessages[message]) return exactSlovenianMessages[message];

  const requestFailure = message.match(/^Request failed \((\d{3})\)$/);
  if (requestFailure) return `Zahteva ni uspela (HTTP ${requestFailure[1]}).`;

  const match = message.match(/^Only one (.+) can be selected\.$/);
  if (match)
    return `Izbereš lahko samo eno komponento kategorije ${slovenianCategories[match[1]] || match[1]}.`;

  return message;
}
