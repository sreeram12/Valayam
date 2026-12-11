import { CITIES, MODES, PACES } from '../data/cities';
import type {
  CustomStart,
  DwellPlan,
  PaceId,
  PaidPreference,
  Place,
  PlanState,
  PlannedRoute,
  PlannedStop,
  RouteLeg,
  StartingPoint,
} from '../types';
import { catCounts } from './categories';
import { currentStart, haversine, isExposed, isSheltered, legInfo } from './geo';
import { effectiveWeather } from './weather';

export function effStayMins(place: Place, paceKey: PaceId): number {
  const pace = PACES[paceKey] || PACES.balanced;
  const value = Math.round((place.mins * pace.stayScale) / 5) * 5;
  return Math.max(5, value);
}

export function passByMins(place: Place): number {
  return (place.visitTypicalMin || 0) >= 120 ? 10 : 8;
}

/**
 * Fitting rule for a scenic ride once it is in a loop (Phase 1 "transit as
 * experience"): a ride boards and ends at the same point, so it behaves as a
 * dwell, not a leg. Try the typical duration (ride time + wait/queue
 * allowance), fall back to the highlights minimum, exclude if even the
 * minimum does not fit — the same shape as ticketed venues but with NO
 * pass-by branch: a ride you don't take is meaningless. Rides stay eligible
 * at every pace, including Keep moving (a ride IS moving). Paid preference
 * is not gated here: rides never enter the candidate pool, so the only way
 * in is the explicit alternate-option swap-in, where the fare is shown on
 * the card before the user commits.
 */
export function scenicRideDwell(place: Place, availMins: number): DwellPlan | null {
  const quick = place.visitQuickMin || 30;
  const typical = place.visitTypicalMin || quick;
  if (typical <= availMins) return { mode: 'entry', dwell: typical, label: 'scenic ride' };
  if (quick <= availMins) return { mode: 'entry', dwell: quick, label: 'scenic ride' };
  return null;
}

export function planStopDwell(place: Place, paceKey: PaceId, paidPref: PaidPreference, availMins: number): DwellPlan | null {
  const kind = place.visitKind || 'outdoor';
  if (kind === 'scenic-ride') return scenicRideDwell(place, availMins);
  const isTicketed = kind === 'ticketed-indoor';
  const isIndoor = isTicketed || kind === 'free-indoor';
  if (!isIndoor) {
    const dwell = effStayMins(place, paceKey);
    if (dwell <= availMins) return { mode: 'entry', dwell, label: 'visit' };
    return null;
  }
  const quick = place.visitQuickMin || 30;
  const typical = place.visitTypicalMin || quick;
  const passBy = passByMins(place);
  function tryPassBy(reason: DwellPlan['reason']): DwellPlan | null {
    if (passBy <= availMins) return { mode: 'passby', dwell: passBy, label: 'pass-by', reason };
    return null;
  }
  if (isTicketed && paidPref === 'free') return tryPassBy('free');
  if (paceKey === 'moving') {
    if (isTicketed) return tryPassBy('pace');
    if (quick <= availMins) return { mode: 'entry', dwell: quick, label: 'highlights visit' };
    return tryPassBy('pace');
  }
  if (paceKey === 'stops') {
    if (typical <= availMins) return { mode: 'entry', dwell: typical, label: 'typical visit' };
    if (quick <= availMins) return { mode: 'entry', dwell: quick, label: 'highlights visit' };
    return tryPassBy('time');
  }
  // (The vanilla engine also tested `quick <= max(quick, avail*0.8)`, which is always true.)
  if (quick <= availMins) {
    return { mode: 'entry', dwell: quick, label: 'highlights visit' };
  }
  return tryPassBy('time');
}

export function maxStopsForPace(paceKey: PaceId, budget: number): number {
  if (paceKey === 'moving') return budget <= 60 ? 2 : budget <= 120 ? 3 : 4;
  if (paceKey === 'stops') return 99;
  return 99;
}

