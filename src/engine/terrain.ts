/**
 * Ground heights from open terrain tiles (Mapzen "Terrarium" tiles, hosted
 * free on AWS Open Data, no key, no rate limit). In the US they come from
 * USGS 3DEP/NED (bare ground, about 10 m), elsewhere from SRTM and other
 * open models. Bare ground matters in cities: surface models count
 * buildings, and coarse 90 m models jumped by 15 m between street samples.
 *
 * Each 256 px tile at zoom 15 covers about 1.2 km, so a loop needs only a
 * handful; tiles are cached for the session.
 */

export const TERRAIN_ZOOM = 15;
const TILE_URL = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
/** Credit for the map's attribution line. */
export const TERRAIN_ATTRIBUTION = '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain: Mapzen, USGS, others</a>';

/** RGBA pixels of one 256×256 tile. */
export type TilePixels = Uint8ClampedArray;
export type TileLoader = (z: number, x: number, y: number, signal?: AbortSignal) => Promise<TilePixels>;

/** Terrarium encoding: height (m) = R·256 + G + B/256 − 32768. */
export function decodeTerrarium(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

/** Which tile, and where in it (fractional pixels), a point falls on. */
export function tilePosition(lat: number, lng: number, z = TERRAIN_ZOOM): { x: number; y: number; px: number; py: number } {
  const n = 2 ** z;
  const xf = ((lng + 180) / 360) * n;
  const rad = (lat * Math.PI) / 180;
  const yf = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  const x = Math.floor(xf);
  const y = Math.floor(yf);
  return { x, y, px: (xf - x) * 256, py: (yf - y) * 256 };
}

/** Height at a fractional pixel, blending the four nearest pixels (clamped to the tile). */
export function sampleTile(pixels: TilePixels, px: number, py: number): number {
  const at = (x: number, y: number) => {
    const cx = Math.min(255, Math.max(0, x));
    const cy = Math.min(255, Math.max(0, y));
    const i = (cy * 256 + cx) * 4;
    return decodeTerrarium(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!);
  };
  const x0 = Math.floor(px - 0.5);
  const y0 = Math.floor(py - 0.5);
  const tx = px - 0.5 - x0;
  const ty = py - 0.5 - y0;
  const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
  const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
  return top * (1 - ty) + bottom * ty;
}

/** Load a tile in the browser: fetch the PNG and read its pixels. */
const browserLoader: TileLoader = async (z, x, y, signal) => {
  const response = await fetch(TILE_URL(z, x, y), { signal });
  if (!response.ok) throw new Error(`terrain tile ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const context = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!context) throw new Error('terrain tile: no 2D canvas');
  context.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return context.getImageData(0, 0, 256, 256).data;
};

let loader: TileLoader = browserLoader;
/** Replace how tiles load (tests). Pass nothing to restore the browser loader. */
export function setTileLoader(next?: TileLoader): void {
  loader = next ?? browserLoader;
  tiles.clear();
}

/** Tiles kept per session (about 1.2 km each; a city's worth). */
const TILE_LIMIT = 48;
const tiles = new Map<string, Promise<TilePixels>>();

function tile(z: number, x: number, y: number, signal?: AbortSignal): Promise<TilePixels> {
  const key = `${z}/${x}/${y}`;
  let entry = tiles.get(key);
  if (entry) {
    tiles.delete(key);
    tiles.set(key, entry);
    return entry;
  }
  entry = loader(z, x, y, signal);
  // A failed tile is forgotten, so a later request tries again.
  entry.catch(() => tiles.delete(key));
  tiles.set(key, entry);
  while (tiles.size > TILE_LIMIT) tiles.delete(tiles.keys().next().value!);
  return entry;
}

/** Ground heights (m) for points, from the terrain tiles. */
export async function terrainHeights(points: { lat: number; lng: number }[], signal?: AbortSignal): Promise<number[]> {
  return Promise.all(
    points.map(async ({ lat, lng }) => {
      const { x, y, px, py } = tilePosition(lat, lng);
      const height = sampleTile(await tile(TERRAIN_ZOOM, x, y, signal), px, py);
      if (!Number.isFinite(height) || height < -500 || height > 9000) throw new Error('terrain: bad height');
      return height;
    }),
  );
}
