import { fmtDur } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import { LeaveControl } from './StartBar';
import styles from './TimeChips.module.css';

export const TIMES = [45, 60, 90, 120, 180, 240, 300, 360];

/** "How long?" with the leave / back-by line and the time chips. */
export default function TimeChips() {
  const { state, t, applyPlanPatch } = usePlan();
  return (
    <div className={`time-block ${styles.modRoot}`}>
      <div className="time-head">
        <span className="time-title" id="timeLabel">
          {t('v2HowLong')}
        </span>
        <LeaveControl />
      </div>
      <div className="v2-row-scroll" id="timeChips" role="group" aria-labelledby="timeLabel">
        {TIMES.map((minutes) => (
          <button
            key={minutes}
            type="button"
            className="tchip"
            data-t={minutes}
            aria-pressed={state.minutes === minutes}
            onClick={() => applyPlanPatch({ minutes })}
          >
            {fmtDur(minutes)}
          </button>
        ))}
      </div>
    </div>
  );
}
