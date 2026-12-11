import { CATS } from '../data/cities';
import { catFit } from '../engine/categories';
import { usePlan } from '../state/PlanContext';
import type { CategoryId } from '../types';
import { CatIcon } from './brand';
import { CheckIcon } from './icons';
import styles from './InterestsChecklist.module.css';

/**
 * Interest chips. `wrap` lays them out in rows (Filters); otherwise they
 * scroll sideways in one row (the Plan sheet).
 */
export default function InterestsChecklist({ wrap = false, labelledBy }: { wrap?: boolean; labelledBy?: string }) {
  const plan = usePlan();
  const { state, t, applyPlanPatch } = plan;
  const toggle = (key: CategoryId) => {
    const interests = state.interests.includes(key)
      ? state.interests.filter((item) => item !== key)
      : (Object.keys(CATS) as CategoryId[]).filter((item) => item === key || state.interests.includes(item));
    applyPlanPatch({ interests });
  };
  return (
    <div
      className={`${wrap ? 'int-wrap' : 'v2-row-scroll'} ${styles.modRoot}`}
      role="group"
      aria-label={labelledBy ? undefined : t('v2Interests')}
      aria-labelledby={labelledBy}
      id={wrap ? undefined : 'intChips'}
    >
      {(Object.keys(CATS) as CategoryId[]).map((key) => {
        const on = state.interests.includes(key);
        const fit = catFit(state.city, key);
        return (
          <button
            key={key}
            type="button"
            className="v2-chip int-chip"
            data-int={key}
            aria-pressed={on}
            title={fit.level === 'none' ? t('fitNone') : `${fit.count} ${fit.count === 1 ? t('fitStop') : t('fitStops')}`}
            onClick={() => toggle(key)}
          >
            {on ? <CheckIcon size={16} /> : <CatIcon cat={key} size={16} />}
            {plan.catLabel(key)}
          </button>
        );
      })}
    </div>
  );
}
