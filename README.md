# Valayam

**Plan a loop around a city in the time you have, and get back on time.**

Pick a starting point, how long you have, how you're getting around (walk, bike, e-bike or scooter) and what you're into. Valayam plans a few loop options that bring you back to where you started by your "back by" time.

**Try it:** [valayam.vercel.app](https://valayam.vercel.app). Free, no account.

*Valayam* (വലയം) is Malayalam for "circle" or "ring".

---

## What it does

- **Loops planned around a deadline, not a distance.** Choose 45 minutes to 6 hours. Each option shows its stops, ride or walk times and a back-by time.
- **Several options, and New ideas** for a different batch.
- **Real hills.** Each loop shows its real climb and steepest stretch. *Prefer flat*, *Balanced* and *Hills fine* change which loops are chosen and how long the legs take.
- **Opening hours.** Warns when a stop may be closed when you'd arrive.
- **Weather.** Uses the live forecast and adjusts for rain and wind.
- **Linger longer.** Add 10 or 20 minutes at a stop and the plan re-fits.
- **Street routing** for each mode, then open the loop in Google Maps or follow it stop by stop in the app (*Start loop*).
- **18 cities:** San Francisco, New York, Los Angeles, Chicago, Boston, Seattle, Washington DC, Miami, Las Vegas, New Orleans, Austin, San Diego, Paris, London, Rome, Barcelona, Amsterdam and Tokyo.
- **8 languages:** English, Spanish, French, German, Italian, Portuguese, Japanese and Chinese.
- **Your own starting points** (a hotel, home or a bike shop), saved on your device.
- **Phone and desktop layouts** from one codebase: a bottom sheet under 1024 px, a sidebar from 1024 px up.

## How it works

Everything runs in the browser. There is no backend and no account.

| Piece | Where | Notes |
|---|---|---|
| Places | `src/data/cities.ts` | Hand-curated: about 260 places and 140 starting points, each with category, typical visit length, opening hours and ticket information. |
| Loop planner | `src/engine/planner.ts`, `src/state/alternatives.ts` | Builds loops that fit the time budget, scores them on interests, pace, cost, hills and weather, and returns a few varied options. Deterministic for the same inputs. |
| Street routing | `src/engine/routing.ts` | Public OpenStreetMap routing servers (FOSSGIS OSRM), one profile per mode. |
| Elevation | `src/engine/terrain.ts`, `src/engine/elevation.ts` | Open Terrarium terrain tiles (bare ground; USGS 3DEP about 10 m in the US), sampled along each routed loop. The real climb on each leg then feeds back into planning (`src/engine/realElevation.ts`). |
| Weather | `src/engine/weather.ts` | Open-Meteo forecast for the start point. |
| Map | `src/map/`, `src/components/MapView.tsx` | MapLibre GL with the keyless OpenFreeMap "Liberty" style. |
| State | `src/state/` | One plan store; every change goes through `commit` and every re-plan through `withNewRoute`. Live data (routing, weather, heights) is debounced and cancellable. |

## Getting started

You need Node.js 22 or later and npm. No API keys or environment variables are needed.

```bash
git clone https://github.com/sreeram12/Valayam.git
cd Valayam
npm install
npm run dev
```

Then open http://localhost:5173. Make the window narrower than 1024 px to see the phone layout.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Vitest suite: planner rules, real elevation, layout and interaction tests (jsdom) |
| `npm run lint` | ESLint (TypeScript and React hooks rules) |
| `npm run typecheck` | `tsc -b`, strict, over the app and tests |
| `npm run check` | Lint, type-check and tests together |
| `npm run build` | Type-check and build to `dist/`, then check the bundle (MapLibre worker and every CSS Module present) |
| `npm run preview` | Serve the production build at http://localhost:4173 |

CI (`.github/workflows/ci.yml`) runs lint, tests and the build on every pull request and every push to `main`. Vercel deploys `main` to production.

## Project layout

```
src/
  components/   React UI (one CSS Module per component), itinerary/ parts
  data/         cities, places, starting points
  engine/       planner, routing, elevation, weather, hours, formatting
  i18n/         translations and t() helpers
  map/          MapLibre setup
  native/       Capacitor bridge for the Android app (does nothing on the web)
  state/        plan store, live data, storage, usage counts
  styles/       global CSS variables and base rules
tests/          Vitest suite; fixtures/ holds the original engine for parity tests
scripts/        build helpers (MapLibre worker copy, bundle check)
```

**A note on CSS Modules:** every component must use its module's `styles.modRoot`, or the bundler drops that module's CSS. `npm run build` fails if one goes missing.

## Android app (archived)

A Capacitor Android app was built and parked. Its code is kept at the tag `archive/android-capacitor`:

```bash
git switch -c android-capacitor archive/android-capacitor
```

The web code on `main` still includes the small native bridge in `src/native/`, so the app can be brought back up to date.

## Privacy

- No account, no cookies, no ads.
- **Anonymous usage counts** with Vercel Web Analytics, on the deployed site only: page views plus a handful of actions (for example "found loops" or "started a loop"), with no personal data or locations.
- **Sent to third parties:** to plan a loop, route coordinates go to the OpenStreetMap routing servers and the start point goes to Open-Meteo for weather. Map tiles and terrain tiles are downloaded from their public hosts.
- **Stored only in your browser:** personal starting points, settings and cached place heights.

## Data and credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Map style and tiles: [OpenFreeMap](https://openfreemap.org)
- Routing: [FOSSGIS OSRM](https://routing.openstreetmap.de)
- Weather: [Open-Meteo](https://open-meteo.com)
- Elevation: [Mapzen Terrarium tiles](https://registry.opendata.aws/terrain-tiles/) on AWS Open Data (USGS 3DEP, SRTM and others)

Visit lengths and ticket prices are typical estimates, and the app labels them as such.

## Status and limits

This is an MVP:

- The public routing servers are rate-limited and have no uptime guarantee.
- Place data is curated by hand and can go out of date.
- The back-by-time promise has been checked in testing, not yet on many real rides.

## Contributing

Issues and suggestions are welcome, especially corrections to places or loops in a city you know. Open an issue before starting a large change. Pull requests must pass CI and get a review before they can be merged into `main`.

## License

[MIT](LICENSE) © 2026 sreeram12. The license covers this code only; map data, tiles, routing, weather and elevation data stay under their providers' own terms (see Data and credits).
