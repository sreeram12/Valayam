import { haversine } from './geo';

/**
 * Real climb along a loop's street route. The route's shape comes from the
 * street router; heights come from Open-Meteo's free elevation service
 * (Copernicus 90 m terrain model). Pure helpers here; fetching and caching
 * live in state/useRouteClimb.ts.
 */

/** Open-Meteo takes up to 100 points per request: one request per loop. */
export const ELEVATION_MAX_POINTS = 100;
/** Never sample closer than the terrain model can tell apart. */
const MIN_SPACING_M = 40;
/** Rises up to this size are terrain-model noise, not climbing. */
const GAIN_THRESHOLD_M = 3;
/** The steepest stretch is measured over at least this distance, so one noisy sample can't fake a cliff. */
const GRADE_WINDOW_M = 150;

export interface ClimbProfile {
  /** Metres along the route, from the start, for each sample. */
  dists: number[];
  /** Height above sea level (m) at each sample. */
  elevs: number[];
}

export interface ClimbStats extends ClimbProfile {
  /** Total climb (m), counting only real rises. */
  gain: number;
  /** Steepest stretch over GRADE_WINDOW_M, in % (up or down). */
  maxGrade: number;
}

/** Evenly spaced points along a [lng, lat] line, with their distance along it in metres. */
export function sampleAlong(coords: [number, number][], maxPoints = ELEVATION_MAX_POINTS): { points: { lat: number; lng: number }[]; dists: number[] } {
  if (coords.length < 2) return { points: [], dists: [] };
  const cum = [0];
  for (let i = 1; i < coords.length; i++) {
    const [lng0, lat0] = coords[i - 1]!;
    const [lng1, lat1] = coords[i]!;
    cum.push(cum[i - 1]! + haversine({ lat: lat0, lng: lng0 }, { lat: lat1, lng: lng1 }) * 1000);
  }
  const total = cum[cum.length - 1]!;
  if (total <= 0) return { points: [], dists: [] };
  const spacing = Math.max(MIN_SPACING_M, total / (maxPoints - 1));
  const count = Math.min(maxPoints, Math.floor(total / spacing + 1e-6) + 1);
  const points: { lat: number; lng: number }[] = [];
  const dists: number[] = [];
  let seg = 1;
  for (let k = 0; k < count; k++) {
    const d = k === count - 1 ? total : k * spacing;
    while (seg < cum.length - 1 && cum[seg]! < d) seg++;
    const span = cum[seg]! - cum[seg - 1]!;
    const t = span > 0 ? (d - cum[seg - 1]!) / span : 0;
    const [lngA, latA] = coords[seg - 1]!;
    const [lngB, latB] = coords[seg]!;
    points.push({ lat: latA + (latB - latA) * t, lng: lngA + (lngB - lngA) * t });
    dists.push(d);
  }
  return { points, dists };
}

/** Climb and steepest stretch from heights sampled along the route. */
export function climbStats({ dists, elevs }: ClimbProfile): ClimbStats {
  // Total climb with a dead band: count a rise only once it clears the
  // noise threshold above the last low point (no smoothing: it would shave
  // real hilltops).
  let gain = 0;
  let anchor = elevs[0] ?? 0;
  for (const elev of elevs) {
    if (elev > anchor + GAIN_THRESHOLD_M) {
      gain += elev - anchor;
      anchor = elev;
    } else if (elev < anchor) {
      anchor = elev;
    }
  }
  // Steepest stretch: for each sample, the first later sample at least
  // GRADE_WINDOW_M away.
  let maxGrade = 0;
  let j = 0;
  for (let i = 0; i < dists.length; i++) {
    if (j < i) j = i;
    while (j < dists.length - 1 && dists[j]! - dists[i]! < GRADE_WINDOW_M) j++;
    const run = dists[j]! - dists[i]!;
    if (run < GRADE_WINDOW_M) break;
    maxGrade = Math.max(maxGrade, (Math.abs(elevs[j]! - elevs[i]!) / run) * 100);
  }
  return { dists, elevs, gain: Math.round(gain), maxGrade };
}

/** Heights (m) for up to 100 points from Open-Meteo. */
export async function fetchElevations(points: { lat: number; lng: number }[], signal?: AbortSignal): Promise<number[]> {
  const lat = points.map((point) => point.lat.toFixed(5)).join(',');
  const lng = points.map((point) => point.lng.toFixed(5)).join(',');
  const response = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`, { signal });
  if (!response.ok) throw new Error(`elevation ${response.status}`);
  const json = (await response.json()) as { elevation?: unknown };
  const elevs = json.elevation;
  if (!Array.isArray(elevs) || elevs.length !== points.length || !elevs.every((e) => typeof e === 'number' && Number.isFinite(e))) {
    throw new Error('elevation: unexpected response');
  }
  return elevs as number[];
}
