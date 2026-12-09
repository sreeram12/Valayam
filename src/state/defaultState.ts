import { browserLocales, detectLocaleTempUnit, detectLocaleUnit } from '../engine/units';
import type { PlanState } from '../types';

export function nextFullHour(): string {
  const now = new Date();
  const hour = (now.getHours() + 1) % 24;
  return `${String(hour).padStart(2, '0')}:00`;
}

export function createDefaultPlanState(): PlanState {
  return {
    city: 'sf',
    startIdx: 0,
    mode: 'bike',
    minutes: 90,
    pace: 'balanced',
    unit: detectLocaleUnit(browserLocales()),
    tempUnit: detectLocaleTempUnit(browserLocales()),
    unitManual: false,
    unitSource: 'locale',
    unitCountry: null,
    interests: ['nature', 'art'],
    extra: 0,
    rideName: null,
    banned: {},
    shuffle: 0,
    route: null,
    weatherMode: 'live',
    topo: 'balanced',
    blocked: {},
    liveWeather: null,
    liveWeatherStatus: 'not loaded',
    routeSeq: 0,
    realRouteCoords: null,
    lang: 'en',
    planned: false,
    customStart: null,
    customStartId: null,
    prevStartIdx: 0,
    paidPref: 'free',
    startTime: nextFullHour(),
    describeNote: '',
    pendingCapNote: '',
    parsed: [],
  };
}
