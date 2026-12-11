import { generateRoute } from '../engine/planner';
import type { PlannedRoute, PlannedStop, PlanState } from '../types';

/**
 * One loop Results can offer. `patch` is what to commit to the plan so the
 * planner reproduces exactly this loop (it is deterministic).
 */
export interface LoopOption {
  key: string;
  patch: Pick<PlanState, 'shuffle' | 'banned'>;
  route: PlannedRoute;
}

/** How many loops Results offers at once. */
export const LOOP_OPTIONS = 3;
/**
 * Two loops are near-duplicates when more than this share of the shorter
 * one's stops also appear in the other (3-stop loops: 2 shared = duplicate).
 */
const MAX_OVERLAP = 0.5;

export function stopsKey(route: Pick<PlannedRoute, 'stops'>): string {
  return route.stops.map((stop) => stop.name).join('|');
}

/** Share of the shorter loop's stops that the other loop also visits (0…1). */
export function stopOverlap(a: Pick<PlannedRoute, 'stops'>, b: Pick<PlannedRoute, 'stops'>): number {
  const shorter = a.stops.length <= b.stops.length ? a.stops : b.stops;
  const longer = new Set((shorter === a.stops ? b.stops : a.stops).map((stop) => stop.name));
  if (!shorter.length) return 1;
  return shorter.filter((stop) => longer.has(stop.name)).length / shorter.length;
}

/** The stop a loop is "about": the longest visit (ties: the first). */
function mainStop(stops: PlannedStop[]): PlannedStop | undefined {
  return stops.reduce<PlannedStop | undefined>(
    (best, stop) => (!best || (stop.effMins || stop.mins) > (best.effMins || best.mins) ? stop : best),
    undefined,
  );
}

type Planner = (state: PlanState) => PlannedRoute;
type Variation = (options: LoopOption[], userBanned: Record<string, boolean>, round: number, base: number) => LoopOption['patch'];

function withBans(userBanned: Record<string, boolean>, names: string[]): Record<string, boolean> {
  const banned = { ...userBanned };
  for (const name of names) banned[name] = true;
  return banned;
}

/**
 * Ways to vary a loop, tried in this order each round. Re-seeding alone
 * often keeps the same opening stops (the planner favours what's closest),
 * so the stronger variations exclude what earlier options already visit.
 */
const VARIATIONS: Variation[] = [
  // Head somewhere else: exclude each earlier option's first and main stop.
  (options, userBanned, round, base) => ({
    shuffle: base + round,
    banned: withBans(
      userBanned,
      options.flatMap((option) => [option.route.stops[0]?.name, mainStop(option.route.stops)?.name]).filter((name): name is string => !!name),
    ),
  }),
  // "Surprise me": the next shuffle seed.
  (_options, userBanned, round, base) => ({ shuffle: base + round, banned: userBanned }),
  // A fresh set: exclude every stop earlier options visit.
  (options, userBanned, round, base) => ({
    shuffle: base + round,
    banned: withBans(userBanned, options.flatMap((option) => option.route.stops.map((stop) => stop.name))),
  }),
];

/** Rounds of variations per batch (each planner run is local and takes about a millisecond). */
const ROUNDS = 4;

/**
 * Up to three genuinely different loops for the same inputs (start, mode,
 * time, interests, filters), all planned locally from the curated places:
 * no network requests.
 *
 * - Option 1 is the plan as it stands (`base` seed, the user's own exclusions).
 * - Further candidates come from the variations above.
 * - Candidates that mostly repeat an earlier option's stops are dropped,
 *   and so is any candidate the planner fails on or that has no stops.
 *
 * Fewer than three come back only when the city and time can't produce
 * more distinct loops.
 */
export function loopOptions(state: PlanState, base: number, plan: Planner = generateRoute): LoopOption[] {
  const userBanned = state.banned;
  const options: LoopOption[] = [];
  const tryCandidate = (patch: LoopOption['patch']): void => {
    let route: PlannedRoute;
    try {
      route = plan({ ...state, ...patch });
    } catch {
      return;
    }
    if (options.length && !route.stops.length) return;
    if (options.some((option) => stopOverlap(option.route, route) > MAX_OVERLAP)) return;
    options.push({ key: stopsKey(route), patch, route });
  };

  tryCandidate({ shuffle: base, banned: userBanned });
  // The planner failed outright, or nothing fits: other variants won't do better.
  if (!options.length || !options[0]!.route.stops.length) return options;

  for (let round = 1; round <= ROUNDS && options.length < LOOP_OPTIONS; round++) {
    for (const vary of VARIATIONS) {
      if (options.length >= LOOP_OPTIONS) break;
      tryCandidate(vary(options, userBanned, round, base));
    }
  }
  return options;
}

/** The first seed that a "New ideas" batch should start from, past every seed this batch used. */
export function nextBase(options: LoopOption[], base: number): number {
  return Math.max(base + ROUNDS, ...options.map((option) => option.patch.shuffle)) + 1;
}
