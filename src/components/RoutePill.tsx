import { backByMins, fmtClock, fmtDist, fmtDur } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import { routeDisplayName } from './itinerary/summaries';
import styles from './RoutePill.module.css';

void styles;

export default function RoutePill() {
  const plan = usePlan();
  const { state, route, t } = plan;
  const backBy = fmtClock(backByMins(state, route));
  return (
    <div className={`route-pill ${styles.modRoot}`} id="routePill" style={{ display: route.stops.length ? 'flex' : 'none' }}>
      <span id="routeName">{routeDisplayName(plan)}</span>
      <span className="pill-sep">·</span>
      <span id="pillDuration">{fmtDur(state.minutes)}</span>
      <span className="pill-sep">·</span>
      <span>
        <span id="pillBackLabel">{t('backBy').toLowerCase()}</span> <b id="pillBackBy">{backBy}</b>
      </span>
      <span className="pill-dist" id="pillDist">
        · {fmtDist(state, route.distKm)}
      </span>
    </div>
  );
}
