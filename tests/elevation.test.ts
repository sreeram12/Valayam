import { afterEach, describe, expect, it, vi } from 'vitest';
import { climbStats, fetchElevations, LOOP_SAMPLE_POINTS, sampleAlong } from '../src/engine/elevation';
import { decodeTerrarium, sampleTile, setTileLoader, terrainHeights, tilePosition, type TilePixels } from '../src/engine/terrain';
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
    expect(points.length).toBeLessThanOrEqual(LOOP_SAMPLE_POINTS);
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
    expect(sampleAlong(lineNorth(30)).points.length).toBe(LOOP_SAMPLE_POINTS);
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

/** A fake terrain tile where every pixel encodes `height(x, y)` (pixel coords in the tile). */
function fakeTile(height: (x: number, y: number) => number): TilePixels {
  const data = new Uint8ClampedArray(256 * 256 * 4);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const v = height(x, y) + 32768;
      const i = (y * 256 + x) * 4;
      data[i] = Math.floor(v / 256);
      data[i + 1] = Math.floor(v % 256);
      data[i + 2] = Math.round((v % 1) * 256);
      data[i + 3] = 255;
    }
  }
  return data;
}

afterEach(() => setTileLoader());

describe('terrain tiles', () => {
  it('decodes Terrarium heights', () => {
    expect(decodeTerrarium(128, 0, 0)).toBe(0);
    expect(decodeTerrarium(128, 42, 128)).toBeCloseTo(42.5, 5);
    expect(decodeTerrarium(127, 255, 0)).toBe(-1);
  });

  it('finds the right tile and pixel for a point', () => {
    // Union Square at zoom 15.
    const { x, y, px, py } = tilePosition(37.788, -122.4074);
    expect([x, y]).toEqual([5242, 12664]); // checked independently: 5242.21, 12664.009
    expect(px).toBeGreaterThanOrEqual(0);
    expect(px).toBeLessThan(256);
    expect(py).toBeGreaterThanOrEqual(0);
    expect(py).toBeLessThan(256);
  });

  it('blends neighbouring pixels so heights change smoothly', () => {
    const tile = fakeTile((x) => x); // height rises 1 m per pixel eastward
    expect(sampleTile(tile, 10.5, 50)).toBeCloseTo(10, 5);
    expect(sampleTile(tile, 11, 50)).toBeCloseTo(10.5, 5);
  });

  it('loads each tile once for many points on it', async () => {
    const loads: string[] = [];
    setTileLoader(async (z, x, y) => {
      loads.push(`${z}/${x}/${y}`);
      return fakeTile(() => 20);
    });
    const { points } = sampleAlong(lineNorth(0.5));
    const heights = await terrainHeights(points);
    heights.forEach((h) => expect(h).toBeCloseTo(20, 5));
    expect(loads.length).toBeLessThanOrEqual(2);
    await terrainHeights(points);
    expect(loads.length).toBeLessThanOrEqual(2); // cached
  });
});

describe('fetching heights', () => {
  it('measures a loop from the terrain tiles and caches the climb', async () => {
    let loads = 0;
    // Heights rise northward: 0.5 m per pixel row going up the tile (≈ 4.8 m), so a steep street.
    setTileLoader(async (_z, _x, y) => {
      loads++;
      return fakeTile((_px, py) => (12663 - y) * 128 + (255 - py) * 0.5);
    });
    const coords = lineNorth(1.5);
    await requestClimb('test:hill', coords);
    const climb = cachedClimb('test:hill')!;
    expect(climb.gain).toBeGreaterThan(100);
    expect(climb.maxGrade).toBeGreaterThan(8);
    expect(climb.dists.length).toBe(climb.elevs.length);
    const before = loads;
    await requestClimb('test:hill', coords);
    expect(loads).toBe(before); // cached: nothing reloads
  });

  it('a tile that fails to load leaves the estimate in place', async () => {
    setTileLoader(async () => {
      throw new Error('offline');
    });
    await requestClimb('test:offline', lineNorth(1));
    expect(cachedClimb('test:offline')).toBeUndefined();
  });

  it('rejects impossible heights', async () => {
    setTileLoader(async () => fakeTile(() => 20000));
    await expect(fetchElevations([{ lat: 37.78, lng: -122.4 }])).rejects.toThrow();
  });
});

describe('when a terrain tile fails to load', () => {
  it('retries the loop after a pause instead of giving up for the session', async () => {
    vi.useFakeTimers();
    try {
      let calls = 0;
      setTileLoader(async () => {
        calls++;
        if (calls === 1) throw new Error('503');
        return fakeTile(() => 10);
      });
      const done = requestClimb('test:retry', lineNorth(0.3));
      await vi.advanceTimersByTimeAsync(1_000);
      await done;
      expect(cachedClimb('test:retry')).toBeUndefined(); // first try failed
      await vi.advanceTimersByTimeAsync(31_000); // the retry
      await vi.runAllTimersAsync();
      expect(cachedClimb('test:retry')).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
