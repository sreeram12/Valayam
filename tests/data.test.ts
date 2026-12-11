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

  it('keeps every vanilla i18n string, and every locale covers every English key', () => {
    // The React dictionaries have grown past the vanilla ones: keys added
    // during the port, and full translations for keys the vanilla app only
    // had in English. Every vanilla string must still be there unchanged,
    // except these deliberate copy edits.
    const INTENTIONAL_CHANGES = new Set([
      'en.dsBlock', // developer wording ("needs a key") replaced with user-facing copy
      'en.psPinHint', // the pin is now set on a real street map, not a dot pad
    ]);
    const reactI18N = I18N as unknown as Record<string, Record<string, string>>;
    const vanillaI18N = vanilla.I18N as Record<string, Record<string, string>>;
    const changed: string[] = [];
    for (const [lang, strings] of Object.entries(vanillaI18N)) {
      for (const [key, value] of Object.entries(strings)) {
        if (INTENTIONAL_CHANGES.has(`${lang}.${key}`)) continue;
        if (reactI18N[lang]?.[key] !== value) changed.push(`${lang}.${key}`);
      }
    }
    expect(changed).toEqual([]);
    const missing: string[] = [];
    for (const [lang, strings] of Object.entries(reactI18N)) {
      for (const key of Object.keys(reactI18N.en!)) if (!(key in strings)) missing.push(`${lang}.${key}`);
    }
    expect(missing).toEqual([]);
    expect(JSON.parse(JSON.stringify(CAT_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.CAT_I18N)));
    expect(JSON.parse(JSON.stringify(MODE_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.MODE_I18N)));
    expect(JSON.parse(JSON.stringify(PACE_I18N))).toEqual(JSON.parse(JSON.stringify(vanilla.PACE_I18N)));
  });
});
