import type { UnitSystem } from '../types';

const IMPERIAL_COUNTRIES: Record<string, 1> = { US: 1, GB: 1, LR: 1, MM: 1 };

export function unitForCountry(countryCode: string | null | undefined): UnitSystem | null {
  if (!countryCode) return null;
  const code = String(countryCode).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return IMPERIAL_COUNTRIES[code] ? 'mi' : 'km';
}

export function unitForLocale(locale: string | null | undefined): UnitSystem {
  if (!locale) return 'km';
  const raw = String(locale).trim();
  if (!raw) return 'km';
  const parts = raw.replace(/_/g, '-').split('-');
  const lang = (parts[0] ?? '').toLowerCase();
  const region = parts.length > 1 ? (parts[parts.length - 1] ?? '').toUpperCase() : '';
  if (region) {
    const byRegion = unitForCountry(region);
    if (byRegion) return byRegion;
  }
  if (lang === 'my') return 'mi';
  if (lang === 'lr') return 'mi';
  if (raw.toLowerCase() === 'lr' || raw.toLowerCase() === 'my') return 'mi';
  return 'km';
}

export function coarseCountryFromCoords(lat: number, lng: number): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (lat >= 24.3 && lat <= 49.5 && lng >= -125.1 && lng <= -66.8) return 'US';
  if (lat >= 51 && lat <= 72 && lng >= -170 && lng <= -129) return 'US';
  if (lat >= 18 && lat <= 23.5 && lng >= -161.5 && lng <= -154.5) return 'US';
  if (lat >= 37.2 && lat <= 38.6 && lng >= -123.2 && lng <= -121.9) return 'US';
  if (lat >= 40.4 && lat <= 41.2 && lng >= -74.3 && lng <= -73.6) return 'US';
  if (lat >= 41.6 && lat <= 42.3 && lng >= 12.2 && lng <= 12.8) return 'IT';
  if (lat >= 41.2 && lat <= 41.6 && lng >= 1.9 && lng <= 2.35) return 'ES';
  if (lat >= 52.2 && lat <= 52.5 && lng >= 4.6 && lng <= 5.15) return 'NL';
  if (lat >= 35.4 && lat <= 36.0 && lng >= 139.4 && lng <= 140.05) return 'JP';
  if (lat >= 49.8 && lat <= 58.8 && lng >= -8.3 && lng <= 1.9) return 'GB';
  if (lat >= 6.0 && lat <= 8.6 && lng >= -11.6 && lng <= -7.2) return 'LR';
  if (lat >= 9.4 && lat <= 28.6 && lng >= 92 && lng <= 101.2) return 'MM';
  return null;
}

export function detectLocaleUnit(locales: readonly string[] = []): UnitSystem {
  for (const locale of locales) {
    const unit = unitForLocale(locale);
    if (unit) return unit;
  }
  return 'km';
}

export function browserLocales(): string[] {
  try {
    if (navigator.languages?.length) return [...navigator.languages];
    if (navigator.language) return [navigator.language];
  } catch {
    // Keep the vanilla fallback.
  }
  return [];
}
