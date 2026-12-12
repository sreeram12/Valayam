import { fmtCost, fmtDur, plainWeatherLabel } from '../../engine/format';
import { formatTemp } from '../../engine/units';
import { fill } from '../../i18n';
import { usePlan } from '../../state/PlanContext';
import ElevProfile from './ElevProfile';
import { HILL_KEY, useClimbView } from './useClimbView';

/**
 * "More about this loop": a few plain facts, one line each, with a note
 * only when something actually changed the loop (bad weather, closed streets).
 */
export default function LoopFacts() {
  const plan = usePlan();
  const { state, route, t } = plan;
  const weather = route.weather;
  const { level, elev, grade, approx, profile } = useClimbView(route);
  const about = approx ? '≈ ' : '';
  const wind = weather.windKmh != null
    ? state.unit === 'mi' ? `${Math.round(weather.windKmh * 0.621371)} mph` : `${Math.round(weather.windKmh)} km/h`
    : '';
  const weatherHit = weather.cond === 'rain' || weather.cond === 'wind' || weather.cond === 'storm';
  const blocked = Object.keys(state.blocked).filter((key) => state.blocked[key]).length;

  return (
    <dl className="loop-facts">
      <div className="fact">
        <dt>{t('v2Hills')}</dt>
        <dd>
          <span className={`hill-tag hill-${level}`}>{t(HILL_KEY[level])}</span>
          {' · '}
          {fill(t('v2Climb'), { elev: `${about}${elev}` })} · {fill(t('v2MaxGrade'), { n: `${about}${grade}` })}
        </dd>
        <div className="elev-wrap" id="elevWrap">
          <ElevProfile route={route} profile={profile} />
        </div>
        {approx ? <p className="fact-note">{t('v2ClimbLoading')}</p> : null}
      </div>
      <div className="fact">
        <dt>{t('v2TimeSplit')}</dt>
        <dd>
          {fill(t('v2Moving'), { t: fmtDur(route.moveMins) })} · {fill(t('v2AtStops'), { t: fmtDur(route.stayMins) })}
          {route.entryCostTotal > 0 ? ` · ${fill(t('v2Entry'), { cost: fmtCost(state, route.entryCostTotal) })}` : ''}
        </dd>
      </div>
      <div className={`fact${weatherHit ? ' warn' : ''}`}>
        <dt>{t('v2Weather')}</dt>
        <dd>
          {plainWeatherLabel(weather.label)}
          {weather.temp != null ? ` · ${formatTemp(weather.temp, state.tempUnit)}` : ''}
          {wind ? ` · ${fill(t('v2Wind'), { w: wind })}` : ''}
        </dd>
        {weatherHit ? <p className="fact-note">{t('v2WeatherApplied')}</p> : null}
      </div>
      {blocked > 0 ? (
        <div className="fact warn">
          <dt>{t('v2ClosedAvoided')}</dt>
          <dd>{fill(t('v2ClosedCount'), { n: blocked })}</dd>
        </div>
      ) : null}
    </dl>
  );
}
