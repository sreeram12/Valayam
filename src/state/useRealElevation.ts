import { useEffect } from 'react';
import { CITIES } from '../data/cities';
import { ELEVATION_MAX_POINTS, fetchElevations } from '../engine/elevation';
import { currentStart } from '../engine/geo';
import { addPlaceElevations, latestElevSeq, onElevations } from '../engine/realElevation';
import { withNewRoute, type PlanStore } from './planStore';
import { readStoredJson, STORAGE_KEYS, writeStored } from './storage';
import { requestClimb } from './useRouteClimb';
import { routingKey } from './useLiveData';

/** Wait after new heights before re-planning on the Plan screen, so a burst lands as one re-plan. */
export const ELEVATION_REPLAN_MS = 800;

const fetchedPlaces = new Set<string>();

/** Most place heights kept on the device (they never change, so they are saved). */
const STORED_PLACES_LIMIT = 1500;
let storedHeights: Record<string, number> | null = null;

function placeKey(point: { lat: number; lng: number }): string {
  return `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
}

/** Saved heights from earlier visits, fed to the planner once per session. */
function loadStoredHeights(): Record<string, number> {
  if (storedHeights) return storedHeights;
  const raw = readStoredJson(STORAGE_KEYS.placeHeights);
  storedHeights = {};
  if (raw && typeof raw === 'object') {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isFinite(value) && /^-?\d+\.\d{5},-?\d+\.\d{5}$/.test(key)) storedHeights[key] = value;
    }
  }
  const points = Object.entries(storedHeights).map(([key, elev]) => {
    const [lat, lng] = key.split(',').map(Number) as [number, number];
    fetchedPlaces.add(key);
    return { lat, lng, elev };
  });
  addPlaceElevations(points);
  return storedHeights;
}

function saveHeights(points: { lat: number; lng: number; elev: number }[]) {
  const heights = loadStoredHeights();
  for (const point of points) heights[placeKey(point)] = Math.round(point.elev * 10) / 10;
  const keys = Object.keys(heights);
  for (const key of keys.slice(0, Math.max(0, keys.length - STORED_PLACES_LIMIT))) delete heights[key];
  writeStored(STORAGE_KEYS.placeHeights, JSON.stringify(heights));
}

/**
 * Feeds real heights to the planner (see engine/realElevation):
 *
 * - each place's and start's real height (from terrain tiles, once per
 *   city, saved on the device), then a re-plan if you're on the Plan screen;
 * - the real climb on each leg of the current loop, once its streets load;
 * - on the Plan screen only, a quiet re-plan when new heights arrive, so the
 *   loop you're about to see is planned with them. Results and Details
 *   never change under you: they pick up new heights on Find loops / New ideas.
 */
export function useRealElevation({ state, stateRef, commit }: PlanStore, screen: string, onRouteActive: boolean): void {
  // Real heights for the city's places and the current start.
  const start = currentStart(state);
  const startKey = `${start.lat.toFixed(5)},${start.lng.toFixed(5)}`;
  useEffect(() => {
    const city = CITIES[state.city];
    if (!city) return;
    loadStoredHeights();
    const wanted = [...city.starts, ...city.pois, start].filter((point) => {
      const key = placeKey(point);
      if (fetchedPlaces.has(key)) return false;
      fetchedPlaces.add(key);
      return true;
    });
    if (!wanted.length) return;
    for (let i = 0; i < wanted.length; i += ELEVATION_MAX_POINTS) {
      const chunk = wanted.slice(i, i + ELEVATION_MAX_POINTS);
      fetchElevations(chunk)
        .then((elevs) => {
          const points = chunk.map((point, index) => ({ lat: point.lat, lng: point.lng, elev: elevs[index]! }));
          addPlaceElevations(points);
          saveHeights(points);
        })
        .catch(() => {
          // Keep the dataset's heights; let a later visit try again.
          chunk.forEach((point) => fetchedPlaces.delete(placeKey(point)));
        });
    }
    // startKey stands in for the start object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.city, startKey]);

  // The current loop's leg climbs, once its streets are known.
  const { route, mode, realRouteCoords } = state;
  useEffect(() => {
    if (!route || !route.stops.length || !realRouteCoords) return;
    const waypoints = [route.start, ...route.stops, ...(route.returnVia ? [route.returnVia] : []), route.start].map(({ lat, lng }) => ({ lat, lng }));
    void requestClimb(routingKey(route, mode), realRouteCoords, { mode, waypoints });
  }, [route, mode, realRouteCoords]);

  // On the Plan screen, re-plan with new heights (debounced).
  useEffect(() => {
    if (screen !== 'plan' || onRouteActive) return;
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const latest = stateRef.current;
        const seq = latestElevSeq();
        if ((latest.elevSeq ?? 0) >= seq) return;
        commit(withNewRoute({ ...latest, elevSeq: seq }, latest));
      }, ELEVATION_REPLAN_MS);
    };
    refresh(); // heights may have arrived while on another screen
    const off = onElevations(refresh);
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [screen, onRouteActive, stateRef, commit]);
}

/** Test helper: forget which places were fetched. */
export function resetFetchedPlaces(): void {
  fetchedPlaces.clear();
  storedHeights = null;
}
