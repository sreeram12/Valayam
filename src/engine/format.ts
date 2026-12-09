import { CITY_CURRENCY } from '../data/cities';
import type { Place, PlanState } from '../types';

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

export function fmtClock(totalMins: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setMinutes(totalMins);
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function startMinutes(startTime: string): number {
  const value = startTime || '10:00';
  const [hours = '10', minutes = '0'] = value.split(':');
  return parseInt(hours, 10) * 60 + parseInt(minutes, 10);
}
