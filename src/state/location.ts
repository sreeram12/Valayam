export interface Coords {
  lat: number;
  lng: number;
}

export type LocationFailure = 'unsupported' | 'denied' | 'unavailable';

export class LocationError extends Error {
  constructor(readonly reason: LocationFailure) {
    super(`location ${reason}`);
    this.name = 'LocationError';
  }
}

/** A city-level fix is plenty: the planner snaps to the nearest city. */
const POSITION_OPTIONS = { enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 };

/** W3C GeolocationPositionError.PERMISSION_DENIED */
const WEB_PERMISSION_DENIED = 1;

/**
 * The user's position from the browser's Geolocation API. Rejects with a
 * LocationError saying why it failed.
 */
export function getCurrentLocation(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation?.getCurrentPosition) {
      reject(new LocationError('unsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (error) => reject(new LocationError(error?.code === WEB_PERMISSION_DENIED ? 'denied' : 'unavailable')),
      POSITION_OPTIONS,
    );
  });
}

/** The i18n key for a failed location request. */
export function locationErrorKey(error: unknown): 'locUnsupported' | 'locDenied' | 'locUnavailable' {
  const reason = error instanceof LocationError ? error.reason : 'unavailable';
  if (reason === 'unsupported') return 'locUnsupported';
  return reason === 'denied' ? 'locDenied' : 'locUnavailable';
}
