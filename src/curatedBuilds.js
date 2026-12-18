import { resolveProducts, summarizeBuild } from '../lib/catalog.js';
import { COMPONENT_CATEGORIES, SETUP_FEE_GBP } from './constants.js';
import { getCyberpunkEstimate } from './fpsEstimates.js';

// Ready-made builds. Parts come from the catalog, so price, power and compatibility
// are always computed from the same data the builder uses.
const BUILDS = [
  {
    id: 'starter-1080p',
    accent: '#d0ef78',
    model: '/pc-builds/gaming-pc.glb',
    view: { yaw: 0.65, rotation: 0, exposure: 1.35 },
    parts: [
      'case-cabinet-mid-tower',
      'cpu-ryzen-5-7600',
      'board-asus-tuf-b650m-plus',
      'gpu-rtx-4060-dual',
      'ram-gskill-flare-32-6000',
      'ssd-kingston-nv3-1tb',
      'psu-corsair-rm650e',
      'cooler-thermalright-pa120',
    ],
    credit: {
      title: 'Gaming PC',
      author: 'vinish.dev',
      url: 'https://vinish.dev/free-3d-models/',
      license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    copy: {
      en: {
        name: 'Starter 1080p',
        tier: 'Entry',
        tagline: 'A first gaming PC that does not cut corners.',
        description:
          'A black mesh-front tower with three RGB intake fans and plenty of airflow. The Ryzen 5 7600 and RTX 4060 run esports titles at high refresh and modern games smoothly at 1080p, and the AM5 platform leaves room to upgrade later.',
        bestFor: ['1080p gaming', 'Esports', 'First build'],
        highlights: [
          ['Upgrade-ready AM5', 'Drop in a faster Ryzen later without changing the board.'],
          ['RTX 4060 with DLSS 3', 'Efficient 115 W card with frame generation for newer games.'],
          ['Mesh front, three fans', 'Cool, quiet airflow for every part, even in summer.'],
        ],
      },
      sl: {
        name: 'Starter 1080p',
        tier: 'Začetna',
        tagline: 'Prvi igralni računalnik brez bližnjic.',
        description:
          'Črno ohišje z mrežasto sprednjo stranico, tremi ventilatorji RGB in odličnim pretokom zraka. Ryzen 5 7600 in RTX 4060 poganjata e-športne igre z visoko osvežitvijo in sodobne igre gladko pri 1080p, platforma AM5 pa omogoča poznejšo nadgradnjo.',
        bestFor: ['Igre v 1080p', 'E-šport', 'Prva sestava'],
        highlights: [
          [
            'Pripravljen na nadgradnjo AM5',
            'Pozneje vstavi hitrejši Ryzen brez menjave matične plošče.',
          ],
          ['RTX 4060 z DLSS 3', 'Varčna 115-vatna kartica z generiranjem sličic za novejše igre.'],
          [
            'Mrežasta sprednja stran, trije ventilatorji',
            'Hladen in tih pretok zraka za vse dele, tudi poleti.',
          ],
        ],
      },
    },
  },
  {
    id: 'midnight-1440p',
    accent: '#54d9f4',
    model: '/pc-builds/panoramic-gaming-pc.glb',
    view: { yaw: -0.65, rotation: 0 },
    parts: [
      'case-panoramic-gaming',
      'cpu-ryzen-7-7800x3d',
      'board-asus-tuf-b650m-plus',
      'gpu-rx-9070-xt',
      'ram-kingston-fury-32-6000',
      'ssd-wd-sn850x-2tb',
      'psu-bequiet-purepower-750',
      'cooler-deepcool-ak620',
    ],
    credit: {
      title: 'Panoramic Gaming PC',
      author: 'vinish.dev',
      url: 'https://vinish.dev/free-3d-models/',
      license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    copy: {
      en: {
        name: 'Midnight 1440p',
        tier: 'Best value',
        tagline: 'Panoramic glass tower for high-refresh 1440p.',
        description:
          'A clean, air-cooled build in a panoramic glass case, tuned for high-refresh 1440p. The Ryzen 7 7800X3D and Radeon RX 9070 XT handle modern games at Ultra, and the 750 W Gold supply leaves plenty of headroom.',
        bestFor: ['1440p gaming', 'Streaming', 'Quiet desk'],
        highlights: [
          [
            '3D V-Cache gaming CPU',
            'The 7800X3D is one of the fastest gaming processors per euro.',
          ],
          ['16 GB of video memory', 'The RX 9070 XT keeps Ultra textures smooth at 1440p.'],
          ['Air-cooled and quiet', 'A dual-tower cooler: no pump noise, nothing to maintain.'],
        ],
      },
      sl: {
        name: 'Midnight 1440p',
        tier: 'Najboljša vrednost',
        tagline: 'Panoramsko stekleno ohišje za 1440p z visoko osvežitvijo.',
        description:
          'Čista, zračno hlajena sestava v panoramskem steklenem ohišju za 1440p z visoko osvežitvijo. Ryzen 7 7800X3D in Radeon RX 9070 XT poganjata sodobne igre na nastavitvah Ultra, 750-vatni napajalnik Gold pa ima dovolj rezerve.',
        bestFor: ['Igre v 1440p', 'Pretakanje', 'Tiha miza'],
        highlights: [
          [
            'Igralni procesor s 3D V-Cache',
            '7800X3D je eden najhitrejših igralnih procesorjev glede na ceno.',
          ],
          ['16 GB grafičnega pomnilnika', 'RX 9070 XT ohranja teksture Ultra gladke pri 1440p.'],
          ['Zračno hlajen in tih', 'Dvostolpni hladilnik: brez črpalke in brez vzdrževanja.'],
        ],
      },
    },
  },
  {
    id: 'arctic-white',
    accent: '#c9d6ff',
    model: '/pc-builds/gaming-computer.glb',
    view: { yaw: 0.55, rotation: 0 },
    parts: [
      'case-lian-li-o11-style',
      'cpu-core-ultra-7-265k',
      'board-asus-tuf-z890-plus',
      'gpu-rtx-5070',
      'ram-teamgroup-tforce-rgb-32',
      'ssd-crucial-t500-2tb',
      'psu-msi-mag-850gl',
      'cooler-arctic-lf-iii-360',
    ],
    credit: {
      title: 'Gaming computer',
      author: 'Marcseus',
      url: 'https://sketchfab.com/3d-models/gaming-computer-7cf383ddfe9047f89435b4fc2a6e1053',
      license: 'CC BY 4.0',
      licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    },
    copy: {
      en: {
        name: 'Arctic White',
        tier: 'Showcase',
        tagline: 'All-white panoramic build that looks as good as it plays.',
        description:
          'An all-white showcase in a panoramic glass case, with a 360 mm liquid cooler and RGB memory. The Core Ultra 7 265K and RTX 5070 make it just as strong for gaming as it is for creative work.',
        bestFor: ['Desk showpiece', '1440p gaming', 'Creative work'],
        highlights: [
          ['Panoramic glass', 'Two glass sides with no pillar in the corner show off every part.'],
          ['RTX 5070 with DLSS 4', 'High frame rates at 1440p, with ray tracing to spare.'],
          ['360 mm liquid cooling', 'Keeps the 20-core CPU cool and quiet under long loads.'],
        ],
      },
      sl: {
        name: 'Arctic White',
        tier: 'Razstavna',
        tagline: 'Povsem bela panoramska sestava, ki je tako lepa, kot je zmogljiva.',
        description:
          'Povsem bela razstavna sestava v panoramskem steklenem ohišju s 360-milimetrskim tekočinskim hladilnikom in pomnilnikom RGB. Core Ultra 7 265K in RTX 5070 sta enako močna za igre in za ustvarjalno delo.',
        bestFor: ['Okras mize', 'Igre v 1440p', 'Ustvarjalno delo'],
        highlights: [
          [
            'Panoramsko steklo',
            'Dve stekleni stranici brez vogalnega stebrička pokažeta vsak del.',
          ],
          [
            'RTX 5070 z DLSS 4',
            'Visoka hitrost sličic pri 1440p in dovolj moči za sledenje žarkom.',
          ],
          [
            '360 mm tekočinsko hlajenje',
            'Dvajsetjedrni procesor ostane hladen in tih tudi pri dolgih obremenitvah.',
          ],
        ],
      },
    },
  },
  {
    id: 'hydro-flagship',
    accent: '#7c9bff',
    model: '/pc-builds/dream-setup.glb',
    view: { yaw: 0.35, rotation: 0 },
    parts: [
      'case-showcase-tower',
      'cpu-ryzen-7-9800x3d',
      'board-msi-b650-tomahawk',
      'gpu-rtx-5080',
      'ram-gskill-trident-96-6000',
      'ssd-samsung-990-pro-4tb',
      'psu-corsair-rm1000x',
      'cooler-arctic-lf-iii-360',
    ],
    credit: {
      title: 'Dream Computer Setup',
      author: 'Daniel Cardona',
      url: 'https://sketchfab.com/3d-models/dream-computer-setup-82f78bbaf2d34f01af854a52151dbf49',
      license: 'CC BY 4.0',
      licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    },
    copy: {
      en: {
        name: 'Hydro Flagship',
        tier: 'Flagship',
        tagline: '4K gaming and heavy creative work, no compromises.',
        description:
          'Our flagship pairs the Ryzen 7 9800X3D with an RTX 5080 and 96 GB of DDR5. It handles 4K gaming, long 4K video timelines and large 3D scenes, and the 1000 W supply leaves room for future upgrades.',
        bestFor: ['4K gaming', 'Video editing', '3D rendering'],
        highlights: [
          ['RTX 5080 for 4K', 'High settings at 4K, with frame generation when you want more.'],
          ['96 GB of DDR5', 'Room for huge projects, virtual machines and many browser tabs.'],
          ['1000 W of headroom', 'A modular Gold supply that is ready for a bigger GPU later.'],
        ],
      },
      sl: {
        name: 'Hydro Flagship',
        tier: 'Vrhunska',
        tagline: 'Igre v 4K in zahtevno ustvarjalno delo brez kompromisov.',
        description:
          'Naša vrhunska sestava združuje Ryzen 7 9800X3D, RTX 5080 in 96 GB DDR5. Kos je igram v 4K, dolgim 4K-video projektom in velikim 3D-scenam, 1000-vatni napajalnik pa pušča prostor za prihodnje nadgradnje.',
        bestFor: ['Igre v 4K', 'Montaža videa', '3D-upodabljanje'],
        highlights: [
          ['RTX 5080 za 4K', 'Visoke nastavitve v 4K in generiranje sličic, ko želiš več.'],
          ['96 GB DDR5', 'Prostor za ogromne projekte, virtualne stroje in veliko zavihkov.'],
          ['1000 W rezerve', 'Modularni napajalnik Gold, pripravljen na večjo grafično kartico.'],
        ],
      },
    },
  },
];

function toBase64Url(text) {
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function withDetails(build, language) {
  const products = resolveProducts(build.parts);
  const summary = summarizeBuild(products);
  const ordered = [...products].sort(
    (a, b) => COMPONENT_CATEGORIES.indexOf(a.category) - COMPONENT_CATEGORIES.indexOf(b.category),
  );
  return {
    ...build,
    ...(build.copy[language] || build.copy.en),
    products: ordered,
    byCategory: Object.fromEntries(ordered.map((product) => [product.category, product])),
    total: summary.total,
    totalWithSetup: summary.total + SETUP_FEE_GBP,
    power: summary.power,
    compatibility: summary.compatibility,
    fps: getCyberpunkEstimate(ordered),
    href: `/build/${build.id}`,
    // Pre-rendered still of the model, shown in photo mode and while the 3D model loads.
    poster: `/pc-builds/posters/${build.id}.webp`,
    // Same share format as the builder's "Share build", so it opens there with every part chosen.
    builderHref: `/builder#build=BL-${toBase64Url(JSON.stringify(build.parts))}`,
  };
}

export function getCuratedBuilds(language = 'en') {
  return BUILDS.map((build) => withDetails(build, language));
}

export function getCuratedBuild(id, language = 'en') {
  const build = BUILDS.find((item) => item.id === id);
  return build ? withDetails(build, language) : null;
}
