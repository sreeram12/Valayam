import { useState } from 'react';
import { CATS } from '../data/cities';
import { catFit } from '../engine/categories';
import { usePlan } from '../state/PlanContext';
import type { CategoryId } from '../types';
import { interestsSummaryText } from './itinerary/summaries';
import styles from './InterestsChecklist.module.css';

void styles;

export default function InterestsChecklist() {
  const plan = usePlan();
  const { state, t, applyPlanPatch } = plan;
  const [open, setOpen] = useState(false);
  const toggle = (key: CategoryId) => {
    const interests = state.interests.includes(key)
      ? state.interests.filter((item) => item !== key)
      : (Object.keys(CATS) as CategoryId[]).filter((item) => item === key || state.interests.includes(item));
    applyPlanPatch({ interests });
  };
  const fitNote = (key: CategoryId): string => {
    const fit = catFit(state.city, key);
    if (fit.level === 'plenty') return `${fit.count} ${t('fitStops')}`;
    if (fit.level === 'limited') return `${t('fitLimited')} · ${fit.count} ${fit.count === 1 ? t('fitStop') : t('fitStops')}`;
    return t('fitNone');
  };
  return (
    <div className={`group ${styles.modRoot}`}>
      <button
        type="button"
        className={`int-summary${open ? ' open' : ''}`}
        id="intSummary"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="int-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
            <circle cx="7" cy="7" r="1.3" />
          </svg>
        </span>
        <span className="int-summary-text">
          <span className="int-summary-label" id="intSummaryLabel">
            {t('interests')}
          </span>
          <span className="int-summary-val" id="intSummaryVal">
            {interestsSummaryText(plan)}
          </span>
        </span>
        <span className="int-chev" aria-hidden="true">▾</span>
      </button>
      <div className="int-panel" id="intPanel" hidden={!open}>
        <div id="intList">
          {(Object.keys(CATS) as CategoryId[]).map((key) => (
            <button
              key={key}
              type="button"
              className="int-row"
              data-int={key}
              aria-pressed={state.interests.includes(key)}
              onClick={() => toggle(key)}
            >
              <span className="int-row-name">{plan.catLabel(key)}</span>
              <span className="int-row-fit">{fitNote(key)}</span>
              <span className="int-check" aria-hidden="true">
                {state.interests.includes(key) ? '✓' : ''}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="int-done" id="intDone" onClick={() => setOpen(false)}>
          {t('done')}
        </button>
      </div>
    </div>
  );
}
