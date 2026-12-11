import { describe, expect, it } from 'vitest';
import { parseDescribeText } from '../src/engine/describe';
import { fmtClock } from '../src/engine/format';
import { withTimeout } from '../src/engine/net';
import { weatherCondition } from '../src/engine/weather';

describe('weatherCondition (WMO codes)', () => {
  it('maps thunderstorms to storm, even in high wind', () => {
    expect(weatherCondition(95, 10)).toBe('storm');
    expect(weatherCondition(99, 50)).toBe('storm');
  });
  it('maps drizzle, rain, snow and showers to rain', () => {
    for (const code of [51, 61, 67, 71, 77, 80, 82, 85, 86]) expect(weatherCondition(code, 5)).toBe('rain');
  });
  it('uses wind only when it is otherwise dry', () => {
    expect(weatherCondition(3, 40)).toBe('wind');
    expect(weatherCondition(0, 10)).toBe('clear');
  });
});

describe('fmtClock', () => {
  it('formats and wraps past midnight without depending on the date', () => {
    expect(fmtClock(0)).toBe('12:00 AM');
    expect(fmtClock(600)).toBe('10:00 AM');
    expect(fmtClock(13 * 60 + 5)).toBe('1:05 PM');
    expect(fmtClock(1440 + 75)).toBe('1:15 AM');
    expect(fmtClock(-30)).toBe('11:30 PM');
  });
  it('truncates fractional minutes like the old Date-based version', () => {
    expect(fmtClock(600.9)).toBe('10:00 AM');
  });
});

describe('parseDescribeText word boundaries', () => {
  it('does not read interests out of unrelated words', () => {
    const result = parseDescribeText('start near the great theatre, my driver will review it');
    expect(result.updates.interests).toBeUndefined();
  });
  it('does not read a mode out of "pride"', () => {
    expect(parseDescribeText('pride parade').updates.mode).toBeUndefined();
  });
  it('still picks up the documented example', () => {
    const result = parseDescribeText('90 min, bike, art and parks');
    expect(result.updates.minutes).toBe(90);
    expect(result.updates.mode).toBe('bike');
    expect(result.updates.interests).toEqual(['nature', 'art']);
  });
  it('handles plurals, e-bikes and cafés', () => {
    const result = parseDescribeText('2 hours on an e-bike, museums and cafés, flat please');
    expect(result.updates.mode).toBe('ebike');
    expect(result.updates.interests).toEqual(expect.arrayContaining(['art', 'food']));
    expect(result.updates.topo).toBe('flat');
  });
});

describe('withTimeout', () => {
  it('aborts when the caller aborts', () => {
    const controller = new AbortController();
    const signal = withTimeout(controller.signal, 60_000);
    controller.abort();
    expect(signal.aborted).toBe(true);
  });
  it('aborts after the time limit', async () => {
    const signal = withTimeout(undefined, 5);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(signal.aborted).toBe(true);
  });
});
