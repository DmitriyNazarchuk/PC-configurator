# BuildLab PC Builder

**[Open the live demo](https://pc-configurator-rust.vercel.app)**

BuildLab is a browser-based PC configurator with a landing page and animated exploded PC illustration. Choose components, review compatibility warnings and estimated power use, preview the selected case in 3D, and share a build with a link.

The project is built with React, Redux Toolkit, Vite, Three.js, and a small Node.js API. The same catalog and compatibility logic power the local server and the Vercel API functions.

## Features

- Build a PC from eight component categories, starting with a case.
- Check CPU and motherboard sockets, motherboard and case form factors, GPU and cooler clearance, memory type, cooler socket support, and estimated PSU capacity.
- See every component option; incompatible parts show the conflict they would introduce.
- Search and sort the local component catalog.
- View an interactive Three.js preview of supported PC cases.
- Keep the current selection in browser storage and share builds by URL.
- Recalculate totals and compatibility on the server before returning a build.
- Switch between dark and light themes, English and Slovenian, and EUR and USD.
- Explore the landing page and start a fresh build from its primary call to action.

## Stack and structure

| Area | Implementation |
| --- | --- |
| UI | React, CSS, Vite |
| Client state | Redux Toolkit |
| 3D preview | Three.js; every part, case and peripheral is modelled in code (`src/models/`) |
| API | Node.js local server and Vercel functions |
| Catalog | JSON files under `data/` |
| Shared domain logic | `lib/catalog.js` and `lib/share-build.js` |

The local server and Vercel functions use the same catalog and compatibility helpers. Share IDs encode public catalog IDs and are resolved against the catalog on each request, both locally and on Vercel.

## Run locally

Requirements: Node.js 22.12 or later and pnpm.

```sh
pnpm install
pnpm dev
```

Open `http://127.0.0.1:5173`. The development command starts the local API and Vite together.

To run the production build locally:

```sh
pnpm build
pnpm start
```

The production server listens on `http://localhost:4173` by default.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health |
| `GET` | `/api/categories` | Component categories |
| `GET` | `/api/components` | Catalog; optional category, search, sort, and selected IDs for per-option compatibility notes |
| `GET` | `/api/news` | Hardware headlines for `/guides`, read from public RSS feeds and cached for 30 minutes |
| `POST` | `/api/builds/check` | Validate component IDs and summarize a build |
| `POST` | `/api/builds` | Create a shareable build |
| `GET` | `/api/builds/:id` | Resolve a shared build |

## Deploy to Vercel

Import this repository and use the Vite preset, `pnpm build` as the build command, and `dist` as the output directory. No environment variables or database are required for the demo. Vercel publishes the functions under `api/` alongside the frontend.

## Demo data and limitations

Catalog prices and specifications are sample GBP values, not live retailer data. EUR and USD amounts use a fixed approximate conversion from GBP based on the [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) dated 15 December 2026; rates are not fetched live. Compatibility checks cover the properties represented in the local catalog, and power draw is an estimate. Treat the results as a demo, not purchasing advice.
