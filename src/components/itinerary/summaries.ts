import { CATS, CITIES, MODES } from '../../data/cities';
import { catFit, FAR_HINTS, fillerCats } from '../../engine/categories';
import { backByMins, fmtClock, fmtCost, fmtDist, fmtDur, startMinutes } from '../../engine/format';
import { hoursWarning, isLateStart, stopTimes, type StopTime } from '../../engine/hours';
import { fill } from '../../i18n';
import type { Plan } from '../../state/PlanContext';
import type { PlannedRoute } from '../../types';

/*
 * Text derived from the plan: names, summaries, notices and the shareable
 * itinerary. Pure functions of the plan, so they are easy to test and reuse
 * (the route pill, sheet header and quick-start card use them too).
 */

/** "Nature & Art loop": named after the first two stops' main categories. */
export function routeDisplayName(plan: Plan, route: PlannedRoute = plan.route): string {
  if (!route.stops.length) return '';
  const cn1 = plan.catLabel(route.stops[0]!.cats[0]!);
  const cn2 = route.stops.length > 1 ? plan.catLabel(route.stops[1]!.cats[0]!) : '';
  return cn2 && cn2 !== cn1 ? fill(plan.t('v2LoopName2'), { a: cn1, b: cn2 }) : fill(plan.t('v2LoopName1'), { a: cn1 });
}

/** "3 stops" / "1 stop". */
export function stopsCountText(plan: Plan, count: number): string {
  return count === 1 ? plan.t('v2Stops1') : fill(plan.t('v2StopsN'), { n: count });
}

export function interestsSummaryText(plan: Plan): string {
  const keys = Object.keys(CATS) as (keyof typeof CATS)[];
  const selected = keys.filter((key) => plan.state.interests.includes(key));
  if (!selected.length) return plan.t('intAny');
  if (selected.length === keys.length) return plan.t('intAll');
  const names = selected.map((key) => plan.catLabel(key));
  if (names.length <= 2) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
}

function mapsQ(
  point: { address?: string; lat: number; lng: number },
  name: string | undefined,
  isStart: boolean,
  cityName: string,
): string {
  if (point.address) {
    return name && point.address.toLowerCase().indexOf(name.toLowerCase()) !== 0 ? `${name}, ${point.address}` : point.address;
  }
  if (isStart) return `${point.lat},${point.lng}`;
  if (name) return `${name}, ${cityName}`;
  return `${point.lat},${point.lng}`;
}

export function mapsUrl(plan: Plan): string {
  const { state, route } = plan;
  const cityName = CITIES[state.city].name;
  const startQ = mapsQ(route.start, route.start.label, true, cityName);
  // Coordinates (not a name) for the bend home, so Maps takes the same wider way back.
  const waypoints = [
    ...route.stops.map((stop) => mapsQ(stop, stop.name, false, cityName)),
    ...(route.returnVia ? [`${route.returnVia.lat},${route.returnVia.lng}`] : []),
  ].join('|');
  return (
    `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(startQ)}` +
    `&destination=${encodeURIComponent(startQ)}${waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ''}` +
    `&travelmode=${MODES[state.mode].gmode}`
  );
}

/** Toast after (re)generating a loop. */
export function loopGeneratedText(state: Plan['state'], route: PlannedRoute): string {
  return `Loop generated — ${route.stops.length} stops, back by ${fmtClock(backByMins(state, route))}`;
}

