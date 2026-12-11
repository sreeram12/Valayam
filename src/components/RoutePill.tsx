import { CITIES } from '../data/cities';
import { fmtDur } from '../engine/format';
import { currentStart } from '../engine/geo';
import { usePlan } from '../state/PlanContext';
import { ModeIcon } from './icons';
import styles from './RoutePill.module.css';

/** Results' summary of the plan ("🚲 1h 30m · Union Square"); tapping it goes back to change the plan. */
export default function RoutePill() {
  const plan = usePlan();
  const { state, t } = plan;
  const start = currentStart(state, t('myLocation'));
  const summary = `${fmtDur(state.minutes)} · ${start.label || CITIES[state.city].name}`;
  return (
    <button
      type="button"
      className={`route-pill ${styles.modRoot}`}
      id="routePill"
      aria-label={`${t('v2ChangePlan')}: ${plan.modeLabel(state.mode)}, ${summary}`}
      onClick={() => plan.showPlanView()}
    >
      <ModeIcon mode={state.mode} size={18} />
      <span className="route-pill-text">{summary}</span>
    </button>
  );
}
