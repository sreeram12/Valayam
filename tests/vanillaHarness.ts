import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
export const ORIGINAL_DIR = resolve(here, 'fixtures/vanilla');

export interface VanillaContext {
  [key: string]: unknown;
}

export function loadVanilla(): VanillaContext {
  const context: VanillaContext = {
    console,
    fetch: () => Promise.reject(new Error('network disabled in tests')),
    setTimeout,
    clearTimeout,
  };
  vm.createContext(context);
  for (const file of ['js/data.js', 'js/i18n.js', 'js/engine.js']) {
    const code = readFileSync(resolve(ORIGINAL_DIR, file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }
  return context;
}

export function vanillaState(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    city: 'sf',
    startIdx: 0,
    mode: 'bike',
    minutes: 90,
    pace: 'balanced',
    unit: 'km',
    unitManual: false,
    unitSource: 'locale',
    unitCountry: null,
    interests: ['nature', 'art'],
    extra: 0,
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
    ...overrides,
  };
}

export interface VanillaRoute {
  stops: { name: string; effMins: number; stopMode: string; visitKind: string; entryCostCharged: number; visitQuickMin: number }[];
  totalMins: number;
  distKm: number;
  entryCostTotal: number;
  budget: number;
}

export function runVanillaPlanner(context: VanillaContext, overrides: Record<string, unknown>): VanillaRoute {
  context.state = vanillaState(overrides);
  const generate = context.generateRoute as () => VanillaRoute;
  return generate();
}
