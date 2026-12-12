import { useEffect, useState } from 'react';

export type LocationPermissionState = 'granted' | 'prompt' | 'denied' | 'unknown';

export type FirstScreenMode = 'located' | 'city-first';

/**
 * Which face the quick-start card shows first:
 * - 'located' — we may use (or already have) the user's position, so the
 *   card leads with the plan summary and GPS-derived city/start.
 * - 'city-first' — location permission is not granted, so the card leads
 *   with the city picker; we never assume a location we don't have.
 */
export function firstScreenMode(permission: LocationPermissionState, hasGpsFix: boolean): FirstScreenMode {
  return permission === 'granted' || hasGpsFix ? 'located' : 'city-first';
}

function mapState(state: PermissionState): LocationPermissionState {
  return state === 'granted' || state === 'prompt' || state === 'denied' ? state : 'unknown';
}

/**
 * Live view of the geolocation permission. Degrades to 'unknown' when the
 * Permissions API is unavailable (older browsers, jsdom) and never throws.
 * Updates mid-session via the PermissionStatus change event, so granting
 * permission through the 📍 button flips the state without a reload.
 */
export function useLocationPermission(): LocationPermissionState {
  const [permission, setPermission] = useState<LocationPermissionState>('unknown');

  useEffect(() => {
    let status: PermissionStatus | null = null;
    let cancelled = false;
    try {
      const permissions = navigator.permissions as Permissions | undefined;
      if (!permissions || typeof permissions.query !== 'function') return;
      permissions
        .query({ name: 'geolocation' })
        .then((result) => {
          if (cancelled) return;
          status = result;
          setPermission(mapState(result.state));
          result.onchange = () => {
            if (!cancelled) setPermission(mapState(result.state));
          };
        })
        .catch(() => {
          if (!cancelled) setPermission('unknown');
        });
    } catch {
      setPermission('unknown');
    }
    return () => {
      cancelled = true;
      if (status) status.onchange = null;
    };
  }, []);

  return permission;
}
