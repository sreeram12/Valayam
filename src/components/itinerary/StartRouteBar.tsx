import { backByMins, fmtClock, nowHHMM, startMinutes } from '../../engine/format';
import { usePlan } from '../../state/PlanContext';

export default function StartRouteBar() {
  const plan = usePlan();
  const { state, route, t } = plan;
  if (!state.planned || !route.stops.length) return <div className="startbar" id="startBar" />;
  return (
    <div className="startbar" id="startBar">
      <button
        type="button"
        className="start-btn"
        id="startRouteBtn"
        onClick={() => {
          // Starting the route means starting now: re-anchor the schedule to
          // the real clock so "time left" and "back by" are true from here.
          const start = nowHHMM();
          if (start !== state.startTime) {
            plan.setPlanFields({ startTime: start });
            plan.showToast(`Started at ${fmtClock(startMinutes(start))} — back by ${fmtClock(backByMins({ startTime: start, extra: state.extra }, route))}`);
          }
          plan.setOnRoute({ active: true, idx: 0, undo: null, reason: null });
        }}
      >
        <span>{t('startRoute')}</span> →
      </button>
      <span className="start-hint">Back on time, even if you linger.</span>
    </div>
  );
}
