import { useEffect, useSyncExternalStore } from 'react';
import { climbStats, fetchElevations, sampleAlong, splitLegs, type ClimbStats } from '../engine/elevation';
import { addLegClimbs } from '../engine/realElevation';
import type { ModeId, PlannedRoute } from '../types';
import { boundedCache, onRouted, routedCoords, routingKey } from './useLiveData';

/**
 * Real climb per loop, from heights along its routed streets. Module-level
 * and shared: the card and Details read the same entry, keyed like the
 * street shape it came from. A loop shows the estimate until both its
 * streets and its heights have loaded, and keeps the estimate if either fails.
 */

/** Gap between loops' height lookups, so a burst of loops doesn't hog the network. */
export const ELEVATION_GAP_MS = 50;

const climbs = boundedCache<ClimbStats>();
const failed = new Set<string>();
/** Tries so far per loop: a failure (a tile that didn't load) is retried after a pause. */
const attempts = new Map<string, number>();
export const CLIMB_MAX_ATTEMPTS = 3;
export const CLIMB_RETRY_MS = 30_000;
const queued = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let queue: Promise<void> = Promise.resolve();

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

/** The loop's points in travel order: start, stops, the return bend, back to start. */
export interface LoopLegs {
  mode: ModeId;
  waypoints: { lat: number; lng: number }[];
}

/**
 * Fetch (once) the climb for a routed loop; resolves when it is cached or
 * has failed. With `legs`, also records each leg's real climb for the planner.
 */
export function requestClimb(key: string, coords: [number, number][], legs?: LoopLegs): Promise<void> {
  if (climbs.has(key) || failed.has(key) || queued.has(key)) return queue;
  queued.add(key);
  queue = queue.then(async () => {
    try {
      const { points, dists } = sampleAlong(coords);
      if (points.length < 2) throw new Error('route too short');
      const elevs = await fetchElevations(points);
      climbs.set(key, climbStats({ dists, elevs }));
      if (legs) {
        const parts = splitLegs(points, dists, elevs, legs.waypoints);
        addLegClimbs(
          legs.mode,
          parts.map((part, index) => [legs.waypoints[index]!, legs.waypoints[index + 1]!, part]),
        );
      }
    } catch {
      failed.add(key);
      const tries = (attempts.get(key) ?? 0) + 1;
      attempts.set(key, tries);
      if (tries < CLIMB_MAX_ATTEMPTS) {
        setTimeout(() => {
          failed.delete(key);
          void requestClimb(key, coords, legs);
        }, CLIMB_RETRY_MS * tries);
      }
    } finally {
      queued.delete(key);
      notify();
      await new Promise((resolve) => setTimeout(resolve, ELEVATION_GAP_MS));
    }
  });
  return queue;
}

/** The cached real climb for a loop, if there is one. */
export function cachedClimb(key: string): ClimbStats | undefined {
  return climbs.get(key);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const offRouted = onRouted(() => {
    version++;
    listener();
  });
  return () => {
    listeners.delete(listener);
    offRouted();
  };
}

/** Real climb for this loop, or null while it loads (show the estimate, marked approximate). */
export function useRouteClimb(route: PlannedRoute, mode: ModeId): ClimbStats | null {
  useSyncExternalStore(subscribe, () => version, () => version);
  const key = routingKey(route, mode);
  const coords = routedCoords(key);
  useEffect(() => {
    if (!coords) return;
    const waypoints = [route.start, ...route.stops, ...(route.returnVia ? [route.returnVia] : []), route.start].map(({ lat, lng }) => ({ lat, lng }));
    void requestClimb(key, coords, { mode, waypoints });
    // key covers the route's points and mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, coords]);
  return climbs.get(key) ?? null;
}
