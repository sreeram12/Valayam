/** Default time limit for calls to the free public services (weather, routing, Overpass). */
export const FETCH_TIMEOUT_MS = 10_000;

/**
 * A signal that aborts when `signal` does (the caller cancelled — e.g. the
 * plan changed) or after `ms`, so a hung public service never leaves the UI
 * on "loading…" forever. Builds it by hand because AbortSignal.any /
 * AbortSignal.timeout are missing on older iOS Safari.
 */
export function withTimeout(signal?: AbortSignal, ms = FETCH_TIMEOUT_MS): AbortSignal {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, ms);
  controller.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  if (signal) {
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  }
  return controller.signal;
}
