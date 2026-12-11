import { describe, expect, it } from 'vitest';
import { minutesUntil, nowHHMM } from '../src/engine/format';
import { hoursWarning, isLateStart, rideLikelyRunning } from '../src/engine/hours';
import { nextQuarterHour } from '../src/state/defaultState';

const at = (h: number, m: number) => new Date(2026, 11, 10, h, m, 0);

describe('opening-hours warnings', () => {
  it('flags a museum visit at 11:24 PM but not at 2 PM', () => {
    expect(hoursWarning('ticketed-indoor', 23 * 60 + 24, 23 * 60 + 34)).not.toBe('');
    expect(hoursWarning('ticketed-indoor', 14 * 60, 15 * 60)).toBe('');
  });

  it('flags a visit that crosses midnight, using clock minutes past 1440', () => {
    expect(hoursWarning('food', 24 * 60 + 54, 25 * 60 + 24)).not.toBe('');
    expect(hoursWarning('outdoor', 23 * 60 + 50, 24 * 60 + 10)).not.toBe('');
  });

  it('treats late starts and ride service hours sensibly', () => {
    expect(isLateStart(23 * 60)).toBe(true);
    expect(isLateStart(10 * 60)).toBe(false);
    expect(rideLikelyRunning(23 * 60)).toBe(false);
    expect(rideLikelyRunning(11 * 60)).toBe(true);
  });
});

describe('real-clock helpers', () => {
  it('counts minutes until a back-by time across midnight', () => {
    // 10:16 PM now, back by 1:56 AM (expressed as 25:56) → 3h 40m left.
    expect(minutesUntil(25 * 60 + 56, at(22, 16))).toBe(220);
    // Already past the back-by time → negative.
    expect(minutesUntil(22 * 60, at(22, 16))).toBe(-16);
  });

  it('formats now and rounds the default start to the next quarter hour', () => {
    expect(nowHHMM(at(9, 5))).toBe('09:05');
    expect(nextQuarterHour(at(22, 9))).toBe('22:15');
    expect(nextQuarterHour(at(23, 50))).toBe('00:00');
    expect(nextQuarterHour(at(10, 15))).toBe('10:30');
  });
});
