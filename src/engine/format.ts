import { CITY_CURRENCY } from '../data/cities';
import type { Place, PlannedRoute, PlanState } from '../types';

export function cityCurrency(state: PlanState): string {
  return CITY_CURRENCY[state.city] || '$';
}

export function fmtCost(state: PlanState, amount: number): string {
  const symbol = cityCurrency(state);
  const value = Math.round(amount * 100) / 100;
  return symbol + (value % 1 ? value.toFixed(2) : String(value));
}

export function fmtTypical(place: Place): string {
  const typical = place.visitTypicalMin || 0;
  if (typical < 60) return `~${typical} min`;
  const hours = typical / 60;
  return `~${hours % 1 ? hours.toFixed(1) : hours} hrs`;
}

export function fmtDur(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export const KM_TO_MI = 0.621371;

export function fmtDist(state: PlanState, kmValue: number): string {
  if (state.unit === 'mi') return `${(kmValue * KM_TO_MI).toFixed(1)} mi`;
  return `${kmValue.toFixed(1)} km`;
}

/** Elevation (metres in) as ft or m, rounded the way hiking apps show it. */
export function fmtElev(state: PlanState, metres: number): string {
  if (state.unit === 'mi') return `${Math.round((metres * 3.28084) / 10) * 10} ft`;
  return `${Math.round(metres)} m`;
}

/** Steepest grade as hiking apps show it: whole numbers, "<1" for barely sloped. */
export function fmtGrade(maxGrade: number): string {
  return maxGrade < 1 ? '<1' : String(Math.round(maxGrade));
}

/** A weather label without the data-source tag ("Clear — live" → "Clear"). */
export function plainWeatherLabel(label: string): string {
  return label.replace(/\s+—\s+live$/i, '');
}

/** How hilly a loop feels, from its steepest stretch (% grade). */
export type HillLevel = 'flat' | 'gentle' | 'hilly' | 'steep';
export function hillLevel(maxGrade: number): HillLevel {
  if (maxGrade < 3) return 'flat';
  if (maxGrade < 6) return 'gentle';
  if (maxGrade < 10) return 'hilly';
  return 'steep';
}

export function fmtDistAlt(state: PlanState, kmValue: number): string {
  if (state.unit === 'mi') return `${kmValue.toFixed(1)} km`;
  return `${(kmValue * KM_TO_MI).toFixed(1)} mi`;
}

export function fmtDistDual(state: PlanState, kmValue: number): string {
  return `${fmtDist(state, kmValue)} (${fmtDistAlt(state, kmValue)})`;
}

export function fmtSpeed(state: PlanState, kmh: number): string {
  if (state.unit === 'mi') return `~${(kmh * KM_TO_MI).toFixed(1).replace(/\.0$/, '')} mph`;
  return `~${kmh} km/h`;
}

/**
 * Clock label for minutes after midnight (wraps past 24h). Pure arithmetic:
 * the old Date-based version shifted every time by an hour on DST change
 * days, because "midnight + 600 minutes" is not 10:00 when 2 AM is skipped.
 */
export function fmtClock(totalMins: number): string {
  const dayMins = ((Math.trunc(totalMins) % 1440) + 1440) % 1440;
  let hours = Math.floor(dayMins / 60);
  const minutes = dayMins % 60;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** Clock time (minutes after midnight) the loop gets back to the start, lingering included. */
export function backByMins(state: Pick<PlanState, 'startTime' | 'extra'>, route: Pick<PlannedRoute, 'totalMins'>): number {
  return startMinutes(state.startTime) + route.totalMins + state.extra;
}

export function startMinutes(startTime: string): number {
  const value = startTime || '10:00';
  const [hours = '10', minutes = '0'] = value.split(':');
  return parseInt(hours, 10) * 60 + parseInt(minutes, 10);
}

/** The device's current local time as "HH:MM" (the start-time input format). */
export function nowHHMM(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Real minutes from `now` until the clock time `targetMins` (minutes after
 * midnight, may exceed 1440 for loops that cross midnight). Normalised to
 * (-720, 720] so "back by 1:56 AM" seen at 10:16 PM is +220, not -1260.
 */
export function minutesUntil(targetMins: number, date: Date = new Date()): number {
  const nowMins = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
  let diff = (((targetMins - nowMins) % 1440) + 1440) % 1440;
  if (diff > 720) diff -= 1440;
  return Math.round(diff);
}
