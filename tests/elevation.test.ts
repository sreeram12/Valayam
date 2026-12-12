import { afterEach, describe, expect, it, vi } from 'vitest';
import { climbStats, ELEVATION_MAX_POINTS, fetchElevations, sampleAlong } from '../src/engine/elevation';
import { cachedClimb, requestClimb } from '../src/state/useRouteClimb';

/** A straight line north from Union Square, `km` long, as [lng, lat] street points. */
function lineNorth(km: number, steps = 10): [number, number][] {
  const lat0 = 37.788;
  const lng = -122.4075;
  return Array.from({ length: steps + 1 }, (_, i) => [lng, lat0 + ((km / 111.2) * i) / steps] as [number, number]);
}

afterEach(() => vi.unstubAllGlobals());

describe('sampleAlong', () => {
  it('spaces points evenly along the route and keeps both ends', () => {
    const { points, dists } = sampleAlong(lineNorth(2));
    expect(points.length).toBeLessThanOrEqual(ELEVATION_MAX_POINTS);
    expect(dists[0]).toBe(0);
    expect(dists[dists.length - 1]).toBeCloseTo(2000, -1);
    const gaps = dists.slice(1).map((d, i) => d - dists[i]!);
    // All gaps equal except possibly the last.
    gaps.slice(0, -1).forEach((gap) => expect(gap).toBeCloseTo(gaps[0]!, 3));
    expect(points[points.length - 1]!.lat).toBeCloseTo(lineNorth(2).at(-1)![1], 6);
  });

  it('never samples closer than 40 m, and caps long loops at one request', () => {
    const { dists } = sampleAlong(lineNorth(0.4));
    dists.slice(1, -1).forEach((d, i) => expect(d - dists[i]!).toBeGreaterThanOrEqual(40));
    expect(dists.length).toBeGreaterThanOrEqual(10);
    expect(sampleAlong(lineNorth(30)).points.length).toBe(ELEVATION_MAX_POINTS);
  });

  it('returns nothing for a route with no length', () => {
    expect(sampleAlong([[-122.4, 37.7]]).points).toEqual([]);
  });
});

describe('climbStats', () => {
  const dists = Array.from({ length: 21 }, (_, i) => i * 50); // 1 km, every 50 m

  it('a steady 10% hill: 100 m climb, 10% steepest', () => {
    const stats = climbStats({ dists, elevs: dists.map((d) => d * 0.1) });
    expect(stats.gain).toBe(100);
    expect(stats.maxGrade).toBeCloseTo(10, 5);
  });

  it('flat ground with terrain-model noise counts as flat', () => {
    const elevs = dists.map((_, i) => 20 + (i % 2 ? 1.5 : -1.5));
    const stats = climbStats({ dists, elevs });
    expect(stats.gain).toBe(0);
    expect(stats.maxGrade).toBeLessThan(3);
  });

  it('up and over: counts the climb once, and the steep side sets the grade', () => {
    // Up 60 m over 300 m (20%), then down gently over 700 m.
    const elevs = dists.map((d) => (d <= 300 ? d * 0.2 : 60 - (d - 300) * (60 / 700)));
    const stats = climbStats({ dists, elevs });
    expect(stats.gain).toBe(60);
    expect(stats.maxGrade).toBeCloseTo(20, 5);
  });

  it('a short spike cannot fake a cliff (grade is measured over 150 m)', () => {
    const elevs = dists.map((_, i) => (i === 10 ? 30 : 10));
    expect(climbStats({ dists, elevs }).maxGrade).toBeLessThanOrEqual(20 / 1.5 + 1e-9);
  });
});

describe('fetching heights', () => {
  it('asks Open-Meteo once for every sampled point and caches the climb', async () => {
    const coords = lineNorth(1.5);
    const fetchMock = vi.fn(async (url: string) => {
      const n = new URL(url).searchParams.get('latitude')!.split(',').length;
      return new Response(JSON.stringify({ elevation: Array.from({ length: n }, (_, i) => i * 3) }));
    });
    vi.stubGlobal('fetch', fetchMock);
    await requestClimb('test:hill', coords);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/elevation\?latitude=/);
    const climb = cachedClimb('test:hill')!;
    expect(climb.gain).toBeGreaterThan(50);
    expect(climb.dists.length).toBe(climb.elevs.length);
    // Cached: asking again does not refetch.
    await requestClimb('test:hill', coords);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('a failed or odd response leaves the estimate in place (no cached climb)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ elevation: [1, 2] }))));
    await requestClimb('test:bad', lineNorth(1));
    expect(cachedClimb('test:bad')).toBeUndefined();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await requestClimb('test:offline', lineNorth(1));
    expect(cachedClimb('test:offline')).toBeUndefined();
  });

  it('rejects responses with missing heights', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ elevation: [1, null] }))));
    await expect(fetchElevations([{ lat: 1, lng: 1 }, { lat: 2, lng: 2 }])).rejects.toThrow();
  });
});
