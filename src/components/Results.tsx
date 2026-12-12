import { trackUsage } from '../state/usage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtClock, fmtDur, startMinutes } from '../engine/format';
import { fill } from '../i18n';
import { isDesktopLayout } from '../layout';
import { loopOptions, nextBase, stopsKey, type LoopOption } from '../state/alternatives';
import { usePlan } from '../state/PlanContext';
import type { PlanState } from '../types';
import { ChevronLeftIcon, ClockIcon, FiltersIcon, ShuffleIcon } from './icons';
import { routeDisplayName, stopsCountText } from './itinerary/summaries';
import { startLoop } from './loopActions';
import RoutePill from './RoutePill';
import { LoadingCard, StateCard } from './StateCard';
import { SpotNothingFits } from './brand';
import { TIMES } from './TimeChips';
import { latestElevSeq } from '../engine/realElevation';
import ClimbLine from './itinerary/ClimbLine';
import styles from './Results.module.css';

/** The skeleton shows at least this long, so "Finding loops" reads as a step rather than a flash. */
export const FIND_DELAY_MS = 350;

/** The plan inputs that change which loops are on offer (not the seed or the fetched geometry). */
function optionsKey(state: PlanState): string {
  return JSON.stringify([
    state.city,
    state.startIdx,
    state.customStart,
    state.mode,
    state.minutes,
    state.pace,
    state.interests,
    state.paidPref,
    state.topo,
    state.blocked,
    state.weatherMode,
    state.liveWeather?.cond ?? null,
    state.elevSeq ?? 0,
    state.startTime,
    state.rideName,
    state.extra,
  ]);
}

/**
 * Results: loop cards over the map, as a swipeable carousel on phone and a
 * list on desktop. The selected card is the plan's current route (solid on
 * the map); the other options are drawn faint.
 */
