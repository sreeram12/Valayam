import { isNativeApp } from './platform';

/**
 * App-wide native behaviour that has nothing to do with React state:
 * external links and the status bar. Call once at startup; a no-op on the
 * website.
 */
export function initNativeShell(): void {
  if (!isNativeApp()) return;
  document.documentElement.classList.add('native-app');
  document.addEventListener('click', openExternalLinksOutside, true);
  void followThemeInStatusBar();
}

/** Google Maps directions open in the Maps app, not a web page. */
function isGoogleMapsUrl(url: URL): boolean {
  return (
    (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname.startsWith('/maps')) ||
    url.hostname === 'maps.google.com' ||
    url.hostname === 'maps.app.goo.gl'
  );
}

/**
 * In the app, a link to another site would otherwise replace the app's own
 * page inside its web view. Instead:
 * - Google Maps links go to Android, which hands them to the Maps app (or
 *   the browser when Maps isn't installed);
 * - anything else (ticket pages) opens in an in-app browser tab with a
 *   close button that returns straight to the loop.
 */
function openExternalLinksOutside(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (!(anchor instanceof HTMLAnchorElement)) return;
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return;
  }
  if (url.origin === window.location.origin || !/^https?:$/.test(url.protocol)) return;
  event.preventDefault();
  if (isGoogleMapsUrl(url)) {
    // Capacitor sends navigation to another host out to Android as a
    // VIEW intent, which the Maps app claims.
    window.location.assign(url.href);
    return;
  }
  void import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: url.href }));
}

/** Light status-bar icons on the dark theme, dark icons on the light one. */
async function followThemeInStatusBar(): Promise<void> {
  const { StatusBar, Style } = await import('@capacitor/status-bar');
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    void StatusBar.setStyle({ style: dark.matches ? Style.Dark : Style.Light }).catch(() => undefined);
  };
  apply();
  dark.addEventListener('change', apply);
}
