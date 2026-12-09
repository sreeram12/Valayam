import { describe, expect, it } from 'vitest';
import { CATS, CITIES, CITY_CURRENCY, MODES, PACES } from '../src/data/cities';
import { CAT_I18N, I18N, MODE_I18N, PACE_I18N } from '../src/i18n/dictionaries';
import { loadVanilla } from './vanillaHarness';

const vanilla = loadVanilla();

describe('data integrity vs vanilla js/data.js', () => {
  it('has 18 cities / 274 places / 140 starting points', () => {
    const cityKeys = Object.keys(CITIES);
    expect(cityKeys.length).toBe(18);
    let places = 0;
    let starts = 0;
    for (const key of cityKeys) {
      places += CITIES[key as keyof typeof CITIES].pois.length;
      starts += CITIES[key as keyof typeof CITIES].starts.length;
    }
    expect(places).toBe(274);
    expect(starts).toBe(140);
  });

  it('deep-matches every place and starting point (0 mismatches)', () => {
    const vCities = vanilla.CITIES as typeof CITIES;
    const mismatches: string[] = [];
    expect(Object.keys(vCities).sort()).toEqual(Object.keys(CITIES).sort());
    for (const key of Object.keys(CITIES) as (keyof typeof CITIES)[]) {
      const tsCity = CITIES[key];
      const vCity = vCities[key];
      if (tsCity.name !== vCity.name || tsCity.country !== vCity.country) mismatches.push(`${key}: name/country`);
      // Scenic rides (Phase 1 "transit as experience") exist only in the
      // React data — the vanilla fixture predates them — so they are
      // excluded from the fixture comparison, like POST_MIGRATION_KEYS below.
      const tsPois = tsCity.pois.filter((place) => place.visitKind !== 'scenic-ride');
      if (tsPois.length !== vCity.pois.length) mismatches.push(`${key}: poi count`);
      tsPois.forEach((place, index) => {
        const other = vCity.pois[index];
        if (!other) return;
        for (const field of ['name', 'lat', 'lng', 'elev', 'mins', 'visitTypicalMin', 'visitQuickMin', 'entryCost', 'visitKind', 'address', 'blurb'] as const) {
          if (place[field] !== other[field]) mismatches.push(`${key}/${place.name}: ${field} ${JSON.stringify(place[field])} != ${JSON.stringify(other[field])}`);
        }
        if (JSON.stringify(place.cats) !== JSON.stringify(other.cats)) mismatches.push(`${key}/${place.name}: cats`);
        if ((place.costNote ?? null) !== (other.costNote ?? null)) mismatches.push(`${key}/${place.name}: costNote`);
        if ((place.ticketUrl ?? null) !== (other.ticketUrl ?? null)) mismatches.push(`${key}/${place.name}: ticketUrl`);
      });
      tsCity.starts.forEach((start, index) => {
        const other = vCity.starts[index];
        if (!other) {
          mismatches.push(`${key}: missing start ${index}`);
          return;
        }
        for (const field of ['label', 'lat', 'lng', 'elev', 'address'] as const) {
          if (start[field] !== other[field]) mismatches.push(`${key}/start${index}: ${field}`);
        }
      });
    }
    expect(mismatches).toEqual([]);
  });

  it('deep-matches CATS / MODES / PACES / CITY_CURRENCY', () => {
    expect(JSON.parse(JSON.stringify(CATS))).toEqual(JSON.parse(JSON.stringify(vanilla.CATS)));
    expect(JSON.parse(JSON.stringify(MODES))).toEqual(JSON.parse(JSON.stringify(vanilla.MODES)));
    expect(JSON.parse(JSON.stringify(PACES))).toEqual(JSON.parse(JSON.stringify(vanilla.PACES)));
    expect(JSON.parse(JSON.stringify(CITY_CURRENCY))).toEqual(JSON.parse(JSON.stringify(vanilla.CITY_CURRENCY)));
  });

  it('deep-matches the i18n dictionaries', () => {
    // Post-migration additions: components built during the React port
    // referenced these keys but no dictionary ever defined them, so the
    // raw key names rendered on screen (e.g. "paceDesc_balanced"). They
    // exist only in the React dictionaries, English-only for now (other
    // locales fall back to English, as with other long copy).
    const POST_MIGRATION_KEYS = [
      'addMyStartTitle', 'addStartNote', 'alternateOption', 'backToOriginalLoop', 'cancel',
      'collapseSidebar', 'customise', 'delete',
      'describePh', 'dropPin', 'expandSidebar', 'heard', 'hillsPref',
      'liveWeather', 'makeThisThePlan', 'mineGroup', 'myStarts', 'nameYourStart', 'noPointYet',
      'noSavedStarts', 'paceDesc_balanced', 'paceDesc_moving', 'paceDesc_stops',
      'pickPointFirst', 'pinSet', 'planTab', 'recommended', 'saveStart', 'scenicRide', 'simWeatherNote',
      'startAt', 'startDeleted', 'startName', 'startNamePh', 'startSaved',
      'startingPoint', 'tapAgainDelete', 'tooFarStart', 'tooFarStart2',
      'unitAutoNote', 'unitFromLoc', 'unitKm', 'unitManualNote', 'unitMi', 'unitsSetKm', 'unitsSetMiles',
      'useMyLocation', 'useStart', 'whereExploring', 'whereIsIt', 'youreRiding',
    ];
    const reactI18N = JSON.parse(JSON.stringify(I18N)) as Record<string, Record<string, string>>;
    for (const key of POST_MIGRATION_KEYS) delete reactI18N.en[key];
    expect(reactI18N).toEqual(JSON.parse(JSON.stringify(vanilla.I18N)));
    expect(JSON.parse(JSON.stringify(CAT_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.CAT_I18N)));
    expect(JSON.parse(JSON.stringify(MODE_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.MODE_I18N)));
    expect(JSON.parse(JSON.stringify(PACE_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.PACE_I18N)));
  });
});
