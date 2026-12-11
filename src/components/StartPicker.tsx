import { useMemo, useState } from 'react';
import { CITIES } from '../data/cities';
import { fill } from '../i18n';
import { usePlan } from '../state/PlanContext';
import type { CityId } from '../types';
import Dialog from './Dialog';
import { CheckIcon, LocateIcon } from './icons';
import styles from './StartPicker.module.css';

/** Cities grouped by country, both sorted, filtered by a search string. */
function cityGroups(query: string): { country: string; keys: CityId[] }[] {
  const q = query.trim().toLowerCase();
  const byCountry = new Map<string, CityId[]>();
  (Object.keys(CITIES) as CityId[])
    .filter((key) => !q || CITIES[key].name.toLowerCase().includes(q) || (CITIES[key].country || '').toLowerCase().includes(q))
    .forEach((key) => {
      const country = CITIES[key].country || '';
      byCountry.set(country, [...(byCountry.get(country) ?? []), key]);
    });
  return [...byCountry.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([country, keys]) => ({ country, keys: keys.sort((a, b) => CITIES[a].name.localeCompare(CITIES[b].name)) }));
}

/**
 * The start pill's dialog: use my location, the city's start points, my
 * saved starts, add my own, and the city list.
 */
export default function StartPicker() {
  const plan = usePlan();
  const { state, t } = plan;
  const [query, setQuery] = useState('');
  const groups = useMemo(() => cityGroups(query), [query]);
  if (!plan.startPickerOpen) return null;
  const close = () => {
    setQuery('');
    plan.setStartPickerOpen(false);
  };
  const city = CITIES[state.city];
  const gpsOn = !!state.customStart && !state.customStartId;
  return (
    <Dialog id="startPicker" labelledBy="startPickerTitle" className={`v2-dialog ${styles.modRoot}`} onClose={close}>
      <div className="v2-handle" aria-hidden="true">
        <span />
      </div>
      <div className="dialog-head">
        <h2 id="startPickerTitle">{t('v2ChooseStart')}</h2>
        <button type="button" className="dialog-text-btn" onClick={close}>
          {t('done')}
        </button>
      </div>
      <div className="dialog-body">
        <button
          type="button"
          className="pick-row pick-loc"
          aria-pressed={gpsOn}
          disabled={plan.locating}
          onClick={() => {
            close();
            plan.requestMyLocation();
          }}
        >
          <LocateIcon />
          <span className="pick-name">{t('useMyLocation')}</span>
        </button>

        <section className="filter-sec">
          <p className="v2-lbl" id="startPointsLabel">
            {fill(t('v2StartPoints'), { city: city.name })}
          </p>
          <div className="pick-list" role="group" aria-labelledby="startPointsLabel">
            {city.starts.map((start, index) => {
              const on = !state.customStart && state.startIdx === index;
              return (
                <button
                  key={`${start.label}-${index}`}
                  type="button"
                  className="pick-row"
                  aria-pressed={on}
                  data-start-idx={index}
                  onClick={() => {
                    plan.setLocMessage(null);
                    plan.applyPlanPatch({ startIdx: index, customStart: null, customStartId: null, banned: {}, extra: 0, describeNote: '', pendingCapNote: '' });
                    close();
                  }}
                >
                  <span className="pick-text">
                    <span className="pick-name">{start.label}</span>
                    {start.address ? <span className="pick-sub">{start.address}</span> : null}
                  </span>
                  {on ? <CheckIcon /> : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="filter-sec">
          <p className="v2-lbl" id="myStartsLabel">
            {t('myStarts')}
          </p>
          <div className="pick-list" role="group" aria-labelledby="myStartsLabel">
            {plan.personalStarts.map((start) => (
              <button
                key={start.id}
                type="button"
                className="pick-row"
                aria-pressed={state.customStartId === start.id}
                onClick={() => {
                  close();
                  plan.applySavedStart(start);
                }}
              >
                <span className="pick-name">{start.name}</span>
                {state.customStartId === start.id ? <CheckIcon /> : null}
              </button>
            ))}
            <button
              type="button"
              className="pick-row pick-add"
              onClick={() => {
                close();
                plan.setAddStartOpen(true);
              }}
            >
              <span className="pick-name">{t('addMyStart')}</span>
            </button>
          </div>
        </section>

        <section className="filter-sec">
          <label className="v2-lbl" htmlFor="citySearch">
            {t('city')}
          </label>
          <input
            type="search"
            id="citySearch"
            className="pick-search"
            placeholder={t('searchCities')}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div id="cityList">
            {groups.map((group) => (
              <div key={group.country} className="pick-group">
                <p className="pick-country">{group.country}</p>
                <div className="pick-list">
                  {group.keys.map((key) => (
                    <button
                      key={key}
                      type="button"
                      className="pick-row"
                      data-city-pick={key}
                      aria-pressed={state.city === key && !gpsOn}
                      onClick={() => {
                        plan.selectCity(key);
                        close();
                      }}
                    >
                      <span className="pick-name">{CITIES[key].name}</span>
                      {state.city === key ? <CheckIcon /> : null}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!groups.length ? <p className="filter-hint">{t('noCityMatch')}</p> : null}
          </div>
        </section>
      </div>
    </Dialog>
  );
}
