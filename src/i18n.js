const messages = {
  en: {
    documentTitle: 'BuildLab — PC Builder',
    pcBuilder: 'PC BUILDER',
    homeLabel: 'BuildLab home',
    language: 'Language',
    currency: 'Currency',
    preferences: 'Preferences',
    mainNavigation: 'Main navigation',
    landingTitle: 'BuildLab — build your PC',
    navBuilder: '3D Builder',
    navFeatures: 'Features',
    navBuilds: 'Builds',
    navMyBuilds: 'My builds',

    navComponents: 'Components',


    navPeripherals: 'Peripherals',
    navGuides: 'Guides',
    openMenu: 'Open the menu',
    closeMenu: 'Close the menu',
    guidesPageTitle: 'PC guides — BuildLab',
    guidesHeadline: 'How to choose the parts',
    guidesLede: 'Short guides without marketing: what matters, what does not, and what to check before you pay.',
    guidesStart: 'Start here',
    guidesParts: 'Part by part',
    guideStartLabel: 'Basics',
    guideUpdated: 'Updated',
    guideContents: 'In this guide',
    guideShort: 'In short',
    guideSources: 'Sources',
    guideRelated: 'Read next',
    guideOpenCatalog: 'Catalog: {type}',
    guideOpenBuilds: 'See ready builds',
    guideOpenBuilder: 'Open the 3D builder',
    guideLoading: 'Loading the guide…',
    guideLoadFailed: 'The guide could not be loaded. Refresh the page.',
    guideNotFound: 'This guide was not found',
    newsTitle: 'Fresh from hardware sites',
    newsNote: 'Headlines in English. The links open the original article.',
    newsLoading: 'Loading headlines…',
    newsFailed: 'No headlines right now. The guides work without them.',
    opensNewTab: 'opens in a new tab',



    specSwitches: 'Switches',



    specActuation: 'Actuation point',



    specLayout: 'Layout',



    specConnection: 'Connection',



    specBacklight: 'Backlight',



    specKeycaps: 'Keycaps',



    specSensor: 'Sensor',



    specButtons: 'Buttons',



    specDpi: 'Max DPI',



    specPolling: 'Polling rate',



    specBattery: 'Battery life',



    specWeight: 'Weight',



    specSize: 'Screen size',



    specPanel: 'Panel',



    specResolution: 'Resolution',



    specRefresh: 'Refresh rate',



    specRatio: 'Aspect ratio',



    specResponse: 'Response time',



    specCurve: 'Curvature',



    peripheralDemoNote: 'Demo specifications and price, chosen for this showcase.',



    peripheralOthers: 'More of this type',



    peripheralNotFound: 'This device was not found',


    peripheralsPageTitle: 'Peripherals — BuildLab',


    peripheralsHeadline: 'Finish your setup.',


    peripheralsLede: 'Keyboards, mice and monitors. Switch any card to 3D to see it from every side.',


    peripheralAll: 'All',


    peripheralKeyboard: 'Keyboard',


    peripheralMouse: 'Mouse',


    peripheralMonitor: 'Monitor',

    componentsPageTitle: 'PC components — BuildLab',

    componentsHeadline: 'Every part, one place.',

    componentsLede: '{count} components in the catalog. Search them all or browse by type.',

    sortFeatured: 'Featured order',

    saveBuild: 'Save',

    savedBuild: 'Saved',

    buildSaved: 'Saved to My builds',

    saveBuildFailed: 'Could not save the build',

    chooseCaseBeforeSave: 'Choose a case before saving',

    addPartBeforeSave: 'Add at least one more part before saving',

    defaultBuildName: 'Build {number}',

    myBuildsPageTitle: 'My builds — BuildLab',

    myBuildsHeadline: 'Your builds.',

    myBuildsLede: 'Saved in this browser. Use Share to move a build to another device.',

    myBuildsEmptyTitle: 'Nothing saved yet',

    myBuildsEmptyText: 'Put a build together and press Save, or start from a ready-made one.',

    partsCount: '{selected} of {max} parts',

    buildComplete: 'Complete',

    openInBuilder: 'Open in builder',

    deleteBuild: 'Delete',

    renameBuild: 'Rename',

    buildDeleted: '“{name}” deleted',

    undo: 'Undo',
    landingEyebrow: 'THE PC BUILDER, YOUR WAY',
    landingHeadline: "Build a PC that's yours.",
    landingLede:
      'Choose every part with confidence. Check compatibility, explore the details, and bring your next build to life.',
    landingFeatureCompatibility: 'Compatibility checks',
    landingFeaturePreview: 'Interactive 3D preview',
    landingFeaturePower: 'Power estimates',
    pcAnimationAlt: 'Animated exploded view of a desktop PC',
    precisionPiece: 'PRECISION, PIECE BY PIECE',
    buildPhotoGaming: 'Gaming build',
    buildPhotoGamingDetail: 'Red-lit · high-contrast look',
    buildPhotoGreen: 'Green RGB build',
    buildPhotoGreenDetail: 'Dark tower · emerald lighting',
    buildPhotoWhite: 'White showcase',
    buildPhotoWhiteDetail: 'White chassis · violet glow',
    landingLineLeft: 'BUILD WITH INTENTION',
    startBuilding: 'Start building',
    landingCaption: 'A better build starts one component at a time.',
    buildsEyebrow: 'A LITTLE INSPIRATION',
    buildsTitle: 'Start with an idea.',
    buildsDescription:
      'Pick a ready-made build and open it in the builder, or make the first move and create your own.',
    startFromScratch: 'Start from scratch',
    curatedBuilds: 'CURATED BUILDS',
    comingSoonBadge: 'COMING SOON',
    buildsComingSoon: 'Ready-to-go builds are coming soon.',
    landingBottomLine: 'Your next PC starts here.',
    buildsPageTitle: 'Curated PC builds — BuildLab',
    buildsPageHeadline: 'Ready-made builds. Checked to fit.',
    buildsPageLede: 'Complete PCs for every budget and style. Every part is compatibility-checked; open any build in the 3D builder to make it yours.',
    buildsStatCount: 'Builds',
    buildsStatChecked: 'Compatibility-checked',
    buildsStatFrom: 'Starting at',
    cpuShort: 'CPU',
    gpuShort: 'GPU',
    ramShort: 'Memory',
    storageShort: 'Storage',
    coolingShort: 'Cooling',
    psuShort: 'Power supply',
    buildFpsShort: 'Cyberpunk 2077',
    buildFpsLong: 'Estimated FPS',
    buildPowerShort: 'Power draw',
    buildPowerLong: 'Draw / recommended PSU',
    viewBuild: 'View build',
    viewAll: 'View all',
    compareFeature: 'Feature',
    compareEyebrow: 'SIDE BY SIDE',
    compareTitle: 'Compare the builds',

    compareSlot: 'Build in column {number}',
    buildsPriceNote: 'Prices are catalog prices for the parts only. FPS is an estimate for Cyberpunk 2077 at the preset shown.',
    buildsCtaTitle: 'Want something different?',
    buildsCtaText: 'Open a build in the builder and swap any part, or start with an empty case.',
    buildModelLabel: '3D model of the {name} build',
    buildModelError: 'The 3D model could not be loaded.',
    breadcrumb: 'Breadcrumb',
    resetView: 'Reset view',
    previewModeLabel: 'Preview mode',
    previewPhoto: 'Photo',
    preview3d: '3D',
    bestFor: 'Best for',
    buildTotalLabel: 'Total with assembly',
    buildPriceBreakdown: 'Parts {parts} + build & setup {setup}',
    recommendedPsuShort: '{watts} W PSU recommended',
    compatibilityLabel: 'Compatibility',
    allPartsFit: 'All parts fit together',
    partsNeedCheck: 'Some parts need a check',
    customizeInBuilder: 'Customize in builder',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    copyLinkPrompt: 'Copy this link:',
    customizeHint: 'Opening the builder replaces your current build with this one.',
    partsEyebrow: '{count} PARTS',
    partsTitle: 'What\'s inside',
    componentsTotal: 'Components total',
    highlightsEyebrow: 'WHY THIS BUILD',
    highlightsTitle: 'Built around three ideas',
    otherBuildsEyebrow: 'KEEP EXPLORING',
    otherBuildsTitle: 'Other builds',
    browseBuilds: 'Browse all builds',
    buildNotFoundTitle: 'Build not found',
    buildNotFoundText: 'This build does not exist or has been removed. Take a look at the other ready-made builds.',
    landingBuildsNote: 'Ready-made builds for every budget, every part compatibility-checked.',
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
    localCatalog: 'Local JSON catalog',
    heroTag: 'CUSTOM PC · CONFIGURATOR',
    heroTitle: 'Build your system. Your way.',
    heroDescription: 'Choose your parts. Compatibility updates as you build.',
    resetBuild: 'Reset build',
    shareBuild: 'Share build',
    saving: 'Saving…',
    chooseCaseBeforeShare: 'Choose a case before sharing your build.',
    chooseCaseUnlock: 'Choose a case first to unlock component selection.',
    shareCopied: 'Share link copied.',
    shareFailed: 'Could not create a share link.',
    catalogLoading: 'Loading component catalog…',
    components: 'Components',
    selectedCount: '{selected} / {max} selected',
    caseSelected: 'Case selected',
    startWithCase: 'Start with your case',
    caseSelectedHint: 'Now add components; fit checks run as you build.',
    startWithCaseHint: 'Required first so we can check size, clearance and compatibility.',
    ready: 'Ready',
    required: 'Required',
    requiredFirst: 'Required first',
    locked: 'Locked',
    chooseComponent: 'Choose a component',
    caseUnlockHint: 'Choose a case first to unlock this slot.',
    browseParts: 'Browse available parts',
    change: 'Change',
    chooseCase: 'Choose case',
    selectCaseFirst: 'Select a case first',
    select: 'Select',
    shop: 'Shop ↗',
    yourBuild: 'Your build',
    buildParts: 'Build components',
    buildSummary: 'Build status',
    previewControls: 'Drag to rotate · scroll to zoom',
    previewModelReady: 'LIVE 3D MODEL',
    pcCaseModel: '3D case model',
    fromCatalog: 'catalog price',
    priceDifference: 'vs selected',
    samePrice: 'Same price as selected',
    livePreview: 'Live preview',
    fpsEstimateTitle: 'Estimated performance',
    cyberpunk2077: 'Cyberpunk 2077',
    fpsChooseAll: 'Add all components to see the estimated FPS for this build.',
    fpsResolveCompatibility: 'Resolve compatibility issues to see the FPS estimate.',
    fpsUnavailable: 'There is no FPS estimate for this graphics card yet.',
    fpsRayTracingOff: 'RT off',
    fpsDisclaimer: 'Local GPU, CPU & RAM estimate · Actual FPS varies by scene and settings.',
    canvasLabel: 'Interactive 3D case preview',
    choosePartsToStart: 'Choose parts to start your build.',
    checkingCompatibility: 'Checking compatibility…',
    compatibleBuild: 'All selected parts are compatible.',
    compatibilityProblem: 'Compatibility issues found.',
    componentsTotal: 'Components',
    buildSetup: 'Build & setup',
    total: 'Total',
    estimatedPower: 'Estimated power draw',
    powerBarLabel: 'Estimated power draw: {power} watts',
    recommendedPsu: 'Recommended PSU:',
    notSelected: 'Not selected',
    localCompatibilityNote: 'Compatibility is checked against the local component catalog.',
    searchComponents: 'Search components',
    searchPlaceholder: 'Search components…',
    sortComponents: 'Sort components',
    recommended: 'Recommended',
    priceLow: 'Price: low to high',
    priceHigh: 'Price: high to low',
    chooseCategory: 'Choose {category}',
    closePicker: 'Close component picker',
    loadingOptions: 'Loading component options…',
    noMatchingParts: 'No matching components found.',
    productName: 'Name',
    buildCountLabel: 'In builds',
    buildCountShort: 'builds',
    ratingLabel: 'Rating',
    priceLabel: 'Price',
    doesNotFit: 'Does not fit: {reason}',
    catalogFootnote: 'buildlab · PC configurator',
    priceFootnote: 'Demo prices shown in {currency}.',
    categoryCase: 'PC case',
    categoryCpu: 'Processor',
    categoryMotherboard: 'Motherboard',
    categoryGpu: 'Graphics card',
    categoryRam: 'Memory',
    categoryStorage: 'Storage',
    categoryPsu: 'Power supply',
    categoryCooler: 'CPU cooler',
    previewChooseCase: 'Choose a case to see its 3D model.',
    previewOptimizeModel: 'This model is {size} MB and needs optimization.',
    previewNoModel: 'No 3D model is assigned to this case.',
    previewPreparing: 'Preparing 3D model…',
    previewLoading: 'Loading 3D model · {loaded} MB{total}{progress}',
    previewLoadError: 'Could not load this 3D model.',
    previewViewerError: 'Could not start the 3D viewer. Reload the page.',
    previewNextStep: 'Next: {part}',
    previewComplete: 'Build complete',
    previewAssembled: 'Assembled {count}/{total}',
    previewInstalled: 'installed',
    previewExplode: 'Take apart',
    previewAssemble: 'Put together',
  },
  sl: {
    documentTitle: 'BuildLab — konfigurator računalnikov',
    pcBuilder: 'SESTAVLJALNIK RAČUNALNIKOV',
    homeLabel: 'Domov BuildLab',
    language: 'Jezik',
    currency: 'Valuta',
    preferences: 'Nastavitve',
    mainNavigation: 'Glavna navigacija',
    landingTitle: 'BuildLab — sestavi svoj računalnik',
    navBuilder: '3D sestavljalnik',
    navFeatures: 'Funkcije',
    navBuilds: 'Sestave',
    navMyBuilds: 'Moje sestave',

    navComponents: 'Komponente',


    navPeripherals: 'Periferija',
    navGuides: 'Vodniki',
    openMenu: 'Odpri meni',
    closeMenu: 'Zapri meni',
    guidesPageTitle: 'Vodniki za računalnik — BuildLab',
    guidesHeadline: 'Kako izbrati dele',
    guidesLede: 'Kratki vodniki brez oglaševanja: kaj je pomembno, kaj ni in kaj preveriti pred nakupom.',
    guidesStart: 'Začni tukaj',
    guidesParts: 'Del za delom',
    guideStartLabel: 'Osnove',
    guideUpdated: 'Posodobljeno',
    guideContents: 'V tem vodniku',
    guideShort: 'Na kratko',
    guideSources: 'Viri',
    guideRelated: 'Preberi še',
    guideOpenCatalog: 'Katalog: {type}',
    guideOpenBuilds: 'Poglej pripravljene sestave',
    guideOpenBuilder: 'Odpri 3D-sestavljalnik',
    guideLoading: 'Nalaganje vodnika …',
    guideLoadFailed: 'Vodnika ni bilo mogoče naložiti. Osveži stran.',
    guideNotFound: 'Tega vodnika ni bilo mogoče najti',
    newsTitle: 'Sveže s portalov o strojni opremi',
    newsNote: 'Naslovi so v angleščini. Povezave odprejo izvirni članek.',
    newsLoading: 'Nalaganje naslovov …',
    newsFailed: 'Trenutno ni naslovov. Vodniki delujejo tudi brez njih.',
    opensNewTab: 'odpre se v novem zavihku',



    specSwitches: 'Stikala',



    specActuation: 'Točka proženja',



    specLayout: 'Razporeditev',



    specConnection: 'Povezava',



    specBacklight: 'Osvetlitev',



    specKeycaps: 'Tipke',



    specSensor: 'Senzor',



    specButtons: 'Gumbi',



    specDpi: 'Največji DPI',



    specPolling: 'Frekvenca poročanja',



    specBattery: 'Čas delovanja baterije',



    specWeight: 'Teža',



    specSize: 'Diagonala',



    specPanel: 'Matrika',



    specResolution: 'Ločljivost',



    specRefresh: 'Osveževanje',



    specRatio: 'Razmerje stranic',



    specResponse: 'Odzivni čas',



    specCurve: 'Ukrivljenost',



    peripheralDemoNote: 'Demo specifikacije in cena za to predstavitev.',



    peripheralOthers: 'Več iz te kategorije',



    peripheralNotFound: 'Te naprave ni bilo mogoče najti',


    peripheralsPageTitle: 'Periferija — BuildLab',


    peripheralsHeadline: 'Dopolni svojo postavitev.',


    peripheralsLede: 'Tipkovnice, miške in monitorji. Vsako kartico lahko preklopiš v 3D.',


    peripheralAll: 'Vse',


    peripheralKeyboard: 'Tipkovnica',


    peripheralMouse: 'Miška',


    peripheralMonitor: 'Monitor',

    componentsPageTitle: 'Računalniške komponente — BuildLab',

    componentsHeadline: 'Vsi deli na enem mestu.',

    componentsLede: 'V katalogu je {count} komponent. Išči po vseh ali brskaj po vrsti.',

    sortFeatured: 'Privzeti vrstni red',

    saveBuild: 'Shrani',

    savedBuild: 'Shranjeno',

    buildSaved: 'Shranjeno med Moje sestave',

    saveBuildFailed: 'Sestave ni bilo mogoče shraniti',

    chooseCaseBeforeSave: 'Pred shranjevanjem izberi ohišje',

    addPartBeforeSave: 'Pred shranjevanjem dodaj vsaj še en del',

    defaultBuildName: 'Sestava {number}',

    myBuildsPageTitle: 'Moje sestave — BuildLab',

    myBuildsHeadline: 'Tvoje sestave.',

    myBuildsLede: 'Shranjene v tem brskalniku. Za prenos na drugo napravo uporabi deljenje.',

    myBuildsEmptyTitle: 'Nič še ni shranjeno',

    myBuildsEmptyText: 'Sestavi računalnik in pritisni Shrani ali začni s pripravljeno sestavo.',

    partsCount: '{selected} od {max} delov',

    buildComplete: 'Popolna',

    openInBuilder: 'Odpri v konfiguratorju',

    deleteBuild: 'Izbriši',

    renameBuild: 'Preimenuj',

    buildDeleted: '»{name}« izbrisana',

    undo: 'Razveljavi',
    landingEyebrow: 'SESTAVLJALNIK RAČUNALNIKOV PO TVOJE',
    landingHeadline: 'Sestavi računalnik po svoje.',
    landingLede:
      'Zanesljivo izberi vsako komponento. Preveri združljivost, razišči podrobnosti in oživi svojo naslednjo sestavo.',
    landingFeatureCompatibility: 'Preverjanje združljivosti',
    landingFeaturePreview: 'Interaktivni 3D-predogled',
    landingFeaturePower: 'Ocena porabe',
    pcAnimationAlt: 'Animirani prikaz razstavljenega namiznega računalnika',
    precisionPiece: 'NATANČNO, KOS ZA KOSOM',
    buildPhotoGaming: 'Igralni računalnik',
    buildPhotoGamingDetail: 'Rdeča osvetlitev · izrazit videz',
    buildPhotoGreen: 'Zelena RGB sestava',
    buildPhotoGreenDetail: 'Temno ohišje · smaragdna svetloba',
    buildPhotoWhite: 'Bela razstavna sestava',
    buildPhotoWhiteDetail: 'Belo ohišje · vijoličen sij',
    landingLineLeft: 'SESTAVLJAJ Z NAMENOM',
    startBuilding: 'Začni sestavljati',
    landingCaption: 'Dobra sestava se začne pri eni komponenti.',
    buildsEyebrow: 'MALO NAVDIHA',
    buildsTitle: 'Začni z idejo.',
    buildsDescription:
      'Izberi pripravljeno sestavo in jo odpri v sestavljalniku ali naredi prvi korak in ustvari svojo.',
    startFromScratch: 'Začni od začetka',
    curatedBuilds: 'PRIPRAVLJENE SESTAVE',
    comingSoonBadge: 'KMALU',
    buildsComingSoon: 'Pripravljene sestave bodo na voljo kmalu.',
    landingBottomLine: 'Tvoj naslednji računalnik se začne tukaj.',
    buildsPageTitle: 'Pripravljene sestave — BuildLab',
    buildsPageHeadline: 'Pripravljene sestave. Preverjeno združljive.',
    buildsPageLede: 'Celotni računalniki za vsak proračun in slog. Vsak del je preverjen glede združljivosti; katerokoli sestavo odpri v 3D-sestavljalniku in jo prilagodi po svoje.',
    buildsStatCount: 'Sestave',
    buildsStatChecked: 'Preverjena združljivost',
    buildsStatFrom: 'Že od',
    cpuShort: 'Procesor',
    gpuShort: 'Grafična',
    ramShort: 'Pomnilnik',
    storageShort: 'Shramba',
    coolingShort: 'Hlajenje',
    psuShort: 'Napajalnik',
    buildFpsShort: 'Cyberpunk 2077',
    buildFpsLong: 'Ocenjeni FPS',
    buildPowerShort: 'Poraba',
    buildPowerLong: 'Poraba / priporočen napajalnik',
    viewBuild: 'Odpri sestavo',
    viewAll: 'Vse sestave',
    compareFeature: 'Lastnost',
    compareEyebrow: 'DRUGA OB DRUGI',
    compareTitle: 'Primerjaj sestave',

    compareSlot: 'Sestava v stolpcu {number}',
    buildsPriceNote: 'Cene so kataloške cene samo za dele. FPS je ocena za Cyberpunk 2077 pri prikazani nastavitvi.',
    buildsCtaTitle: 'Želiš nekaj drugačnega?',
    buildsCtaText: 'Odpri sestavo v sestavljalniku in zamenjaj katerikoli del ali začni s praznim ohišjem.',
    buildModelLabel: '3D-model sestave {name}',
    buildModelError: '3D-modela ni bilo mogoče naložiti.',
    breadcrumb: 'Drobtine',
    resetView: 'Ponastavi pogled',
    previewModeLabel: 'Način predogleda',
    previewPhoto: 'Foto',
    preview3d: '3D',
    bestFor: 'Najboljše za',
    buildTotalLabel: 'Skupaj s sestavo',
    buildPriceBreakdown: 'Deli {parts} + sestava in nastavitev {setup}',
    recommendedPsuShort: 'Priporočen napajalnik {watts} W',
    compatibilityLabel: 'Združljivost',
    allPartsFit: 'Vsi deli se ujemajo',
    partsNeedCheck: 'Nekatere dele je treba preveriti',
    customizeInBuilder: 'Prilagodi v sestavljalniku',
    copyLink: 'Kopiraj povezavo',
    linkCopied: 'Povezava kopirana',
    copyLinkPrompt: 'Kopiraj to povezavo:',
    customizeHint: 'Ko odpreš sestavljalnik, ta sestava zamenja tvojo trenutno.',
    partsEyebrow: '{count} DELOV',
    partsTitle: 'Kaj je v notranjosti',
    componentsTotal: 'Skupaj komponente',
    highlightsEyebrow: 'ZAKAJ TA SESTAVA',
    highlightsTitle: 'Zasnovana okoli treh idej',
    otherBuildsEyebrow: 'RAZIŠČI NAPREJ',
    otherBuildsTitle: 'Druge sestave',
    browseBuilds: 'Vse pripravljene sestave',
    buildNotFoundTitle: 'Sestave ni mogoče najti',
    buildNotFoundText: 'Ta sestava ne obstaja ali je bila odstranjena. Oglej si druge pripravljene sestave.',
    landingBuildsNote: 'Pripravljene sestave za vsak proračun, vsak del preverjen glede združljivosti.',
    switchToLight: 'Preklopi na svetlo temo',
    switchToDark: 'Preklopi na temno temo',
    localCatalog: 'Lokalni katalog JSON',
    heroTag: 'SESTAVA RAČUNALNIKA · KONFIGURATOR',
    heroTitle: 'Sestavi računalnik po svoje.',
    heroDescription: 'Izberi komponente. Združljivost se preverja sproti.',
    resetBuild: 'Ponastavi sestavo',
    shareBuild: 'Deli sestavo',
    saving: 'Shranjujem…',
    chooseCaseBeforeShare: 'Pred deljenjem sestave izberi ohišje.',
    chooseCaseUnlock: 'Najprej izberi ohišje, da odkleneš izbiro komponent.',
    shareCopied: 'Povezava do sestave je kopirana.',
    shareFailed: 'Povezave do sestave ni bilo mogoče ustvariti.',
    catalogLoading: 'Nalaganje kataloga komponent…',
    components: 'Komponente',
    selectedCount: 'Izbranih: {selected} / {max}',
    caseSelected: 'Ohišje je izbrano',
    startWithCase: 'Začni z ohišjem',
    caseSelectedHint: 'Zdaj dodaj komponente; preverjanje združljivosti poteka sproti.',
    startWithCaseHint: 'Najprej izberi ohišje za preverjanje mer in združljivosti.',
    ready: 'Pripravljeno',
    required: 'Obvezno',
    requiredFirst: 'Najprej izberi',
    locked: 'Zaklenjeno',
    chooseComponent: 'Izberi komponento',
    caseUnlockHint: 'Najprej izberi ohišje, da odkleneš to kategorijo.',
    browseParts: 'Prebrskaj komponente',
    change: 'Zamenjaj',
    chooseCase: 'Izberi ohišje',
    selectCaseFirst: 'Najprej izberi ohišje',
    select: 'Izberi',
    shop: 'Trgovina ↗',
    yourBuild: 'Tvoja sestava',
    buildParts: 'Komponente sestave',
    buildSummary: 'Stanje sestave',
    previewControls: 'Povleci za vrtenje · drsi za povečavo',
    previewModelReady: '3D-MODEL V ŽIVO',
    pcCaseModel: '3D-model ohišja',
    fromCatalog: 'cena v katalogu',
    priceDifference: 'glede na izbrano',
    samePrice: 'Enaka cena kot izbrana',
    livePreview: 'Predogled v živo',
    fpsEstimateTitle: 'Ocena zmogljivosti',
    cyberpunk2077: 'Cyberpunk 2077',
    fpsChooseAll: 'Dodaj vse komponente za oceno FPS te sestave.',
    fpsResolveCompatibility: 'Odpravi težave z združljivostjo za prikaz ocene FPS.',
    fpsUnavailable: 'Ocena FPS za to grafično kartico še ni na voljo.',
    fpsRayTracingOff: 'RT izklopljen',
    fpsDisclaimer:
      'Lokalna ocena GPU, CPE in RAM · Dejanski FPS je odvisen od prizora in nastavitev.',
    canvasLabel: 'Interaktivni 3D-predogled ohišja',
    choosePartsToStart: 'Izberi komponente za začetek sestave.',
    checkingCompatibility: 'Preverjanje združljivosti…',
    compatibleBuild: 'Vse izbrane komponente so združljive.',
    compatibilityProblem: 'Zaznane so težave z združljivostjo.',
    componentsTotal: 'Komponente',
    buildSetup: 'Sestava in priprava',
    total: 'Skupaj',
    estimatedPower: 'Ocenjena poraba',
    powerBarLabel: 'Ocenjena poraba: {power} vatov',
    recommendedPsu: 'Priporočen napajalnik:',
    notSelected: 'Ni izbrano',
    localCompatibilityNote: 'Združljivost se preverja glede na lokalni katalog komponent.',
    searchComponents: 'Iskanje komponent',
    searchPlaceholder: 'Išči komponente…',
    sortComponents: 'Razvrsti komponente',
    recommended: 'Priporočeno',
    priceLow: 'Cena: od najnižje',
    priceHigh: 'Cena: od najvišje',
    chooseCategory: 'Izberi: {category}',
    closePicker: 'Zapri izbiro komponent',
    loadingOptions: 'Nalaganje komponent…',
    noMatchingParts: 'Ni ustreznih komponent.',
    productName: 'Ime',
    buildCountLabel: 'V sestavah',
    buildCountShort: 'sestav',
    ratingLabel: 'Ocena',
    priceLabel: 'Cena',
    doesNotFit: 'Ne ustreza: {reason}',
    catalogFootnote: 'buildlab · konfigurator računalnikov',
    priceFootnote: 'Demo cene v valuti {currency}.',
    categoryCase: 'Ohišje računalnika',
    categoryCpu: 'Procesor',
    categoryMotherboard: 'Matična plošča',
    categoryGpu: 'Grafična kartica',
    categoryRam: 'Pomnilnik',
    categoryStorage: 'Shramba',
    categoryPsu: 'Napajalnik',
    categoryCooler: 'Hladilnik procesorja',
    previewChooseCase: 'Izberi ohišje za prikaz 3D-modela.',
    previewOptimizeModel: 'Ta model ima {size} MB in ga je treba optimizirati.',
    previewNoModel: 'Za to ohišje ni določenega 3D-modela.',
    previewPreparing: 'Priprava 3D-modela…',
    previewLoading: 'Nalaganje 3D-modela · {loaded} MB{total}{progress}',
    previewLoadError: 'Tega 3D-modela ni bilo mogoče naložiti.',
    previewViewerError: '3D-pregledovalnika ni bilo mogoče zagnati. Znova naloži stran.',
    previewNextStep: 'Naprej: {part}',
    previewComplete: 'Sestava je končana',
    previewAssembled: 'Sestavljeno {count}/{total}',
    previewInstalled: 'nameščeno',
    previewExplode: 'Razstavi',
    previewAssemble: 'Sestavi',
  },
};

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
  'Request body must be valid JSON.': 'Vsebina zahteve ni veljaven JSON.',
  'Could not save this build.': 'Sestave ni bilo mogoče shraniti.',
  'Unexpected server error.': 'Prišlo je do nepričakovane napake strežnika.',
  'Local JSON catalog': 'Lokalni katalog JSON',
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
