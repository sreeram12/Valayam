// MapLibre GL JS v6 loads its worker at runtime from a file sitting next
// to the main module (it builds the URL from import.meta.url). Vite
// bundles the main module but cannot see that runtime URL, so without
// this copy the deployed app requests /assets/maplibre-gl-worker.mjs,
// gets a 404, and the map silently never loads ("Worker failed to
// load"). Copy the worker out of the installed package into public/ so
// it is served as a real file, and MapView points MapLibre at it with
// setWorkerUrl. Runs automatically via the prebuild/predev npm hooks;
// the copy is gitignored — node_modules is the source of truth.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'node_modules', 'maplibre-gl', 'dist', 'maplibre-gl-worker.mjs');
const destDir = join(root, 'public', 'maplibre');
const dest = join(destDir, 'maplibre-gl-worker.mjs');

if (!existsSync(source)) {
  console.error(`copy-maplibre-worker: ${source} not found — run npm install first.`);
  process.exit(1);
}
mkdirSync(destDir, { recursive: true });
copyFileSync(source, dest);
console.log(`copy-maplibre-worker: ${dest} written`);