export function itineraryText(plan: Plan): string {
  const { state, route } = plan;
  const mode = MODES[state.mode];
  const t0 = startMinutes(state.startTime);
  const times = stopTimes(route, t0, state.extra);
  const lines: string[] = [];
  lines.push(
    `${fmtDur(state.minutes)} ${mode.label} loop — ${CITIES[state.city].name} from ${route.start.label} · ${plan.paceLabel(state.pace)}`,
  );
  lines.push(
    `Conditions: ${route.weather.label} (${route.weather.source}) · Elevation gain +${route.elevGain} m, max grade ${route.maxGrade.toFixed(1)}% · Blockages: ${
      Object.keys(state.blocked).length
        ? `closed leg avoided near ${Object.keys(state.blocked).join(', ')}`
        : 'none verified — no live closure feed in MVP'
    }`,
  );
  lines.push(
    `Distance ${plan.fmtDistDual(route.distKm)} · ${fmtDur(route.moveMins)} moving / ${fmtDur(route.stayMins)} at stops · back by ${fmtClock(backByMins(state, route))}`,
  );
  lines.push(
    route.entryCostTotal > 0
      ? `Entry costs: ~${fmtCost(state, route.entryCostTotal)} total (approx. adult admission, Dec 2026 — check venue for today)`
      : `Entry costs: ${fmtCost(state, 0)} — all free / pass-by stops`,
  );
  lines.push(`${fmtClock(t0)}  Start: ${route.start.label}`);
  route.stops.forEach((stop, index) => {
    const leg = route.legs[index]!;
    const { arrive, depart } = times[index]!;
    const stay = stop.effMins || stop.mins;
    const costTxt =
      stop.stopMode === 'passby'
        ? `pass-by, entry ~${fmtCost(state, stop.entryCost || 0)} if you go in`
        : (stop.entryCostCharged || 0) > 0
          ? `~${fmtCost(state, stop.entryCostCharged)} entry`
          : 'free';
    lines.push(
      `${fmtClock(arrive)}–${fmtClock(depart)}  ${index + 1}. ${stop.name} (${stay} min${state.pace === 'moving' ? ' pause' : ''}, ${costTxt}) · leg ${fmtDist(state, leg.dist * 1.35)}`,
    );
    if (stop.address) lines.push(`     ${stop.address}`);
  });
  if (route.stops.length) lines.push(`${fmtClock(backByMins(state, route))}  Back at ${route.start.label}`);
  return lines.join('\n');
}

/**
 * Why a chosen interest is missing from this loop. Only ever about this loop
 * (its time and where it starts), never a claim about the city: the dataset
 * holds a handful of places per interest, not everything a city has. Says
 * nothing when the loop already includes a stop for every chosen interest.
 */
export function interestCaveatText(plan: Plan): string {
  const { state, route } = plan;
  if (!state.interests.length || !route.stops.length) return '';
  const sentences: string[] = [];
  state.interests.forEach((key) => {
    if (route.stops.some((stop) => (stop.cats || []).includes(key))) return;
    const label = plan.catLabel(key).toLowerCase();
    const fillers = fillerCats(route, key).map((category) => plan.catLabel(category).toLowerCase());
    const instead = fillers.length ? `, so it focuses on ${fillers.join(' and ')} instead` : '';
    const hint = (FAR_HINTS[state.city] || {})[key];
    const fit = catFit(state.city, key);
    sentences.push(
      fit.level === 'none'
        ? `No ${label} stop is within reach of this loop${hint ? ` (${hint})` : ''}${instead}.`
        : `No ${label} stop fit this loop's time${instead}. A longer loop may include one.`,
    );
  });
  return sentences.join(' ');
}

/** Gentle note when few stops match the chosen interests (shown only without a stronger notice). */
export function headsUpText(plan: Plan): string {
  const { state, route } = plan;
  if (!state.interests.length || !route.stops.length) return '';
  const matchStops = route.stops.filter((stop) => stop.cats.some((category) => state.interests.includes(category))).length;
  if (matchStops >= 2) return '';
  return `Only ${matchStops} stop${matchStops === 1 ? '' : 's'} in this loop really matches ${state.interests
    .map((category) => plan.catLabel(category))
    .join(' + ')} — the rest keep the loop honest inside your ${fmtDur(state.minutes)} rather than padding the theme.`;
}

/** Opening-hours warning for the whole loop, or '' when every stop is likely open. */
export function hoursNoticeText(route: PlannedRoute, t0: number, times: StopTime[]): string {
  const probablyClosed = route.stops.filter((stop, index) =>
    hoursWarning(stop.visitKind, times[index]!.arrive, times[index]!.depart),
  ).length;
  return (
        probablyClosed > 0
      ? `${isLateStart(t0) ? `Starting at ${fmtClock(t0)}? ` : ''}${probablyClosed} of ${route.stops.length} stop${
          route.stops.length === 1 ? '' : 's'
        } may be closed when you get there (marked below). Opening hours aren't checked yet — try an earlier start time, or check each place before you go.`
      : ''
  );
}

