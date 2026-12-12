import { browserLocales, detectLocaleTempUnit, detectLocaleUnit } from '../engine/units';
import type { PlanState } from '../types';

/** Default start: the next quarter hour, so the plan starts close to "now" (10:09 → 10:15). */
export function nextQuarterHour(date: Date = new Date()): string {
  const total = (Math.floor((date.getHours() * 60 + date.getMinutes()) / 15) + 1) * 15;
  const mins = total % 1440;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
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
    fixedPrefix: null,
    shuffle: 0,
    route: null,
    weatherMode: 'live',
    topo: 'balanced',
    blocked: {},
    liveWeather: null,
    liveWeatherStatus: 'not loaded',
    elevSeq: 0,
    routeSeq: 0,
    realRouteCoords: null,
    lang: 'en',
    planned: false,
    customStart: null,
    customStartId: null,
    prevStartIdx: 0,
    paidPref: 'free',
    startTime: nextQuarterHour(),
    describeNote: '',
    pendingCapNote: '',
    parsed: [],
  };
}
