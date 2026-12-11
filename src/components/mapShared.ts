/** Fired when a sheet over the map changes height, so the map refits the loop into what's still visible. */
export const MAP_COVER_EVENT = 'valayam:map-cover';

/** How far out a loop can go from the start: the farthest place a loop could still fit in the time. */
export { loopReachKm as reachKm } from '../engine/planner';
