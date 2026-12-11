import { useCallback, useEffect, useRef, useState } from 'react';
import { currentStart } from '../engine/geo';
import { checkOverpassBlockages, fetchRealRouting, routingServiceName } from '../engine/routing';
import { loadLiveWeather } from '../engine/weather';
import { translate } from '../i18n';
import type { PlannedRoute, PlanState } from '../types';
import { withNewRoute, type PlanStore } from './planStore';

/** How long the plan must sit still before asking the free public services (they rate-limit). */
export const NETWORK_DEBOUNCE_MS = 500;

/** Stable key for the loop's places, so the closure check only re-runs when they move. */
export function routePlacesKey(route: PlannedRoute | null): string {
  if (!route) return '';
  return [route.start, ...route.stops].map((point) => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`).join(';');
}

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
    return debouncedTask((signal) => {
      checkOverpassBlockages(route, signal)
        .then((text) => {
          if (!signal.aborted) setBlockageSourceText(text);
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
    return debouncedTask((signal) => {
      fetchRealRouting(route, mode, signal)
        .then((coords) => {
          if (signal.aborted || !coords || stateRef.current.routeSeq !== routeSeq) return;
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