export default function Results() {
  const plan = usePlan();
  const { state, route, t } = plan;
  // Seeds and the user's own exclusions this batch starts from.
  const [base, setBase] = useState(state.shuffle);
  const [batchBanned, setBatchBanned] = useState(state.banned);
  const [ready, setReady] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setReady(true), FIND_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  const key = optionsKey(state);
  const options = useMemo<LoopOption[]>(
    () => (ready ? loopOptions({ ...state, banned: batchBanned }, base) : []),
    // Recompute only when the inputs that shape the options change, not when
    // selecting an option commits its seed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, key, base, batchBanned],
  );
  const currentKey = stopsKey(route);
  const selected = options.findIndex((option) => option.key === currentKey);

  // Keep the plan on one of the offered loops (after a filter change or a new batch).
  const { applyPlanPatch, setAltRoutes } = plan;
  useEffect(() => {
    if (options.length && selected === -1) applyPlanPatch(options[0]!.patch);
  }, [options, selected, applyPlanPatch]);

  useEffect(() => {
    setAltRoutes(options.filter((_, index) => index !== selected).map((option) => option.route));
  }, [options, selected, setAltRoutes]);
  useEffect(() => () => setAltRoutes([]), [setAltRoutes]);

  const select = (index: number, scroll = true) => {
    const option = options[index];
    if (!option || index === selected) return;
    applyPlanPatch(option.patch);
    if (scroll && !isDesktopLayout()) {
      const card = carouselRef.current?.children[index] as HTMLElement | undefined;
      card?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'start' });
    }
  };

  // Swiping: when the carousel settles, select the card that's in front.
  const settleTimer = useRef<number | null>(null);
  const onScroll = () => {
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const strip = carouselRef.current;
      const first = strip?.children[0] as HTMLElement | undefined;
      if (!strip || !first) return;
      const step = first.offsetWidth + 12;
      select(Math.round(strip.scrollLeft / step), false);
    }, 120);
  };
  useEffect(() => () => {
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
  }, []);

  // New ideas: steer away from this batch (its opening and main stops) with
  // fresh seeds; if that leaves nothing that fits, just re-seed.
  const newIdeas = () => {
    trackUsage('new-ideas');
    // Plan the new batch with every real height known so far.
    const elevSeq = latestElevSeq();
    if (elevSeq !== (state.elevSeq ?? 0)) applyPlanPatch({ elevSeq });
    const next = nextBase(options, base);
    const steered = { ...batchBanned };
    for (const option of options) {
      const stops = option.route.stops;
      if (stops[0]) steered[stops[0].name] = true;
      const longest = [...stops].sort((a, b) => (b.effMins || b.mins) - (a.effMins || a.mins))[0];
      if (longest) steered[longest.name] = true;
    }
    const probe = loopOptions({ ...state, elevSeq, banned: steered }, next);
    setBatchBanned(probe[0]?.route.stops.length ? steered : batchBanned);
    setBase(next);
    setReady(false);
    carouselRef.current?.scrollTo?.({ left: 0 });
  };

  const nothingFits = ready && options.length > 0 && !options[0]!.route.stops.length;
  const moreTime = TIMES.find((minutes) => minutes > state.minutes);
  const t0 = startMinutes(state.startTime);
  const count = options.length;

  return (
    <>
      <div className="v2-topbar">
        <button type="button" className="v2-ib" aria-label={t('v2ChangePlan')} onClick={() => plan.showPlanView()}>
          <ChevronLeftIcon size={22} />
        </button>
        <RoutePill />
        <button
          type="button"
          className="v2-ib"
          id="filtersBtn"
          aria-label={t('v2Filters')}
          aria-haspopup="dialog"
          onClick={() => plan.setFiltersOpen(true)}
        >
          <FiltersIcon />
        </button>
      </div>
      <section className={`results-bottom ${styles.modRoot}`} id="results" aria-label={t('v2Suggestions')} data-map-cover>
        {!ready ? (
          <div className="results-pad">
            <LoadingCard
              id="findingCard"
              text={fill(t('v2FindingNear'), { place: route.start.label || t('myLocation') })}
            />
          </div>
        ) : nothingFits ? (
          <div className="results-pad">
            <StateCard
              id="nothingFits"
              icon={<SpotNothingFits />}
              title={fill(t('v2NothingTitle'), { dur: fmtDur(state.minutes) })}
              body={t('v2NothingBody')}
            >
              {moreTime ? (
                <button type="button" className="v2-btn v2-pri state-btn" onClick={() => plan.applyPlanPatch({ minutes: moreTime })}>
                  {fill(t('v2TryInstead'), { dur: fmtDur(moreTime) })}
                </button>
              ) : null}
              <button type="button" className="v2-btn v2-sec state-btn" onClick={() => plan.showPlanView()}>
                {t('v2ChangePlan')}
              </button>
            </StateCard>
          </div>
        ) : (
          <>
            <div className="results-head">
              <span className="results-count" aria-live="polite" id="resultsCount">
                {fill(t('v2LoopCount'), { n: Math.max(1, selected + 1), total: count })}
              </span>
              <button type="button" className="v2-chip results-new" id="newIdeas" onClick={newIdeas}>
                <ShuffleIcon size={16} />
                {t('v2NewIdeas')}
              </button>
            </div>
            {count === 1 ? (
              <p className="results-only" id="onlyOne">
                {t('v2OnlyOne')}{' '}
                {moreTime ? (
                  <button type="button" className="results-more" onClick={() => plan.applyPlanPatch({ minutes: moreTime })}>
                    {fill(t('v2TryInstead'), { dur: fmtDur(moreTime) })}
                  </button>
                ) : null}
              </p>
            ) : null}
            <div
              className="results-carousel"
              ref={carouselRef}
              onScroll={onScroll}
              role="region"
              aria-roledescription="carousel"
              aria-label={t('v2Suggestions')}
            >
              {options.map((option, index) => {
                const isOn = index === selected;
                const optionRoute = option.route;
                const backBy = fmtClock(t0 + optionRoute.totalMins + state.extra);
                return (
                  <article
                    key={option.key}
                    className={`loop-card${isOn ? ' on' : ''}`}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={fill(t('v2LoopCount'), { n: index + 1, total: count })}
                    aria-current={isOn ? 'true' : undefined}
                    data-option={index}
                    onClick={(event) => {
                      if ((event.target as Element).closest('button,a')) return;
                      select(index);
                    }}
                    onFocus={() => select(index, false)}
                  >
                    <h2 className="loop-name">{routeDisplayName(plan, optionRoute)}</h2>
                    <div className="loop-meta">
                      {plan.modeLabel(state.mode)} · {fmtDur(optionRoute.totalMins)} · {stopsCountText(plan, optionRoute.stops.length)}
                    </div>
                    <div className="loop-back">
                      <ClockIcon size={16} />
                      <span>
                        {t('backBy')} <strong>{backBy}</strong>
                      </span>
                    </div>
                    <ClimbLine route={optionRoute} />
                    <div className="loop-stops">{optionRoute.stops.map((stop) => stop.name).join(' → ')}</div>
                    <div className="loop-actions">
                      <button
                        type="button"
                        className="v2-btn v2-sec loop-details"
                        onClick={() => {
                          select(index, false);
                          trackUsage('open-details');
                          plan.showDetails();
                        }}
                      >
                        {t('v2Details')}
                      </button>
                      <button
                        type="button"
                        className="v2-btn v2-pri loop-start"
                        onClick={() => {
                          const chosen = index !== selected ? applyPlanPatch(option.patch) : route;
                          startLoop(plan, chosen);
                        }}
                      >
                        {t('v2Start')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </>
  );
}
