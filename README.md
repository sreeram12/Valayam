# Valayam

Time-boxed city exploration for travellers: pick a starting point, a transport mode
(walk / bike / e-bike / scooter) and an exact time budget (30 min – 6 h), and the app
generates a return-to-start loop that fits the time — with realistic stop durations,
ticket costs, hills and weather considered, and re-planning if you linger.

**Promise:** "Back on time, even if you linger."

## Status

Web MVP / private beta. 18 cities (San Francisco, New York, Los Angeles, Chicago,
Boston, Seattle, Washington D.C., Miami, Las Vegas, New Orleans, Austin, San Diego,
Paris, London, Rome, Barcelona, Amsterdam, Tokyo). No account, no backend yet —
all data is curated in the client, personal starting points live in localStorage.
Responsive: phone layout (bottom sheet) and a laptop/desktop layout
(sidebar + full-height map) at ≥1024px from the same codebase.

## Running it locally

The app is a **React + TypeScript SPA built with Vite**.

**Prerequisites:** Node.js 20+ (current LTS is fine) and npm. No API keys or
environment variables are needed — the frontend calls only public services
(Open-Meteo for weather, FOSSGIS/OSRM for routing, Overpass for construction
checks), so those features need an internet connection; everything else works
once the page has loaded.

```bash
git clone https://github.com/sreeram12/City-explorer-app.git
cd City-explorer-app
npm install
npm run dev
```

Then open **http://localhost:5173**. Useful variations:

- `npm install` — an `.npmrc` with `legacy-peer-deps=true` is included; it
  works around an npm arborist crash on the vitest peer-dependency tree, so a
  plain install just works.
- `npm run dev` — Vite dev server with hot reload (the command above).
- `npm run build` — type-checks (`tsc -b`, strict) and builds to `dist/`.
- `npm run preview` — serves that production build locally at
  **http://localhost:4173**; use this to check exactly what Vercel will deploy.
- `npm test` — vitest: planner sweep (15,552 combinations, zero rule
  violations), golden parity against the vanilla engine, data-integrity diff
  against the original data literals, and a jsdom render smoke test.

To try the phone layout, resize the browser below 1024px wide (or use the
device toolbar in devtools); at 1024px and above the desktop sidebar layout
takes over. Personal starting points and settings persist in the browser's
localStorage, per origin — the dev server and the preview server have
separate storage.

### Vercel

- Import this repo, framework preset: **Vite**, build command: `npm run build`,
  output directory: `dist`.
- Or from the CLI: `vercel deploy` in this folder.

## Project structure

- `index.html` — the Vite entry: a `#root` div plus the module script to
  `src/main.tsx`. The two vendor JS files and the MapLibre CSS are loaded as
  classic tags **before** the app bundle, exactly as the vanilla app loaded
  them.
- `public/vendor/maplibre-gl.css` / `public/vendor/maplibre-gl.js` — the map
  library, served verbatim (Vite copies `public/` untouched). The JS is the
  HatchMaps runtime bundle, which embeds MapLibre GL — not stock MapLibre.
  SHA-256 (Dec 8, 2026; treat any change as a reviewed dependency update):
  `maplibre-gl.js` ae01c9dc29abfde76f8070251bd56d53169288fae31bcc5d1f21839ef9ffe642 ·
  `maplibre-gl.css` 768b9ff0c135536afbbee9f20232ac261e8b2b89ce60a29f838024be9dd172e3 ·
  `map-helpers.js` dd16571d06a2cd9b0e0ffe8b3546010cae95c0ec0bedee960bea91ddccbdbe18.
  Long-term, replacing this bundle with stock MapLibre GL from npm (pinned
  and lockfile-covered) is the cleaner supply-chain posture.
- `public/vendor/map-helpers.js` — the MapHelpers wrapper the app mounts maps
  through (`MapHelpers.mountPlaceListMap`); its global is declared in
  `src/types/globals.d.ts`.
- `src/types.ts` — the domain model (Place, StartingPoint, City, Mode, Pace,
  PlanState, PlannedRoute, …).
