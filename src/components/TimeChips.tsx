import { MODES } from '../data/cities';
import { fmtDist, fmtDur } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import styles from './TimeChips.module.css';

void styles;

const TIMES = [45, 60, 90, 120, 180, 240, 300, 360];

export default function TimeChips() {
  const { state, applyPlanPatch } = usePlan();
  return (
    <div className={`group ${styles.modRoot}`}>
      <div className="time-chips scroll-row time-chips--wrap" id="timeChips" role="group" aria-label="Time you have">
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

export function TimeSlider() {
  const { state, t, applyPlanPatch } = usePlan();
  const rangeKm = MODES[state.mode].speed * (state.minutes / 60);
  return (
    <div className={`field ${styles.modRoot}`}>
      <span className="flabel" id="timeLabel">
        {t('time')}
      </span>
      <div className="time-big">
        <span className="tv" id="timeVal">
          {fmtDur(state.minutes)}
        </span>
        <span className="td" id="timeDist">
          ≈ up to {fmtDist(state, rangeKm)} of range
        </span>
      </div>
      <input
        type="range"
        id="timeRange"
        min={30}
        max={360}
        step={15}
        value={state.minutes}
        aria-labelledby="timeLabel"
        onChange={(event) => applyPlanPatch({ minutes: parseInt(event.target.value, 10) })}
      />
    </div>
  );
}
