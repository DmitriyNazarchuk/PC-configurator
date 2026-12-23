// A section body is a list of blocks: a string is a paragraph; otherwise { list }, { table } or
// { note }. sl.js has the same articles with the same sections and blocks.
export default {
  'first-build': {
    short: [
      'Decide on the games, the resolution and the budget before you look at any part.',
      'For gaming, the graphics card gets the largest share. Everything else is chosen around it.',
      'Do not save on the power supply. Save on lighting, the chipset and record SSD speeds.',
    ],
    sections: [
      {
        id: 'goal',
        title: 'Start with the job, not the parts',
        body: [
          'A good PC is one that does your job without parts you never use. Write down three things: what you will run, on which monitor, and how much you can spend, including the monitor, keyboard and system.',
          {
            list: [
              'Online shooters on a fast 1080p monitor need a quick processor as much as a graphics card.',
              'Big single-player games at 1440p or 4K need a graphics card first.',
              'Video, 3D and code need processor cores and memory.',
            ],
          },
        ],
      },
      {
        id: 'budget',
        title: 'How to split the money',
        body: [
          'These shares are a starting point for a gaming PC, not a rule. Memory and storage are unusually expensive at the moment, so they take more than they did a couple of years ago.',
          {
            table: {
              head: ['Part', 'Share of the budget', 'Why'],
              rows: [
                ['Graphics card', '35–45%', 'It decides the frame rate and the resolution'],
                ['Processor', '15–20%', 'It holds the frame rate steady'],
                ['Memory and SSD', '15–25%', 'Expensive right now; take enough, not the fastest'],
                ['Motherboard', '8–12%', 'You pay for ports and slots, not for speed'],
                ['Power supply, case, cooler', '15–20%', 'They outlive the other parts'],
              ],
            },
          },
        ],
      },
      {
        id: 'order',
        title: 'The order that saves you from returns',
        body: [
          {
            list: [
              'Graphics card: for your resolution and games.',
              'Processor: strong enough for that card.',
              'Motherboard: with the socket of the processor.',
              'Memory: two sticks of the type the board supports.',
              'SSD: one fast drive for the system and games.',
              'Cooler: for the heat of the processor.',
              'Case: every part has to fit inside.',
              'Power supply: last, when you know the total draw.',
            ],
          },
          'In our 3D builder the case comes first, because the other parts are placed inside it. The checks are the same: socket, memory type, card length, cooler height and power.',
        ],
      },
      {
        id: 'later',
        title: 'What can wait',
        body: [
          'A second SSD, extra fans and lighting are easy to add later. A processor on a platform with a future can also be replaced in a few years. Replacing a weak power supply or a cramped case means taking the PC apart, so choose those once.',
          {
            note: 'Not sure where to start? Open one of our ready-made builds and change a part or two: compatibility is checked as you go.',
          },
        ],
      },
    ],
  },

  'memory-prices': {
    short: [
      'Memory is at a record high, and forecasts do not promise real relief before 2028.',
      'If you need a PC now, buy the amount you need and do not wait for a sale.',
      'If your PC already has 32 GB, there is no reason to upgrade in a hurry.',
    ],
    sections: [
      {
        id: 'now',
        title: 'What it costs today',
        body: [
          'Memory makers put their factories to work for AI servers, and less is left for home PCs. These are the prices reported in December 2026:',
          {
            table: {
              head: ['What', 'Price', 'When'],
              rows: [
                ['Cheapest 32 GB DDR5-6000 kit, Germany', 'from about €470', '7 December'],
                [
                  'Kingston Fury Beast 32 GB DDR5-6000 CL30, Germany',
                  'from €675 (€579 in October)',
                  '7 December',
                ],
                ['Cheapest 32 GB DDR5-6000 kit, USA', 'about $430–440', '6 December'],
              ],
            },
          },
          'SSDs are rising too. In the ComputerBase sample of 15 December, SSD prices were on average 8.4% higher than in November, and memory was 5.1% higher.',
        ],
      },
      {
        id: 'forecast',
        title: 'What the forecasts say',
        body: [
          'TrendForce expects the contract prices that manufacturers pay to level off in late 2027 and fall in 2028. Shops follow with a delay. The price of single chips on the open market has already started to fall, but this has not reached the shelves.',
          'A forecast is not a promise: some manufacturers warn that memory may stay short for longer.',
        ],
      },
      {
        id: 'advice',
        title: 'How to build without overpaying',
        body: [
          {
            list: [
              'Take 32 GB for a new gaming PC, but do not pay extra for 64 GB “for later”.',
              'On a tight budget, 16 GB as two sticks of 8 GB still works. Plan to replace the kit, not to add to it.',
              'DDR5-6000 CL36 instead of CL30 costs a few frames, not the whole experience.',
              'Buy a 1 TB SSD now if the board has a free M.2 slot for a second one.',
              'Compare the price with last month before a “discount”: the old price is often raised first.',
            ],
          },
        ],
      },
      {
        id: 'used',
        title: 'Is used memory a good idea?',
        body: [
          'Yes, more than most used parts: memory has nothing to wear out. Ask for a kit, not for single sticks, and run a memory test overnight before the return period ends. With a used SSD, look at the health and the amount written in its SMART data first.',
          {
            note: 'Our catalog shows demo prices. For memory and SSDs, check a real shop before you plan the budget.',
          },
        ],
      },
    ],
  },

  processor: {
    short: [
      'For games: 6 modern cores are enough, 8 cores with a large cache are the comfortable choice.',
      'For video, 3D and code: count the cores first.',
      'Look at the socket: it decides whether you can upgrade without a new motherboard.',
    ],
    sections: [
      {
        id: 'games',
        title: 'What games need',
        body: [
          'A game rarely keeps more than eight cores busy. It gains more from fast cores and a large cache, because the processor waits for memory less often. That is why chips with 3D V-Cache, such as the Ryzen 7 7800X3D and 9800X3D, are ahead of processors with many more cores.',
          'The higher the resolution, the smaller the difference. At 4K the graphics card is usually the limit, and a cheaper processor gives almost the same frame rate. At 1080p with a 240 Hz monitor it is the other way round.',
        ],
      },
      {
        id: 'work',
        title: 'What work needs',
        body: [
          {
            table: {
              head: ['Task', 'Look for'],
              rows: [
                ['Office, study, browser', '6 cores; built-in graphics are enough'],
                ['Games', '6–8 cores, large cache'],
                ['Games and streaming', '8 cores; let the graphics card encode the video'],
                ['Video, 3D, compiling', '12 cores and more, good cooling'],
              ],
            },
          },
        ],
      },
      {
        id: 'socket',
        title: 'Think about the next upgrade',
        body: [
          {
            list: [
              'AM5 (Ryzen 7000 and 9000): AMD has promised to support it through 2029, so a future processor should fit the same board after a BIOS update.',
              'LGA1700 (Core 12th–14th gen): the platform is complete, with nothing newer to move to.',
              'LGA1851 (Core Ultra 200): the next desktop chips, Nova Lake, move to the new LGA1954 socket.',
            ],
          },
          'If you change the whole PC every five or six years, the socket hardly matters: buy what is faster for your money today.',
        ],
      },
      {
        id: 'details',
        title: 'Small letters that matter',
        body: [
          {
            list: [
              'An “F” at the end of an Intel name means no built-in graphics. Without a graphics card there will be no picture.',
              '“K” on Intel means it can be overclocked, but only on a Z-series board.',
              'TDP is not the real power draw. The Core i5-14600K is marked 125 W, and can take 181 W under load.',
              'For a 13th or 14th gen Core, install the latest BIOS first: Intel fixed a voltage problem that could damage these chips.',
            ],
          },
        ],
      },
    ],
  },

  'graphics-card': {
    short: [
      'Choose the card for the monitor you have or are about to buy.',
      'Video memory: 8 GB for 1080p, 12 GB for 1440p, 16 GB for 4K or for many years.',
      'Before you pay, compare the length with the case and the power with the power supply.',
    ],
    sections: [
      {
        id: 'monitor',
        title: 'Start with the monitor',
        body: [
          'A 4K picture has four times as many pixels as 1080p, so the same card gives very different results. A card for 4K connected to an old 1080p, 60 Hz monitor is money you will not see.',
          {
            table: {
              head: ['Monitor', 'Video memory', 'From our catalog'],
              rows: [
                ['1080p', '8 GB; more for new games on ultra', 'GeForce RTX 4060'],
                ['1440p', '12 GB', 'RTX 4070 SUPER, RTX 5070'],
                ['1440p for years, first step to 4K', '16 GB', 'Radeon RX 9070 XT'],
                ['4K', '16 GB and more', 'GeForce RTX 5080'],
              ],
            },
          },
        ],
      },
      {
        id: 'memory',
        title: 'Why video memory matters',
        body: [
          'When textures do not fit in video memory, the game does not slow down evenly. It stutters or shows blurry textures, even if the average frame rate looks fine. You cannot add video memory later, so this is the one number to take with a reserve.',
          'More gigabytes do not make a slow chip fast, though. First compare tests in your games, then the memory.',
        ],
      },
      {
        id: 'features',
        title: 'NVIDIA or AMD',
        body: [
          {
            list: [
              'Ray tracing: GeForce cards are usually stronger at the same price.',
              'Upscaling: DLSS works in more games; FSR 4 on the Radeon RX 9000 series is close in quality.',
              'Work: many 3D and AI programs need CUDA, which only NVIDIA has.',
              'Plain frame rate for the money: Radeon is often the better deal. Check today’s prices.',
            ],
          },
          'Frame generation makes the picture smoother but not more responsive. Compare cards by their results without it.',
        ],
      },
      {
        id: 'fit',
        title: 'Will it fit?',
        body: [
          'Cards of the same model differ a lot in size. In our catalog the RTX 4060 is 227 mm long and the RTX 5080 is 360 mm, while the Cabinet Mid Tower takes cards up to 340 mm. Subtract another 30 mm if a radiator goes behind the front panel.',
          'Then check the power: manufacturers name a recommended power supply for each card, for example 650 W for the RTX 5070 and 850 W for the RTX 5080.',
          {
            note: 'The builder compares card length and total power draw for you and warns you when something does not match.',
          },
        ],
      },
    ],
  },

  motherboard: {
    short: [
      'Socket, memory type and size must match the processor, the memory and the case.',
      'A mid-range chipset is enough for almost everyone.',
      'Pay for the slots and ports you will use, not for the series name.',
    ],
    sections: [
      {
        id: 'match',
        title: 'Three things that must match',
        body: [
          {
            table: {
              head: ['Check', 'With what', 'Examples'],
              rows: [
                ['Socket', 'Processor', 'AM5, LGA1700, LGA1851'],
                ['Memory type', 'Memory', 'DDR5 does not fit a DDR4 slot, and the other way round'],
                ['Size', 'Case', 'ATX, mATX, Mini-ITX'],
              ],
            },
          },
          'A small board fits a large case, but not the other way round. The Basic Mesh case in our catalog, for example, takes mATX and Mini-ITX, but not ATX.',
        ],
      },
      {
        id: 'chipset',
        title: 'Which chipset',
        body: [
          'The chipset decides how many fast drives and USB ports you can connect. It does not make games faster.',
          {
            list: [
              'AMD: B650 and B850 suit most people and allow overclocking. X870 adds ports.',
              'Intel: you need a Z-series chipset only to overclock a “K” processor. B-series boards are cheaper.',
            ],
          },
        ],
      },
      {
        id: 'look',
        title: 'What to look at on the board',
        body: [
          {
            list: [
              'M.2 slots: two or more, so that you can add a drive later.',
              'Heatsinks around the processor: important for power-hungry chips, less so for 65 W ones.',
              'Ports at the back: count your devices, and add a couple.',
              'Wi-Fi: cheaper built in than as an adapter bought later.',
              'A BIOS update button: lets you update the board without a working processor.',
              'A USB-C connector for the front panel, if your case has that port.',
            ],
          },
        ],
      },
      {
        id: 'traps',
        title: 'Common traps',
        body: [
          'Some M.2 and SATA ports share lanes: put a drive in one, and the other turns off. This is written in the manual, which you can download before buying.',
          'A board that has been in stock for a long time may not know a newer processor. Ask the shop which BIOS version is installed, or choose a board with the update button.',
        ],
      },
    ],
  },

  memory: {
    short: [
      '32 GB is the comfortable amount for a new gaming PC, 16 GB is the minimum.',
      'Two sticks, not one and not four.',
      'After building, turn on EXPO or XMP in the BIOS. Otherwise you do not get the speed you paid for.',
    ],
    sections: [
      {
        id: 'amount',
        title: 'How many gigabytes',
        body: [
          {
            table: {
              head: ['Amount', 'For whom'],
              rows: [
                ['16 GB', 'Office, study, most games with few programs open'],
                ['32 GB', 'New games, streaming, photos, everyday code'],
                ['64 GB', '4K video, large projects, virtual machines'],
                ['96 GB and more', '3D scenes and local AI models'],
              ],
            },
          },
          'Memory you do not use does not speed anything up. If the Task Manager shows 60% in your heaviest work, more gigabytes will change nothing.',
        ],
      },
      {
        id: 'numbers',
        title: 'What the numbers mean',
        body: [
          'DDR5-6000 is the speed, and CL30 is the delay in cycles. What you feel is the delay in nanoseconds: 2000 × CL ÷ speed. The smaller, the better.',
          {
            table: {
              head: ['Kit', 'Delay'],
              rows: [
                ['DDR5-6000 CL30', '10 ns'],
                ['DDR5-6400 CL32', '10 ns'],
                ['DDR5-6000 CL36', '12 ns'],
              ],
            },
          },
          'For Ryzen on AM5, DDR5-6000 with CL30–36 is the usual sweet spot. Processors with 3D V-Cache depend on memory speed even less.',
        ],
      },
      {
        id: 'sticks',
        title: 'Why two sticks',
        body: [
          'Two sticks work in two channels, so the processor reads from both at once. One stick halves this bandwidth. Four sticks are harder to run fast: for the Ryzen 7 9800X3D, AMD lists DDR5-5600 with two sticks and only DDR5-3600 with four.',
          'So if you think you will need 64 GB, buy 2 × 32 GB at once instead of adding a second pair. Two kits may not work together, even if they have the same name.',
          {
            note: 'On a board with four slots, put the two sticks in the second and fourth slot from the processor. The manual shows the exact places.',
          },
        ],
      },
      {
        id: 'check',
        title: 'Before you buy',
        body: [
          {
            list: [
              'The type matches the board: DDR5 for all boards in our catalog.',
              'The kit is on the memory list on the page of your motherboard.',
              'EXPO for AMD, XMP for Intel. Many kits have both.',
              'High RGB sticks can touch a large air cooler: compare the heights.',
            ],
          },
        ],
      },
    ],
  },

  storage: {
    short: [
      'Take an NVMe drive in the M.2 slot. For games, PCIe 4.0 is enough.',
      '1 TB is the minimum, 2 TB is comfortable for several big games.',
      'Capacity and warranty matter more than thousands of megabytes per second.',
    ],
    sections: [
      {
        id: 'type',
        title: 'Which type',
        body: [
          {
            table: {
              head: ['Type', 'Speed, up to', 'What it is for'],
              rows: [
                ['Hard drive', 'about 250 MB/s', 'Archive, video, backups'],
                ['SATA SSD', 'about 550 MB/s', 'An older PC or a second drive'],
                ['NVMe PCIe 4.0', 'about 7,000 MB/s', 'System and games: the best choice for most'],
                ['NVMe PCIe 5.0', '10,000 MB/s and more', 'Constant work with huge files'],
              ],
            },
          },
        ],
      },
      {
        id: 'games',
        title: 'What games notice',
        body: [
          'Much less than the numbers promise. In TechSpot’s comparison, F1 25 loaded equally fast from every PCIe drive, and Cyberpunk 2077 reloaded a save equally fast from any SSD. In some new games a SATA drive was clearly slower, and hard drives were a poor choice for several of them.',
          'The jump from a hard drive to any SSD is huge. The jump from PCIe 4.0 to 5.0 is usually a second or two.',
        ],
      },
      {
        id: 'inside',
        title: 'What hides behind the price',
        body: [
          {
            list: [
              'TLC memory keeps its speed when you write a lot. QLC is cheaper and slows down on long copies.',
              'A drive without its own DRAM is fine for games and the system. For constant heavy writing, take one with DRAM.',
              'TBW is how much you can write under warranty. 600 TB per 1 TB of capacity is a normal value, and a home PC takes many years to reach it.',
              'The same model can have different chips inside in different batches. Look for a recent review.',
            ],
          },
        ],
      },
      {
        id: 'install',
        title: 'Installing it',
        body: [
          'Put the main drive in the M.2 slot closest to the processor: it is usually the fastest one. Remove the film from the heatsink pad. Leave 10–20% of the space free, because a full SSD writes more slowly.',
          {
            note: 'An SSD is not a backup. Keep a copy of important files on another drive or in the cloud.',
          },
        ],
      },
    ],
  },

  'power-supply': {
    short: [
      'Add up the draw of the parts and take about a third more.',
      '80 PLUS is about efficiency, not about quality or safety. Read a review.',
      'For a new powerful card, choose an ATX 3.x unit with its own 16-pin cable.',
    ],
    sections: [
      {
        id: 'watts',
        title: 'How many watts',
        body: [
          'Our builder adds up the draw of all parts and multiplies it by 1.35. The reserve covers short peaks of the graphics card, and lets the fan stay quiet.',
          {
            table: {
              head: ['Build', 'Draw', 'With reserve', 'Take'],
              rows: [
                ['Ryzen 5 7600 + RTX 4060', '280 W', '400 W', '550–650 W'],
                ['Ryzen 5 7600 + RTX 5070', '415 W', '600 W', '650–750 W'],
                ['Ryzen 7 9800X3D + RTX 5080', '557 W', '800 W', '850 W'],
              ],
            },
          },
          'Do not go below the wattage that the maker of the graphics card recommends. A 1000 W unit for a 400 W PC does no harm, but brings no benefit either.',
        ],
      },
      {
        id: 'badge',
        title: 'What the badge says',
        body: [
          '80 PLUS Bronze, Gold and Titanium show how much power is lost as heat. Gold is the reasonable middle. The badge says nothing about voltage quality, noise or protection, so look for an independent test of the exact model and a warranty of seven years or more.',
        ],
      },
      {
        id: 'connector',
        title: 'ATX 3.1 and the 16-pin plug',
        body: [
          'Powerful GeForce cards get their power through one 16-pin plug. The first version is called 12VHPWR, the improved one 12V-2x6. The cable is the same; the socket has changed, so the card does not draw full power until the plug is fully in.',
          {
            list: [
              'Push the plug in until it clicks. There should be no gap, and it should not come out when you pull lightly.',
              'Do not bend the cable right at the plug.',
              'A cable from the power supply is better than an adapter from several 8-pin plugs.',
              'A good ATX 3.0 unit does not have to be replaced because of ATX 3.1.',
            ],
          },
        ],
      },
      {
        id: 'safety',
        title: 'What never to do',
        body: [
          {
            list: [
              'Do not use modular cables from another power supply, even if they fit. The pins may be wired differently, and this burns drives and boards.',
              'Do not open the power supply. It holds a dangerous charge even when unplugged.',
              'Do not take a nameless unit “included with the case” for a PC with a graphics card.',
            ],
          },
        ],
      },
    ],
  },

  cooling: {
    short: [
      'A good air cooler with two towers is enough for most gaming PCs.',
      'Liquid cooling makes sense for hot processors, small space around the socket, or for looks.',
      'Measure the case: the height of the cooler is what people forget most often.',
    ],
    sections: [
      {
        id: 'choice',
        title: 'Air or liquid',
        body: [
          {
            table: {
              head: ['', 'Air', 'Liquid (AIO)'],
              rows: [
                ['Price', 'Lower', 'Higher'],
                ['What can fail', 'Only the fan', 'Fans and pump'],
                ['Lifetime', 'Ten years and more with new fans', 'Usually 5–7 years'],
                ['Where it wins', 'Simplicity and price', 'Processors that draw 200 W and more'],
              ],
            },
          },
          'A 240 mm radiator is roughly at the level of a large air cooler. The clear step up is 360 mm.',
        ],
      },
      {
        id: 'enough',
        title: 'How much is enough',
        body: [
          {
            list: [
              'Ryzen 5 7600: any decent tower.',
              'Ryzen 7 7800X3D and 9800X3D: a tower with two fans. They draw little power in games.',
              'Core i5-14600K: a large two-tower cooler or a 240 mm radiator.',
              'Core Ultra 7 265K under constant load: a 360 mm radiator.',
            ],
          },
          'Modern processors raise their speed until they reach a limit, so 80–90 °C in a heavy test is not a failure. Look at the temperature in your games instead.',
        ],
      },
      {
        id: 'fit',
        title: 'Will it fit?',
        body: [
          'The coolers in our catalog are 157, 160 and 165 mm high. The Cabinet Mid Tower takes up to 160 mm, so the Noctua NH-D15 does not fit. In the Basic Mesh, with its 155 mm, none of the three will close, and a radiator is the way out.',
          {
            list: [
              'Check that the box includes the mount for your socket.',
              'Compare the fan height with tall memory sticks.',
              'For a radiator, check its length and thickness together with the fans.',
            ],
          },
        ],
      },
      {
        id: 'mount',
        title: 'Mounting it right',
        body: [
          'The best place for a radiator is the top of the case, or the front with the tubes at the bottom. The pump must be lower than the highest point of the radiator, so that air collects there and not in the pump.',
          {
            note: 'Remove the protective film from the base of the cooler. It is the most common reason for a new PC that overheats.',
          },
        ],
      },
    ],
  },

  case: {
    short: [
      'Check three numbers: board size, card length and cooler height.',
      'A mesh front is cooler and quieter than solid glass or plastic.',
      'Take a few centimetres of reserve: the next graphics card will hardly be shorter.',
    ],
    sections: [
      {
        id: 'size',
        title: 'Three numbers',
        body: [
          {
            table: {
              head: ['Case from our catalog', 'Boards up to', 'Card, up to', 'Cooler, up to'],
              rows: [
                ['Basic Mesh', 'mATX', '320 mm', '155 mm'],
                ['Cabinet Mid Tower', 'ATX', '340 mm', '160 mm'],
                ['Panoramic Gaming', 'ATX', '360 mm', '165 mm'],
                ['Showcase Tower', 'ATX', '390 mm', '180 mm'],
                ['O11-Style Panoramic', 'ATX', '420 mm', '167 mm'],
              ],
            },
          },
          'Manufacturers give the card length for an empty case. A radiator with fans behind the front panel takes about 55 mm of it.',
        ],
      },
      {
        id: 'air',
        title: 'Air needs a way in and a way out',
        body: [
          'Air goes in at the front or the bottom, and out at the back and the top. Two or three fans in and one out are enough for most builds. When a little more air goes in than out, less dust gets in through the gaps.',
          {
            list: [
              'With a glass front, look for openings at the side or the bottom. In panoramic cases, air usually comes from there.',
              'Dust filters should come out without tools.',
              'Large 140 mm fans move the same air more quietly than 120 mm ones.',
            ],
          },
        ],
      },
      {
        id: 'comfort',
        title: 'Things you notice every day',
        body: [
          {
            list: [
              'Ports on the front: USB-C and at least two ordinary ones.',
              'At least 20 mm behind the board tray, so that the cables fit and the panel closes.',
              'Weight: a large glass case weighs over 10 kg even when empty.',
              'Where it will stand: on the floor it needs filters at the bottom, on the desk you will hear it better.',
            ],
          },
        ],
      },
      {
        id: 'vertical',
        title: 'Is a vertical card worth it?',
        body: [
          'It looks good, and a heavy card does not sag. But the fans need air: if there is less than 3–4 cm between them and the glass, the card gets hotter and louder. Choose a case made for it, with its own mount and riser cable.',
          {
            note: 'You can turn every case in the 3D builder and put your parts inside before you buy anything.',
          },
        ],
      },
    ],
  },
};
