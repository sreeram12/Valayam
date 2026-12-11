import { MODES } from '../data/cities';
import { usePlan } from '../state/PlanContext';
import type { ModeId } from '../types';
import { ModeIcon } from './icons';
import styles from './ModeChips.module.css';

const MODE_ORDER: ModeId[] = ['walk', 'bike', 'ebike', 'scooter'];

/** Travel mode as a 4-way segmented control. */
export default function ModeChips() {
  const { state, t, modeLabel, fmtSpeed, applyPlanPatch } = usePlan();
  return (
    <div className={`v2-seg mode-seg ${styles.modRoot}`} role="group" aria-label={t('mode')} id="modeGrid">
      {MODE_ORDER.map((key) => (
        <button
          key={key}
          type="button"
          className="mode-btn"
          data-mode={key}
          aria-pressed={state.mode === key}
          title={`${modeLabel(key)} · ${fmtSpeed(MODES[key].speed)}`}
          onClick={() => applyPlanPatch({ mode: key })}
        >
          <ModeIcon mode={key} />
          <span className="mode-name">{modeLabel(key)}</span>
        </button>
      ))}
    </div>
  );
}
