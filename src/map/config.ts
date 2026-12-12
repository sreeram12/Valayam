/*
 * Map settings that don't need the MapLibre library itself, so the rest of
 * the app can check them without pulling the (large) map chunk into the
 * initial download.
 */

/**
 * OpenFreeMap "Liberty" basemap (free, keyless, no request limits,
 * commercial use allowed). Style, tiles, glyphs and sprites are all served
 * from tiles.openfreemap.org; see the CSP in vercel.json.
 */
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Copied into /maplibre/ at build time (scripts/copy-maplibre-worker.mjs);
 * scripts/assert-bundle.mjs fails the build if this path is missing.
 */
export const MAPLIBRE_WORKER_URL = '/maplibre/maplibre-gl-worker.mjs';

export function webglSupported(): boolean {
  try {
    if (!window.WebGLRenderingContext) return false;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    // Hand the test context straight back: phones allow only a few live
    // WebGL contexts, and the real maps need them.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
