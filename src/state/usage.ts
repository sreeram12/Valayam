import { inject, pageview } from '@vercel/analytics';

/**
 * Anonymous usage counts, to learn whether people actually plan and start
 * loops. Uses Vercel Web Analytics: no cookies, no personal data, no
 * locations. The free plan counts page views only, so each action is sent
 * as a view of `/event/<name>`; the dashboard's Pages list shows how many
 * times (and how many visitors) did each one.
 *
 * Only runs on the deployed website: not in development, tests or the
 * Android app (which has no Vercel analytics endpoint).
 */
let enabled = false;
const sentOnce = new Set<string>();

function onDeployedSite(where: Pick<Location, 'protocol' | 'hostname'>): boolean {
  const { protocol, hostname } = where;
  return protocol === 'https:' && hostname !== 'localhost' && !hostname.endsWith('.localhost');
}

export function initUsage(where: Pick<Location, 'protocol' | 'hostname'> | undefined = globalThis.location): void {
  if (enabled || !where || !onDeployedSite(where)) return;
  enabled = true;
  inject({ mode: 'production' });
}

export type UsageEvent =
  | 'find-loops'
  | 'new-ideas'
  | 'open-details'
  | 'start-loop'
  | 'google-maps'
  | 'finished-loop'
  | 'feedback-up'
  | 'feedback-down'
  | `city/${string}`
  | `mode/${string}`;

/** Count an action. `once`: at most once per visit (e.g. which city was tried). */
export function trackUsage(event: UsageEvent, once = false): void {
  if (once) {
    if (sentOnce.has(event)) return;
    sentOnce.add(event);
  }
  if (!enabled) return;
  const path = `/event/${event}`;
  try {
    pageview({ route: path, path });
  } catch {
    // Counting must never break the app.
  }
}
