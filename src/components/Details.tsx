import { useEffect, useState } from 'react';
import { CITIES, MODES } from '../data/cities';
import { rideLikelyRunning, stopTimes, hoursWarning } from '../engine/hours';
import { backByMins, fmtClock, fmtCost, fmtDist, fmtDur, startMinutes } from '../engine/format';
import { scenicRideAlternate } from '../engine/planner';
import { displayTemp } from '../engine/units';
import { fill } from '../i18n';
import { isDesktopLayout } from '../layout';
import { usePlan, type Plan } from '../state/PlanContext';
import type { PlannedStop } from '../types';
import { ArrowRightIcon, ChevronLeftIcon, DotsIcon, MapIcon } from './icons';
import ElevProfile from './itinerary/ElevProfile';
import {
  conditionCards,
  headsUpText,
  hoursNoticeText,
  interestCaveatText,
  itineraryText,
  loopGeneratedText,
  mapsUrl,
  routeDisplayName,
} from './itinerary/summaries';
import { startLoop } from './loopActions';
import { MAP_COVER_EVENT } from './mapShared';
import styles from './Details.module.css';
import { useSheetDrag } from './useSheetDrag';


function legText(plan: Plan, mins: number): string {
  return fill(plan.t(plan.state.mode === 'walk' ? 'v2WalkFor' : 'v2RideFor'), { dur: fmtDur(mins) });
}

/** "Nature · free · 20 min here" under a stop's name. */
function stopSubline(plan: Plan, stop: PlannedStop): string {
  const { state, t } = plan;
  const matchCat = stop.cats.find((category) => state.interests.includes(category)) ?? stop.cats[0]!;
  const stay = stop.effMins || stop.mins;
  let price: string;
  if (stop.stopMode === 'passby') price = `${t('v2Ticketed')}, ${t('v2PhotoStop')}`;
  else if (stop.visitKind === 'food') price = t('v2PayAsYouGo');
  else if ((stop.entryCostCharged || 0) > 0) price = `~${fmtCost(state, stop.entryCostCharged)}`;
  else price = t('freeWord').toLowerCase();
  return `${plan.catLabel(matchCat)} · ${price} · ${fill(t('v2HereFor'), { dur: fmtDur(stay) })}`;
}

function StopItem({
  plan,
  stop,
  index,
  arrive,
  depart,
  open,
  onToggle,
}: {
  plan: Plan;
  stop: PlannedStop;
  index: number;
  arrive: number;
  depart: number;
  open: boolean;
  onToggle: () => void;
}) {
  const { state, route, t } = plan;
  const info = route.legs[index]!.info;
  const hoursNote = hoursWarning(stop.visitKind, arrive, depart);
  const panelId = `stopMore${index}`;
  return (
    <li className={`tl-stop${plan.selectedStop === index ? ' selected' : ''}`} data-stop={index}>
      <div className="tl-row">
        <span className="tl-time">{fmtClock(arrive)}</span>
        <span className="tl-dot num" aria-hidden="true">
          {index + 1}
        </span>
        <button
          type="button"
          className="tl-main"
          onClick={() => plan.focusOnStop(stop.lat, stop.lng, index, stop.name)}
        >
          <span className="tl-name">
            <span className="visually-hidden">{index + 1}. </span>
            {stop.name}
          </span>
          <span className="tl-sub">{stopSubline(plan, stop)}</span>
          {hoursNote ? <span className="tl-warn">{t('v2MayBeClosed')}</span> : null}
        </button>
        <button
          type="button"
          className="tl-opts"
          aria-label={fill(t('v2OptionsFor'), { name: stop.name })}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <DotsIcon />
        </button>
      </div>
      <div className="tl-more" id={panelId} hidden={!open}>
        <p className="tl-blurb">{stop.blurb}</p>
        {stop.address ? <p className="tl-addr">{stop.address}</p> : null}
        {hoursNote ? <p className="tl-addr">🕘 {hoursNote}</p> : null}
        {stop.costNote ? <p className="tl-addr">{stop.costNote}</p> : null}
        <div className="tl-more-btns">
          {stop.ticketUrl ? (
            <a className="v2-btn v2-sec tl-small" href={stop.ticketUrl} target="_blank" rel="noopener noreferrer">
              {t('tickets')} ↗
            </a>
          ) : null}
          <button
            type="button"
            className="v2-btn v2-sec tl-small"
            onClick={() => {
              plan.applyPlanPatch({ banned: { ...state.banned, [stop.name]: true } });
              plan.showToast(t('v2Removed'));
            }}
          >
            {t('v2RemoveStop')}
          </button>
          <button
            type="button"
            className="v2-btn v2-sec tl-small"
            aria-pressed={!!info.blocked}
            onClick={() => {
              const wasBlocked = !!state.blocked[stop.name];
              const blocked = { ...state.blocked };
              if (wasBlocked) delete blocked[stop.name];
              else blocked[stop.name] = true;
              plan.applyPlanPatch({ blocked });
              plan.showToast(t(wasBlocked ? 'v2ClosureCleared' : 'v2ClosureSet'));
            }}
          >
            {info.blocked ? t('v2StreetOpen') : t('v2RoadClosed')}
          </button>
        </div>
      </div>
    </li>
  );
}

