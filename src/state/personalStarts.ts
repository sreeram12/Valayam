import type { PersonalStart } from '../types';
import { readStoredJson, STORAGE_KEYS, writeStored } from './storage';

export const MAX_START_NAME_LENGTH = 100;

function isFiniteInRange(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;
}

/** Stored data is untrusted (older versions, manual edits): accept only well-formed entries. */
export function isPersonalStart(value: unknown): value is PersonalStart {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.id === 'string' &&
    typeof point.name === 'string' &&
    point.name.length <= MAX_START_NAME_LENGTH &&
    isFiniteInRange(point.lat, 90) &&
    isFiniteInRange(point.lng, 180)
  );
}

export function loadPersonalStarts(): PersonalStart[] {
  const parsed = readStoredJson(STORAGE_KEYS.personalStarts);
  return Array.isArray(parsed) ? parsed.filter(isPersonalStart) : [];
}

export function storePersonalStarts(starts: PersonalStart[]): void {
  writeStored(STORAGE_KEYS.personalStarts, JSON.stringify(starts));
}
