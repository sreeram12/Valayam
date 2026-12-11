/**
 * The one phone/desktop breakpoint. Below it the app is a phone shell (map +
 * bottom sheet + Stops panel); at or above it, a sidebar beside the map. Keep
 * in step with the `1024px` / `1023.98px` media queries in the CSS modules
 * (CSS cannot import this constant).
 */
export const DESKTOP_MIN_WIDTH = 1024;
export const DESKTOP_QUERY = `(min-width: ${DESKTOP_MIN_WIDTH}px)`;

export function isDesktopLayout(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(DESKTOP_QUERY).matches;
}
