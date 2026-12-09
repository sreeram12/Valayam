import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/data/cities';
import { generateRoute } from '../src/engine/planner';
import { createDefaultPlanState } from '../src/state/defaultState';
import type { CategoryId, ModeId, PaceId, PaidPreference, PlanState } from '../src/types';
import { loadVanilla, runVanillaPlanner } from './vanillaHarness';

function tsRoute(overrides: Partial<PlanState>) {
  const state: PlanState = { ...createDefaultPlanState(), ...overrides };
  state.route = generateRoute(state);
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
      const expected = runVanillaPlanner(vanilla, testCase.overrides as Record<string, unknown>);
      const actual = tsRoute(testCase.overrides);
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
