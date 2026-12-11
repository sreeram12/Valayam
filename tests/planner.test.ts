import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/data/cities';
import { generateRoute, isAtStart, scenicRideAlternate, type GenerateOptions } from '../src/engine/planner';
import { createDefaultPlanState } from '../src/state/defaultState';
import type { CategoryId, ModeId, PaceId, PaidPreference, PlanState } from '../src/types';
import { loadVanilla, runVanillaPlanner } from './vanillaHarness';

function tsRoute(overrides: Partial<PlanState>, options: GenerateOptions = {}) {
  const state: PlanState = { ...createDefaultPlanState(), ...overrides };
  state.route = generateRoute(state, options);
  return state.route;
}

const CITY_KEYS = Object.keys(CITIES) as (keyof typeof CITIES)[];
const MODES: ModeId[] = ['walk', 'bike', 'ebike', 'scooter'];
const PACES: PaceId[] = ['stops', 'balanced', 'moving'];
const PAIDS: PaidPreference[] = ['free', 'paid'];
const BUDGETS = [30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 300, 360];
const INTEREST_SETS: CategoryId[][] = [
  ['nature', 'art'],
  ['history', 'food'],
  ['views', 'architecture', 'nature'],
];

describe('planner sweep (TS engine)', () => {
  it('runs >=15,000 combinations with zero rule violations', () => {
    let combos = 0;
    const violations: string[] = [];
    for (const city of CITY_KEYS) {
      const startsCount = CITIES[city].starts.length;
      for (const mode of MODES) {
        for (const pace of PACES) {
          for (const paidPref of PAIDS) {
            for (const minutes of BUDGETS) {
              for (const interests of INTEREST_SETS) {
                const startIdx = combos % startsCount;
                combos++;
                const route = tsRoute({ city, mode, pace, paidPref, minutes, interests, startIdx });
                const tag = `${city}/${mode}/${pace}/${paidPref}/${minutes}/${interests.join('+')}/start${startIdx}`;
                if (route.totalMins > route.budget + 1e-9) {
                  violations.push(`over-budget ${tag}: ${route.totalMins} > ${route.budget}`);
                }
                if (paidPref === 'free' && route.entryCostTotal !== 0) {
                  violations.push(`prefer-free charged ${tag}: ${route.entryCostTotal}`);
                }
                for (const stop of route.stops) {
                  if (stop.visitKind === 'scenic-ride') {
                    violations.push(`scenic ride in default loop ${tag}: ${stop.name}`);
                  }
                  if (paidPref === 'free' && (stop.entryCostCharged || 0) > 0) {
                    violations.push(`prefer-free stop charged ${tag}: ${stop.name}`);
                  }
                  if (pace === 'moving' && stop.visitKind === 'ticketed-indoor' && stop.stopMode === 'entry') {
                    violations.push(`keep-moving ticketed entry ${tag}: ${stop.name}`);
                  }
                  const isIndoor = stop.visitKind === 'ticketed-indoor' || stop.visitKind === 'free-indoor';
                  if (isIndoor && stop.stopMode === 'entry' && stop.effMins < (stop.visitQuickMin || 30)) {
                    violations.push(`below-quick-minimum ${tag}: ${stop.name} ${stop.effMins} < ${stop.visitQuickMin}`);
                  }
                }
              }
            }
          }
        }
      }
    }
    expect(combos).toBeGreaterThanOrEqual(15000);
    expect(violations).toEqual([]);
  }, 300000);
});

