import { TERRAIN_ATTRIBUTION } from '../engine/terrain';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAPLIBRE_WORKER_URL, STYLE_URL } from './config';

/**
 * The one place MapLibre maps are constructed. setWorkerUrl is called here,
 * at call time, not at module scope: Rollup once tree-shook a top-level call
 * whose result was unused, and the deployed map never loaded (MapLibre v6
 * resolves its worker as a sibling of the bundled module, which 404s).
 * Throws if the map cannot be created (e.g. no WebGL).
 */
export function createMap(options: Omit<maplibregl.MapOptions, 'style'>): maplibregl.Map {
  maplibregl.setWorkerUrl(MAPLIBRE_WORKER_URL);
  return new maplibregl.Map({ style: STYLE_URL, attributionControl: { compact: true, customAttribution: TERRAIN_ATTRIBUTION }, ...options });
}

export { maplibregl };
