import { useCallback, useRef, useState, type RefObject } from 'react';
import { generateRoute, type GenerateOptions } from '../engine/planner';
import type { PlannedRoute, PlanState } from '../types';
import { createDefaultPlanState } from './defaultState';

/**
 * Re-plan `next` and stamp it as a new route version. Every path that
 * changes what the planner sees goes through here, so the route, its
 * sequence number and the stale real-street geometry never get out of step.
 */
export function withNewRoute(next: PlanState, previous: PlanState, options?: GenerateOptions): PlanState {
  return { ...next, route: generateRoute(next, options), routeSeq: previous.routeSeq + 1, realRouteCoords: null };
}

export function initialPlanState(): PlanState {
  const initial = createDefaultPlanState();
  return { ...initial, route: generateRoute(initial), routeSeq: 1 };
}

/** The route of a state that has been through withNewRoute / initialPlanState. */
export function routeOf(state: PlanState): PlannedRoute {
  return state.route ?? generateRoute(state);
}

export interface PlanStore {
  state: PlanState;
  /**
   * Always the latest committed state, readable synchronously from event
   * handlers and async callbacks (React state is only updated on render).
   */
  stateRef: RefObject<PlanState>;
  commit: (next: PlanState) => void;
}

/** The single source of plan state. All writes go through `commit`. */
export function usePlanStore(): PlanStore {
  const [state, setState] = useState<PlanState>(initialPlanState);
  const stateRef = useRef(state);
  const commit = useCallback((next: PlanState) => {
    stateRef.current = next;
    setState(next);
  }, []);
  return { state, stateRef, commit };
}