describe('scenic ride alternate option', () => {
  function stateFor(overrides: Partial<PlanState>): PlanState {
    return { ...createDefaultPlanState(), ...overrides };
  }

  it('offers the Cable Car first for SF at 3h / Views (data order is the priority)', () => {
    const alt = scenicRideAlternate(stateFor({ city: 'sf', minutes: 180, interests: ['views'], startIdx: 0 }));
    expect(alt?.place.name).toBe('Powell–Hyde Cable Car');
    expect(alt?.typicalMins).toBe(90);
    expect(alt?.minMins).toBe(60);
  });

  it('offers nothing for Miami at 1h — the Metromover boards downtown, and its 20-min minimum plus round-trip travel from Miami Beach exceeds 60', () => {
    const alt = scenicRideAlternate(stateFor({ city: 'miami', minutes: 60, interests: ['views'], startIdx: 0 }));
    expect(alt).toBeNull();
  });

  it('offers the free Metromover for Miami at 3h / Views', () => {
    const alt = scenicRideAlternate(stateFor({ city: 'miami', minutes: 180, interests: ['views'], startIdx: 0 }));
    expect(alt?.place.name).toBe('Metromover Downtown Loop');
    expect(alt?.place.entryCost).toBe(0);
  });

  it('offers the Loop Circuit for Chicago at 90m / Views', () => {
    const alt = scenicRideAlternate(stateFor({ city: 'chicago', minutes: 90, interests: ['views'], startIdx: 0 }));
    expect(alt?.place.name).toBe('The Loop Elevated Circuit');
  });

  it('offers nothing for SF at 45m — Cable Car minimum is 60 and the F-Line minimum (40) plus round-trip travel from Union Square exceeds 45', () => {
    const alt = scenicRideAlternate(stateFor({ city: 'sf', minutes: 45, interests: ['views'], startIdx: 0 }));
    expect(alt).toBeNull();
  });

  const swapCases: {
    name: string;
    overrides: Partial<PlanState>;
    rideName: string;
    fare: number;
    dwell: number;
  }[] = [
    {
      name: 'SF 3h Views — Cable Car at its 90-min typical, $13 charged',
      overrides: { city: 'sf', minutes: 180, interests: ['views'], mode: 'bike', pace: 'balanced', paidPref: 'paid', startIdx: 0 },
      rideName: 'Powell–Hyde Cable Car',
      fare: 13,
      dwell: 90,
    },
    {
      name: 'Miami 3h Views — Metromover at its 35-min typical, free',
      overrides: { city: 'miami', minutes: 180, interests: ['views'], mode: 'bike', pace: 'balanced', paidPref: 'free', startIdx: 0 },
      rideName: 'Metromover Downtown Loop',
      fare: 0,
      dwell: 35,
    },
    {
      name: 'Chicago 90m Views — Loop Circuit at its 45-min typical, $2.50 charged',
      overrides: { city: 'chicago', minutes: 90, interests: ['views'], mode: 'bike', pace: 'balanced', paidPref: 'paid', startIdx: 0 },
      rideName: 'The Loop Elevated Circuit',
      fare: 2.5,
      dwell: 45,
    },
  ];
  for (const testCase of swapCases) {
    it(`swap-in succeeds: ${testCase.name}`, () => {
      const route = tsRoute({ ...testCase.overrides, rideName: testCase.rideName });
      const rides = route.stops.filter((stop) => stop.visitKind === 'scenic-ride');
      expect(rides.length).toBe(1);
      expect(rides[0]!.name).toBe(testCase.rideName);
      expect(rides[0]!.stopMode).toBe('entry');
      expect(rides[0]!.effMins).toBe(testCase.dwell);
      expect(rides[0]!.entryCostCharged).toBe(testCase.fare);
      expect(route.totalMins).toBeLessThanOrEqual(route.budget + 1e-9);
    });
  }

  it('swap-in drops the ride to its minimum when the typical does not fit (SF Cable Car, 90m on foot)', () => {
    // 90-min budget on foot: round-trip travel to the Powell St boarding
    // point leaves ~77 min, so the 90-min typical cannot be allocated but
    // the 60-min minimum can — the ride drops to its minimum, never to a
    // pass-by and never dropped outright.
    const route = tsRoute({
      city: 'sf',
      minutes: 90,
      interests: ['views'],
      mode: 'walk',
      pace: 'balanced',
      paidPref: 'paid',
      startIdx: 0,
      rideName: 'Powell–Hyde Cable Car',
    });
    const rides = route.stops.filter((stop) => stop.visitKind === 'scenic-ride');
    expect(rides.length).toBe(1);
    expect(rides[0]!.effMins).toBe(60);
    expect(route.totalMins).toBeLessThanOrEqual(route.budget + 1e-9);
  });
});

