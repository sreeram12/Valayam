import { useMemo, useState } from 'react';
import { CATS, CITIES, MODES } from '../data/cities';
import { catCounts, catFit, fillerCats, FAR_HINTS } from '../engine/categories';
import { fmtClock, fmtCost, fmtDist, fmtDistAlt, fmtDur, fmtTypical, startMinutes } from '../engine/format';
import { formatTemp } from '../engine/units';
import { currentStart } from '../engine/geo';
import { scenicRideAlternate } from '../engine/planner';
import { weatherSpeedFactor } from '../engine/weather';
import { usePlan } from '../state/PlanContext';
import type { PlannedStop } from '../types';
import styles from './Itinerary.module.css';

void styles;

export function routeDisplayName(plan: ReturnType<typeof usePlan>): string {
  const { route } = plan;
  if (!route.stops.length) return '';
  const cn1 = plan.catLabel(route.stops[0]!.cats[0]!);
  const cn2 = route.stops.length > 1 ? plan.catLabel(route.stops[1]!.cats[0]!) : '';
  return `The ${cn1}${cn2 && cn2 !== cn1 ? ` & ${cn2}` : ''} Loop`;
}

export function interestsSummaryText(plan: ReturnType<typeof usePlan>): string {
  const keys = Object.keys(CATS) as (keyof typeof CATS)[];
  const selected = keys.filter((key) => plan.state.interests.includes(key));
  if (!selected.length) return plan.t('intAny');
  if (selected.length === keys.length) return plan.t('intAll');
  const names = selected.map((key) => plan.catLabel(key));
  if (names.length <= 2) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
}

function mapsQ(
  point: { address?: string; lat: number; lng: number },
  name: string | undefined,
  isStart: boolean,
  cityName: string,
): string {
  if (point.address) {
    return name && point.address.toLowerCase().indexOf(name.toLowerCase()) !== 0 ? `${name}, ${point.address}` : point.address;
  }
  if (isStart) return `${point.lat},${point.lng}`;
  if (name) return `${name}, ${cityName}`;
  return `${point.lat},${point.lng}`;
}

export function mapsUrl(plan: ReturnType<typeof usePlan>): string {
  const { state, route } = plan;
  const cityName = CITIES[state.city].name;
  const startQ = mapsQ(route.start, route.start.label, true, cityName);
  const waypoints = route.stops.map((stop) => mapsQ(stop, stop.name, false, cityName)).join('|');
  return (
    `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(startQ)}` +
    `&destination=${encodeURIComponent(startQ)}${waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ''}` +
    `&travelmode=${MODES[state.mode].gmode}`
  );
}

function itineraryText(plan: ReturnType<typeof usePlan>): string {
  const { state, route, t } = plan;
  const mode = MODES[state.mode];
  const t0 = startMinutes(state.startTime);
  let clock = t0 + state.extra;
  const lines: string[] = [];
  lines.push(
    `${fmtDur(state.minutes)} ${mode.label} loop — ${CITIES[state.city].name} from ${route.start.label} · ${plan.paceLabel(state.pace)}`,
  );
  lines.push(
    `Conditions: ${route.weather.label} (${route.weather.source}) · Elevation gain +${route.elevGain} m, max grade ${route.maxGrade.toFixed(1)}% · Blockages: ${
      Object.keys(state.blocked).length
        ? `simulated blockage on ${Object.keys(state.blocked).join(', ')}`
        : 'none verified — no live closure feed in MVP'
    }`,
  );
  lines.push(
    `Distance ${plan.fmtDistDual(route.distKm)} · ${fmtDur(route.moveMins)} moving / ${fmtDur(route.stayMins)} at stops · back by ${fmtClock(t0 + route.totalMins + state.extra)}`,
  );
  lines.push(
    route.entryCostTotal > 0
      ? `Entry costs: ~${fmtCost(state, route.entryCostTotal)} total (approx. adult admission, Dec 2026 — check venue for today)`
      : `Entry costs: ${fmtCost(state, 0)} — all free / pass-by stops`,
  );
  lines.push(`${fmtClock(clock)}  Start: ${route.start.label}`);
  route.stops.forEach((stop, index) => {
    const leg = route.legs[index]!;
    clock += leg.mins;
    const arrive = clock;
    const stay = stop.effMins || stop.mins;
    clock += stay;
    const costTxt =
      stop.stopMode === 'passby'
        ? `pass-by, entry ~${fmtCost(state, stop.entryCost || 0)} if you go in`
        : (stop.entryCostCharged || 0) > 0
          ? `~${fmtCost(state, stop.entryCostCharged)} entry`
          : 'free';
    lines.push(
      `${fmtClock(arrive)}–${fmtClock(clock)}  ${index + 1}. ${stop.name} (${stay} min${state.pace === 'moving' ? ' pause' : ''}, ${costTxt}) · leg ${fmtDist(state, leg.dist * 1.35)}`,
    );
    if (stop.address) lines.push(`     ${stop.address}`);
  });
  if (route.stops.length) {
    clock += route.legs[route.legs.length - 1]!.mins;
    lines.push(`${fmtClock(clock)}  Back at ${route.start.label}`);
  }
  void t;
  return lines.join('\n');
}

