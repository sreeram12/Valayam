import { MODES } from '../data/cities';
import { usePlan } from '../state/PlanContext';
import type { ModeId } from '../types';
import styles from './ModeChips.module.css';

void styles;

const MODE_ORDER: ModeId[] = ['walk', 'bike', 'ebike', 'scooter'];

export default function ModeChips() {
  const { state, modeLabel, fmtSpeed, applyPlanPatch } = usePlan();
  return (
    <div className={`group ${styles.modRoot}`}>
      <div className="mode-row" role="group" aria-labelledby="modeLabel" id="modeGrid">
        {MODE_ORDER.map((key) => (
          <button
            key={key}
            type="button"
            className="mode-btn"
            data-mode={key}
            aria-pressed={state.mode === key}
            onClick={() => applyPlanPatch({ mode: key })}
          >
            <span dangerouslySetInnerHTML={{ __html: MODES[key].icon }} />
            <span>
              <span className="mt">{modeLabel(key)}</span>
              <span className="ms" style={{ display: 'block' }}>
                {fmtSpeed(MODES[key].speed)}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
