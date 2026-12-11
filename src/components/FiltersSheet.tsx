import { usePlan } from '../state/PlanContext';
import DescribeBox from './DescribeBox';
import Dialog from './Dialog';
import InterestsChecklist from './InterestsChecklist';
import PacePaidControls from './PacePaidControls';
import styles from './FiltersSheet.module.css';

/** Filters (replaces Customise): interests, pace, paid places and "describe it", all live on the plan. */
export default function FiltersSheet() {
  const plan = usePlan();
  const { t } = plan;
  if (!plan.filtersOpen) return null;
  const close = () => plan.setFiltersOpen(false);
  return (
    <Dialog id="filtersSheet" labelledBy="filtersTitle" className={`v2-dialog ${styles.modRoot}`} onClose={close}>
      <div className="v2-handle" aria-hidden="true">
        <span />
      </div>
      <div className="dialog-head">
        <h2 id="filtersTitle">{t('v2Filters')}</h2>
        <button
          type="button"
          className="dialog-text-btn"
          id="filtersReset"
          onClick={() => {
            plan.applyPlanPatch({ interests: ['nature', 'art'], pace: 'balanced', paidPref: 'free', parsed: [], describeNote: '', pendingCapNote: '' });
            plan.showToast(t('v2FiltersReset'));
          }}
        >
          {t('v2Reset')}
        </button>
      </div>
      <div className="dialog-body">
        <section className="filter-sec">
          <p className="v2-lbl" id="intLabel">
            {t('v2InterestedIn')}
          </p>
          <InterestsChecklist wrap labelledBy="intLabel" />
        </section>
        <PacePaidControls />
        <DescribeBox />
      </div>
      <div className="v2-footer">
        <button
          type="button"
          className="v2-btn v2-pri"
          style={{ width: '100%' }}
          id="filtersDone"
          onClick={() => {
            close();
            if (plan.screen === 'plan') plan.showResults();
          }}
        >
          {t('v2ShowLoops')}
        </button>
      </div>
    </Dialog>
  );
}