export function StartRouteBar() {
  const plan = usePlan();
  const { state, route, t } = plan;
  if (!state.planned || !route.stops.length) return <div className="startbar" id="startBar" />;
  return (
    <div className="startbar" id="startBar">
      <button
        type="button"
        className="start-btn"
        id="startRouteBtn"
        onClick={() => {
          plan.setOnRoute({ active: true, idx: 0, undo: null, reason: null });
          window.setTimeout(() => {
            document.getElementById('onRoutePanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        }}
      >
        <span>{t('startRoute')}</span> →
      </button>
      <span className="start-hint">Back on time, even if you linger.</span>
    </div>
  );
}

export default function Itinerary() {
  const plan = usePlan();
  const { state, route, t, notice } = plan;
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const t0 = startMinutes(state.startTime);
  const backBy = t0 + route.totalMins + state.extra;
  const weather = route.weather;
  const name = routeDisplayName(plan);
  const blockedCount = Object.keys(state.blocked).filter((key) => state.blocked[key]).length;

  const caveat = useMemo(() => {
    if (!state.interests.length || !route.stops.length) return '';
    const city = CITIES[state.city];
    const sentences: string[] = [];
    state.interests.forEach((key) => {
      const fit = catFit(state.city, key);
      if (fit.level === 'plenty') return;
      const label = plan.catLabel(key);
      const included = route.stops.filter((stop) => (stop.cats || []).includes(key));
      const fillers = fillerCats(route, key).map((category) => plan.catLabel(category).toLowerCase());
      const fillerTxt = fillers.join(' and ');
      if (fit.level === 'none') {
        const hint = (FAR_HINTS[state.city] || {})[key];
        sentences.push(
          `There's no ${label.toLowerCase()} stop in ${city.name} within loop range${hint ? ` (${hint})` : ''}${
            fillerTxt ? `, so this loop leans on ${fillerTxt} instead.` : ", so this loop keeps to what's nearby instead."
          }`,
        );
      } else if (included.length) {
        const names = included.map((stop) => stop.name);
        const nameTxt = names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
        sentences.push(
          `${label} is limited in ${city.name} — included ${nameTxt}${fillerTxt ? ` and filled the rest with ${fillerTxt}.` : '.'}`,
        );
      } else {
        const genuine = city.pois.filter((stop) => (stop.cats || []).includes(key)).map((stop) => stop.name);
        sentences.push(
          `${label} is limited in ${city.name} — ${genuine.join(' and ')} ${genuine.length > 1 ? 'are' : 'is'} here, but didn't fit this loop's time${
            fillerTxt ? `, so it leans on ${fillerTxt} instead.` : '.'
          }`,
        );
      }
    });
    return sentences.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, state.city, state.interests]);

  const headsUp = useMemo(() => {
    if (!state.interests.length || !route.stops.length || notice || caveat) return '';
    const matchStops = route.stops.filter((stop) => stop.cats.some((category) => state.interests.includes(category))).length;
    if (matchStops >= 2) return '';
    return `Only ${matchStops} stop${matchStops === 1 ? '' : 's'} in this loop really matches ${state.interests
      .map((category) => plan.catLabel(category))
      .join(' + ')} — the rest keep the loop honest inside your ${fmtDur(state.minutes)} rather than padding the theme.`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, state.interests, state.minutes, notice, caveat]);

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
  const alternate = activeRide ? null : scenicRideAlternate(state);

  // Ride swap-in / back-to-original regenerates the loop, so refresh the
  // toast from the NEW route exactly like the generate button in App.tsx —
  // otherwise the previous loop's "Loop generated" toast lingers, stale.
  const regenerateWithRide = (rideName: string | null) => {
    const generated = plan.applyPlanPatch({ rideName });
    plan.showToast(
      `Loop generated — ${generated.stops.length} stops, back by ${fmtClock(startMinutes(state.startTime) + generated.totalMins + state.extra)}`,
    );
  };

  const weatherWarn = weather.cond === 'rain' || weather.cond === 'wind' || weather.cond === 'storm';
  const condCards = [
    {
      k: `Weather · ${weather.source}`,
      v: `${weather.label}${weather.temp != null ? ` · ${formatTemp(weather.temp, state.tempUnit)} · wind ${state.unit === 'mi' ? `${Math.round((weather.windKmh ?? 0) * 0.621371)} mph` : `${Math.round(weather.windKmh ?? 0)} km/h`}` : ''}`,
      d: weatherWarn
        ? `Rain/wind applied: exposed viewpoint & waterfront stops penalised, sheltered stops favoured, travel slowed (${Math.round(weatherSpeedFactor(state, state.mode) * 100)}% speed).`
        : 'No weather penalty applied to this loop.',
      warn: weatherWarn,
    },
    {
      k: 'Topography · Modelled elevations',
      v: `+${route.elevGain} m gain · max grade ${route.maxGrade.toFixed(1)}%`,
      d: `${state.topo === 'flat' ? 'Prefer flat: steep legs heavily penalised.' : state.topo === 'hills' ? 'Hills fine: steep penalty reduced.' : 'Balanced hill penalty.'} Uphill costs most on bike/scooter/walk, least on e-bike (${MODES[state.mode].label}). SF hills are the big factor here.`,
      warn: route.maxGrade >= 7,
    },
    {
      k: 'Blockages · Not verified / Simulated',
      v: blockedCount ? `${blockedCount} simulated blockage(s) active` : 'No blockage verified on this loop',
      d: blockedCount
        ? 'Simulated blockages add a detour (+42% on that leg + 4 min) or drop the stop if it no longer fits. Clear them in Setup.'
        : 'No live Google/Apple incident feed (needs API key/token). Legs below say Not verified — simulate one to test re-routing. OSM/Overpass check runs in background where mapped.',
      warn: blockedCount > 0,
    },
  ];

  return (
    <div className={`results ${styles.modRoot}`} id="results">
      <div className="stops-bar" id="stopsBar">
        <button
          type="button"
          className="stops-back"
          id="stopsBackBtn"
          onClick={() => {
            plan.setSheetState('peek');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            window.setTimeout(() => {
              const sheet = document.getElementById('planSheet');
              if (sheet) sheet.scrollTop = 0;
            }, 60);
          }}
        >
          ‹ Plan
        </button>
        <span className="stops-title">Stops</span>
        <button
          type="button"
          className="stops-min"
          id="stopsMinBtn"
          aria-label="Back to the map"
          onClick={() => {
            plan.setSheetState('minimized');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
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
          <ElevProfile />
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

      <section className="panel" aria-label="Itinerary">
        <div className="timeline" id="timeline">
          <StartFinishRow
            kind="start"
            num="S"
            name={`${route.start.label || t('myLocation')} — start`}
            clock={fmtClock(t0 + state.extra)}
            onFocus={() => plan.focusOnStop(route.start.lat, route.start.lng, -1, route.start.label)}
          />
          {route.stops.map((stop, index) => (
            <StopRow key={`${stop.name}-${index}`} stop={stop} index={index} expanded={expanded} setExpanded={setExpanded} />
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
          <b>Blockages:</b> <span>{plan.blockageSourceText || 'Not verified — use Simulate a closure on any leg (Details) to test a detour'}</span>
          <br />
          <b>Elevation:</b> Modelled — from place elevations in the dataset (DEM-grade data planned)
          <br />
          <b>Places & times:</b> Curated typical visit durations — not live opening hours
        </div>
      </details>
    </div>
  );

  function ElevProfile() {
    if (!route.stops.length) return null;
    const points = [route.start, ...route.stops, route.start];
    let cum = 0;
    const prof = points.map((point, index) => {
      if (index > 0) cum += route.legs[index - 1] ? route.legs[index - 1]!.dist * 1.35 : 0;
      return { x: cum, y: point.elev || 0 };
    });
    const maxY = Math.max(...prof.map((q) => q.y), 10);
    const minY = Math.min(...prof.map((q) => q.y));
    const W = 640;
    const H = 110;
    const maxX = Math.max(1, cum);
    const coords = prof.map((q) => ({
      x: 20 + (q.x / maxX) * (W - 40),
      y: 10 + ((maxY - q.y) / (maxY - minY || 1)) * (H - 36),
      elev: q.y,
    }));
    return (
      <>
        <h4>
          +{route.elevGain} m · {route.maxGrade.toFixed(1)}% max
        </h4>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Elevation profile">
          <polyline
            points={coords.map((coord) => `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`).join(' ')}
            fill="none"
            stroke="#0e7c66"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {coords.map((coord, index) => (
            <g key={index}>
              <circle cx={coord.x} cy={coord.y} r="4" fill="#0e7c66" />
              <text x={coord.x} y={H - 4} fontSize="9" textAnchor="middle" fill="currentColor">
                {coord.elev}m
              </text>
            </g>
          ))}
        </svg>
      </>
    );
  }

  function StopRow({
    stop,
    index,
    expanded: expandedSet,
    setExpanded: setExpandedSet,
  }: {
    stop: PlannedStop;
    index: number;
    expanded: Set<number>;
    setExpanded: React.Dispatch<React.SetStateAction<Set<number>>>;
  }) {
    const leg = route.legs[index]!;
    const info = leg.info;
    const stay = stop.effMins || stop.mins;
    let clock = t0 + state.extra;
    for (let i = 0; i < index; i++) clock += route.legs[i]!.mins + (route.stops[i]!.effMins || route.stops[i]!.mins);
    clock += leg.mins;
    const arrive = clock;
    const depart = clock + stay;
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
    }${info.blocked ? ` · ⚠ SIMULATED BLOCKAGE — detour +${fmtDist(state, info.detourKm || 0)}, +${fmtDur(info.detourMins || 0)}` : ' · Blockage: Not verified (no live feed)'}`;
    if (state.pace === 'moving' && leg.mins >= 8) legLabel += ' — scenic stretch, this leg is part of the experience';
    if (state.pace === 'moving' && index === 0) legLabel += ' · head out and settle into the rhythm first';
    const isExpanded = expandedSet.has(index);
    const stayLabel = `${stay} ${state.pace === 'moving' ? t('pause') : state.pace === 'stops' ? t('explore') : t('stopWord')}`;
    return (
      <article
        className={`tl-item${isExpanded ? ' expanded' : ''}`}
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
            onClick={() => {
              setExpandedSet((current) => {
                const next = new Set(current);
                if (next.has(index)) next.delete(index);
                else next.add(index);
                return next;
              });
            }}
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
                  plan.showToast(wasBlocked ? 'Blockage cleared' : 'Blockage simulated — loop re-routed & re-timed');
                }}
              >
                {info.blocked ? 'Clear simulated blockage' : 'Simulate blockage on this leg'}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat">
      <div className="sv">{value}</div>
      <div className="sl">{label}</div>
    </div>
  );
}

function StartFinishRow({
  kind,
  num,
  name,
  clock,
  blurb,
  onFocus,
}: {
  kind: 'start' | 'finish';
  num: string;
  name: string;
  clock: string;
  blurb?: string;
  onFocus: () => void;
}) {
  return (
    <article
      className={`tl-item ${kind}`}
      data-start="1"
      data-map-item-index={-1}
      onClick={(event) => {
        if ((event.target as Element).closest('button,a')) return;
        onFocus();
      }}
    >
      <div className="tl-num">{num}</div>
      <div className="tl-body">
        <div className="tl-top">
          <span className="tl-name">{name}</span>
          <span className="tl-clock">{clock}</span>
        </div>
        {blurb ? <p className="tl-blurb">{blurb}</p> : null}
      </div>
    </article>
  );
}

export { catCounts };
