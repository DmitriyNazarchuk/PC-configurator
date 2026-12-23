# BuildLab PC Builder

**[Open the live demo](https://pc-configurator-rust.vercel.app)**

BuildLab is a PC configurator. Pick parts, see whether they fit together and how much power they draw, look at the build in 3D and share it with a link.

It is built with React, Redux Toolkit, Vite, Three.js and a small Node.js API. The local server and the Vercel functions run the same handlers.

## Features

- **Builder** (`/builder`): eight component categories, a live 3D model that is assembled as parts are added, and an exploded view.
- **Compatibility checks**: CPU socket, case form factor, GPU and cooler clearance, memory type and PSU capacity. Parts that do not fit stay in the list with the reason.
- **Sharing**: a build is encoded in the link, so nothing is stored on the server. Totals and compatibility are recalculated from the catalog when the link is opened.
- **Ready-made builds** (`/builds`) with a 3D model and a side-by-side comparison, and **your own saved builds** (`/my-builds`), kept in the browser.
- **Catalog pages** for components and peripherals, each with a 3D model.
- **Guides** (`/guides`) and hardware headlines read from public RSS feeds.
- Dark and light themes, English and Slovenian, EUR and USD.

## Stack and structure

| Area                | Implementation                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| UI                  | React, CSS, Vite                                                                                                                |
| Client state        | Redux Toolkit                                                                                                                   |
| 3D preview          | Three.js; every part, case and peripheral is modelled in code (`src/models/`), cards are drawn in a web worker (`src/preview/`) |
| API                 | Node.js local server and Vercel functions                                                                                       |
| Catalog             | JSON files under `data/`                                                                                                        |
| Shared domain logic | `lib/catalog.js` and `lib/share-build.js`                                                                                       |
| Pages               | `src/pages/`, picked by path in `src/main.jsx`                                                                                  |
| Texts               | `src/i18n/en.js` and `src/i18n/sl.js`                                                                                           |
| Tests               | `node --test`, files in `tests/`                                                                                                |

The local server and Vercel functions use the same catalog and compatibility helpers. Share IDs encode public catalog IDs and are resolved against the catalog on each request, both locally and on Vercel.

## Run locally

Requirements: Node.js 22.12 or later.

```sh
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. The development command starts the local API and Vite together.

To run the production build locally:

```sh
npm run build
npm start
```

To check the code the way CI does:

```sh
npm run format:check
npm test
npm run build
```

The production server listens on `http://localhost:4173` by default.

## API

| Method | Route               | Purpose                                                                                       |
| ------ | ------------------- | --------------------------------------------------------------------------------------------- |
| `GET`  | `/api/health`       | Service health                                                                                |
| `GET`  | `/api/categories`   | Component categories                                                                          |
| `GET`  | `/api/components`   | Catalog; optional category, search, sort, and selected IDs for per-option compatibility notes |
| `GET`  | `/api/news`         | Hardware headlines for `/guides`, read from public RSS feeds and cached for 30 minutes        |
| `POST` | `/api/builds/check` | Validate component IDs and summarize a build                                                  |
| `POST` | `/api/builds`       | Create a shareable build                                                                      |
| `GET`  | `/api/builds/:id`   | Resolve a shared build                                                                        |

## Deploy to Vercel

Import this repository and use the Vite preset, `npm run build` as the build command, and `dist` as the output directory. No environment variables or database are required for the demo. Vercel publishes the functions under `api/` alongside the frontend.

## Demo data and limitations

Catalog prices and specifications are sample GBP values, not live retailer data. EUR and USD amounts use a fixed approximate conversion from GBP based on the [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) dated 15 December 2026; rates are not fetched live. Compatibility checks cover the properties represented in the local catalog, and power draw and frame rates are estimates. Treat the results as a demo, not purchasing advice.
