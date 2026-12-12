import { beforeEach, describe, expect, it } from 'vitest';
import { CITIES } from '../src/data/cities';
import { splitLegs } from '../src/engine/elevation';
import { currentStart, legInfo } from '../src/engine/geo';
import { generateRoute } from '../src/engine/planner';
import { addLegClimbs, addPlaceElevations, elevAt, latestElevSeq, resetRealElevations } from '../src/engine/realElevation';
import { loopOptions, stopsKey } from '../src/state/alternatives';
import { createDefaultPlanState } from '../src/state/defaultState';
import type { PlanState } from '../src/types';

const base = (overrides: Partial<PlanState> = {}): PlanState => ({ ...createDefaultPlanState(), ...overrides });

beforeEach(() => resetRealElevations());

describe('real heights in the planner', () => {
  it('place heights apply only from the snapshot they arrived in', () => {
    const place = CITIES.sf.pois[0]!;
    addPlaceElevations([{ lat: place.lat, lng: place.lng, elev: 123 }]);
    expect(elevAt(place, 0)).toBe(place.elev || 0);
    expect(elevAt(place, latestElevSeq())).toBe(123);
  });

  it('a leg with a measured climb uses it for time and grade instead of the estimate', () => {
    const state = base({ mode: 'bike' });
    const start = currentStart(state);
    const place = CITIES.sf.pois.find((poi) => poi.name.includes('Coit')) ?? CITIES.sf.pois[1]!;
    const estimate = legInfo(state, start, place, 'bike');
    addLegClimbs('bike', [[start, place, { gain: 150, maxGrade: 18 }]]);
    // Same plan snapshot: nothing changes.
    expect(legInfo(state, start, place, 'bike').mins).toBe(estimate.mins);
    const real = legInfo({ ...state, elevSeq: latestElevSeq() }, start, place, 'bike');
    expect(real.gain).toBe(150);
    expect(real.absGrade).toBe(18);
    expect(real.mins).toBeGreaterThan(estimate.mins);
    // Only for the mode it was measured on.
    expect(legInfo({ ...state, elevSeq: latestElevSeq() }, start, place, 'walk').gain).not.toBe(150);
  });

  it('"Prefer flat" steers away from a leg once it is known to be steep', () => {
    const state = base({ topo: 'flat', mode: 'bike' });
    const before = generateRoute(state);
    expect(before.stops.length).toBeGreaterThan(0);
    const start = currentStart(state);
    // Make the opening leg of the chosen loop a wall.
    addLegClimbs('bike', [[start, before.stops[0]!, { gain: 400, maxGrade: 30 }]]);
    const after = generateRoute({ ...state, elevSeq: latestElevSeq() });
    expect(after.stops[0]!.name).not.toBe(before.stops[0]!.name);
  });

  it('loop options stay the same until the snapshot advances', () => {
    const state = base();
    const first = loopOptions(state, 0).map((option) => option.key);
    const start = currentStart(state);
    for (const poi of CITIES.sf.pois) addLegClimbs('bike', [[start, poi, { gain: 300, maxGrade: 25 }]]);
    expect(loopOptions(state, 0).map((option) => option.key)).toEqual(first);
    // And the picked option re-plans to exactly itself.
    const option = loopOptions(state, 0)[1]!;
    expect(stopsKey(generateRoute({ ...state, ...option.patch }))).toBe(option.key);
  });
});

describe('splitLegs', () => {
  it('measures each leg between waypoints along the route', () => {
    // 2 km due north, sampled every 100 m: flat for 1 km, then a steady 10% climb.
    const points = Array.from({ length: 21 }, (_, i) => ({ lat: 37.78 + (0.1 * i) / 111.2, lng: -122.4 }));
    const dists = points.map((_, i) => i * 100);
    const elevs = dists.map((d) => (d <= 1000 ? 10 : 10 + (d - 1000) * 0.1));
    const legs = splitLegs(points, dists, elevs, [points[0]!, points[10]!, points[20]!]);
    expect(legs).toHaveLength(2);
    expect(legs[0]!.gain).toBe(0);
    expect(legs[0]!.maxGrade).toBeLessThan(1);
    expect(legs[1]!.gain).toBe(100);
    expect(legs[1]!.maxGrade).toBeCloseTo(10, 5);
  });

  it('a short leg (under 150 m) still gets a grade, from its ends', () => {
    const points = [0, 1, 2].map((i) => ({ lat: 37.78 + (0.05 * i) / 111.2, lng: -122.4 }));
    const legs = splitLegs(points, [0, 50, 100], [0, 5, 10], [points[0]!, points[2]!]);
    expect(legs[0]!.maxGrade).toBeCloseTo(10, 5);
  });
});

