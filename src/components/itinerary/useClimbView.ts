import { fmtElev, fmtGrade, hillLevel, type HillLevel } from '../../engine/format';
import type { ClimbProfile } from '../../engine/elevation';
import { usePlan } from '../../state/PlanContext';
import { useRouteClimb } from '../../state/useRouteClimb';
import type { PlannedRoute } from '../../types';

export const HILL_KEY = { flat: 'v2HillFlat', gentle: 'v2HillGentle', hilly: 'v2HillHilly', steep: 'v2HillSteep' } as const;

export interface ClimbView {
  level: HillLevel;
  /** "240 ft" / "75 m". */
  elev: string;
  /** "9" / "<1". */
  grade: string;
  /** True until real heights along the streets have loaded: the numbers are an estimate. */
  approx: boolean;
  /** Heights along the route, when real. */
  profile: ClimbProfile | null;
}

/** Climb for a loop as the UI shows it: real once loaded, else the planner's estimate marked approximate. */
export function useClimbView(route: PlannedRoute): ClimbView {
  const { state } = usePlan();
  const real = useRouteClimb(route, state.mode);
  const gain = real ? real.gain : route.elevGain;
  const maxGrade = real ? real.maxGrade : route.maxGrade;
  return {
    level: hillLevel(maxGrade),
    elev: fmtElev(state, gain),
    grade: fmtGrade(maxGrade),
    approx: !real,
    profile: real ? { dists: real.dists, elevs: real.elevs } : null,
  };
}
