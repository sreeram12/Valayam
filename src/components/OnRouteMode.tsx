import { useEffect, useRef, useState } from 'react';
import { backByMins, fmtClock, fmtCost, fmtDist, fmtDur, minutesUntil } from '../engine/format';
import { trimToFit } from '../engine/planner';
import { usePlan } from '../state/PlanContext';
import styles from './OnRouteMode.module.css';

void styles;

function remainingMins(route: ReturnType<typeof usePlan>['route'], fromIdx: number): number {
  let total = 0;
  for (let i = fromIdx; i < route.stops.length; i++) {
    total += route.legs[i]!.mins + (route.stops[i]!.effMins || route.stops[i]!.mins);
  }
  if (route.legs.length) total += route.legs[route.legs.length - 1]!.mins;
  return total;
}

/** Re-render every 20 s while on route so "time left" follows the real clock. */
function useNow(active: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 20000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

export default function OnRouteMode() {
  const plan = usePlan();
  const { state, route, onRoute, t } = plan;
  const now = useNow(onRoute.active);
  const panelRef = useRef<HTMLElement | null>(null);
  // Bring the panel into view when the route starts; when it ends, return
  // the surrounding scroll area to the top of the itinerary.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (onRoute.active) panel.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    else panel.closest('.below, .desk-scroll')?.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, [onRoute.active]);
  if (!onRoute.active || !route.stops.length) {
    return (
      <section ref={panelRef} className={`panel onroute ${styles.modRoot}`} id="onRoutePanel" style={{ display: 'none' }} aria-label="On route" />
    );
  }
  const idx = Math.min(onRoute.idx, route.stops.length);
  const isFinish = idx >= route.stops.length;
  const backByClock = backByMins(state, route);
  const backBy = fmtClock(backByClock);
  const rem = remainingMins(route, idx);
  // Real time left on the clock vs. what the rest of the plan needs.
  const clockLeft = minutesUntil(backByClock, now);
  const slack = clockLeft - rem;
  const schedule =
    clockLeft < 0
      ? `${fmtDur(-clockLeft)} past your back-by time`
      : slack < -5
        ? `About ${fmtDur(-slack)} behind the plan — tap "${t('imBehind')}" to trim the loop`
        : slack > 10
          ? `About ${fmtDur(slack)} to spare`
          : 'On schedule';
  const progress = Math.min(100, Math.max(0, Math.round(((route.totalMins - rem) / (route.totalMins || 1)) * 100)));
  const nextStop = isFinish ? null : route.stops[idx]!;
  const leg = isFinish ? route.legs[route.legs.length - 1] : route.legs[idx];

  const behind = () => {
    if (state.extra + 10 >= state.minutes - 20) {
      plan.showToast("That's nearly the whole trip — end the route and pick more time");
      return;
    }
    const extra = state.extra + 10;
    const undo = { extra: state.extra, banned: { ...state.banned }, stops: route.stops };
    // Keep the loop in order and drop upcoming stops from the end until it
    // fits; the stop you're heading to is kept whenever possible.
    const kept = trimToFit({ ...state, extra }, route.stops, Math.min(idx + 1, route.stops.length));
    const next = plan.applyPlanPatch({ extra }, { ordered: kept });
    const dropped = route.stops.map((stop) => stop.name).filter((name) => !next.stops.some((stop) => stop.name === name));
    const newBackBy = fmtClock(backByMins({ startTime: state.startTime, extra }, next));
    plan.setOnRoute((current) => ({
      ...current,
      undo,
      reason: `Running 10 min over — ${
        dropped.length ? `trimmed ${dropped.join(', ')} so you're still back by ${newBackBy}.` : `absorbed by slack — still back by ${newBackBy}.`
      }`,
    }));
  };

  return (
    <section ref={panelRef} className={`panel onroute ${styles.modRoot}`} id="onRoutePanel" aria-label="On route">
      <div className="or-head">
        <span className="or-kicker">{t('onRoute')}</span>
        <span className="or-promise">Back on time, even if you linger.</span>
      </div>
      <div className="or-nextlabel">{t('nextStop')}</div>
      <div className="or-next" id="orNext">
        {isFinish ? `${t('backAt')} ${route.start.label || t('myLocation')}` : `${idx + 1}. ${nextStop!.name}`}
      </div>
      <div className="or-meta" id="orMeta">
        {isFinish
          ? leg
            ? `${fmtDist(state, leg.dist * 1.35)} · ${fmtDur(leg.mins)}`
            : ''
          : `${fmtDist(state, leg?.info.streetKm || (leg ? leg.dist * 1.35 : 0))} · ${fmtDur(leg?.mins ?? 0)} · ${nextStop!.effMins || nextStop!.mins} ${
              nextStop!.stopMode === 'passby' ? t('passBy') : t('stopWord')
            }${(nextStop!.entryCostCharged || 0) > 0 ? ` · ~${fmtCost(state, nextStop!.entryCostCharged)} entry` : ''}`}
      </div>
      {!isFinish && nextStop!.ticketUrl ? (
        <a className="or-tickets" id="orTickets" href={nextStop!.ticketUrl} target="_blank" rel="noopener noreferrer">
          {t('tickets')} ↗
        </a>
      ) : null}
      <div className="or-stats">
        <div>
          <div className="or-sv" id="orLeft">
            {fmtDur(Math.max(0, clockLeft))}
          </div>
          <div className="or-sl">{t('timeLeft')}</div>
        </div>
        <div>
          <div className="or-sv" id="orBackBy">
            {backBy}
          </div>
          <div className="or-sl">{t('backBy')}</div>
        </div>
      </div>
      <p className={`or-schedule${slack < -5 || clockLeft < 0 ? ' late' : ''}`} id="orSchedule" role="status">
        {schedule}
      </p>
      <div className="or-progwrap">
        <div className="or-prog" id="orProg" style={{ width: `${progress}%` }} />
      </div>
      {onRoute.reason ? (
        <div className="or-reason" id="orReason" style={{ display: 'flex' }}>
          <span id="orReasonText">{onRoute.reason}</span>
          <button
            type="button"
            className="rbtn"
            id="orUndo"
            onClick={() => {
              if (!onRoute.undo) return;
              plan.applyPlanPatch(
                { extra: onRoute.undo.extra, banned: onRoute.undo.banned },
                { ordered: onRoute.undo.stops },
              );
              plan.setOnRoute((current) => ({ ...current, undo: null, reason: null }));
            }}
          >
            Undo
          </button>
        </div>
      ) : null}
      <div className="or-btns">
        <button
          type="button"
          className="or-btn primary"
          id="orNextBtn"
          onClick={() => {
            if (idx >= route.stops.length) {
              plan.setOnRoute({ active: false, idx: 0, undo: null, reason: null });
              plan.showToast(t('arrived'));
              return;
            }
            plan.setOnRoute((current) => ({ ...current, idx: current.idx + 1 }));
          }}
        >
          {isFinish ? 'Finish ✓' : `${t('nextStop')} →`}
        </button>
        <button type="button" className="or-btn" id="orBehind" onClick={behind}>
          <span>{t('imBehind')}</span> +10
        </button>
        <button
          type="button"
          className="or-btn ghost"
          id="orEnd"
          onClick={() => plan.setOnRoute({ active: false, idx: 0, undo: null, reason: null })}
        >
          {t('endRoute')}
        </button>
      </div>
      <p className="or-safe">Glance, don't tap, while riding — pull over first.</p>
    </section>
  );
}
