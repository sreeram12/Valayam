import { usePlan } from '../state/PlanContext';
import type { PaceId, PaidPreference } from '../types';
import styles from './PacePaidControls.module.css';

const PACE_ORDER: PaceId[] = ['stops', 'balanced', 'moving'];

/** Filters: pace and paid places as segmented controls, each with a one-line explanation. */
export default function PacePaidControls() {
  const { state, t, paceLabel, applyPlanPatch } = usePlan();
  return (
    <>
      <section className={`filter-sec ${styles.modRoot}`}>
        <p className="v2-lbl" id="paceLabel">
          {t('v2Pace')}
        </p>
        <div className="v2-seg pace-seg" role="group" aria-labelledby="paceLabel" id="paceGrid">
          {PACE_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              data-pace={key}
              aria-pressed={state.pace === key}
              onClick={() => applyPlanPatch({ pace: key })}
            >
              {paceLabel(key)}
            </button>
          ))}
        </div>
        <p className="filter-hint">{t(`paceDesc_${state.pace}`)}</p>
      </section>
      <section className="filter-sec">
        <p className="v2-lbl" id="paidLabel">
          {t('v2PaidPlaces')}
        </p>
        <div className="v2-seg paid-seg" role="group" aria-labelledby="paidLabel" id="paidRow">
          {(['free', 'paid'] as PaidPreference[]).map((key) => (
            <button
              key={key}
              type="button"
              data-paid={key}
              aria-pressed={state.paidPref === key}
              onClick={() => applyPlanPatch({ paidPref: key })}
            >
              {t(key === 'free' ? 'preferFree' : 'v2PaidOk')}
            </button>
          ))}
        </div>
        <p className="filter-hint">{t(state.paidPref === 'free' ? 'v2PaidHintFree' : 'v2PaidHintPaid')}</p>
      </section>
    </>
  );
}
