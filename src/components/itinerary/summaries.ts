import { CATS, CITIES, MODES } from '../../data/cities';
import { catFit, FAR_HINTS, fillerCats } from '../../engine/categories';
import { backByMins, fmtClock, fmtCost, fmtDist, fmtDur, startMinutes } from '../../engine/format';
import { hoursWarning, isLateStart, stopTimes, type StopTime } from '../../engine/hours';
import { formatTemp } from '../../engine/units';
import { weatherSpeedFactor } from '../../engine/weather';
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
 * "Some interests are thin here" explanation: for each chosen interest with
 * fewer than three places in the city, say what the loop did about it.
 */
export function interestCaveatText(plan: Plan): string {
  const { state, route } = plan;
  if (!state.interests.length || !route.stops.length) return '';
  const city = CITIES[state.city];
  const sentences: string[] = [];
  state.interests.forEach((key) => {
    const fit = catFit(state.city, key);
    if (fit.level === 'plenty') return;
    const label = plan.catLabel(key);
    const included = route.stops.filter((stop) => (stop.cats || []).includes(key));
    const fillers = fillerCats(route, key).map((category) => plan.catLabel(category).toLowerCase());
    const fillerTxt = fillers.join(' and ');
    if (fit.level === 'none') {
      const hint = (FAR_HINTS[state.city] || {})[key];
      sentences.push(
        `There's no ${label.toLowerCase()} stop in ${city.name} within loop range${hint ? ` (${hint})` : ''}${
          fillerTxt ? `, so this loop leans on ${fillerTxt} instead.` : ", so this loop keeps to what's nearby instead."
        }`,
      );
    } else if (included.length) {
      const names = included.map((stop) => stop.name);
      const nameTxt = names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
      sentences.push(
        `${label} is limited in ${city.name} — included ${nameTxt}${fillerTxt ? ` and filled the rest with ${fillerTxt}.` : '.'}`,
      );
    } else {
      const genuine = city.pois.filter((stop) => (stop.cats || []).includes(key)).map((stop) => stop.name);
      sentences.push(
        `${label} is limited in ${city.name} — ${genuine.join(' and ')} ${genuine.length > 1 ? 'are' : 'is'} here, but didn't fit this loop's time${
          fillerTxt ? `, so it leans on ${fillerTxt} instead.` : '.'
        }`,
      );
    }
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

export interface ConditionCard {
  k: string;
  v: string;
  d: string;
  warn: boolean;
}

/** Weather / topography / closures cards in Route details. */
export function conditionCards(plan: Plan): ConditionCard[] {
  const { state, route } = plan;
  const weather = route.weather;
  const blockedCount = Object.keys(state.blocked).filter((key) => state.blocked[key]).length;
  const weatherWarn = weather.cond === 'rain' || weather.cond === 'wind' || weather.cond === 'storm';
  return [
    {
      k: `Weather · ${weather.source}`,
      v: `${weather.label}${weather.temp != null ? ` · ${formatTemp(weather.temp, state.tempUnit)} · wind ${state.unit === 'mi' ? `${Math.round((weather.windKmh ?? 0) * 0.621371)} mph` : `${Math.round(weather.windKmh ?? 0)} km/h`}` : ''}`,
      d: weatherWarn
        ? `Rain/wind applied: exposed viewpoint & waterfront stops penalised, sheltered stops favoured, travel slowed (${Math.round(weatherSpeedFactor(state, state.mode) * 100)}% speed).`
        : 'No weather penalty applied to this loop.',
      warn: weatherWarn,
    },
    {
      k: 'Topography · Modelled elevations',
      v: `+${route.elevGain} m gain · max grade ${route.maxGrade.toFixed(1)}%`,
      d: `${state.topo === 'flat' ? 'Prefer flat: steep legs heavily penalised.' : state.topo === 'hills' ? 'Hills fine: steep penalty reduced.' : 'Balanced hill penalty.'} Uphill costs most on bike/scooter/walk, least on e-bike (${MODES[state.mode].label}).${state.city === 'sf' ? ' SF hills are the big factor here.' : ''}`,
      warn: route.maxGrade >= 7,
    },
    {
      k: 'Road closures · Not checked live',
      v: blockedCount ? `${blockedCount} closed leg${blockedCount === 1 ? '' : 's'} avoided` : 'No closures known on this loop',
      d: blockedCount
        ? 'Closed legs get a detour (about +42% on that leg + 4 min), or the stop is dropped if it no longer fits. Clear them from the stop\'s Details.'
        : "Live road-closure data isn't available yet. If you find a street closed, open that stop's Details and tap \"Road closed?\" to re-route.",
      warn: blockedCount > 0,
    },
  ];
}
