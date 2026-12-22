// Slovenian texts: the same articles, sections and blocks as in en.js.
export default {
  'first-build': {
    short: [
      'Najprej določi igre, ločljivost in proračun, šele nato glej posamezne dele.',
      'Pri igralnem računalniku gre največji delež za grafično kartico. Vse drugo izbiraš okoli nje.',
      'Ne varčuj pri napajalniku. Varčuj pri lučkah, naboru čipov in rekordnih hitrostih SSD-ja.',
    ],
    sections: [
      {
        id: 'goal',
        title: 'Začni pri nalogi, ne pri delih',
        body: [
          'Dober računalnik opravi tvoje delo in nima delov, ki jih nikoli ne uporabiš. Zapiši tri stvari: kaj boš poganjal, na katerem monitorju in koliko lahko porabiš, skupaj z monitorjem, tipkovnico in sistemom.',
          {
            list: [
              'Spletne streljačine na hitrem monitorju 1080p potrebujejo hiter procesor prav toliko kot grafično kartico.',
              'Velike igre za enega igralca pri 1440p ali 4K potrebujejo predvsem grafično kartico.',
              'Video, 3D in programiranje potrebujejo procesorska jedra in pomnilnik.',
            ],
          },
        ],
      },
      {
        id: 'budget',
        title: 'Kako razdeliti denar',
        body: [
          'Ti deleži so izhodišče za igralni računalnik, ne pravilo. Pomnilnik in SSD sta trenutno nenavadno draga, zato vzameta več kot pred nekaj leti.',
          {
            table: {
              head: ['Del', 'Delež proračuna', 'Zakaj'],
              rows: [
                ['Grafična kartica', '35–45 %', 'Določa število sličic in ločljivost'],
                ['Procesor', '15–20 %', 'Skrbi za enakomerno število sličic'],
                ['Pomnilnik in SSD', '15–25 %', 'Trenutno draga; vzemi dovolj, ne najhitrejšega'],
                ['Matična plošča', '8–12 %', 'Plačaš priključke in reže, ne hitrosti'],
                ['Napajalnik, ohišje, hladilnik', '15–20 %', 'Preživijo druge dele'],
              ],
            },
          },
        ],
      },
      {
        id: 'order',
        title: 'Vrstni red, ki te reši vračil',
        body: [
          {
            list: [
              'Grafična kartica: za tvojo ločljivost in igre.',
              'Procesor: dovolj močan za to kartico.',
              'Matična plošča: s podnožjem procesorja.',
              'Pomnilnik: dva modula vrste, ki jo plošča podpira.',
              'SSD: en hiter pogon za sistem in igre.',
              'Hladilnik: glede na toploto procesorja.',
              'Ohišje: vanj mora iti vse.',
              'Napajalnik: na koncu, ko poznaš skupno porabo.',
            ],
          },
          'V našem 3D-sestavljalniku je ohišje na prvem mestu, ker druge dele postavljaš vanj. Preverjanja so ista: podnožje, vrsta pomnilnika, dolžina kartice, višina hladilnika in moč.',
        ],
      },
      {
        id: 'later',
        title: 'Kaj lahko počaka',
        body: [
          'Drugi SSD, dodatne ventilatorje in lučke zlahka dodaš pozneje. Tudi procesor na platformi s prihodnostjo lahko zamenjaš čez nekaj let. Za menjavo prešibkega napajalnika ali pretesnega ohišja pa moraš računalnik razstaviti, zato ju izberi enkrat za vselej.',
          {
            note: 'Ne veš, kje začeti? Odpri eno od naših pripravljenih sestav in zamenjaj del ali dva: združljivost se preverja sproti.',
          },
        ],
      },
    ],
  },

  'memory-prices': {
    short: [
      'Pomnilnik je rekordno drag, napovedi pa pravega olajšanja ne obljubljajo pred letom 2028.',
      'Če računalnik potrebuješ zdaj, kupi količino, ki jo potrebuješ, in ne čakaj na razprodajo.',
      'Če že imaš 32 GB, se z nadgradnjo ne mudi.',
    ],
    sections: [
      {
        id: 'now',
        title: 'Koliko stane danes',
        body: [
          'Proizvajalci pomnilnika so tovarne preusmerili k strežnikom za umetno inteligenco, zato ga za domače računalnike ostane manj. To so cene, o katerih so poročali decembra 2026:',
          {
            table: {
              head: ['Kaj', 'Cena', 'Kdaj'],
              rows: [
                [
                  'Najcenejši komplet 32 GB DDR5-6000, Nemčija',
                  'od približno 470 €',
                  '7. december',
                ],
                [
                  'Kingston Fury Beast 32 GB DDR5-6000 CL30, Nemčija',
                  'od 675 € (oktobra 579 €)',
                  '7. december',
                ],
                ['Najcenejši komplet 32 GB DDR5-6000, ZDA', 'približno 430–440 $', '6. december'],
              ],
            },
          },
          'Dražijo se tudi SSD-ji. V vzorcu portala ComputerBase z dne 15. decembra so bile cene SSD-jev v povprečju 8,4 % višje kot novembra, cene pomnilnika pa 5,1 % višje.',
        ],
      },
      {
        id: 'forecast',
        title: 'Kaj pravijo napovedi',
        body: [
          'TrendForce pričakuje, da se bodo pogodbene cene, ki jih plačujejo proizvajalci, ustalile konec leta 2027 in padle leta 2028. Trgovine sledijo z zamikom. Cene posameznih čipov na prostem trgu so že začele padati, vendar to še ni doseglo polic.',
          'Napoved ni obljuba: nekateri proizvajalci opozarjajo, da bo pomnilnika lahko primanjkovalo dlje.',
        ],
      },
      {
        id: 'advice',
        title: 'Kako sestaviti računalnik brez preplačila',
        body: [
          {
            list: [
              'Za nov igralni računalnik vzemi 32 GB, a ne doplačuj za 64 GB »za pozneje«.',
              'Pri tesnem proračunu še vedno zadostuje 16 GB v dveh modulih po 8 GB. Računaj na menjavo kompleta, ne na dodajanje.',
              'DDR5-6000 CL36 namesto CL30 te stane nekaj sličic, ne celotne izkušnje.',
              'Zdaj kupi SSD z 1 TB, če ima plošča prosto režo M.2 za drugega.',
              'Pred »popustom« ceno primerjaj s prejšnjim mesecem: staro ceno pogosto najprej dvignejo.',
            ],
          },
        ],
      },
      {
        id: 'used',
        title: 'Je rabljen pomnilnik dobra zamisel?',
        body: [
          'Da, bolj kot večina rabljenih delov: v pomnilniku se nima kaj obrabiti. Išči komplet, ne posameznih modulov, in čez noč poženi preizkus pomnilnika, dokler ga še lahko vrneš. Pri rabljenem SSD-ju najprej poglej stanje in količino zapisanih podatkov v SMART.',
          {
            note: 'Naš katalog prikazuje predstavitvene cene. Za pomnilnik in SSD-je pred načrtovanjem proračuna preveri pravo trgovino.',
          },
        ],
      },
    ],
  },

  processor: {
    short: [
      'Za igre: 6 sodobnih jeder je dovolj, 8 jeder z velikim predpomnilnikom je udobna izbira.',
      'Za video, 3D in programiranje: najprej štej jedra.',
      'Poglej podnožje: od njega je odvisno, ali boš nadgradil brez nove matične plošče.',
    ],
    sections: [
      {
        id: 'games',
        title: 'Kaj potrebujejo igre',
        body: [
          'Igra redko zaposli več kot osem jeder. Več ji prinesejo hitra jedra in velik predpomnilnik, ker procesor manjkrat čaka na pomnilnik. Zato so čipi s 3D V-Cache, na primer Ryzen 7 7800X3D in 9800X3D, pred procesorji z veliko več jedri.',
          'Višja kot je ločljivost, manjša je razlika. Pri 4K je omejitev običajno grafična kartica in cenejši procesor da skoraj enako število sličic. Pri 1080p z monitorjem 240 Hz je ravno obratno.',
        ],
      },
      {
        id: 'work',
        title: 'Kaj potrebuje delo',
        body: [
          {
            table: {
              head: ['Naloga', 'Išči'],
              rows: [
                ['Pisarna, študij, brskalnik', '6 jeder; vgrajena grafika zadostuje'],
                ['Igre', '6–8 jeder, velik predpomnilnik'],
                ['Igre in pretakanje', '8 jeder; video naj kodira grafična kartica'],
                ['Video, 3D, prevajanje kode', '12 jeder in več, dobro hlajenje'],
              ],
            },
          },
        ],
      },
      {
        id: 'socket',
        title: 'Misli na naslednjo nadgradnjo',
        body: [
          {
            list: [
              'AM5 (Ryzen 7000 in 9000): AMD je obljubil podporo do vključno leta 2029, zato naj bi prihodnji procesor po posodobitvi BIOS-a delal na isti plošči.',
              'LGA1700 (Core 12.–14. generacije): platforma je zaključena, novejšega procesorja zanjo ne bo.',
              'LGA1851 (Core Ultra 200): naslednji namizni čipi Nova Lake prehajajo na novo podnožje LGA1954.',
            ],
          },
          'Če celoten računalnik menjaš vsakih pet ali šest let, podnožje skoraj ni pomembno: kupi, kar je danes za tvoj denar hitrejše.',
        ],
      },
      {
        id: 'details',
        title: 'Drobni tisk, ki šteje',
        body: [
          {
            list: [
              '»F« na koncu Intelovega imena pomeni, da ni vgrajene grafike. Brez grafične kartice ne bo slike.',
              '»K« pri Intelu pomeni, da ga lahko navijaš, vendar le na plošči serije Z.',
              'TDP ni dejanska poraba. Core i5-14600K ima oznako 125 W, pod obremenitvijo pa lahko porabi 181 W.',
              'Pri Core 13. ali 14. generacije najprej namesti najnovejši BIOS: Intel je odpravil težavo z napetostjo, ki je lahko poškodovala te čipe.',
            ],
          },
        ],
      },
    ],
  },

  'graphics-card': {
    short: [
      'Kartico izberi za monitor, ki ga imaš ali ga boš kupil.',
      'Grafični pomnilnik: 8 GB za 1080p, 12 GB za 1440p, 16 GB za 4K ali za več let.',
      'Pred nakupom primerjaj dolžino z ohišjem in porabo z napajalnikom.',
    ],
    sections: [
      {
        id: 'monitor',
        title: 'Začni pri monitorju',
        body: [
          'Slika 4K ima štirikrat več pik kot 1080p, zato ista kartica da zelo različne rezultate. Kartica za 4K na starem monitorju 1080p s 60 Hz je denar, ki ga ne boš videl.',
          {
            table: {
              head: ['Monitor', 'Grafični pomnilnik', 'Iz našega kataloga'],
              rows: [
                ['1080p', '8 GB; za nove igre na najvišjih nastavitvah več', 'GeForce RTX 4060'],
                ['1440p', '12 GB', 'RTX 4070 SUPER, RTX 5070'],
                ['1440p za več let, prvi korak k 4K', '16 GB', 'Radeon RX 9070 XT'],
                ['4K', '16 GB in več', 'GeForce RTX 5080'],
              ],
            },
          },
        ],
      },
      {
        id: 'memory',
        title: 'Zakaj je grafični pomnilnik pomemben',
        body: [
          'Ko teksture ne gredo v grafični pomnilnik, se igra ne upočasni enakomerno. Začne zatikati ali prikazuje zamegljene teksture, čeprav je povprečno število sličic videti v redu. Grafičnega pomnilnika pozneje ne moreš dodati, zato je to edina številka, ki jo je vredno vzeti z rezervo.',
          'Več gigabajtov pa počasnega čipa ne naredi hitrega. Najprej primerjaj teste v svojih igrah, nato pomnilnik.',
        ],
      },
      {
        id: 'features',
        title: 'NVIDIA ali AMD',
        body: [
          {
            list: [
              'Sledenje žarkom: kartice GeForce so pri isti ceni običajno močnejše.',
              'Povečevanje ločljivosti: DLSS deluje v več igrah; FSR 4 na seriji Radeon RX 9000 je po kakovosti blizu.',
              'Delo: veliko programov za 3D in umetno inteligenco potrebuje CUDA, ki jo ima samo NVIDIA.',
              'Čisto število sličic za denar: Radeon je pogosto ugodnejši. Preveri današnje cene.',
            ],
          },
          'Generiranje sličic naredi sliko bolj tekočo, ne pa odzivnejše. Kartice primerjaj po rezultatih brez njega.',
        ],
      },
      {
        id: 'fit',
        title: 'Ali bo šla v ohišje?',
        body: [
          'Kartice istega modela se po velikosti zelo razlikujejo. V našem katalogu je RTX 4060 dolga 227 mm, RTX 5080 pa 360 mm, medtem ko gredo v Cabinet Mid Tower kartice do 340 mm. Odštej še 30 mm, če bo za sprednjo stranico radiator.',
          'Nato preveri moč: proizvajalci za vsako kartico navedejo priporočen napajalnik, na primer 650 W za RTX 5070 in 850 W za RTX 5080.',
          {
            note: 'Sestavljalnik namesto tebe primerja dolžino kartice in skupno porabo ter te opozori, če se kaj ne ujema.',
          },
        ],
      },
    ],
  },

  motherboard: {
    short: [
      'Podnožje, vrsta pomnilnika in velikost se morajo ujemati s procesorjem, pomnilnikom in ohišjem.',
      'Nabor čipov srednjega razreda zadostuje skoraj vsem.',
      'Plačaj reže in priključke, ki jih boš uporabil, ne imena serije.',
    ],
    sections: [
      {
        id: 'match',
        title: 'Tri stvari, ki se morajo ujemati',
        body: [
          {
            table: {
              head: ['Preveri', 'S čim', 'Primeri'],
              rows: [
                ['Podnožje', 'Procesor', 'AM5, LGA1700, LGA1851'],
                ['Vrsta pomnilnika', 'Pomnilnik', 'DDR5 ne gre v režo DDR4 in obratno'],
                ['Velikost', 'Ohišje', 'ATX, mATX, Mini-ITX'],
              ],
            },
          },
          'Majhna plošča gre v veliko ohišje, obratno pa ne. Ohišje Basic Mesh iz našega kataloga na primer sprejme mATX in Mini-ITX, ne pa ATX.',
        ],
      },
      {
        id: 'chipset',
        title: 'Kateri nabor čipov',
        body: [
          'Nabor čipov določa, koliko hitrih pogonov in priključkov USB lahko priklopiš. Iger ne pospeši.',
          {
            list: [
              'AMD: B650 in B850 ustrezata večini in omogočata navijanje. X870 doda priključke.',
              'Intel: nabor serije Z potrebuješ le za navijanje procesorja »K«. Plošče serije B so cenejše.',
            ],
          },
        ],
      },
      {
        id: 'look',
        title: 'Kaj pogledati na plošči',
        body: [
          {
            list: [
              'Reže M.2: dve ali več, da boš pozneje lahko dodal pogon.',
              'Hladilna rebra okoli procesorja: pomembna pri požrešnih čipih, manj pri tistih s 65 W.',
              'Priključki zadaj: preštej svoje naprave in dodaj še dva.',
              'Wi-Fi: vgrajen je cenejši od pozneje kupljenega vmesnika.',
              'Gumb za posodobitev BIOS-a: ploščo lahko posodobiš brez delujočega procesorja.',
              'Priključek USB-C za sprednjo ploščo, če ga ima tvoje ohišje.',
            ],
          },
        ],
      },
      {
        id: 'traps',
        title: 'Pogoste pasti',
        body: [
          'Nekatere reže M.2 in priključki SATA si delijo povezave: ko pogon vstaviš v prvo, se drugi izklopi. To piše v navodilih, ki jih lahko preneseš že pred nakupom.',
          'Plošča, ki je dolgo na zalogi, morda ne pozna novejšega procesorja. V trgovini vprašaj, katera različica BIOS-a je nameščena, ali izberi ploščo z gumbom za posodobitev.',
        ],
      },
    ],
  },

  memory: {
    short: [
      '32 GB je udobna količina za nov igralni računalnik, 16 GB je najmanj.',
      'Dva modula, ne eden in ne štirje.',
      'Po sestavljanju v BIOS-u vklopi EXPO ali XMP. Sicer ne dobiš hitrosti, ki si jo plačal.',
    ],
    sections: [
      {
        id: 'amount',
        title: 'Koliko gigabajtov',
        body: [
          {
            table: {
              head: ['Količina', 'Za koga'],
              rows: [
                ['16 GB', 'Pisarna, študij, večina iger z malo odprtimi programi'],
                ['32 GB', 'Nove igre, pretakanje, fotografije, vsakdanje programiranje'],
                ['64 GB', 'Video 4K, veliki projekti, navidezni računalniki'],
                ['96 GB in več', '3D-prizori in lokalni modeli umetne inteligence'],
              ],
            },
          },
          'Pomnilnik, ki ga ne uporabljaš, ničesar ne pospeši. Če upravitelj opravil pri najtežjem delu kaže 60 %, dodatni gigabajti ne bodo spremenili ničesar.',
        ],
      },
      {
        id: 'numbers',
        title: 'Kaj pomenijo številke',
        body: [
          'DDR5-6000 je hitrost, CL30 pa zakasnitev v ciklih. Občutiš zakasnitev v nanosekundah: 2000 × CL ÷ hitrost. Manj je bolje.',
          {
            table: {
              head: ['Komplet', 'Zakasnitev'],
              rows: [
                ['DDR5-6000 CL30', '10 ns'],
                ['DDR5-6400 CL32', '10 ns'],
                ['DDR5-6000 CL36', '12 ns'],
              ],
            },
          },
          'Za Ryzen na AM5 je DDR5-6000 s CL30–36 običajna zlata sredina. Procesorji s 3D V-Cache so od hitrosti pomnilnika odvisni še manj.',
        ],
      },
      {
        id: 'sticks',
        title: 'Zakaj dva modula',
        body: [
          'Dva modula delujeta v dveh kanalih, zato procesor bere iz obeh hkrati. En sam modul to pasovno širino prepolovi. Štirje težje delujejo hitro: za Ryzen 7 9800X3D AMD navaja DDR5-5600 z dvema moduloma in le DDR5-3600 s štirimi.',
          'Če torej misliš, da boš potreboval 64 GB, takoj kupi 2 × 32 GB, namesto da pozneje dodajaš drugi par. Dva kompleta morda ne bosta delovala skupaj, tudi če imata isto ime.',
          {
            note: 'Na plošči s štirimi režami vstavi modula v drugo in četrto režo od procesorja. Točna mesta so v navodilih.',
          },
        ],
      },
      {
        id: 'check',
        title: 'Pred nakupom',
        body: [
          {
            list: [
              'Vrsta se ujema s ploščo: DDR5 za vse plošče v našem katalogu.',
              'Komplet je na seznamu pomnilnikov na strani tvoje matične plošče.',
              'EXPO za AMD, XMP za Intel. Veliko kompletov ima oboje.',
              'Visoki moduli RGB se lahko dotikajo velikega zračnega hladilnika: primerjaj višini.',
            ],
          },
        ],
      },
    ],
  },

  storage: {
    short: [
      'Vzemi pogon NVMe za režo M.2. Za igre zadostuje PCIe 4.0.',
      '1 TB je najmanj, 2 TB je udobno za več velikih iger.',
      'Prostor in garancija sta pomembnejša od tisočev megabajtov na sekundo.',
    ],
    sections: [
      {
        id: 'type',
        title: 'Katera vrsta',
        body: [
          {
            table: {
              head: ['Vrsta', 'Hitrost, do', 'Čemu je namenjena'],
              rows: [
                ['Trdi disk', 'približno 250 MB/s', 'Arhiv, video, varnostne kopije'],
                ['SSD SATA', 'približno 550 MB/s', 'Starejši računalnik ali drugi pogon'],
                [
                  'NVMe PCIe 4.0',
                  'približno 7000 MB/s',
                  'Sistem in igre: najboljša izbira za večino',
                ],
                ['NVMe PCIe 5.0', '10.000 MB/s in več', 'Stalno delo z ogromnimi datotekami'],
              ],
            },
          },
        ],
      },
      {
        id: 'games',
        title: 'Kaj igre opazijo',
        body: [
          'Veliko manj, kot obljubljajo številke. V primerjavi portala TechSpot se je F1 25 z vseh pogonov PCIe naložil enako hitro, Cyberpunk 2077 pa je shranjeno igro enako hitro naložil s kateregakoli SSD-ja. V nekaterih novih igrah je bil pogon SATA opazno počasnejši, trdi diski pa so bili za več iger slaba izbira.',
          'Skok s trdega diska na katerikoli SSD je ogromen. Skok s PCIe 4.0 na 5.0 je običajno sekunda ali dve.',
        ],
      },
      {
        id: 'inside',
        title: 'Kaj se skriva za ceno',
        body: [
          {
            list: [
              'Pomnilnik TLC ohrani hitrost tudi pri veliko pisanja. QLC je cenejši in se pri dolgem kopiranju upočasni.',
              'Pogon brez lastnega DRAM-a je dober za igre in sistem. Za stalno težko pisanje vzemi takega z DRAM-om.',
              'TBW pove, koliko lahko zapišeš v okviru garancije. Običajna vrednost je 600 TB na 1 TB prostora in domači računalnik jo doseže šele po mnogo letih.',
              'Isti model ima lahko v različnih serijah različne čipe. Poišči nedavni preizkus.',
            ],
          },
        ],
      },
      {
        id: 'install',
        title: 'Vgradnja',
        body: [
          'Glavni pogon vstavi v režo M.2, ki je najbližje procesorju: običajno je najhitrejša. S podloge hladilnega rebra odstrani folijo. Pusti 10–20 % prostora praznega, ker poln SSD piše počasneje.',
          {
            note: 'SSD ni varnostna kopija. Kopijo pomembnih datotek imej na drugem pogonu ali v oblaku.',
          },
        ],
      },
    ],
  },

  'power-supply': {
    short: [
      'Seštej porabo delov in vzemi približno tretjino več.',
      '80 PLUS govori o izkoristku, ne o kakovosti ali varnosti. Preberi preizkus.',
      'Za novo močno kartico izberi napajalnik ATX 3.x z lastnim 16-pinskim kablom.',
    ],
    sections: [
      {
        id: 'watts',
        title: 'Koliko vatov',
        body: [
          'Naš sestavljalnik sešteje porabo vseh delov in jo pomnoži z 1,35. Rezerva pokrije kratke konice grafične kartice, ventilator pa lahko ostane tih.',
          {
            table: {
              head: ['Sestava', 'Poraba', 'Z rezervo', 'Vzemi'],
              rows: [
                ['Ryzen 5 7600 + RTX 4060', '280 W', '400 W', '550–650 W'],
                ['Ryzen 5 7600 + RTX 5070', '415 W', '600 W', '650–750 W'],
                ['Ryzen 7 9800X3D + RTX 5080', '557 W', '800 W', '850 W'],
              ],
            },
          },
          'Ne pojdi pod moč, ki jo priporoča proizvajalec grafične kartice. Napajalnik s 1000 W za računalnik s 400 W ne škodi, a tudi ne koristi.',
        ],
      },
      {
        id: 'badge',
        title: 'Kaj pove oznaka',
        body: [
          '80 PLUS Bronze, Gold in Titanium povedo, koliko moči se izgubi kot toplota. Gold je razumna sredina. O kakovosti napetosti, hrupu in zaščitah oznaka ne pove ničesar, zato poišči neodvisen preizkus točno tega modela in vsaj sedemletno garancijo.',
        ],
      },
      {
        id: 'connector',
        title: 'ATX 3.1 in 16-pinski priključek',
        body: [
          'Močne kartice GeForce se napajajo prek enega 16-pinskega priključka. Prva različica se imenuje 12VHPWR, izboljšana pa 12V-2x6. Kabel je isti, spremenila se je vtičnica, zato kartica ne vleče polne moči, dokler vtič ni do konca noter.',
          {
            list: [
              'Vtič potisni, da klikne. Reže ne sme biti in ob rahlem potegu ne sme popustiti.',
              'Kabla ne upogibaj tik ob vtiču.',
              'Kabel iz napajalnika je boljši od vmesnika z več 8-pinskih vtičev.',
              'Dobrega napajalnika ATX 3.0 ni treba menjati zaradi ATX 3.1.',
            ],
          },
        ],
      },
      {
        id: 'safety',
        title: 'Česa nikoli ne počni',
        body: [
          {
            list: [
              'Ne uporabljaj modularnih kablov drugega napajalnika, tudi če se prilegajo. Razpored nožic je lahko drugačen, to pa skuri pogone in plošče.',
              'Napajalnika ne odpiraj. Nevaren naboj ohrani tudi, ko je izklopljen iz vtičnice.',
              'Za računalnik z grafično kartico ne jemlji brezimnega napajalnika, »priloženega ohišju«.',
            ],
          },
        ],
      },
    ],
  },

  cooling: {
    short: [
      'Dober zračni hladilnik z dvema stolpoma zadostuje za večino igralnih računalnikov.',
      'Vodno hlajenje je smiselno pri vročih procesorjih, malo prostora okoli podnožja ali zaradi videza.',
      'Izmeri ohišje: na višino hladilnika ljudje najpogosteje pozabijo.',
    ],
    sections: [
      {
        id: 'choice',
        title: 'Zrak ali voda',
        body: [
          {
            table: {
              head: ['', 'Zrak', 'Voda (AIO)'],
              rows: [
                ['Cena', 'Nižja', 'Višja'],
                ['Kaj se lahko pokvari', 'Le ventilator', 'Ventilatorji in črpalka'],
                ['Življenjska doba', 'Deset let in več z novimi ventilatorji', 'Običajno 5–7 let'],
                ['Kje zmaga', 'Preprostost in cena', 'Procesorji, ki porabijo 200 W in več'],
              ],
            },
          },
          'Radiator 240 mm je približno na ravni velikega zračnega hladilnika. Pravi korak navzgor je 360 mm.',
        ],
      },
      {
        id: 'enough',
        title: 'Koliko je dovolj',
        body: [
          {
            list: [
              'Ryzen 5 7600: katerikoli spodoben stolpni hladilnik.',
              'Ryzen 7 7800X3D in 9800X3D: stolp z dvema ventilatorjema. V igrah porabita malo.',
              'Core i5-14600K: velik hladilnik z dvema stolpoma ali radiator 240 mm.',
              'Core Ultra 7 265K pod stalno obremenitvijo: radiator 360 mm.',
            ],
          },
          'Sodobni procesorji višajo hitrost, dokler ne dosežejo omejitve, zato 80–90 °C v težkem testu ni okvara. Raje poglej temperaturo v svojih igrah.',
        ],
      },
      {
        id: 'fit',
        title: 'Ali bo šel v ohišje?',
        body: [
          'Hladilniki v našem katalogu so visoki 157, 160 in 165 mm. V Cabinet Mid Tower gre do 160 mm, zato Noctua NH-D15 ne gre vanj. Pri ohišju Basic Mesh s 155 mm se stranica ne zapre z nobenim od treh in rešitev je radiator.',
          {
            list: [
              'Preveri, ali je v škatli nosilec za tvoje podnožje.',
              'Višino ventilatorja primerjaj z visokimi moduli pomnilnika.',
              'Pri radiatorju preveri dolžino in debelino skupaj z ventilatorji.',
            ],
          },
        ],
      },
      {
        id: 'mount',
        title: 'Pravilna namestitev',
        body: [
          'Najboljše mesto za radiator je vrh ohišja ali sprednja stran s cevmi spodaj. Črpalka mora biti nižje od najvišje točke radiatorja, da se zrak nabira tam in ne v črpalki.',
          {
            note: 'S podnožja hladilnika odstrani zaščitno folijo. To je najpogostejši razlog, da se nov računalnik pregreva.',
          },
        ],
      },
    ],
  },

  case: {
    short: [
      'Preveri tri številke: velikost plošče, dolžino kartice in višino hladilnika.',
      'Mrežasta sprednja stran je hladnejša in tišja od polnega stekla ali plastike.',
      'Vzemi nekaj centimetrov rezerve: naslednja grafična kartica najbrž ne bo krajša.',
    ],
    sections: [
      {
        id: 'size',
        title: 'Tri številke',
        body: [
          {
            table: {
              head: ['Ohišje iz našega kataloga', 'Plošče do', 'Kartica, do', 'Hladilnik, do'],
              rows: [
                ['Basic Mesh', 'mATX', '320 mm', '155 mm'],
                ['Cabinet Mid Tower', 'ATX', '340 mm', '160 mm'],
                ['Panoramic Gaming', 'ATX', '360 mm', '165 mm'],
                ['Showcase Tower', 'ATX', '390 mm', '180 mm'],
                ['O11-Style Panoramic', 'ATX', '420 mm', '167 mm'],
              ],
            },
          },
          'Proizvajalci navajajo dolžino kartice za prazno ohišje. Radiator z ventilatorji za sprednjo stranico vzame približno 55 mm.',
        ],
      },
      {
        id: 'air',
        title: 'Zrak potrebuje pot noter in ven',
        body: [
          'Zrak vstopa spredaj ali spodaj, izstopa pa zadaj in zgoraj. Za večino sestav zadostujejo dva ali trije ventilatorji za vstop in eden za izstop. Če noter pride malo več zraka kot ven, skozi reže pride manj prahu.',
          {
            list: [
              'Pri stekleni sprednji strani poišči odprtine ob strani ali spodaj. Pri panoramskih ohišjih zrak običajno prihaja od tam.',
              'Prašni filtri naj se snamejo brez orodja.',
              'Veliki ventilatorji 140 mm isto količino zraka premikajo tišje kot 120-milimetrski.',
            ],
          },
        ],
      },
      {
        id: 'comfort',
        title: 'Kar opaziš vsak dan',
        body: [
          {
            list: [
              'Priključki spredaj: USB-C in vsaj dva navadna.',
              'Vsaj 20 mm za nosilcem plošče, da gredo kabli noter in se stranica zapre.',
              'Teža: veliko stekleno ohišje tudi prazno tehta več kot 10 kg.',
              'Kje bo stalo: na tleh potrebuje filtre spodaj, na mizi ga boš bolj slišal.',
            ],
          },
        ],
      },
      {
        id: 'vertical',
        title: 'Se pokončna kartica splača?',
        body: [
          'Videti je dobro in težka kartica se ne povesi. Vendar ventilatorji potrebujejo zrak: če je do stekla manj kot 3–4 cm, je kartica toplejša in glasnejša. Izberi ohišje, ki je za to narejeno, z lastnim nosilcem in podaljškom.',
          {
            note: 'V 3D-sestavljalniku lahko vsako ohišje obrneš in vanj postaviš svoje dele, še preden karkoli kupiš.',
          },
        ],
      },
    ],
  },
};
