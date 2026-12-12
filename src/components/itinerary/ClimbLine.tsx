import { fmtElev, fmtGrade, hillLevel } from '../../engine/format';
import { fill } from '../../i18n';
import { usePlan } from '../../state/PlanContext';
import type { PlannedRoute } from '../../types';

const HILL_KEY = { flat: 'v2HillFlat', gentle: 'v2HillGentle', hilly: 'v2HillHilly', steep: 'v2HillSteep' } as const;

/** On each loop card: how hilly it is, the total climb and the steepest stretch. */
export default function ClimbLine({ route }: { route: PlannedRoute }) {
  const { state, t } = usePlan();
  const level = hillLevel(route.maxGrade);
  const elev = fmtElev(state, route.elevGain);
  const grade = fmtGrade(route.maxGrade);
  return (
    <div className="loop-climb" aria-label={`${t(HILL_KEY[level])}. ${fill(t('v2ClimbAria'), { elev, n: grade })}`}>
      <span className={`hill-tag hill-${level}`} aria-hidden="true">{t(HILL_KEY[level])}</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 18l6-7 4 4 8-9" />
        <path d="M15 6h6v6" />
      </svg>
      <span aria-hidden="true">{elev}</span>
      <span className="climb-sep" aria-hidden="true">·</span>
      <span aria-hidden="true">{fill(t('v2MaxGrade'), { n: grade })}</span>
    </div>
  );
}
