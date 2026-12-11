import { useState } from 'react';
import { CITIES, MODES } from '../data/cities';
import { rideLikelyRunning, stopTimes } from '../engine/hours';
import { backByMins, fmtClock, fmtCost, fmtDist, fmtDistAlt, fmtDur, startMinutes } from '../engine/format';
import { scenicRideAlternate } from '../engine/planner';
import { usePlan } from '../state/PlanContext';
import ElevProfile from './itinerary/ElevProfile';
import StopRow from './itinerary/StopRow';
import {
  conditionCards,
  headsUpText,
  hoursNoticeText,
  interestCaveatText,
  itineraryText,
  loopGeneratedText,
  mapsUrl,
} from './itinerary/summaries';
import { StartFinishRow, Stat } from './itinerary/TimelineParts';
import styles from './Itinerary.module.css';

/** The Stops view: stats, notices, the timeline of stops, and the data-source notes. */
export default function Itinerary() {
  const plan = usePlan();
  const { state, route, t, notice } = plan;
  // Keyed by stop name, so a re-plan never leaves a different stop expanded.
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpanded = (name: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  const t0 = startMinutes(state.startTime);
  const backBy = backByMins(state, route);
  const weather = route.weather;
  const times = stopTimes(route, t0, state.extra);
  const hoursNotice = hoursNoticeText(route, t0, times);

  const caveat = interestCaveatText(plan);

  const headsUp = notice || caveat ? '' : headsUpText(plan);

  const linger = (mins: number) => {
    if (state.extra + mins >= state.minutes - 20) {
      plan.showToast("That's nearly the whole trip — reset and pick more time");
      return;
    }
    const nextExtra = state.extra + mins;
    plan.applyPlanPatch({ extra: nextExtra });
    plan.showToast(`Re-planned for +${nextExtra} min of lingering`);
  };

  const copyItinerary = async () => {
    const text = itineraryText(plan);
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        plan.showToast(t('copied'));
      } catch {
        plan.showToast('Copy blocked by the browser');
      }
    } else {
      plan.showToast('Copy not available here');
    }
  };

  const activeRide = route.stops.find((stop) => stop.visitKind === 'scenic-ride');
  const alternate = activeRide || !rideLikelyRunning(t0) ? null : scenicRideAlternate(state);

  // Ride swap-in / back-to-original regenerates the loop, so refresh the
  // toast from the NEW route exactly like the generate button in App.tsx —
  // otherwise the previous loop's "Loop generated" toast lingers, stale.
  const regenerateWithRide = (rideName: string | null) => {
    const generated = plan.applyPlanPatch({ rideName });
    plan.showToast(loopGeneratedText(state, generated));
  };

  const condCards = conditionCards(plan);

  return (
    <div className={`results ${styles.modRoot}`} id="results">
      <div className="stops-bar" id="stopsBar">
        <button
          type="button"
          className="stops-back"
          id="stopsBackBtn"
          onClick={() => plan.showPlanView('peek')}
        >
          ‹ Plan
        </button>
        <span className="stops-title">Stops</span>
        <button
          type="button"
          className="stops-min"
          id="stopsMinBtn"
          aria-label="Back to the map"
          onClick={() => plan.showPlanView('minimized')}
        >
          ⌄
        </button>
      </div>

      <section className="panel stats-panel" aria-label="Route stats">
        <div className="stats" id="statsRow">
          <Stat value={fmtDist(state, route.distKm)} label={`${t('loopDist')} · ${fmtDistAlt(state, route.distKm)}`} />
          <Stat value={fmtDur(route.moveMins)} label={t('moving')} />
          <Stat value={fmtDur(route.stayMins)} label={t('atStops')} />
          <Stat value={`${route.stops.length}`} label={t('stops')} />
          <Stat value={`+${route.elevGain} m`} label={t('elevGain')} />
          <Stat value={fmtClock(backBy)} label={t('backBy')} />
        </div>
        <div className="cost-summary" id="costSummary" style={{ padding: '10px 14px', fontSize: '13.5px', fontWeight: 700, borderTop: '1px solid var(--line)' }}>
          {route.entryCostTotal > 0
            ? `🎟 ${t('entryCosts')}: ~${fmtCost(state, route.entryCostTotal)} total · ${t('paidHint')}`
            : `🎟 ${t('entryCosts')}: ${fmtCost(state, 0)} — ${t('allFreeStops')}`}
        </div>
      </section>

      {activeRide ? (
        <section className="panel ride-alt" aria-label={t('alternateOption')}>
          <div className="ride-alt-k">{t('alternateOption')}</div>
          <div className="ride-alt-name">{`${t('youreRiding')} ${activeRide.name}`}</div>
          <button type="button" className="act-btn act-ghost ride-alt-btn" onClick={() => regenerateWithRide(null)}>
            {t('backToOriginalLoop')}
          </button>
        </section>
      ) : alternate ? (
        <section className="panel ride-alt" aria-label={t('alternateOption')}>
          <div className="ride-alt-k">{t('alternateOption')}</div>
          <div className="ride-alt-name">{alternate.place.name}</div>
          <div className="ride-alt-meta">
            {`${fmtDur(alternate.typicalMins)} · ${(alternate.place.entryCost || 0) > 0 ? `~${fmtCost(state, alternate.place.entryCost || 0)}` : t('freeWord')}`}
          </div>
          {alternate.place.costNote ? <div className="ride-alt-note">{alternate.place.costNote}</div> : null}
          <button
            type="button"
            className="act-btn act-primary ride-alt-btn"
            onClick={() => regenerateWithRide(alternate.place.name)}
          >
            {t('makeThisThePlan')}
          </button>
        </section>
      ) : null}

      <h2 className="visually-hidden" id="routeTitle">
        {`${fmtDur(state.minutes)} ${t('by')} ${plan.modeLabel(state.mode)} ${t('from')} ${route.start.label ?? ''}`}
      </h2>
      <p className="sr-only" id="routeSummary">
        {`${CITIES[state.city].name} · ${plan.paceLabel(state.pace)} · ${state.interests.map((category) => plan.catLabel(category)).join(' + ')}`}
      </p>

      <details className="quiet-details route-details-panel">
        <summary>{t('routeDetails')}</summary>
        <div className="route-conds" id="routeConds" style={{ borderTop: 'none' }}>
          {condCards.map((card) => (
            <div key={card.k} className={`cond-card${card.warn ? ' warn' : ''}`}>
              <div className="ck">{card.k}</div>
              <div className="cv">{card.v}</div>
              <div className="cd">{card.d}</div>
            </div>
          ))}
        </div>
        <div className="elev-wrap" id="elevWrap" style={{ borderTop: 'none' }}>
          <ElevProfile route={route} />
        </div>
        <div className="map-note" id="routeDetailNote">
          {plan.routeDetailNote}
        </div>
      </details>
      <div className="map-note" id="mapNote">
        {t('mapNote')}
      </div>

      <section className="panel" aria-label="Re-planning">
        <div className="replan">
          <span className="rt">{t('behind')}</span>
          <div className="rbtns">
            <button type="button" className="rbtn" data-linger="10" onClick={() => linger(10)}>
              +10 min
            </button>
            <button type="button" className="rbtn" data-linger="20" onClick={() => linger(20)}>
              +20 min
            </button>
            {state.extra ? (
              <button
                type="button"
                className="rbtn"
                id="resetLinger"
                onClick={() => plan.applyPlanPatch({ extra: 0 })}
              >
                {t('reset')}
              </button>
            ) : null}
          </div>
        </div>
        <div className={`notice${notice || headsUp ? ' show' : ''}`} id="notice" role="status">
          {notice ? (
            notice.kind === 'dropped' ? (
              <>
                <b>Re-planned.</b> Dropped <b>{notice.dropped.join(', ')}</b> so the loop still fits your {fmtDur(notice.minutes)} — you're back by{' '}
                {notice.backBy} as planned.
              </>
            ) : (
              <>
                <b>Absorbed.</b> You had slack in the loop, so no stops were dropped — the schedule just tightened.
              </>
            )
          ) : headsUp ? (
            <>
              <b>Heads up.</b> {headsUp}
            </>
          ) : null}
        </div>
      </section>
      <div className={`notice${caveat ? ' show' : ''}`} id="interestCaveat" role="status">
        {caveat}
      </div>
      <div className={`notice hours-notice${hoursNotice ? ' show' : ''}`} id="hoursNotice" role="status">
        {hoursNotice ? (
          <>
            <b>🕘 Check opening hours.</b> {hoursNotice}
          </>
        ) : null}
      </div>

      <section className="panel" aria-label="Itinerary">
        <div className="timeline" id="timeline">
          <StartFinishRow
            kind="start"
            num="S"
            name={`${route.start.label || t('myLocation')} — start`}
            clock={fmtClock(t0)}
            onFocus={() => plan.focusOnStop(route.start.lat, route.start.lng, -1, route.start.label)}
          />
          {route.stops.map((stop, index) => (
            <StopRow
              key={`${stop.name}-${index}`}
              plan={plan}
              stop={stop}
              index={index}
              arrive={times[index]!.arrive}
              depart={times[index]!.depart}
              isExpanded={expanded.has(stop.name)}
              isSelected={plan.selectedStop === index}
              onToggle={() => toggleExpanded(stop.name)}
            />
          ))}
          {route.stops.length ? (
            <StartFinishRow
              kind="finish"
              num="✓"
              name={`${t('backAt')} ${route.start.label || t('myLocation')}`}
              clock={fmtClock(backBy)}
              blurb={`${t('loopDone')} — ${fmtDist(state, route.legs[route.legs.length - 1]!.dist * 1.35)} · ${fmtDur(route.legs[route.legs.length - 1]!.mins)}`}
              onFocus={() => plan.focusOnStop(route.start.lat, route.start.lng, -1, route.start.label)}
            />
          ) : (
            <article className="tl-item">
              <div className="tl-num">!</div>
              <div className="tl-body">
                <div className="tl-top">
                  <span className="tl-name">{t('noStops')}</span>
                </div>
                <p className="tl-blurb">{t('noStopsBody')}</p>
              </div>
            </article>
          )}
        </div>
        <div className="actions">
          <a className="act-btn act-primary" id="gmapsLink" href={mapsUrl(plan)} target="_blank" rel="noopener noreferrer">
            {t('gmaps')}
          </a>
          <button type="button" className="act-btn act-ghost" id="copyBtn" onClick={copyItinerary}>
            {t('copy')}
          </button>
        </div>
      </section>

      <details className="panel more" style={{ padding: '14px 20px' }}>
        <summary>{t('howTitle')}</summary>
        <div className="how" style={{ padding: '10px 0 4px' }}>
          <ol>
            <li>
              <b>{t('how1t')}</b> <span>{t('how1')}</span>
            </li>
            <li>
              <b>{t('how2t')}</b> <span>{t('how2')}</span>
            </li>
            <li>
              <b>{t('how3t')}</b> <span>{t('how3')}</span>
            </li>
            <li>
              <b>{t('how4t')}</b> <span>{t('how4')}</span>
            </li>
          </ol>
        </div>
      </details>

      <details className="more quiet-details">
        <summary>{t('dataSources')}</summary>
        <div className="map-note">
          <b>Routing:</b> <span>{plan.routingSourceText || `Modelled — street-grid path (${MODES[state.mode].label} ${plan.fmtSpeed(MODES[state.mode].speed)})`}</span>
          <br />
          <b>Weather:</b> <span>{plan.weatherSourceText || (weather.source === 'live' ? 'Live — Open-Meteo' : 'Modelled — typical for this area and season')}</span>
          <br />
          <b>Blockages:</b> <span>{plan.blockageSourceText || 'Not checked live — mark a closed street from a stop\'s Details to re-route'}</span>
          <br />
          <b>Elevation:</b> Modelled — from place elevations in the dataset (DEM-grade data planned)
          <br />
          <b>Places & times:</b> Curated typical visit durations — not live opening hours
        </div>
      </details>
    </div>
  );
}
