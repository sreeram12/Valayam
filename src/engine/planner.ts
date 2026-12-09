import { CITIES, MODES, PACES } from '../data/cities';
import type { DwellPlan, PaceId, PaidPreference, Place, PlanState, PlannedRoute, PlannedStop, RouteLeg } from '../types';
import { catCounts } from './categories';
import { currentStart, isExposed, isSheltered, legInfo } from './geo';
import { effectiveWeather } from './weather';

export function effStayMins(place: Place, paceKey: PaceId): number {
  const pace = PACES[paceKey] || PACES.balanced;
  const value = Math.round((place.mins * pace.stayScale) / 5) * 5;
  return Math.max(5, value);
}

export function passByMins(place: Place): number {
  return (place.visitTypicalMin || 0) >= 120 ? 10 : 8;
}

export function planStopDwell(place: Place, paceKey: PaceId, paidPref: PaidPreference, availMins: number): DwellPlan | null {
  const kind = place.visitKind || 'outdoor';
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
  if (quick <= availMins && quick <= Math.max(quick, availMins * 0.8)) {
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

interface Candidate {
  poi: Place;
  effMins: number;
  dist: number;
  t: number;
  info: ReturnType<typeof legInfo>;
  plan: DwellPlan;
}

export function generateRoute(state: PlanState): PlannedRoute {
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
  let pool = city.pois.filter((place) => !state.banned[place.name]);
  const fitCounts = catCounts(state.city);
  let guard = 0;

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
      let topoAdj = 0;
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
      from: current === start ? 'Start' : ('name' in current ? current.name : current.label) || 'Start',
      to: best.poi.name,
      dist: best.dist,
      mins: best.t,
      info: best.info,
    });
    const copy: PlannedStop = {
      ...best.poi,
      effMins: best.effMins,
      dwellMins: best.effMins,
      rawMins: best.poi.mins,
      stopMode: best.plan ? best.plan.mode : 'entry',
      visitLabel: best.plan ? best.plan.label : 'visit',
      downgradeReason: best.plan ? best.plan.reason || null : null,
      entryCostCharged: 0,
    };
    copy.entryCostCharged = copy.stopMode === 'entry' && copy.visitKind === 'ticketed-indoor' ? copy.entryCost || 0 : 0;
    stops.push(copy);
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
  };
}

export { MODES };
