import { isNativeApp } from './platform';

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

type PermissionListener = () => void;
const permissionListeners = new Set<PermissionListener>();

/**
 * Called when the app's location permission may have changed (after a
 * native prompt). The web gets this from PermissionStatus change events;
 * Android has no equivalent, so location.ts announces it itself.
 */
export function onLocationPermissionChange(listener: PermissionListener): () => void {
  permissionListeners.add(listener);
  return () => permissionListeners.delete(listener);
}

function announcePermissionChange() {
  permissionListeners.forEach((listener) => listener());
}

/**
 * The user's position, from Android's location service in the app (with
 * the system permission prompt) or the browser's Geolocation API on the
 * web. Rejects with a LocationError saying why it failed.
 */
export async function getCurrentLocation(): Promise<Coords> {
  return isNativeApp() ? nativeLocation() : webLocation();
}

async function nativeLocation(): Promise<Coords> {
  const { Geolocation } = await import('@capacitor/geolocation');
  type Permission = Awaited<ReturnType<typeof Geolocation.checkPermissions>>;
  // Android 12+ lets people grant only approximate location: that's enough.
  const granted = (permission: Permission) =>
    permission.location === 'granted' || permission.coarseLocation === 'granted';

  let permission: Permission;
  try {
    permission = await Geolocation.checkPermissions();
    if (!granted(permission)) {
      permission = await Geolocation.requestPermissions();
      announcePermissionChange();
    }
  } catch {
    // Thrown when location services are switched off for the whole phone.
    throw new LocationError('unavailable');
  }
  if (!granted(permission)) throw new LocationError('denied');

  try {
    const position = await Geolocation.getCurrentPosition(POSITION_OPTIONS);
    return { lat: position.coords.latitude, lng: position.coords.longitude };
  } catch {
    throw new LocationError('unavailable');
  }
}

function webLocation(): Promise<Coords> {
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
