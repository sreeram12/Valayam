import type { ModeId } from '../types';

/**
 * Real heights the planner can use in place of its estimates:
 *
 * - places: the real height of each place and start (once per city),
 * - legs: the real climb and steepest stretch on a street leg between two
 *   points, for a mode, measured once some loop using that leg has loaded
 *   its street heights.
 *
 * Every entry is stamped with the snapshot (seq) it arrived in, and the
 * planner only reads entries up to `state.elevSeq`. That keeps planning
 * deterministic between explicit refreshes: the loops Results offers, and
 * the loop you pick, are planned from the same numbers.
 */

interface Stamped<T> {
  value: T;
  seq: number;
}

export interface LegClimb {
  /** Real climb on the leg (m). */
  gain: number;
  /** Steepest stretch on the leg (%). */
  maxGrade: number;
}

const places = new Map<string, Stamped<number>>();
const legs = new Map<string, Stamped<LegClimb>>();
const listeners = new Set<() => void>();
let latest = 0;
/** Legs kept at most (oldest forgotten first); places are bounded by the cities' data. */
const LEG_LIMIT = 2000;

function pointKey(point: { lat: number; lng: number }): string {
  return `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
}

function legKey(mode: ModeId, a: { lat: number; lng: number }, b: { lat: number; lng: number }): string {
  return `${mode}|${pointKey(a)}>${pointKey(b)}`;
}

/** The newest snapshot: what `state.elevSeq` should become at the next refresh. */
export function latestElevSeq(): number {
  return latest;
}

/** Hear about new heights (places or legs). */
export function onElevations(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(apply: (seq: number) => void) {
  latest++;
  apply(latest);
  listeners.forEach((listener) => listener());
}

/** Record real heights for places (each `{ lat, lng, elev }`). */
export function addPlaceElevations(points: { lat: number; lng: number; elev: number }[]): void {
  if (!points.length) return;
  publish((seq) => {
    for (const point of points) places.set(pointKey(point), { value: point.elev, seq });
  });
}

/** Record real climbs on street legs, as `[from, to, climb]`. */
export function addLegClimbs(mode: ModeId, entries: [{ lat: number; lng: number }, { lat: number; lng: number }, LegClimb][]): void {
  if (!entries.length) return;
  publish((seq) => {
    for (const [a, b, climb] of entries) {
      const key = legKey(mode, a, b);
      legs.delete(key);
      legs.set(key, { value: climb, seq });
    }
    while (legs.size > LEG_LIMIT) legs.delete(legs.keys().next().value!);
  });
}

/** A point's height for planning: real if known by snapshot `seq`, else its own (dataset) height. */
export function elevAt(point: { lat: number; lng: number; elev?: number }, seq: number): number {
  const real = places.get(pointKey(point));
  return real && real.seq <= seq ? real.value : point.elev || 0;
}

/** Real climb on a street leg if known by snapshot `seq`. */
export function legClimbAt(mode: ModeId, a: { lat: number; lng: number }, b: { lat: number; lng: number }, seq: number): LegClimb | null {
  const real = legs.get(legKey(mode, a, b));
  return real && real.seq <= seq ? real.value : null;
}

/** Forget everything (tests). */
export function resetRealElevations(): void {
  places.clear();
  legs.clear();
  latest = 0;
}