- `src/data/cities.ts` — the data literals as typed TS: categories, modes,
  paces, currencies, and the CITIES table (18 cities, 263 places, 140
  starting points). Value-identical to the original `js/data.js` (verified by
  a programmatic diff in the test suite).
- `src/i18n/` — language dictionaries (8 locales) plus the typed `t()` /
  label helpers.
- `src/engine/` — planning logic as TS modules along the original seams:
  `planner.ts` (dwell/cost rules + the loop planner), `geo.ts`, `units.ts`,
  `categories.ts`, `describe.ts` (Describe-your-loop parser), `routing.ts`
  (FOSSGIS/OSRM + Overpass), `weather.ts` (Open-Meteo), `format.ts`.
- `src/components/` — the UI as React components mirroring the vanilla
  behaviour (map + phone bottom sheet / desktop sidebar, pickers, itinerary,
  settings with the display-only Premium screen, personal starting points,
  on-route mode). Styles are CSS Modules per component plus
  `src/styles/global.css` for the CSS variables and base rules; values and
  breakpoints are unchanged from the original design system.
- `src/state/` — a single React context holding the plan state (the mirror
  of the vanilla `state` object). localStorage keys and shapes are identical
  to the vanilla app (`loop.personalStarts.v1` for personal starting points).
- `api/` — reserved for the future Vercel Functions backend; contains only a
  README explaining the plan. No endpoints exist yet.
- `tests/` — the vitest suite. The golden-parity and data-integrity tests
  load the vanilla engine/data from `tests/fixtures/vanilla/` (vendored
  copies of the original `js/` files), so the suite is fully self-contained
  in this repo.

## Known launch blockers (do not treat as production-ready)

1. **Routing** uses the FOSSGIS/OSRM public routing service — demo-grade
   (rate-limited, no SLA, non-commercial terms). A production routing decision
   (self-hosted OSRM/Valhalla or a paid provider) is required before public launch.
2. **Field proof** — the back-by-time promise has not yet been validated on real
   walked/ridden loops.
3. **Payments** — pricing is decided (Free / $3.99 monthly / $50 lifetime, both paid
   tiers include everything) but not wired; the in-app pricing screen is display-only.
4. **Data** — places, prices, durations, addresses and ticket links are hand-curated
   in the client. Launch plan: move to a database kept current by a background job,
   with an AI-agent vetting pipeline for new/changed places and user suggestions.

## Data sources

OpenStreetMap (routing + construction checks), Open-Meteo (weather).
Prices/durations are modelled approximations and are labelled as such in the app.

## Privacy — what leaves the device

There is no account and no analytics in the frontend. Planning a loop sends
only what the feature needs, over HTTPS: the route's coordinates to the
routing service (routing.openstreetmap.de), a small bounding box around the
route to the construction check (overpass-api.de), and the start coordinates
to the weather service (api.open-meteo.com). Map tiles and fonts come from
their usual providers. If you use your current location or a personal
starting point, those coordinates are part of the route sent for routing —
the country/units decision itself is made on-device and is never sent
anywhere. Personal starting points are stored only in the browser's
localStorage. A user-facing privacy note ships with the public launch.

## Security

- No secrets in the repo; backend keys will live in Vercel environment
  variables only (`.env*` is gitignored).
- `vercel.json` sets HSTS, `nosniff`, a strict referrer policy, a
  permissions policy (geolocation for the app itself only) and framing
  protection. The Content-Security-Policy ships in **Report-Only** mode
  first: watch a real browser session for violations (the map runtime's
  tile hosts live inside the vendor bundle), then switch the header key to
  `Content-Security-Policy` to enforce it.
- Run `npm audit` before launch and keep Dependabot (configured in
  `.github/dependabot.yml`) enabled; the production dependency surface is
  just react / react-dom / scheduler.

## Exports

Google Maps is the only route export (named places + addresses, full loop).
Apple Maps / Waze were evaluated and rejected: neither can carry a walking/cycling
multi-stop loop (verified on-device, iOS 26).
