import { haversine } from './geo';
import { terrainHeights } from './terrain';

/**
 * Real climb along a loop's street route. The route's shape comes from the
 * street router; heights come from open bare-ground terrain tiles
 * (terrain.ts). Pure helpers here; caching lives in state/useRouteClimb.ts.
 */

/** Most points looked up in one batch (place heights for a city). */
export const ELEVATION_MAX_POINTS = 100;
/** Points sampled per loop (heights come from cached tiles: cheap). */
export const LOOP_SAMPLE_POINTS = 100;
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
export function sampleAlong(coords: [number, number][], maxPoints = LOOP_SAMPLE_POINTS): { points: { lat: number; lng: number }[]; dists: number[] } {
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

/**
 * Split a loop's sampled heights into its legs (waypoint to waypoint) and
 * measure each: real climb, and steepest stretch (over 150 m, or over the
 * whole leg when it is shorter). Waypoints are matched to the nearest sample,
 * moving forward along the route.
 */
export function splitLegs(
  points: { lat: number; lng: number }[],
  dists: number[],
  elevs: number[],
  waypoints: { lat: number; lng: number }[],
): { gain: number; maxGrade: number }[] {
  if (waypoints.length < 2 || points.length < 2) return [];
  const at: number[] = [0];
  for (let w = 1; w < waypoints.length - 1; w++) {
    const from = at[w - 1]!;
    let best = from;
    let bestKm = Infinity;
    for (let i = from; i < points.length; i++) {
      const km = haversine(points[i]!, waypoints[w]!);
      if (km < bestKm) {
        bestKm = km;
        best = i;
      }
    }
    at.push(best);
  }
  at.push(points.length - 1);
  const legs: { gain: number; maxGrade: number }[] = [];
  for (let w = 0; w < at.length - 1; w++) {
    const a = at[w]!;
    const b = Math.max(a, at[w + 1]!);
    const d = dists.slice(a, b + 1);
    const e = elevs.slice(a, b + 1);
    if (d.length < 2) {
      legs.push({ gain: 0, maxGrade: 0 });
      continue;
    }
    const stats = climbStats({ dists: d, elevs: e });
    const run = d[d.length - 1]! - d[0]!;
    const maxGrade = stats.maxGrade || (run > 0 ? (Math.abs(e[e.length - 1]! - e[0]!) / run) * 100 : 0);
    legs.push({ gain: stats.gain, maxGrade });
  }
  return legs;
}

/** Ground heights (m) for points: see terrain.ts. */
export function fetchElevations(points: { lat: number; lng: number }[], signal?: AbortSignal): Promise<number[]> {
  return terrainHeights(points, signal);
}
