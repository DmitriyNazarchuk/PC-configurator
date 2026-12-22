// What the /guides list needs. The article texts are in en.js and sl.js and load on demand.
// `type` links a guide to the matching part of the catalog; 'start' is for the basics.
export const GUIDES = [
  {
    slug: 'first-build',
    image: '/pc-builds/posters/midnight-1440p.webp',
    type: 'start',
    updated: '2026-12-22',
    related: ['graphics-card', 'processor', 'memory-prices'],
    title: {
      en: 'Your first PC: where to start and how to split the budget',
      sl: 'Prvi računalnik: kje začeti in kako razdeliti proračun',
    },
    summary: {
      en: 'The order to choose parts in, how much of the money each one deserves, and what can wait.',
      sl: 'Vrstni red izbire delov, kolikšen del denarja si zasluži vsak in kaj lahko počaka.',
    },
  },
  {
    slug: 'memory-prices',
    image: '/guides/memory-prices.webp',
    type: 'start',
    updated: '2026-12-22',
    related: ['memory', 'storage', 'first-build'],
    title: {
      en: 'RAM and SSD prices in December 2026: buy now or wait?',
      sl: 'Cene pomnilnika in SSD-jev decembra 2026: kupiti ali počakati?',
    },
    summary: {
      en: 'What memory costs today, what the forecasts say, and how to build without overpaying.',
      sl: 'Koliko pomnilnik stane danes, kaj pravijo napovedi in kako sestaviti računalnik brez preplačila.',
    },
    sources: [
      [
        'PC Games Hardware — DDR5 chips cheaper, RAM prices higher',
        'https://www.pcgameshardware.de/RAM-Hardware-154108/News/DDR5-chips-cheaper-RAM-prices-higher-memory-crisis-December-2026-1562200/',
      ],
      [
        'Notebookcheck — DDR5 RAM stays near $440 as TrendForce sees 2028 drop',
        'https://www.notebookcheck.net/DDR5-RAM-stays-near-440-as-TrendForce-sees-2028-drop.1470130.0.html',
      ],
      [
        'Techtroduce — RAM and SSD price increases, December 2026 (ComputerBase data)',
        'https://www.techtroduce.com/ram-ssd-price-increases-december-2026',
      ],
    ],
  },
  {
    slug: 'processor',
    image: '/guides/processor.webp',
    type: 'cpu',
    updated: '2026-12-22',
    related: ['motherboard', 'cooling', 'graphics-card'],
    title: { en: 'How to choose a processor', sl: 'Kako izbrati procesor' },
    summary: {
      en: 'Cores, cache and sockets: what matters for games, for work, and for the next upgrade.',
      sl: 'Jedra, predpomnilnik in podnožja: kaj šteje pri igrah, pri delu in pri naslednji nadgradnji.',
    },
    sources: [
      [
        'AMD — AM5 support through 2029',
        'https://www.amd.com/en/blogs/2026/amd-computex-2026-10-years-of-am4-am5-support-through.html',
      ],
      ['Wikipedia — LGA 1954 (Nova Lake-S)', 'https://en.wikipedia.org/wiki/LGA_1954'],
    ],
  },
  {
    slug: 'graphics-card',
    image: '/guides/graphics-card.webp',
    type: 'gpu',
    updated: '2026-12-22',
    related: ['power-supply', 'case', 'processor'],
    title: { en: 'How to choose a graphics card', sl: 'Kako izbrati grafično kartico' },
    summary: {
      en: 'Start with the monitor, check the video memory, then make sure the card fits and has power.',
      sl: 'Začni pri monitorju, preveri grafični pomnilnik, nato pa še prostor in napajanje.',
    },
  },
  {
    slug: 'motherboard',
    image: '/guides/motherboard.webp',
    type: 'motherboard',
    updated: '2026-12-22',
    related: ['processor', 'memory', 'case'],
    title: { en: 'How to choose a motherboard', sl: 'Kako izbrati matično ploščo' },
    summary: {
      en: 'Socket, size and slots decide almost everything. The rest is easy to overpay for.',
      sl: 'Podnožje, velikost in reže odločijo skoraj vse. Pri ostalem je lahko preplačati.',
    },
  },
  {
    slug: 'memory',
    image: '/guides/memory.webp',
    type: 'ram',
    updated: '2026-12-22',
    related: ['memory-prices', 'motherboard', 'processor'],
    title: { en: 'How to choose memory', sl: 'Kako izbrati pomnilnik' },
    summary: {
      en: 'How many gigabytes, what the numbers on the box mean, and why two sticks beat four.',
      sl: 'Koliko gigabajtov, kaj pomenijo številke na škatli in zakaj sta dva modula boljša od štirih.',
    },
    sources: [
      [
        'BGR — four sticks of DDR5 on AM5',
        'https://www.bgr.com/2284435/am5-ddr5-ram-four-sticks-memory-speed/',
      ],
    ],
  },
  {
    slug: 'storage',
    image: '/guides/storage.webp',
    type: 'storage',
    updated: '2026-12-22',
    related: ['memory-prices', 'motherboard', 'first-build'],
    title: { en: 'How to choose an SSD', sl: 'Kako izbrati SSD' },
    summary: {
      en: 'Capacity matters more than record speeds. What to check, and what games really notice.',
      sl: 'Prostor je pomembnejši od rekordnih hitrosti. Kaj preveriti in kaj igre zares občutijo.',
    },
    sources: [
      [
        'TechSpot — PCIe 5.0 vs 4.0 vs 3.0 vs SATA vs HDD in games',
        'https://www.techspot.com/article/3023-ssd-gaming-comparison-load-times/',
      ],
    ],
  },
  {
    slug: 'power-supply',
    image: '/guides/power-supply.webp',
    type: 'psu',
    updated: '2026-12-22',
    related: ['graphics-card', 'case', 'first-build'],
    title: { en: 'How to choose a power supply', sl: 'Kako izbrati napajalnik' },
    summary: {
      en: 'How to count the watts, what the 80 PLUS badge does not say, and the new 16-pin plug.',
      sl: 'Kako izračunati moč, česa oznaka 80 PLUS ne pove in kaj je novi 16-pinski priključek.',
    },
    sources: [
      ['NZXT — 12V-2x6 vs 12VHPWR', 'https://nzxt.com/blogs/news/12v-2x6-vs-12vhpwr'],
      [
        "igor'sLAB — ATX 3.1 or ATX 3.0",
        'https://www.igorslab.de/en/should-you-buy-an-atx-v3-1-power-supply-now-or-is-atx-v3-0-enough-here-is-the-surprising-answer/',
      ],
    ],
  },
  {
    slug: 'cooling',
    image: '/guides/cooling.webp',
    type: 'cooler',
    updated: '2026-12-22',
    related: ['processor', 'case', 'memory'],
    title: { en: 'How to choose a CPU cooler', sl: 'Kako izbrati hladilnik procesorja' },
    summary: {
      en: 'Air or liquid, how much is enough, and the one measurement people forget.',
      sl: 'Zrak ali voda, koliko je dovolj in mera, na katero vsi pozabijo.',
    },
    sources: [
      [
        'Corsair — how to mount an AIO radiator',
        'https://www.corsair.com/explorer/diy-builder/cpu-coolers/how-should-i-mount-the-radiator-of-my-aio-cooler/',
      ],
    ],
  },
  {
    slug: 'case',
    image: '/guides/case.webp',
    type: 'case',
    updated: '2026-12-22',
    related: ['cooling', 'graphics-card', 'motherboard'],
    title: { en: 'How to choose a case', sl: 'Kako izbrati ohišje' },
    summary: {
      en: 'Three measurements, a clear path for air, and only then the looks.',
      sl: 'Tri mere, prosta pot za zrak in šele nato videz.',
    },
  },
];

const texts = { en: () => import('./en.js'), sl: () => import('./sl.js') };

const categoryKey = (type) => `category${type[0].toUpperCase()}${type.slice(1)}`;

export const guideTypeLabel = (guide, t) =>
  t(guide.type === 'start' ? 'guideStartLabel' : categoryKey(guide.type));

export const formatDate = (date, language) =>
  new Intl.DateTimeFormat(language === 'sl' ? 'sl-SI' : 'en-GB', { dateStyle: 'long' }).format(
    new Date(date),
  );

export const getGuide = (slug) => GUIDES.find((guide) => guide.slug === slug);

export async function loadGuideText(slug, language) {
  const { default: articles } = await (texts[language] || texts.en)();
  return articles[slug];
}