function LegRow({ text }: { text: string }) {
  return (
    <li className="tl-leg" aria-hidden="false">
      <span className="tl-time" />
      <span className="tl-line" aria-hidden="true" />
      <span className="tl-legtext">{text}</span>
    </li>
  );
}

/** Details: one loop as a timeline with arrival times, plus a sticky Start. */
export default function Details() {
  const plan = usePlan();
  const { state, route, t, notice } = plan;
  const [openStops, setOpenStops] = useState<Set<string>>(new Set());
  const [collapsed, setCollapsed] = useState(false);
  const handleProps = useSheetDrag(collapsed, setCollapsed);
  const t0 = startMinutes(state.startTime);
  const backBy = backByMins(state, route);
  const times = stopTimes(route, t0, state.extra);
  const hoursNotice = hoursNoticeText(route, t0, times);
  const caveat = interestCaveatText(plan);
  const headsUp = notice || caveat ? '' : headsUpText(plan);
  const startLabel = route.start.label || t('myLocation');
  const weather = route.weather;

  // Phone: tapping a stop shows it on the map, so get the sheet out of the way.
  const { focus } = plan;
  useEffect(() => {
    if (focus && !isDesktopLayout()) setCollapsed(true);
  }, [focus]);
  useEffect(() => {
    window.dispatchEvent(new Event(MAP_COVER_EVENT));
  }, [collapsed]);

  const toggleStop = (name: string) =>
    setOpenStops((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const linger = (mins: number) => {
    if (state.extra + mins >= state.minutes - 20) {
      plan.showToast(t('v2NearlyAll'));
      return;
    }
    const nextExtra = state.extra + mins;
    plan.applyPlanPatch({ extra: nextExtra });
    plan.showToast(`+${nextExtra} min · ${t('v2BackByLower')} ${fmtClock(t0 + route.totalMins + nextExtra)}`);
  };

  const copyItinerary = async () => {
    const text = itineraryText(plan);
    try {
      await navigator.clipboard.writeText(text);
      plan.showToast(t('copied'));
    } catch {
      plan.showToast('Copy not available here');
    }
  };

  const activeRide = route.stops.find((stop) => stop.visitKind === 'scenic-ride');
  const alternate = activeRide || !rideLikelyRunning(t0) ? null : scenicRideAlternate(state);
  const regenerateWithRide = (rideName: string | null) => {
    const generated = plan.applyPlanPatch({ rideName });
    plan.showToast(loopGeneratedText(state, generated));
  };

  const lastLeg = route.legs[route.legs.length - 1];

  return (
    <>
      <div className="v2-topbar details-top">
        <button type="button" className="v2-ib" id="detailsBack" aria-label={t('v2BackToSuggestions')} onClick={() => plan.showResults()}>
          <ChevronLeftIcon size={22} />
        </button>
      </div>
      <section
        className={`v2-sheet details-sheet${collapsed ? ' collapsed' : ''} ${styles.modRoot}`}
        id="detailsSheet"
        aria-labelledby="detailsTitle"
        data-map-cover
      >
        <button
          type="button"
          className="v2-handle details-handle"
          aria-expanded={!collapsed}
          aria-controls="detailsBody"
          aria-label={collapsed ? t('v2ShowList') : t('v2ShowMap')}
          {...handleProps}
        >
          <span />
        </button>
        <div className="v2-scroll details-body" id="detailsBody">
          <h1 className="details-title" id="detailsTitle">
            {routeDisplayName(plan) || t('noStops')}
          </h1>
          <div className="details-stats" id="statsRow">
            <div>
              <span className="ds-k">{t('v2Time')}</span>
              <span className="ds-v">{fmtDur(route.totalMins + state.extra)}</span>
            </div>
            <div>
              <span className="ds-k">{t('v2Stops')}</span>
              <span className="ds-v">{route.stops.length}</span>
            </div>
            <div>
              <span className="ds-k">{t('backBy')}</span>
              <span className="ds-v">{fmtClock(backBy).replace(/ [AP]M$/, '')}</span>
            </div>
            <div>
              <span className="ds-k">{t('v2Weather')}</span>
              <span className="ds-v" title={weather.label}>
                {weather.temp != null ? `${displayTemp(weather.temp, state.tempUnit)}°` : '—'}
              </span>
            </div>
          </div>

          {notice || headsUp ? (
            <div className="details-note" id="notice" role="status">
              {notice
                ? notice.kind === 'dropped'
                  ? `Re-planned. Dropped ${notice.dropped.join(', ')} so the loop still fits your ${fmtDur(notice.minutes)}. Back by ${notice.backBy}.`
                  : 'Absorbed. You had slack in the loop, so no stops were dropped.'
                : headsUp}
            </div>
          ) : null}
          {caveat ? (
            <div className="details-note" id="interestCaveat" role="status">
              {caveat}
            </div>
          ) : null}
          {hoursNotice ? (
            <div className="details-note warn" id="hoursNotice" role="status">
              🕘 {hoursNotice}
            </div>
          ) : null}

          <ol className="timeline" id="timeline" aria-label={t('stops')}>
            <li className="tl-stop start">
              <div className="tl-row">
                <span className="tl-time">{fmtClock(t0)}</span>
                <span className="tl-dot end" aria-hidden="true">
                  <span />
                </span>
                <button
                  type="button"
                  className="tl-main"
                  onClick={() => plan.focusOnStop(route.start.lat, route.start.lng, -1, startLabel)}
                >
                  <span className="tl-name">{startLabel}</span>
                  <span className="tl-sub">{t('v2StartFinish')}</span>
                </button>
                <span className="tl-spacer" />
              </div>
            </li>
            {route.stops.map((stop, index) => (
              <StopFragment key={`${stop.name}-${index}`}>
                <LegRow text={legText(plan, route.legs[index]!.mins)} />
                <StopItem
                  plan={plan}
                  stop={stop}
                  index={index}
                  arrive={times[index]!.arrive}
                  depart={times[index]!.depart}
                  open={openStops.has(stop.name)}
                  onToggle={() => toggleStop(stop.name)}
                />
              </StopFragment>
            ))}
            {route.stops.length && lastLeg ? (
              <>
                <LegRow text={legText(plan, lastLeg.mins)} />
                <li className="tl-stop finish">
                  <div className="tl-row">
                    <span className="tl-time">{fmtClock(backBy)}</span>
                    <span className="tl-dot end" aria-hidden="true">
                      <span />
                    </span>
                    <span className="tl-main static">
                      <span className="tl-name">{startLabel}</span>
                      <span className="tl-sub">{t('v2BackWhereStarted')}</span>
                    </span>
                    <span className="tl-spacer" />
                  </div>
                </li>
              </>
            ) : (
              <li className="tl-empty">
                <strong>{t('noStops')}</strong> {t('noStopsBody')}
              </li>
            )}
          </ol>

          {activeRide ? (
            <section className="details-alt" aria-label={t('alternateOption')}>
              <p className="v2-lbl">{t('alternateOption')}</p>
              <p className="details-alt-name">{`${t('youreRiding')} ${activeRide.name}`}</p>
              <button type="button" className="v2-btn v2-sec tl-small" onClick={() => regenerateWithRide(null)}>
                {t('backToOriginalLoop')}
              </button>
            </section>
          ) : alternate ? (
            <section className="details-alt" aria-label={t('alternateOption')}>
              <p className="v2-lbl">{t('alternateOption')}</p>
              <p className="details-alt-name">{alternate.place.name}</p>
              <p className="tl-sub">
                {`${fmtDur(alternate.typicalMins)} · ${(alternate.place.entryCost || 0) > 0 ? `~${fmtCost(state, alternate.place.entryCost || 0)}` : t('freeWord')}`}
              </p>
              <button type="button" className="v2-btn v2-sec tl-small" onClick={() => regenerateWithRide(alternate.place.name)}>
                {t('makeThisThePlan')}
              </button>
            </section>
          ) : null}

          <section className="details-linger" aria-label={t('v2Linger')}>
            <span className="details-linger-t">{t('v2Linger')}</span>
            <div className="details-linger-btns">
              <button type="button" className="v2-chip" data-linger="10" onClick={() => linger(10)}>
                +10 min
              </button>
              <button type="button" className="v2-chip" data-linger="20" onClick={() => linger(20)}>
                +20 min
              </button>
              {state.extra ? (
                <button type="button" className="v2-chip" id="resetLinger" onClick={() => plan.applyPlanPatch({ extra: 0 })}>
                  {t('reset')}
                </button>
              ) : null}
            </div>
          </section>

          <details className="details-more">
            <summary>{t('v2MoreAbout')}</summary>
            <div className="details-more-body">
              {conditionCards(plan).map((card) => (
                <div key={card.k} className={`cond-card${card.warn ? ' warn' : ''}`}>
                  <div className="ck">{card.k}</div>
                  <div className="cv">{card.v}</div>
                  <div className="cd">{card.d}</div>
                </div>
              ))}
              <div className="elev-wrap" id="elevWrap">
                <ElevProfile route={route} />
              </div>
              <p className="details-small" id="routeDetailNote">
                {plan.routeDetailNote}
              </p>
              <p className="details-small">
                {fmtDist(state, route.distKm)} · {fmtDur(route.moveMins)} {t('moving')} · {fmtDur(route.stayMins)} {t('atStops')}
                {route.entryCostTotal > 0 ? ` · ${t('entryCosts')} ~${fmtCost(state, route.entryCostTotal)}` : ''}
              </p>
              <p className="details-small">
                <b>Routing:</b>{' '}
                {plan.routingSourceText || `Modelled street-grid path (${MODES[state.mode].label} ${plan.fmtSpeed(MODES[state.mode].speed)})`}
                <br />
                <b>Weather:</b> {plan.weatherSourceText || (weather.source === 'live' ? 'Live, Open-Meteo' : 'Modelled, typical for this area and season')}
                <br />
                <b>Closures:</b> {plan.blockageSourceText || 'Not checked live'}
                <br />
                {CITIES[state.city].name} · {plan.paceLabel(state.pace)}
              </p>
              <button type="button" className="v2-btn v2-sec tl-small" id="copyBtn" onClick={copyItinerary}>
                {t('copy')}
              </button>
            </div>
          </details>
        </div>
        <div className="v2-footer details-footer">
          <a
            className="v2-ib details-maps"
            id="gmapsLink"
            href={mapsUrl(plan)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('gmaps')}
            title={t('gmaps')}
          >
            <MapIcon size={22} />
          </a>
          <button
            type="button"
            className="v2-btn v2-pri details-start"
            id="startRouteBtn"
            disabled={!route.stops.length}
            onClick={() => startLoop(plan)}
          >
            {t('v2StartLoop')}
            <ArrowRightIcon />
          </button>
        </div>
      </section>
    </>
  );
}

function StopFragment({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
