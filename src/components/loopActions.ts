import { backByMins, fmtClock, nowHHMM, startMinutes } from '../engine/format';
import type { Plan } from '../state/PlanContext';
import type { PlannedRoute } from '../types';
import { trackUsage } from '../state/usage';

/**
 * Start the current loop now: re-anchor the schedule to the real clock so
 * "time left" and "back by" are true from here, then switch to On the loop.
 */
export function startLoop(plan: Plan, route: PlannedRoute = plan.route): void {
  const { state } = plan;
  const start = nowHHMM();
  if (start !== state.startTime) {
    plan.setPlanFields({ startTime: start, planned: true });
    plan.showToast(`${fmtClock(startMinutes(start))} → ${plan.t('v2BackByLower')} ${fmtClock(backByMins({ startTime: start, extra: state.extra }, route))}`);
  }
  trackUsage('start-loop');
  plan.setOnRoute({ active: true, idx: 0, undo: null, reason: null });
}