describe('golden parity with the vanilla engine', () => {
  const vanilla = loadVanilla();
  const cases: { name: string; overrides: Partial<PlanState> }[] = [
    {
      name: 'SF Art, bike, 6h, Stop & explore, Paid OK',
      overrides: { city: 'sf', interests: ['art'], mode: 'bike', minutes: 360, pace: 'stops', paidPref: 'paid', startIdx: 0 },
    },
    {
      name: 'SF walk, 90 min, Balanced, Prefer free',
      overrides: { city: 'sf', interests: ['nature', 'art'], mode: 'walk', minutes: 90, pace: 'balanced', paidPref: 'free', startIdx: 0 },
    },
    {
      name: 'Las Vegas Nature, bike, 2h',
      overrides: { city: 'vegas', interests: ['nature'], mode: 'bike', minutes: 120, pace: 'balanced', paidPref: 'free', startIdx: 0 },
    },
    {
      name: 'Tokyo walk, 3h',
      overrides: { city: 'tokyo', interests: ['nature', 'art'], mode: 'walk', minutes: 180, pace: 'balanced', paidPref: 'free', startIdx: 0 },
    },
    {
      name: 'Paris food+history, scooter, 4h, Paid OK',
      overrides: { city: 'paris', interests: ['food', 'history'], mode: 'scooter', minutes: 240, pace: 'balanced', paidPref: 'paid', startIdx: 2 },
    },
    {
      name: 'NYC views, e-bike, 5h, Keep moving',
      overrides: { city: 'nyc', interests: ['views'], mode: 'ebike', minutes: 300, pace: 'moving', paidPref: 'free', startIdx: 1 },
    },
  ];
  for (const testCase of cases) {
    it(`matches vanilla: ${testCase.name}`, () => {
      // The vanilla engine could "visit" the start point itself (0 km away).
      // The TS planner skips those places, so hand vanilla the same rule by
      // banning them; everything else must still match exactly.
      const city = CITIES[testCase.overrides.city!];
      const start = city.starts[testCase.overrides.startIdx ?? 0]!;
      const banned = Object.fromEntries(city.pois.filter((place) => isAtStart(place, start)).map((place) => [place.name, true]));
      const expected = runVanillaPlanner(vanilla, { ...testCase.overrides, banned } as Record<string, unknown>);
      const actual = tsRoute(testCase.overrides, { widenReturn: false });
      expect(actual.stops.map((stop) => stop.name)).toEqual(expected.stops.map((stop) => stop.name));
      expect(actual.stops.map((stop) => stop.effMins)).toEqual(expected.stops.map((stop) => stop.effMins));
      expect(actual.stops.map((stop) => stop.stopMode)).toEqual(expected.stops.map((stop) => stop.stopMode));
      expect(actual.totalMins).toBeCloseTo(expected.totalMins, 9);
      expect(actual.distKm).toBeCloseTo(expected.distKm, 9);
      expect(actual.entryCostTotal).toBe(expected.entryCostTotal);
      expect(actual.budget).toBe(expected.budget);
    });
  }
});

describe('never visits the start point', () => {
  it('no stop is the start place itself, in any city or start', () => {
    for (const cityId of Object.keys(CITIES) as (keyof typeof CITIES)[]) {
      CITIES[cityId].starts.forEach((start, startIdx) => {
        const route = tsRoute({ city: cityId, startIdx, minutes: 240, interests: ['nature', 'views', 'history', 'art'] });
        const atStart = route.stops.filter((stop) => isAtStart(stop, start)).map((stop) => stop.name);
        expect(atStart, `${cityId} start ${startIdx} (${start.label})`).toEqual([]);
      });
    }
  });
});
