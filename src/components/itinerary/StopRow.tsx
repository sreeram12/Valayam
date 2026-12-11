import { useEffect, useRef } from 'react';
import { CATS } from '../../data/cities';
import { fmtClock, fmtCost, fmtDist, fmtDur, fmtTypical } from '../../engine/format';
import { hoursWarning } from '../../engine/hours';
import type { Plan } from '../../state/PlanContext';
import type { PlannedStop } from '../../types';

/** One stop in the timeline: times, why it was picked, cost, and the leg that leads to it. */
export default function StopRow({
  plan,
  stop,
  index,
  arrive,
  depart,
  isExpanded,
  isSelected,
  onToggle,
}: {
  plan: Plan;
  stop: PlannedStop;
  index: number;
  arrive: number;
  depart: number;
  isExpanded: boolean;
  /** Highlighted from the map; scrolled into view when it becomes selected. */
  isSelected: boolean;
  onToggle: () => void;
}) {
  const rowRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [isSelected]);
  const { state, route, t } = plan;
  const leg = route.legs[index]!;
  const info = leg.info;
  const stay = stop.effMins || stop.mins;
  const hoursNote = hoursWarning(stop.visitKind, arrive, depart);
  const streetKm = info.streetKm || leg.dist * 1.35;
  const matchCat = stop.cats.filter((category) => state.interests.includes(category))[0] || stop.cats[0]!;
  let whyLine = `${t('why')}: ${plan.catLabel(matchCat)} · ${fmtDist(state, streetKm)} · ${stay} ${state.pace === 'moving' ? t('pause') : t('stopWord')}`;
  let costLine: React.ReactNode;
  if (stop.stopMode === 'passby') {
    costLine = `${stay} min · ${t('passBy')} · ${t('entryCosts').toLowerCase()} ~${fmtCost(state, stop.entryCost || 0)} ${t('entryIfGoIn')}`;
    const reasonTxt = stop.downgradeReason === 'free' ? t('becauseFree') : stop.downgradeReason === 'pace' ? t('becauseMoving') : t('becauseTime');
    whyLine = `Pass-by — ${t('typicalNeeds')} ${fmtTypical(stop)} (${reasonTxt})`;
  } else if (stop.visitKind === 'scenic-ride') {
    costLine = (
      <>
        {`${stay} min · ${t('scenicRide')} · ${(stop.entryCost || 0) > 0 ? `~${fmtCost(state, stop.entryCost || 0)}` : t('freeWord')}`}
        {stop.costNote ? <span className="cost-note">{` · ${stop.costNote}`}</span> : null}
      </>
    );
  } else if (stop.visitKind === 'ticketed-indoor') {
    const label = stop.visitLabel === 'typical visit' ? t('typicalVisit') : t('highlightsVisit');
    costLine = (
      <>
        {`${stay} min · ${label} · ~${fmtCost(state, stop.entryCost || 0)} entry`}
        {stay < (stop.visitTypicalMin || 0) ? <span className="cost-note">{` · typical visit ${fmtTypical(stop)}`}</span> : null}
        {stop.costNote ? <span className="cost-note">{` · ${stop.costNote}`}</span> : null}
      </>
    );
  } else if (stop.visitKind === 'food') {
    costLine = `${stay} min · ${t('payAsYouEat')}`;
  } else {
    costLine = (
      <>
        {`${stay} min · ${t('freeWord')}`}
        {stop.visitKind === 'free-indoor' && stay < (stop.visitTypicalMin || 0) ? (
          <span className="cost-note">{` · typical visit ${fmtTypical(stop)}`}</span>
        ) : null}
        {stop.costNote ? <span className="cost-note">{` · ${stop.costNote}`}</span> : null}
      </>
    );
  }
  if (stop.ticketUrl) {
    costLine = (
      <>
        {costLine} ·{' '}
        <a className="ticket-link" href={stop.ticketUrl} target="_blank" rel="noopener noreferrer">
          {t('tickets')} ↗
        </a>
      </>
    );
  }
  let legLabel = `${fmtDist(state, streetKm)} street distance · ${fmtDur(leg.mins)} · ${plan.modeLabel(state.mode)} · ${
    info.elevDiff >= 0 ? '+' : ''
  }${Math.round(info.elevDiff)} m · ${info.grade ? info.grade.toFixed(1) : '0'}% grade (${info.steepLabel || 'Flat'})${
    info.hillMins >= 2 ? ` · +${fmtDur(info.hillMins)} for the climb` : ''
  }${info.blocked ? ` · ⚠ Marked closed — detour +${fmtDist(state, info.detourKm || 0)}, +${fmtDur(info.detourMins || 0)}` : ' · Closures: not checked live'}`;
  if (state.pace === 'moving' && leg.mins >= 8) legLabel += ' — scenic stretch, this leg is part of the experience';
  if (state.pace === 'moving' && index === 0) legLabel += ' · head out and settle into the rhythm first';
  const stayLabel = `${stay} ${state.pace === 'moving' ? t('pause') : state.pace === 'stops' ? t('explore') : t('stopWord')}`;
  return (
    <article
      ref={rowRef}
      className={`tl-item${isExpanded ? ' expanded' : ''}${isSelected ? ' map-selected' : ''}`}
      data-stop={index}
      data-map-item-index={index}
      data-name={stop.name}
      data-lat={stop.lat}
      data-lng={stop.lng}
      onClick={(event) => {
        if ((event.target as Element).closest('button,a')) return;
        plan.focusOnStop(stop.lat, stop.lng, index, stop.name);
      }}
    >
      <div className="tl-num">{index + 1}</div>
      <div className="tl-body">
        <div className="tl-top">
          <span className="tl-name">{stop.name}</span>
          <span className="tl-clock">
            {fmtClock(arrive)} – {fmtClock(depart)}
          </span>
          <button
            type="button"
            className="tl-remove"
            aria-label={`Remove ${stop.name}`}
            onClick={() => {
              plan.applyPlanPatch({ banned: { ...state.banned, [stop.name]: true } });
              plan.showToast('Removed — route re-planned');
            }}
          >
            {t('remove')} ✕
          </button>
        </div>
        <div className="tl-meta">
          {stop.cats.map((category) => (
            <span key={category} className="tag" style={{ background: CATS[category].color }}>
              {plan.catLabel(category)}
            </span>
          ))}
          <span className="tag stay">{stayLabel}</span>
        </div>
        <p className="tl-why">{whyLine}</p>
        {hoursNote ? <p className="tl-hours">🕘 {hoursNote}</p> : null}
        <p className="tl-cost">{costLine}</p>
        {stop.address ? (
          <p className="tl-addr-inline" title={stop.address}>
            {stop.address}
          </p>
        ) : null}
        <p className="tl-blurb">{stop.blurb}</p>
        <button
          type="button"
          className="tl-expand"
          aria-expanded={isExpanded}
          onClick={onToggle}
        >
          {isExpanded ? `${t('less')} ▴` : `${t('details')} ▾`}
        </button>
        <div className="tl-more">
          {stop.address ? <div className="tl-addr">{stop.address}</div> : null}
          <div className="tl-leg">↑ {legLabel}</div>
          <div>
            <button
              type="button"
              className={`block-btn${info.blocked ? ' is-blocked' : ''}`}
              onClick={() => {
                const wasBlocked = !!state.blocked[stop.name];
                const blocked = { ...state.blocked };
                if (wasBlocked) delete blocked[stop.name];
                else blocked[stop.name] = true;
                plan.applyPlanPatch({ blocked });
                plan.showToast(wasBlocked ? 'Closure cleared — loop re-planned' : 'Marked as closed — loop re-routed & re-timed');
              }}
            >
              {info.blocked ? 'Street open again' : 'Road closed? Re-route this leg'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
