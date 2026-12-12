import { useEffect, useSyncExternalStore } from 'react';
import { climbStats, fetchElevations, sampleAlong, type ClimbStats } from '../engine/elevation';
import type { ModeId, PlannedRoute } from '../types';
import { boundedCache, onRouted, routedCoords, routingKey } from './useLiveData';

/**
 * Real climb per loop, from heights along its routed streets. Module-level
 * and shared: the card and Details read the same entry, keyed like the
 * street shape it came from. A loop shows the estimate until both its
 * streets and its heights have loaded, and keeps the estimate if either fails.
 */

/** Gap between elevation requests, to stay polite to the free service. */
export const ELEVATION_GAP_MS = 250;

const climbs = boundedCache<ClimbStats>();
const failed = new Set<string>();
const queued = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let queue: Promise<void> = Promise.resolve();

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

/** Fetch (once) the climb for a routed loop; resolves when it is cached or has failed. */
export function requestClimb(key: string, coords: [number, number][]): Promise<void> {
  if (climbs.has(key) || failed.has(key) || queued.has(key)) return queue;
  queued.add(key);
  queue = queue.then(async () => {
    try {
      const { points, dists } = sampleAlong(coords);
      if (points.length < 2) throw new Error('route too short');
      const elevs = await fetchElevations(points);
      climbs.set(key, climbStats({ dists, elevs }));
    } catch {
      failed.add(key);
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
    if (coords) void requestClimb(key, coords);
  }, [key, coords]);
  return climbs.get(key) ?? null;
}