export function mulberry(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "from" label of a leg: 'Start' for the starting point, else the place's name. */
function legLabel(point: Place | StartingPoint | CustomStart, start: StartingPoint | CustomStart): string {
  if (point === start) return 'Start';
  return ('name' in point ? point.name : point.label) || 'Start';
}

interface Candidate {
  poi: Place;
  effMins: number;
  dist: number;
  t: number;
  info: ReturnType<typeof legInfo>;
  plan: DwellPlan;
}

export interface GenerateOptions {
  /**
   * Lay out exactly these stops, in this order, and add nothing else (no
   * ride pin, no greedy fill). Used on route, where the loop must stay
   * predictable: see trimToFit.
   */
  ordered?: PlannedStop[];
  /**
   * Bend the way home through a nearby place when it would otherwise retrace
   * the way out (default true). Off only for parity tests against the old
   * engine, which never did this.
   */
  widenReturn?: boolean;
}

/** Closer than this to the start, a place IS the start (e.g. starting at a park that is also a stop). */
const AT_START_KM = 0.15;

/** True when a place is the start point itself, by name or by being within a stone's throw of it. */
export function isAtStart(place: Place, start: { lat: number; lng: number; label?: string }): boolean {
  if (start.label && place.name.trim().toLowerCase() === start.label.trim().toLowerCase()) return true;
  return haversine(place, start) < AT_START_KM;
}

export function generateRoute(state: PlanState, options: GenerateOptions = {}): PlannedRoute {
  const city = CITIES[state.city];
  const start = currentStart(state);
  const pace = PACES[state.pace] || PACES.balanced;
  const budget = state.minutes - state.extra;
  const maxStops = maxStopsForPace(state.pace, budget);
  const rand = mulberry(state.shuffle * 7919 + state.minutes * 13 + budget + state.pace.length * 101);
  let used = 0;
  let current: Place | typeof start = start;
  const stops: PlannedStop[] = [];
  const legs: RouteLeg[] = [];
  // Scenic rides are NOT pool candidates: default generation must produce
  // exactly the loops it produced before rides existed. A ride joins a loop
  // only when state.rideName pins it (the alternate-option swap-in below).
  // Stops already visited on route: kept as the loop's fixed opening, so a
  // re-plan only changes what comes after them.
  const prefix = options.ordered ?? state.fixedPrefix ?? [];
  const visited = new Set(prefix.map((stop) => stop.name));
  let pool = options.ordered
    ? []
    : city.pois.filter(
        (place) =>
          !state.banned[place.name] && place.visitKind !== 'scenic-ride' && !visited.has(place.name) && !isAtStart(place, start),
      );
  const fitCounts = catCounts(state.city);
  let guard = 0;

  const toStop = (poi: Place, plan: DwellPlan): PlannedStop => {
    const copy: PlannedStop = {
      ...poi,
      effMins: plan.dwell,
      dwellMins: plan.dwell,
      rawMins: poi.mins,
      stopMode: plan.mode,
      visitLabel: plan.label,
      downgradeReason: plan.reason || null,
      entryCostCharged: 0,
    };
    copy.entryCostCharged =
      copy.stopMode === 'entry' && (copy.visitKind === 'ticketed-indoor' || copy.visitKind === 'scenic-ride')
        ? copy.entryCost || 0
        : 0;
    return copy;
  };

  // Forced include: place the swapped-in ride first, then let the normal
  // greedy fill work around it. The dwell fit reserves the ride home, and
  // scenicRideAlternate() offers the swap-in only when the minimum plus
  // round-trip travel fits the budget, so this placement cannot fail on
  // eligibility grounds; if settings changed since the offer (new start,
  // smaller budget) and it no longer fits, the pin is skipped rather than
  // blowing the budget.
  for (const done of prefix) {
    const info = legInfo(state, current, done, state.mode);
    legs.push({ from: legLabel(current, start), to: done.name, dist: info.dist, mins: info.mins, info });
    stops.push({ ...done });
    used += info.mins + (done.effMins || done.mins);
    current = done;
  }

  const pinned = state.rideName && !options.ordered
    ? city.pois.find(
        (place) =>
          place.name === state.rideName &&
          place.visitKind === 'scenic-ride' &&
          !state.banned[place.name] &&
          !visited.has(place.name),
      )
    : undefined;
  if (pinned) {
    const infoTo = legInfo(state, current, pinned, state.mode);
    const infoHome = legInfo(state, pinned, start, state.mode);
    const plan = scenicRideDwell(pinned, budget - used - infoTo.mins - infoHome.mins);
    if (plan) {
      legs.push({ from: legLabel(current, start), to: pinned.name, dist: infoTo.dist, mins: infoTo.mins, info: infoTo });
      stops.push(toStop(pinned, plan));
      used += infoTo.mins + plan.dwell;
      current = pinned;
    }
  }

  while (guard++ < 40) {
    if (stops.length >= maxStops) break;
    let best: Candidate | null = null;
    let bestScore = -9999;
    for (let i = 0; i < pool.length; i++) {
      const place = pool[i]!;
      const infoCurrent = legInfo(state, current, place, state.mode);
      const infoHome = legInfo(state, place, start, state.mode);
      const distanceCurrent = infoCurrent.dist;
      const timeCurrent = infoCurrent.mins;
      const timeHome = infoHome.mins;
      const available = budget - used - timeCurrent - timeHome;
      const plan = planStopDwell(place, state.pace, state.paidPref, available);
      if (!plan) continue;
      const effectiveMins = plan.dwell;
      if (state.pace === 'moving' && stops.length >= 1) {
        const remainingAfter = budget - (used + timeCurrent + effectiveMins + timeHome);
        if (remainingAfter < 0) continue;
      }
      const match = place.cats.some((category) => state.interests.indexOf(category) >= 0);
      const weather = effectiveWeather(state);
      let weatherAdj = 0;
      if (weather.cond === 'rain' || weather.cond === 'wind' || weather.cond === 'storm') {
        if (isExposed(place)) weatherAdj -= 38;
        if (isSheltered(place)) weatherAdj += 16;
      }
      let topoAdj: number;
      if (state.topo === 'flat') topoAdj = -infoCurrent.absGrade * 7 - Math.max(0, infoCurrent.gain - 25) * 0.5;
      else if (state.topo === 'hills') topoAdj = -infoCurrent.absGrade * 1.2;
      else topoAdj = -infoCurrent.absGrade * 3.2;
      if (state.mode === 'ebike') topoAdj *= 0.45;
      const blockAdj = infoCurrent.blocked ? -55 : 0;
      const isScenic = place.cats.indexOf('views') >= 0 || place.cats.indexOf('nature') >= 0 || place.cats.indexOf('architecture') >= 0;
      const isIndoorLong =
        (place.visitTypicalMin || place.mins) >= 90 &&
        (place.cats.indexOf('art') >= 0 || place.cats.indexOf('history') >= 0) &&
        !isScenic;
      const scarcityBonus =
        match && place.cats.some((category) => state.interests.indexOf(category) >= 0 && (fitCounts[category] || 0) <= 2) ? 45 : 0;
      let score =
        (match ? 100 : 0) +
        scarcityBonus -
        distanceCurrent * pace.distPenalty -
        effectiveMins * pace.stayPenalty +
        rand() * 18 +
        weatherAdj +
        topoAdj +
        blockAdj;
      if (plan.mode === 'entry' && (place.visitKind === 'ticketed-indoor' || place.visitKind === 'free-indoor')) score += 14;
      if (plan.mode === 'passby') score -= 4;
      if (isScenic) score += pace.scenicBonus;
      if (state.pace === 'moving') {
        if (isIndoorLong) score -= 32;
        score += distanceCurrent * 2.2;
        if (timeCurrent >= 8) score += pace.flowBonus;
        if (timeCurrent < 3) score -= 18;
      }
      if (state.pace === 'stops') {
        if (plan.mode === 'entry' && plan.dwell >= 20 && plan.dwell <= 45) score += 10;
        if (timeCurrent < 5) score += 14;
      }
      if (state.pace === 'balanced' && isScenic) score += 6;
      if (score > bestScore) {
        bestScore = score;
        best = { poi: place, effMins: effectiveMins, dist: distanceCurrent, t: timeCurrent, info: infoCurrent, plan };
      }
    }
    if (!best) break;
    legs.push({
      from: legLabel(current, start),
      to: best.poi.name,
      dist: best.dist,
      mins: best.t,
      info: best.info,
    });
    stops.push(toStop(best.poi, best.plan));
    used += best.t + best.effMins;
    current = best.poi;
    pool = pool.filter((place) => place !== best!.poi);
  }

  const finalInfo = stops.length ? legInfo(state, current, start, state.mode) : null;
  const distanceHome = finalInfo ? finalInfo.dist : 0;
  const timeHome = finalInfo ? finalInfo.mins : 0;
  if (stops.length && finalInfo) {
    legs.push({ from: ('name' in current ? current.name : current.label) || '', to: 'Back to start', dist: distanceHome, mins: timeHome, info: finalInfo });
  }
  let returnVia: PlannedRoute['returnVia'];
  if (options.widenReturn !== false && stops.length && finalInfo) {
    const usedSoFar =
      legs.reduce((sum, leg) => sum + leg.mins, 0) + stops.reduce((sum, place) => sum + (place.effMins || place.mins), 0);
    const widened = widenReturnLeg(state, start, stops, current as Place, finalInfo, budget - usedSoFar);
    if (widened) {
      returnVia = widened.via;
      const last = legs[legs.length - 1]!;
      legs[legs.length - 1] = { ...last, dist: widened.info.dist, mins: widened.info.mins, info: widened.info };
    }
  }
  const moveMins = legs.reduce((sum, leg) => sum + leg.mins, 0);
  const stayMins = stops.reduce((sum, place) => sum + (place.effMins || place.mins), 0);
  const distKm = legs.reduce((sum, leg) => sum + ((leg.info && leg.info.streetKm) || leg.dist * 1.35), 0);
  const elevGainTotal = legs.reduce((sum, leg) => sum + ((leg.info && leg.info.gain) || 0), 0);
  const maxGrade = legs.reduce((max, leg) => Math.max(max, (leg.info && leg.info.absGrade) || 0), 0);
  const entryCostTotal = stops.reduce((sum, place) => sum + (place.entryCostCharged || 0), 0);
  return {
    start,
    stops,
    legs,
    moveMins,
    stayMins,
    elevGain: elevGainTotal,
    maxGrade,
    weather: effectiveWeather(state),
    totalMins: moveMins + stayMins,
    distKm,
    budget,
    pace: state.pace,
    entryCostTotal,
    ...(returnVia ? { returnVia } : {}),
  };
}

/**
 * "I'm behind" on route: keep the loop exactly as it is, in order, and drop
 * upcoming stops from the end until it fits the (smaller) budget in `state`.
 * The first `keep` stops (already visited, plus the one you're heading to
 * when possible) are never dropped. Predictable on purpose: re-planning the
 * rest from scratch could swap or reorder stops mid-ride.
 */
export function trimToFit(state: PlanState, stops: PlannedStop[], keep: number): PlannedStop[] {
  let kept = stops;
  while (kept.length > keep && generateRoute(state, { ordered: kept }).totalMins > state.minutes - state.extra) {
    kept = kept.slice(0, -1);
  }
  return kept;
}

export interface ScenicRideAlternate {
  place: Place;
  /** Duration shown on the alternate card (the ride's typical duration). */
  typicalMins: number;
  /** Shortest allocatable duration — the basis of the eligibility check. */
  minMins: number;
}

/**
 * The alternate-option offer for the Stops view: the first scenic ride in
 * data order (data order is the priority — e.g. SF lists the Cable Car
 * before the F-Line) whose MINIMUM duration plus estimated round-trip
 * travel from the loop's start fits the budget. Returns null when no ride
 * fits, in which case no card is shown. The fit computation mirrors the
 * forced-include placement in generateRoute, so a ride offered here is
 * guaranteed to swap in successfully at the same settings.
 */
export function scenicRideAlternate(state: PlanState): ScenicRideAlternate | null {
  const city = CITIES[state.city];
  if (!city) return null;
  const start = currentStart(state);
  const budget = state.minutes - state.extra;
  for (const place of city.pois) {
    if (place.visitKind !== 'scenic-ride') continue;
    if (state.banned[place.name]) continue;
    const minMins = place.visitQuickMin || 30;
    const travel =
      legInfo(state, start, place, state.mode).mins + legInfo(state, place, start, state.mode).mins;
    if (minMins + travel <= budget) {
      return { place, typicalMins: place.visitTypicalMin || minMins, minMins };
    }
  }
  return null;
}

export { MODES };

/**
 * How far from the start a loop can actually go, in km: the farthest of the
 * city's places that fits an out-and-back (both legs at street distance plus
 * the shortest stay the pace allows) inside the time budget. Loops only ever
 * visit these places, so the reach ring shows where loops can go rather than
 * how far the mode could travel. Falls back to a small radius when nothing fits.
 */
export function loopReachKm(state: PlanState): number {
  const city = CITIES[state.city];
  const start = currentStart(state);
  const budget = state.minutes - state.extra;
  let farthest = 0;
  for (const place of city?.pois ?? []) {
    if (state.banned[place.name] || place.visitKind === 'scenic-ride') continue;
    const there = legInfo(state, start, place, state.mode).mins;
    const back = legInfo(state, place, start, state.mode).mins;
    if (!planStopDwell(place, state.pace, state.paidPref, budget - there - back)) continue;
    farthest = Math.max(farthest, legInfo(state, start, place, state.mode).dist);
  }
  // A little padding so the outermost markers sit inside the ring, not on it.
  return farthest > 0 ? farthest * 1.08 + 0.2 : 0.8;
}

/** Compass bearing from a to b, in degrees. */
function bearing(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * toRad) * Math.cos(b.lat * toRad);
  const x =
    Math.cos(a.lat * toRad) * Math.sin(b.lat * toRad) -
    Math.sin(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.cos((b.lng - a.lng) * toRad);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Return legs shorter than this are left alone: a detour would be noise. */
const MIN_WIDEN_KM = 0.45;
/** Out and home closer than this (degrees apart, seen from the start) count as the same way. */
const SAME_WAY_DEG = 35;

/**
 * When the way home would retrace the way out (one stop, or the last stop
 * lies in about the same direction as the first), bend it through a real
 * place off to one side, so the loop is a loop. Only known places are used
 * as the bend (they are on land and reachable), never a stop or the start,
 * and only when the longer way home still fits the time left.
 */
function widenReturnLeg(
  state: PlanState,
  start: StartingPoint | CustomStart,
  stops: PlannedStop[],
  last: Place,
  direct: ReturnType<typeof legInfo>,
  minutesLeft: number,
): { via: NonNullable<PlannedRoute['returnVia']>; info: ReturnType<typeof legInfo> } | null {
  const d = direct.dist;
  if (d < MIN_WIDEN_KM) return null;
  if (stops.length > 1) {
    const diff = Math.abs(bearing(start, stops[0]!) - bearing(start, last));
    if (Math.min(diff, 360 - diff) > SAME_WAY_DEG) return null;
  }
  const city = CITIES[state.city];
  const used = new Set(stops.map((stop) => stop.name));
  // The bend should sit beside the return leg: roughly halfway along it and
  // 22-60% of its length off to one side, so the loop opens up without
  // turning into a second trip.
  const mid = { lat: (last.lat + start.lat) / 2, lng: (last.lng + start.lng) / 2 };
  const candidates = [...city.pois, ...city.starts.map((point) => ({ ...point, name: point.label }))].filter(
    (place) => !used.has(place.name) && !isAtStart(place as Place, start) && haversine(place, last) > 0.15,
  );
  // On a multi-stop loop, bend away from the other stops so the way home
  // doesn't cut back through them.
  const others = stops.slice(0, -1);
  let best: { place: (typeof candidates)[number]; info: ReturnType<typeof legInfo>; score: number } | null = null;
  for (const place of candidates) {
    const offset = haversine(place, mid);
    const toLast = haversine(place, last);
    const toStart = haversine(place, start);
    // Must lie beside the leg, not behind the stop or the start.
    if (toLast > d * 0.95 || toStart > d * 0.95) continue;
    const side = offset / d;
    if (side < 0.22 || side > 0.6) continue;
    if (others.some((stop) => haversine(place, stop) < offset * 0.6)) continue;
    const via = { lat: place.lat, lng: place.lng, elev: place.elev ?? ((last.elev || 0) + (start.elev || 0)) / 2, label: '', address: '' };
    const a = legInfo(state, last, via, state.mode);
    const b = legInfo(state, via, start, state.mode);
    const extra = a.mins + b.mins - direct.mins;
    if (extra > minutesLeft) continue;
    // Prefer a clear bend (about a third of the leg) that costs little time.
    const score = -Math.abs(side - 0.38) * 10 - extra * 0.15;
    if (!best || score > best.score) {
      best = {
        place,
        score,
        info: {
          ...a,
          dist: a.dist + b.dist,
          streetKm: a.streetKm + b.streetKm,
          mins: a.mins + b.mins,
          baseMins: a.baseMins + b.baseMins,
          hillMins: a.hillMins + b.hillMins,
          gain: a.gain + b.gain,
          elevDiff: a.elevDiff + b.elevDiff,
          absGrade: Math.max(a.absGrade, b.absGrade),
          grade: Math.abs(a.grade) >= Math.abs(b.grade) ? a.grade : b.grade,
          steepLabel: Math.abs(a.grade) >= Math.abs(b.grade) ? a.steepLabel : b.steepLabel,
          blocked: direct.blocked,
          detourMins: direct.detourMins,
          detourKm: direct.detourKm,
        },
      };
    }
  }
  if (!best) return null;
  return { via: { lat: best.place.lat, lng: best.place.lng, name: best.place.name }, info: best.info };
}
