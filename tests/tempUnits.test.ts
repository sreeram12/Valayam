import { describe, expect, it } from 'vitest';

import { detectLocaleTempUnit, displayTemp, formatTemp, tempUnitForCountry, tempUnitForLocale } from '../src/engine/units';

describe('temperature units follow location, not the distance toggle', () => {
  it('Fahrenheit only where weather is actually reported in Fahrenheit', () => {
    expect(tempUnitForCountry('US')).toBe('F');
    expect(tempUnitForCountry('LR')).toBe('F');
    // Miles countries that still use Celsius for weather:
    expect(tempUnitForCountry('GB')).toBe('C');
    expect(tempUnitForCountry('MM')).toBe('C');
    expect(tempUnitForCountry('FR')).toBe('C');
    expect(tempUnitForCountry('JP')).toBe('C');
    expect(tempUnitForCountry(null)).toBeNull();
    expect(tempUnitForCountry('XX')).toBe('C');
  });

  it('locale detection mirrors the distance-unit pipeline', () => {
    expect(tempUnitForLocale('en-US')).toBe('F');
    expect(tempUnitForLocale('en-GB')).toBe('C');
    expect(tempUnitForLocale('fr-FR')).toBe('C');
    expect(detectLocaleTempUnit(['en-GB', 'en-US'])).toBe('F');
    expect(detectLocaleTempUnit(['de-DE'])).toBe('C');
    expect(detectLocaleTempUnit([])).toBe('C');
  });

  it('converts stored Celsius at display time', () => {
    expect(displayTemp(10, 'F')).toBe(50);
    expect(displayTemp(10, 'C')).toBe(10);
    expect(displayTemp(0, 'F')).toBe(32);
    expect(formatTemp(10, 'F')).toBe('50°F');
    expect(formatTemp(10, 'C')).toBe('10°C');
  });
});
