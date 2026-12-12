import { useEffect, useState } from 'react';
import { fmtDist } from '../engine/format';
import { fill } from '../i18n';
import { usePlan } from '../state/PlanContext';
import { ArrowRightIcon, LocateIcon } from './icons';
import InterestsChecklist from './InterestsChecklist';
import ModeChips from './ModeChips';
import StartBar from './StartBar';
import { MAP_COVER_EVENT, reachKm } from './mapShared';
import { useSheetDrag } from './useSheetDrag';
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
  // Phone: drag the handle down to dock the sheet (just "Find loops" stays) and see the map.
  const [collapsed, setCollapsed] = useState(false);
  const handleProps = useSheetDrag(collapsed, setCollapsed);
  useEffect(() => {
    window.dispatchEvent(new Event(MAP_COVER_EVENT));
  }, [collapsed]);
  const findLoops = () => {
    plan.applyPlanPatch({ banned: {}, extra: 0, planned: true, describeNote: '', pendingCapNote: '' });
    plan.showResults();
  };
  return (
    <>
      <StartBar />
      <WeatherChip />
      <section className={`v2-sheet plan-sheet${collapsed ? ' collapsed' : ''} ${styles.modRoot}`} id="planSheet" aria-label={t('planTab')} data-map-cover>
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
        <button
          type="button"
          className="v2-handle sheet-grab"
          aria-expanded={!collapsed}
          aria-controls="planBody"
          aria-label={collapsed ? t('v2ShowList') : t('v2ShowMap')}
          {...handleProps}
        >
          <span />
        </button>
        <div className="v2-scroll plan-body" id="planBody">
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
