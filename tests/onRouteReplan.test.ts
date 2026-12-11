import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/data/cities';
import { generateRoute, trimToFit } from '../src/engine/planner';
import { createDefaultPlanState } from '../src/state/defaultState';
import type { PlanState } from '../src/types';

function plan(overrides: Partial<PlanState>) {
  const state: PlanState = { ...createDefaultPlanState(), ...overrides };
  return { state, route: generateRoute(state) };
}

/** Pairs of (city, minutes) that give loops with at least three stops. */
const CASES: Partial<PlanState>[] = [
  { city: 'sf', minutes: 180, mode: 'bike', interests: ['nature', 'art'] },
  { city: 'paris', minutes: 240, mode: 'walk', interests: ['history', 'food'], paidPref: 'paid' },
  { city: 'nyc', minutes: 300, mode: 'ebike', interests: ['views', 'architecture'] },
];

describe('on-route re-plan keeps visited stops', () => {
  for (const overrides of CASES) {
    const name = `${CITIES[overrides.city!].name} ${overrides.minutes} min`;

    it(`${name}: "I'm behind" after two stops keeps them first, in order`, () => {
      const before = plan(overrides);
      expect(before.route.stops.length).toBeGreaterThanOrEqual(3);
      const visited = before.route.stops.slice(0, 2);
      const after = plan({ ...overrides, extra: 30, fixedPrefix: visited });
      expect(after.route.stops.slice(0, 2).map((stop) => stop.name)).toEqual(visited.map((stop) => stop.name));
      // Visited stops keep their dwell; nothing is visited twice.
      expect(after.route.stops.slice(0, 2).map((stop) => stop.effMins)).toEqual(visited.map((stop) => stop.effMins));
      const names = after.route.stops.map((stop) => stop.name);
      expect(new Set(names).size).toBe(names.length);
      // Legs still chain start → stops → start.
      expect(after.route.legs.length).toBe(after.route.stops.length + 1);
      expect(after.route.legs[0]!.from).toBe('Start');
      expect(after.route.legs[1]!.from).toBe(visited[0]!.name);
    });

    it(`${name}: the re-planned rest still fits the shrunken budget`, () => {
      const before = plan(overrides);
      const visited = before.route.stops.slice(0, 1);
      const after = plan({ ...overrides, extra: 20, fixedPrefix: visited });
      expect(after.route.totalMins).toBeLessThanOrEqual(after.route.budget + 1e-9);
    });
  }

  it('without a prefix the plan is unchanged (null and [] behave the same)', () => {
    const base = plan(CASES[0]!);
    const empty = plan({ ...CASES[0]!, fixedPrefix: [] });
    expect(empty.route.stops.map((stop) => stop.name)).toEqual(base.route.stops.map((stop) => stop.name));
    expect(empty.route.totalMins).toBeCloseTo(base.route.totalMins, 9);
  });

  it('a removed upcoming stop is replaced without touching visited ones', () => {
    const before = plan(CASES[0]!);
    const visited = before.route.stops.slice(0, 1);
    const removed = before.route.stops[1]!.name;
    const after = plan({ ...CASES[0]!, fixedPrefix: visited, banned: { [removed]: true } });
    expect(after.route.stops[0]!.name).toBe(visited[0]!.name);
    expect(after.route.stops.map((stop) => stop.name)).not.toContain(removed);
  });
});

describe("\"I'm behind\" trims in order (trimToFit)", () => {
  it('keeps the loop order, only drops from the end, and fits the budget', () => {
    for (const overrides of CASES) {
      let stops = plan(overrides).route.stops;
      const keep = 2; // one visited + the one you're heading to
      for (let extra = 10; extra <= 90; extra += 10) {
        const state: PlanState = { ...createDefaultPlanState(), ...overrides, extra };
        const kept = trimToFit(state, stops, keep);
        // A prefix of the previous loop: same stops, same order, nothing new.
        expect(kept.map((stop) => stop.name)).toEqual(stops.slice(0, kept.length).map((stop) => stop.name));
        expect(kept.length).toBeGreaterThanOrEqual(Math.min(keep, stops.length));
        const route = generateRoute(state, { ordered: kept });
        if (kept.length > keep) expect(route.totalMins).toBeLessThanOrEqual(route.budget + 1e-9);
        stops = route.stops;
      }
    }
  });

  it('an ordered layout reproduces the loop exactly (what Undo relies on)', () => {
    const { state, route } = plan(CASES[1]!);
    const again = generateRoute(state, { ordered: route.stops });
    expect(again.stops.map((stop) => stop.name)).toEqual(route.stops.map((stop) => stop.name));
    expect(again.totalMins).toBeCloseTo(route.totalMins, 9);
  });
});
