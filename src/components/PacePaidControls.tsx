import { PACES } from '../data/cities';
import { usePlan } from '../state/PlanContext';
import type { PaceId, PaidPreference } from '../types';
import styles from './PacePaidControls.module.css';

void styles;

const PACE_ORDER: PaceId[] = ['stops', 'balanced', 'moving'];

export default function PacePaidControls() {
  const { state, t, paceLabel, applyPlanPatch } = usePlan();
  return (
    <div className={styles.modWrap}>
      <div className="field">
        <span className="flabel" id="paceLabel">
          {t('pace')}
        </span>
        <div className="pace-grid" role="group" aria-labelledby="paceLabel" id="paceGrid">
          {PACE_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className="pace-btn"
              data-pace={key}
              aria-pressed={state.pace === key}
              onClick={() => applyPlanPatch({ pace: key })}
            >
              <span className="pace-bar" aria-hidden="true" />
              <span>
                <span className="pt">
                  {paceLabel(key)} <span>{PACES[key].ratio}</span>
                </span>
                <span className="ps">{t(`paceDesc_${key}`)}</span>
              </span>
              <span className="ratio">{PACES[key].ratio}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="flabel" id="paidLabel">
          {t('paidStops')}
        </span>
        <div className="unit-row" role="group" aria-labelledby="paidLabel" id="paidRow">
          {(['free', 'paid'] as PaidPreference[]).map((key) => (
            <button
              key={key}
              type="button"
              className="unit-btn"
              data-paid={key}
              aria-pressed={state.paidPref === key}
              onClick={() => applyPlanPatch({ paidPref: key })}
            >
              <span>{t(key === 'free' ? 'preferFree' : 'paidOk')}</span>
              <small>{t(key === 'free' ? 'preferFreeSub' : 'paidOkSub')}</small>
            </button>
          ))}
        </div>
        <p className="hint">{t('paidHint')}</p>
      </div>
    </div>
  );
}
