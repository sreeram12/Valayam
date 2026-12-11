import { CITIES } from '../data/cities';
import { fmtDur } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import CityPicker from './CityPicker';
import { interestsSummaryText } from './itinerary/summaries';
import styles from './QuickStart.module.css';

void styles;

/**
 * Quick-start card at the top of the Plan sheet (Option A redesign).
 * Instead of opening onto all seven choice groups, the sheet opens on
 * the current plan as a one-line summary with two presets; the full
 * controls live behind Customise (the expanded sheet state).
 *
 * When location permission is not granted (cityFirst), the card leads
 * with the city picker under a "Where are you exploring?" heading —
 * we can't assume a location, so we ask for the city first. When a GPS
 * fix exists, the summary names the located city.
 */
export default function QuickStart({
  cityFirst,
  onSurprise,
}: {
  cityFirst: boolean;
  onSurprise: () => void;
}) {
  const plan = usePlan();
  const { state, t, sheetState, setSheetState, applyPlanPatch } = plan;
  const hasGpsFix = !!state.customStart && !state.customStartId;
  const summary = `${hasGpsFix ? `${CITIES[state.city].name} · ` : ''}${plan.modeLabel(state.mode)} · ${fmtDur(state.minutes)} · ${interestsSummaryText(plan)}`;
  const expanded = sheetState === 'expanded';

  return (
    <div className={`sheet-quick ${styles.modRoot}`}>
      {cityFirst ? (
        <>
          <h2 className="quick-heading">{t('whereExploring')}</h2>
          <CityPicker />
        </>
      ) : null}
      <p className="quick-summary" id="quickSummary">
        {summary}
      </p>
      <div className="quick-presets">
        <button
          type="button"
          className="quick-preset"
          id="presetRecommended"
          onClick={() =>
            applyPlanPatch({
              mode: 'bike',
              minutes: 90,
              pace: 'balanced',
              paidPref: 'free',
              interests: ['nature', 'art'],
              banned: {},
              extra: 0,
            })
          }
        >
          {t('recommended')}
        </button>
        <button type="button" className="quick-preset" id="presetSurprise" onClick={onSurprise}>
          ↻ {t('shuffle')}
        </button>
      </div>
      <button
        type="button"
        className="quick-customise"
        id="customiseBtn"
        aria-expanded={expanded}
        aria-controls="sheetMore"
        onClick={() => setSheetState(expanded ? 'peek' : 'expanded')}
      >
        <span>{t('customise')}</span>
        <span className="quick-chev" aria-hidden="true">
          {expanded ? '⌃' : '⌄'}
        </span>
      </button>
    </div>
  );
}
