import { useCallback, useEffect, useRef, useState } from 'react';
import { currentStart } from '../engine/geo';
import { checkOverpassBlockages, fetchRealRouting, routingServiceName } from '../engine/routing';
import { loadLiveWeather } from '../engine/weather';
import { translate } from '../i18n';
import type { ModeId, PlannedRoute, PlanState } from '../types';
import { withNewRoute, type PlanStore } from './planStore';

/** How long the plan must sit still before asking the free public services (they rate-limit). */
export const NETWORK_DEBOUNCE_MS = 500;

/** Stable key for the loop's places, so the closure check only re-runs when they move. */
export function routePlacesKey(route: PlannedRoute | null): string {
  if (!route) return '';
  return [route.start, ...route.stops, ...(route.returnVia ? [route.returnVia] : [])]
    .map((point) => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`)
    .join(';');
}

/** Most recent lookups kept per session, so flipping between loop options doesn't refetch. */
const CACHE_LIMIT = 24;

/** A small insertion-ordered cache that forgets the oldest entry past CACHE_LIMIT. */
export function boundedCache<T>() {
  const entries = new Map<string, T>();
  return {
    get: (key: string) => entries.get(key),
    has: (key: string) => entries.has(key),
    set: (key: string, value: T) => {
      entries.delete(key);
      entries.set(key, value);
      if (entries.size > CACHE_LIMIT) entries.delete(entries.keys().next().value!);
    },
  };
}

/** Real street geometry per mode + places, and closure-check text per places. Module-level: shared across renders. */
const routingCacheStore = boundedCache<[number, number][]>();
const routingListeners = new Set<() => void>();
const routingCache = {
  get: routingCacheStore.get,
  has: routingCacheStore.has,
  set: (key: string, coords: [number, number][]) => {
    routingCacheStore.set(key, coords);
    routingListeners.forEach((listener) => listener());
  },
};

/** A loop's real street shape ([lng, lat]) by routingKey, once routed. */
export function routedCoords(key: string): [number, number][] | undefined {
  return routingCache.get(key);
}

/** Hear about every newly routed loop (for things derived from street shapes). */
export function onRouted(listener: () => void): () => void {
  routingListeners.add(listener);
  return () => routingListeners.delete(listener);
}

const closureCache = boundedCache<string>();

/**
 * Run `task` after the debounce delay with a signal that aborts when the
 * effect is cleaned up (the inputs changed or the component unmounted).
 */
function debouncedTask(task: (signal: AbortSignal) => void): () => void {
  const controller = new AbortController();
  const timer = window.setTimeout(() => task(controller.signal), NETWORK_DEBOUNCE_MS);
  return () => {
    window.clearTimeout(timer);
    controller.abort();
  };
}

/** Live weather from Open-Meteo; re-plans when it arrives (rain/wind change the scoring). */
export function useLiveWeather({ state, stateRef, commit }: PlanStore) {
  const [sourceText, setSourceText] = useState('');
  const inFlight = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    const current = stateRef.current;
    if (current.weatherMode !== 'live') return;
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    const start = currentStart(current, translate(current.lang, 'myLocation'));
    commit({ ...current, liveWeatherStatus: 'loading…' });
    const apply = (fields: Pick<PlanState, 'liveWeather' | 'liveWeatherStatus'>) => {
      const latest = stateRef.current;
      commit(withNewRoute({ ...latest, ...fields }, latest));
    };
    loadLiveWeather(start, controller.signal)
      .then((weather) => {
        if (controller.signal.aborted) return;
        setSourceText(`Live — Open-Meteo fetched for ${start.label}`);
        apply({ liveWeather: weather, liveWeatherStatus: 'loaded' });
      })
      .catch(() => {
        // Superseded by a newer request (city or start changed): not a failure.
        if (inFlight.current !== controller || controller.signal.aborted) return;
        apply({ liveWeather: null, liveWeatherStatus: 'unavailable (network) — showing modelled fallback' });
      });
  }, [stateRef, commit]);

  useEffect(() => {
    refresh();
  }, [refresh, state.city, state.customStart, state.weatherMode]);

  useEffect(() => () => inFlight.current?.abort(), []);

  return { weatherSourceText: sourceText, refreshWeather: refresh };
}

/** Real street geometry (FOSSGIS OSRM) and the OpenStreetMap closure check for the current loop. */
export function useLiveRouteData({ state, stateRef, commit }: PlanStore) {
  const [routingSourceText, setRoutingSourceText] = useState('');
  const [blockageSourceText, setBlockageSourceText] = useState('');

  const routeDetailNote = state.realRouteCoords
    ? `✓ Live street routing (OpenStreetMap · FOSSGIS ${routingServiceName(state.mode)}) — ${state.realRouteCoords.length} pts.`
    : 'Modelled street-grid path — live routing loading…';

  // Closure check: only when the loop's places change (not on every re-time
  // or when the street geometry arrives).
  const placesKey = routePlacesKey(state.route);
  useEffect(() => {
    const route = stateRef.current.route;
    if (!route) return;
    const cached = closureCache.get(placesKey);
    if (cached != null) {
      setBlockageSourceText(cached);
      return;
    }
    return debouncedTask((signal) => {
      checkOverpassBlockages(route, signal)
        .then((text) => {
          if (signal.aborted) return;
          closureCache.set(placesKey, text);
          setBlockageSourceText(text);
        })
        .catch(() => {
          if (!signal.aborted) setBlockageSourceText('Not checked live — the closure check could not load');
        });
    });
  }, [placesKey, stateRef]);

  // Street geometry for this route version; dropped if the plan changes first.
  const { route, routeSeq, mode, realRouteCoords } = state;
  useEffect(() => {
    if (!route || realRouteCoords) return;
    const cacheKey = routingKey(route, mode);
    const cached = routingCache.get(cacheKey);
    if (cached) {
      setRoutingSourceText(`Live — FOSSGIS ${routingServiceName(mode)} route loaded`);
      commit({ ...stateRef.current, realRouteCoords: cached });
      return;
    }
    return debouncedTask((signal) => {
      fetchRealRouting(route, mode, signal)
        .then((coords) => {
          if (signal.aborted || !coords) return;
          routingCache.set(cacheKey, coords);
          if (stateRef.current.routeSeq !== routeSeq) return;
          setRoutingSourceText(`Live — FOSSGIS ${routingServiceName(mode)} route loaded`);
          commit({ ...stateRef.current, realRouteCoords: coords });
        })
        .catch(() => {
          // Keep the modelled street grid.
        });
    });
  }, [route, routeSeq, mode, realRouteCoords, stateRef, commit]);

  return { routingSourceText, blockageSourceText, routeDetailNote };
}

/** Gap between street-routing requests for the other loop options (the free service rate-limits). */
export const ALT_ROUTING_GAP_MS = 900;

/** Cache key for a loop's street geometry: the same for an option and for that option once picked. */
export function routingKey(route: PlannedRoute, mode: ModeId): string {
  return `${mode}:${routePlacesKey(route)}`;
}

/**
 * Real street geometry for the other loop options, fetched one at a time
 * after the selected loop has its own (so it always loads first). Shares the
 * selected loop's cache, so picking an option draws its streets at once.
 * Returns geometry by routingKey; an option missing from it is not routed yet.
 */
export function useAltRouteGeometry(alts: PlannedRoute[], mode: ModeId, selectedReady: boolean) {
  const [version, setVersion] = useState(0);
  const keys = alts.map((alt) => routingKey(alt, mode)).join('|');
  useEffect(() => {
    if (!selectedReady) return;
    const pending = alts.filter((alt) => !routingCache.has(routingKey(alt, mode)));
    if (!pending.length) return;
    const controller = new AbortController();
    let timer = 0;
    const next = (index: number) => {
      const alt = pending[index];
      if (!alt || controller.signal.aborted) return;
      fetchRealRouting(alt, mode, controller.signal)
        .then((coords) => {
          if (controller.signal.aborted || !coords) return;
          routingCache.set(routingKey(alt, mode), coords);
          setVersion((v) => v + 1);
        })
        .catch(() => {
          // Leave it as a sketch.
        })
        .finally(() => {
          if (!controller.signal.aborted) timer = window.setTimeout(() => next(index + 1), ALT_ROUTING_GAP_MS);
        });
    };
    timer = window.setTimeout(() => next(0), ALT_ROUTING_GAP_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // keys stands in for alts: a new array with the same loops is no change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, mode, selectedReady]);
  // Stable until a new geometry lands, so the map only redraws when there is something new.
  return useCallback(
    (route: PlannedRoute) => routingCache.get(routingKey(route, mode)) ?? null,
    // version is the signal that the cache gained an entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, version],
  );
}
