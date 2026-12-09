import { useMemo, useState } from 'react';
import { CITIES } from '../data/cities';
import { fmtDist } from '../engine/format';
import { nearestCityTo } from '../engine/geo';
import { usePlan } from '../state/PlanContext';
import type { CityId } from '../types';
import styles from './CityPicker.module.css';

void styles;

export default function CityPicker() {
  const plan = usePlan();
  const { state, t, selectCity } = plan;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keys = (Object.keys(CITIES) as CityId[]).filter((key) => {
      if (!q) return true;
      const city = CITIES[key];
      return city.name.toLowerCase().includes(q) || (city.country || '').toLowerCase().includes(q);
    });
    const byCountry = new Map<string, CityId[]>();
    keys.forEach((key) => {
      const country = CITIES[key].country || '';
      byCountry.set(country, [...(byCountry.get(country) ?? []), key]);
    });
    return [...byCountry.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([country, groupKeys]) => ({
        country,
        keys: groupKeys.sort((a, b) => (CITIES[a].name < CITIES[b].name ? -1 : CITIES[a].name > CITIES[b].name ? 1 : 0)),
      }));
  }, [query]);
  const hasMatches = groups.some((group) => group.keys.length);
  const nearest = state.customStart ? nearestCityTo(state.customStart.lat, state.customStart.lng) : null;

  return (
    <div className={`group ${styles.modRoot}`}>
      <button
        type="button"
        className={`int-summary${open ? ' open' : ''}`}
        id="citySummary"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="int-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s-6.5-5.3-6.5-10.1A6.5 6.5 0 0 1 12 4.6a6.5 6.5 0 0 1 6.5 6.1C18.5 15.7 12 21 12 21Z" />
            <circle cx="12" cy="10.7" r="2.3" />
          </svg>
        </span>
        <span className="int-summary-text">
          <span className="int-summary-label">{t('city')}</span>
          <span className="int-summary-val" id="citySummaryVal">
            {CITIES[state.city].name}
          </span>
        </span>
        <span className="int-chev" aria-hidden="true">▾</span>
      </button>
      <div className="int-panel" id="cityPanel" hidden={!open}>
        <div className="city-search-wrap">
          <input
            type="search"
            id="citySearch"
            placeholder={t('searchCities')}
            aria-label={t('searchCities')}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div id="cityList">
          {!query.trim() && state.customStart && nearest ? (
            <button
              type="button"
              className="int-row city-row"
              data-city-pick={nearest.key}
              onClick={() => {
                selectCity(nearest.key);
                setOpen(false);
              }}
            >
              <span className="city-row-main">
                <span className="city-row-name">
                  📍 {t('nearestCity')}: {CITIES[nearest.key].name}
                </span>
                <span className="city-row-country">
                  {t('from')} {t('myLocation')} · ~{fmtDist(state, nearest.distKm)}
                </span>
              </span>
              <span className="int-check" aria-hidden="true" />
            </button>
          ) : null}
          {groups.map((group) => (
            <div key={group.country}>
              <div className="city-group-header" role="presentation">
                {group.country}
              </div>
              {group.keys.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="int-row city-row"
                  data-city-pick={key}
                  aria-pressed={state.city === key}
                  onClick={() => {
                    selectCity(key);
                    setOpen(false);
                  }}
                >
                  <span className="city-row-main">
                    <span className="city-row-name">{CITIES[key].name}</span>
                    <span className="city-row-country">{CITIES[key].country}</span>
                  </span>
                  <span className="int-check" aria-hidden="true">
                    {state.city === key ? '✓' : ''}
                  </span>
                </button>
              ))}
            </div>
          ))}
          {!hasMatches ? <div className="city-empty">{t('noCityMatch')}</div> : null}
        </div>
        <button type="button" className="int-done" id="cityDone" onClick={() => setOpen(false)}>
          {t('done')}
        </button>
      </div>
    </div>
  );
}
