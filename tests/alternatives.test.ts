import { describe, expect, it } from 'vitest';
import { generateRoute } from '../src/engine/planner';
import { loopOptions, nextBase, stopOverlap, stopsKey, LOOP_OPTIONS } from '../src/state/alternatives';
import { createDefaultPlanState } from '../src/state/defaultState';
import type { PlannedRoute, PlanState } from '../src/types';

const state = (over: Partial<PlanState> = {}): PlanState => ({ ...createDefaultPlanState(), startTime: '10:00', ...over });

const CASES: Partial<PlanState>[] = [
  { city: 'sf', minutes: 90, mode: 'bike' },
  { city: 'paris', minutes: 180, mode: 'walk', interests: ['history', 'art'] },
  { city: 'nyc', minutes: 120, mode: 'ebike', interests: ['views', 'food'] },
  { city: 'tokyo', minutes: 240, mode: 'bike', interests: ['architecture'] },
];

describe('loop alternatives', () => {
  for (const over of CASES) {
    it(`${over.city} ${over.minutes} min: up to three distinct loops, no near-duplicates`, () => {
      const options = loopOptions(state(over), 0);
      expect(options.length).toBeGreaterThanOrEqual(2);
      expect(options.length).toBeLessThanOrEqual(LOOP_OPTIONS);
      const keys = options.map((option) => option.key);
      expect(new Set(keys).size).toBe(keys.length);
      for (let i = 0; i < options.length; i++) {
        for (let j = i + 1; j < options.length; j++) {
          expect(stopOverlap(options[i]!.route, options[j]!.route)).toBeLessThanOrEqual(0.5);
        }
      }
      // No loop visits a stop twice.
      for (const option of options) {
        const names = option.route.stops.map((stop) => stop.name);
        expect(new Set(names).size).toBe(names.length);
      }
    });
  }

  it('each option is reproducible: committing its patch re-plans exactly that loop', () => {
    const base = state({ city: 'london', minutes: 120 });
    for (const option of loopOptions(base, 3)) {
      expect(stopsKey(generateRoute({ ...base, ...option.patch }))).toBe(option.key);
    }
  });

  it('the first option is the plan as it stands', () => {
    const base = state({ city: 'rome', minutes: 90, shuffle: 5 });
    expect(loopOptions(base, 5)[0]!.key).toBe(stopsKey(generateRoute(base)));
  });

  it('keeps the user’s own removed stops out of every option', () => {
    const base = state({ city: 'sf', minutes: 120 });
    const first = generateRoute(base).stops[0]!.name;
    const options = loopOptions({ ...base, banned: { [first]: true } }, 0);
    for (const option of options) expect(option.route.stops.map((stop) => stop.name)).not.toContain(first);
  });

  it('nothing fits: a single empty option and no alternatives', () => {
    const options = loopOptions(state({ city: 'sf', minutes: 5, mode: 'walk' }), 0);
    expect(options.length).toBe(1);
    expect(options[0]!.route.stops.length).toBe(0);
  });

  it('drops candidates the planner fails on, and keeps the rest', () => {
    let calls = 0;
    const flaky = (input: PlanState): PlannedRoute => {
      calls++;
      if (calls === 2) throw new Error('planner failed');
      return generateRoute(input);
    };
    const options = loopOptions(state({ city: 'paris', minutes: 180, mode: 'walk' }), 0, flaky);
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(new Set(options.map((option) => option.key)).size).toBe(options.length);
  });

  it('returns nothing when the planner fails on the plan itself', () => {
    expect(loopOptions(state(), 0, () => { throw new Error('down'); })).toEqual([]);
  });

  it('collapses to fewer options when every candidate repeats the same stops', () => {
    const fixed = generateRoute(state());
    expect(loopOptions(state(), 0, () => fixed).length).toBe(1);
  });

  it('"New ideas" starts past every seed the previous batch used', () => {
    const options = loopOptions(state(), 0);
    const next = nextBase(options, 0);
    for (const option of options) expect(next).toBeGreaterThan(option.patch.shuffle);
  });
});
