import type { PlannedRoute, VisitKind } from '../types';

/**
 * Typical opening windows by kind of stop (minutes after midnight). The
 * curated data has no per-place opening hours yet, so these are broad,
 * deliberately generous rules of thumb — used only to WARN that a stop is
 * probably closed at the planned time, never to claim it is open.
 */
const USUAL_WINDOW: Record<VisitKind, { open: number; close: number; message: string }> = {
  'ticketed-indoor': { open: 9 * 60 + 30, close: 18 * 60, message: 'Probably closed at this time — museums and ticketed sights usually open about 10 am–5 pm' },
  'free-indoor': { open: 9 * 60 + 30, close: 18 * 60, message: 'Probably closed at this time — check opening hours' },
  food: { open: 7 * 60, close: 21 * 60, message: 'Markets and food halls are often closed at this time — check hours' },
  'scenic-ride': { open: 7 * 60, close: 22 * 60, message: 'This ride may not be running at this time — check the timetable' },
  outdoor: { open: 6 * 60, close: 22 * 60, message: "After dark — some parks and gardens close at night; check it's open" },
};

function clockOfDay(mins: number): number {
  return ((Math.round(mins) % 1440) + 1440) % 1440;
}

/** Warning text when a visit from arrive→depart falls outside the usual window, else ''. */
export function hoursWarning(kind: VisitKind, arriveMins: number, departMins: number): string {
  const usual = USUAL_WINDOW[kind];
  if (!usual) return '';
  const arrive = clockOfDay(arriveMins);
  const depart = clockOfDay(departMins);
  const inside = (m: number) => m >= usual.open && m <= usual.close;
  // Visits that cross midnight are outside every window above.
  if (depart < arrive) return usual.message;
  return inside(arrive) && inside(depart) ? '' : usual.message;
}

/** Arrival/departure clock minutes for every stop, the same way the itinerary computes them. */
export interface StopTime {
  arrive: number;
  depart: number;
}

/** Arrival and departure clock (minutes after midnight) for each stop; lingering shifts them all. */
export function stopTimes(route: PlannedRoute, startMins: number, extra: number): StopTime[] {
  let clock = startMins + extra;
  return route.stops.map((stop, index) => {
    clock += route.legs[index]?.mins ?? 0;
    const arrive = clock;
    clock += stop.effMins || stop.mins;
    return { arrive, depart: clock };
  });
}

/** True when the loop runs mostly at night (starts after 9 pm or before 6 am). */
export function isLateStart(startMins: number): boolean {
  const start = clockOfDay(startMins);
  return start >= 21 * 60 || start < 6 * 60;
}

/** Scenic rides are only offered as an alternative while they usually run. */
export function rideLikelyRunning(startMins: number): boolean {
  const start = clockOfDay(startMins);
  return start >= 7 * 60 && start <= 20 * 60 + 30;
}
