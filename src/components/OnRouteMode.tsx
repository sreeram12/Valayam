import { trackUsage } from '../state/usage';
import { useEffect, useState } from 'react';
import { backByMins, fmtClock, fmtDist, fmtDur, minutesUntil } from '../engine/format';
import { trimToFit } from '../engine/planner';
import { fill } from '../i18n';
import { usePlan, type Plan } from '../state/PlanContext';
import { ClockIcon, TurnIcon } from './icons';
import styles from './OnRouteMode.module.css';

/** Minutes the rest of the loop still needs, from stop `fromIdx` on. */
function remainingMins(route: Plan['route'], fromIdx: number): number {
  let total = 0;
  for (let i = fromIdx; i < route.stops.length; i++) {
    total += route.legs[i]!.mins + (route.stops[i]!.effMins || route.stops[i]!.mins);
  }
  if (route.legs.length) total += route.legs[route.legs.length - 1]!.mins;
  return total;
}

/** Re-render every 20 s while on the loop so "time left" follows the real clock. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

const ENDED = { active: false, idx: 0, undo: null, reason: null };

/**
 * On the loop: the next stop at the top, progress and "back by" at the
 * bottom, and the "behind schedule → shorten" re-plan as a banner.
 */
export default function OnRouteMode() {
  const plan = usePlan();
  const { state, route, onRoute, t } = plan;
  const now = useNow();
  const idx = Math.min(onRoute.idx, route.stops.length);
  const isFinish = idx >= route.stops.length;
  const backByClock = backByMins(state, route);
  const rem = remainingMins(route, idx);
  // Real time left on the clock vs. what the rest of the plan needs.
  const clockLeft = minutesUntil(backByClock, now);
  const slack = clockLeft - rem;
  const behindBy = clockLeft < 0 ? rem - clockLeft : -slack;
  const isBehind = clockLeft < 0 || slack < -5;
  const progress = Math.min(100, Math.max(0, Math.round(((route.totalMins - rem) / (route.totalMins || 1)) * 100)));
  const nextStop = isFinish ? null : route.stops[idx]!;
  const leg = isFinish ? route.legs[route.legs.length - 1] : route.legs[idx];
  const startName = route.start.label || t('myLocation');
  // The stop "Shorten" would drop first: the last one still ahead.
  const lastAhead = route.stops.length - 1 > idx ? route.stops[route.stops.length - 1]! : null;

  /** "I'm behind": +10 min, then trim upcoming stops from the end until it fits (keeps the one you're heading to). */
  const shorten = () => {
    if (state.extra + 10 >= state.minutes - 20) {
      plan.showToast(t('v2NearlyAll'));
      return;
    }
    const extra = state.extra + 10;
    const undo = { extra: state.extra, banned: { ...state.banned }, stops: route.stops };
    const kept = trimToFit({ ...state, extra }, route.stops, Math.min(idx + 1, route.stops.length));
    const next = plan.applyPlanPatch({ extra }, { ordered: kept });
    const dropped = route.stops.map((stop) => stop.name).filter((name) => !next.stops.some((stop) => stop.name === name));
    const time = fmtClock(backByMins({ startTime: state.startTime, extra }, next));
    plan.setOnRoute((current) => ({
      ...current,
      undo,
      reason: dropped.length ? fill(t('v2Trimmed'), { names: dropped.join(', '), time }) : fill(t('v2Absorbed'), { time }),
    }));
  };

  const skip = () => {
    if (!nextStop) return;
    plan.applyPlanPatch({ banned: { ...state.banned, [nextStop.name]: true } });
    plan.showToast(fill(t('v2Skipped'), { name: nextStop.name }));
  };

  const advance = () => {
    if (isFinish) {
      trackUsage('finished-loop');
      plan.setOnRoute(ENDED);
      plan.showToast(t('arrived'));
      return;
    }
    plan.setOnRoute((current) => ({ ...current, idx: current.idx + 1 }));
  };

  if (!route.stops.length) {
    return (
      <section className={`v2-sheet onloop-sheet ${styles.modRoot}`} data-map-cover>
        <div className="onloop-body">
          <p className="onloop-next">{t('noStops')}</p>
          <button type="button" className="v2-btn v2-sec" id="orEnd" onClick={() => plan.setOnRoute(ENDED)}>
            {t('v2EndLoop')}
          </button>
        </div>
      </section>
    );
  }

  const legKm = leg ? leg.info.streetKm || leg.dist * 1.35 : 0;

  return (
    <>
      <div className={`onloop-banner ${styles.modRoot}`} id="onRoutePanel" role="region" aria-label={t('onRoute')}>
        <TurnIcon size={32} strokeWidth={2.4} />
        <span className="onloop-banner-text">
          <span className="onloop-dist" id="orMeta">
            {fmtDist(state, legKm)}
          </span>
          <span className="onloop-to" id="orNext">
            {isFinish
              ? fill(t('v2BackToStart'), { dur: fmtDur(leg?.mins ?? 0) })
              : fill(t('v2ToNext'), { dur: fmtDur(leg?.mins ?? 0), name: nextStop!.name })}
          </span>
        </span>
      </div>
      <section className="v2-sheet onloop-sheet" aria-label={t('v2Progress')} data-map-cover>
        <div className="v2-handle" aria-hidden="true">
          <span />
        </div>
        <div className="onloop-body">
          {onRoute.reason ? (
            <div className="onloop-alert soft" id="orReason" role="status">
              <span className="onloop-alert-text" id="orReasonText">
                {onRoute.reason}
              </span>
              <button
                type="button"
                className="onloop-alert-btn"
                id="orUndo"
                onClick={() => {
                  if (!onRoute.undo) return;
                  plan.applyPlanPatch({ extra: onRoute.undo.extra, banned: onRoute.undo.banned }, { ordered: onRoute.undo.stops });
                  plan.setOnRoute((current) => ({ ...current, undo: null, reason: null }));
                }}
              >
                {t('v2Undo')}
              </button>
            </div>
          ) : isBehind ? (
            <div className="onloop-alert" id="orBehindBanner" role="status">
              <ClockIcon />
              <span className="onloop-alert-text">
                {lastAhead
                  ? fill(t('v2BehindSkip'), { n: Math.max(1, Math.round(behindBy)), name: lastAhead.name })
                  : fill(t('v2BehindPlain'), { n: Math.max(1, Math.round(behindBy)) })}
              </span>
              <button type="button" className="onloop-alert-btn" onClick={shorten}>
                {t('v2Shorten')}
              </button>
            </div>
          ) : null}
          <div className="onloop-row">
            <span className="onloop-next">
              {isFinish ? fill(t('v2LastLeg'), { name: startName }) : fill(t('v2NextIs'), { name: nextStop!.name })}
            </span>
            <span className="onloop-back" id="orBackBy">
              {t('backBy')} <strong>{fmtClock(backByClock)}</strong>
            </span>
          </div>
          <div
            className="onloop-prog"
            role="progressbar"
            aria-label={t('v2Progress')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="onloop-prog-fill" id="orProg" style={{ width: `${progress}%` }} />
          </div>
          <p className={`onloop-status${isBehind ? ' late' : ''}`} id="orSchedule" role="status">
            {clockLeft < 0
              ? fill(t('v2PastBackBy'), { dur: fmtDur(-clockLeft) })
              : slack > 10
                ? fill(t('v2Spare'), { dur: fmtDur(slack) })
                : isBehind
                  ? fill(t('v2BehindPlain'), { n: Math.max(1, Math.round(behindBy)) })
                  : t('v2OnSchedule')}
            {' · '}
            {t('timeLeft')} {fmtDur(Math.max(0, clockLeft))}
          </p>
          {!isFinish && nextStop!.ticketUrl ? (
            <a className="onloop-tickets" id="orTickets" href={nextStop!.ticketUrl} target="_blank" rel="noopener noreferrer">
              {t('tickets')} ↗
            </a>
          ) : null}
          <button type="button" className="v2-btn v2-pri" id="orNextBtn" onClick={advance}>
            {isFinish ? t('v2FinishLoop') : t('v2ImHere')}
          </button>
          <div className="onloop-btns">
            <button type="button" className="v2-btn v2-sec" id="orSkip" onClick={skip} disabled={isFinish}>
              {t('v2SkipStop')}
            </button>
            <button type="button" className="v2-btn v2-sec" id="orEnd" onClick={() => plan.setOnRoute(ENDED)}>
              {t('v2EndLoop')}
            </button>
          </div>
          <button type="button" className="onloop-late" id="orBehind" onClick={shorten}>
            {t('v2RunningLate')}
          </button>
          <p className="onloop-safe">{t('v2Safety')}</p>
        </div>
      </section>
    </>
  );
}
