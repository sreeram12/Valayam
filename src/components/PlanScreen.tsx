import { fmtDist } from '../engine/format';
import { fill } from '../i18n';
import { usePlan } from '../state/PlanContext';
import { ArrowRightIcon, LocateIcon } from './icons';
import InterestsChecklist from './InterestsChecklist';
import ModeChips from './ModeChips';
import StartBar from './StartBar';
import { reachKm } from './mapShared';
import { LocationState } from './StateCard';
import TimeChips from './TimeChips';
import WeatherChip, { useWeatherText } from './WeatherChip';
import styles from './PlanScreen.module.css';


/**
 * Plan: map-first. The start pill sits on top; a bottom sheet holds the
 * travel mode, interests and time, with a sticky "Find loops".
 */
export default function PlanScreen() {
  const plan = usePlan();
  const { state, t } = plan;
  const weatherText = useWeatherText();
  const findLoops = () => {
    plan.applyPlanPatch({ banned: {}, extra: 0, planned: true, describeNote: '', pendingCapNote: '' });
    plan.showResults();
  };
  return (
    <>
      <StartBar />
      <WeatherChip />
      <section className={`v2-sheet plan-sheet ${styles.modRoot}`} id="planSheet" aria-label={t('planTab')} data-map-cover>
        <div className="plan-float">
          {/* Desktop only: weather joins the reach on one quiet line. */}
          <span className="plan-weather" aria-hidden="true">
            {weatherText}
          </span>
          <span className="reach-chip" id="reachChip">
            {fill(t('v2Reach'), { dist: fmtDist(state, reachKm(state)), mode: plan.modeLabel(state.mode).toLowerCase() })}
          </span>
          <button
            type="button"
            className="v2-ib"
            id="locBtn"
            aria-label={t('useMyLocation')}
            aria-pressed={!!state.customStart && !state.customStartId}
            disabled={plan.locating}
            onClick={plan.requestMyLocation}
          >
            <LocateIcon size={22} />
          </button>
        </div>
        <div className="v2-handle" aria-hidden="true">
          <span />
        </div>
        <div className="v2-scroll plan-body">
          <LocationState />
          <h3 className="plan-h">{t('mode')}</h3>
          <ModeChips />
          <h3 className="plan-h">{t('v2Interests')}</h3>
          <InterestsChecklist />
          <TimeChips />
        </div>
        <div className="plan-footer">
          <button type="button" className="v2-btn v2-pri v2-big" id="genBtn" onClick={findLoops}>
            {t('v2FindLoops')}
            <ArrowRightIcon />
          </button>
        </div>
      </section>
    </>
  );
}
