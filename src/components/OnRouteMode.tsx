import { fmtClock, fmtCost, fmtDist, fmtDur, startMinutes } from '../engine/format';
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

export default function OnRouteMode() {
  const plan = usePlan();
  const { state, route, onRoute, t } = plan;
  if (!onRoute.active || !route.stops.length) {
    return <section className={`panel onroute ${styles.modRoot}`} id="onRoutePanel" style={{ display: 'none' }} aria-label="On route" />;
  }
  const idx = Math.min(onRoute.idx, route.stops.length);
  const isFinish = idx >= route.stops.length;
  const backBy = fmtClock(startMinutes(state.startTime) + route.totalMins + state.extra);
  const rem = remainingMins(route, idx);
  const progress = Math.min(100, Math.max(0, Math.round(((route.totalMins - rem) / (route.totalMins || 1)) * 100)));
  const nextStop = isFinish ? null : route.stops[idx]!;
  const leg = isFinish ? route.legs[route.legs.length - 1] : route.legs[idx];

  const behind = () => {
    if (state.extra + 10 >= state.minutes - 20) {
      plan.showToast("That's nearly the whole trip — end the route and pick more time");
      return;
    }
    const before = route.stops.map((stop) => stop.name);
    const undo = { extra: state.extra, banned: { ...state.banned } };
    const next = plan.applyPlanPatch({ extra: state.extra + 10 });
    const dropped = before.filter((name) => !next.stops.some((stop) => stop.name === name));
    const newBackBy = fmtClock(startMinutes(state.startTime) + next.totalMins + state.extra + 10);
    plan.setOnRoute((current) => ({
      ...current,
      undo,
      reason: `Running 10 min over — ${
        dropped.length ? `trimmed ${dropped.join(', ')} so you're still back by ${newBackBy}.` : `absorbed by slack — still back by ${newBackBy}.`
      }`,
    }));
  };

  return (
    <section className={`panel onroute ${styles.modRoot}`} id="onRoutePanel" aria-label="On route">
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
            {fmtDur(rem)}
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
              plan.applyPlanPatch({ extra: onRoute.undo.extra, banned: onRoute.undo.banned });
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
              window.scrollTo({ top: 0, behavior: 'smooth' });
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
          onClick={() => {
            plan.setOnRoute({ active: false, idx: 0, undo: null, reason: null });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          {t('endRoute')}
        </button>
      </div>
      <p className="or-safe">Glance, don't tap, while riding — pull over first.</p>
    </section>
  );
}
