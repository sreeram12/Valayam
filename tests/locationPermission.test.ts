import { describe, expect, it } from 'vitest';
import { firstScreenMode, type LocationPermissionState } from '../src/state/useLocationPermission';

describe('firstScreenMode (permission → first-screen mapping)', () => {
  const cases: Array<[LocationPermissionState, boolean, 'located' | 'city-first']> = [
    // Permission already granted: GPS may be used silently, no city ask.
    ['granted', false, 'located'],
    ['granted', true, 'located'],
    // Not granted: lead with the city picker…
    ['prompt', false, 'city-first'],
    ['denied', false, 'city-first'],
    ['unknown', false, 'city-first'],
    // …unless a GPS fix already landed this session (the user opted in
    // through the 📍 button), in which case the located card takes over.
    ['prompt', true, 'located'],
    ['denied', true, 'located'],
    ['unknown', true, 'located'],
  ];
  it.each(cases)('permission=%s hasGpsFix=%s → %s', (permission, hasGpsFix, expected) => {
    expect(firstScreenMode(permission, hasGpsFix)).toBe(expected);
  });
});
