import { fill } from '../../i18n';
import { usePlan } from '../../state/PlanContext';
import type { PlannedRoute } from '../../types';
import { HILL_KEY, useClimbView } from './useClimbView';

/**
 * On each loop card: how hilly it is, the total climb and the steepest
 * stretch, from real heights along its streets ("≈" while they load).
 */
export default function ClimbLine({ route }: { route: PlannedRoute }) {
  const { t } = usePlan();
  const { level, elev, grade, approx } = useClimbView(route);
  const about = approx ? '≈ ' : '';
  return (
    <div
      className={`loop-climb${approx ? ' approx' : ''}`}
      aria-label={`${t(HILL_KEY[level])}. ${fill(t(approx ? 'v2ClimbAriaApprox' : 'v2ClimbAria'), { elev, n: grade })}`}
    >
      <span className={`hill-tag hill-${level}`} aria-hidden="true">{t(HILL_KEY[level])}</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 18l6-7 4 4 8-9" />
        <path d="M15 6h6v6" />
      </svg>
      <span aria-hidden="true">{about}{elev}</span>
      <span className="climb-sep" aria-hidden="true">·</span>
      <span aria-hidden="true">{fill(t('v2MaxGrade'), { n: `${about}${grade}` })}</span>
    </div>
  );
}
