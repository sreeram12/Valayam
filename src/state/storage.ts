/**
 * localStorage access that never throws. Storage can be missing or refuse
 * writes (private browsing, quota, disabled cookies, some WebViews); in
 * every case the app keeps working and the value just doesn't persist.
 */

/** Storage keys in one place, so versions and names stay unique. */
export const STORAGE_KEYS = {
  personalStarts: 'loop.personalStarts.v1',
  sidebarWidth: 'loop.sidebarWidth.v1',
  welcomeSeen: 'loop.welcomeSeen.v1',
  mapView: 'loop.mapView.v1',
  placeHeights: 'loop.placeHeights.v1',
  loopFeedback: 'loop.feedback.v1',
} as const;

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null): void {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Not persisted — see the module comment.
  }
}

export function readStoredJson(key: string): unknown {
  const raw = readStored(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}
