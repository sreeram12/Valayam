import { useEffect, useState } from 'react';
import { LOCALES, LANG_NATIVE } from '../i18n';
import { usePlan } from '../state/PlanContext';
import type { LocaleCode, TopoPreference, UnitSystem, WeatherMode } from '../types';
import styles from './SettingsModal.module.css';
import Dialog from './Dialog';


const WEATHER_MODES: WeatherMode[] = ['live', 'clear', 'rain', 'wind'];
const TOPO_ORDER: TopoPreference[] = ['flat', 'balanced', 'hills'];

export default function SettingsModal() {
  const plan = usePlan();
  const { state, t } = plan;
  if (!plan.settingsOpen) return null;

  const setUnit = (unit: UnitSystem) => {
    plan.applyPlanPatch({ unit, unitManual: true });
    plan.showToast(t(unit === 'mi' ? 'unitsSetMiles' : 'unitsSetKm'));
  };

  return (
    <Dialog id="settingsSheet" labelledBy="settingsTitle" className={styles.modRoot} onClose={() => plan.setSettingsOpen(false)}>
      <h2 id="settingsTitle">{t('settings')}</h2>
      <button
        type="button"
        className="prem-row"
        id="premiumRow"
        aria-haspopup="dialog"
        onClick={() => {
          plan.setSettingsOpen(false);
          plan.setUpgradeOpen(true);
        }}
      >
        <span>{t('premiumRow')}</span>
        <span className="prem-state">
          {t('planFree')} <span className="prem-chev" aria-hidden="true">›</span>
        </span>
      </button>
      <div className="field">
        <label htmlFor="langSel">{t('language')}</label>
        <select
          id="langSel"
          value={state.lang}
          onChange={(event) => plan.setLanguage(event.target.value as LocaleCode)}
        >
          {LOCALES.map((code) => (
            <option key={code} value={code}>
              {LANG_NATIVE[code]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <span className="flabel" id="unitLabel">
          {t('units')}
        </span>
        <div className="unit-row" role="group" aria-labelledby="unitLabel">
          <button type="button" className="unit-btn" aria-pressed={state.unit === 'km'} onClick={() => setUnit('km')}>
            {t('unitKm')}
            <small>km · km/h</small>
          </button>
          <button type="button" className="unit-btn" aria-pressed={state.unit === 'mi'} onClick={() => setUnit('mi')}>
            {t('unitMi')}
            <small>mi · mph</small>
          </button>
        </div>
        <p className="unit-auto-hint" id="unitAutoHint">
          {state.unitManual
            ? t('unitManualNote')
            : `${t('unitAutoNote')} ${t(state.unit === 'mi' ? 'unitMi' : 'unitKm')}${state.unitSource === 'location' ? ` · ${t('unitFromLoc')}` : ''}.`}
        </p>
      </div>
      <div className="field">
        <span className="flabel">{t('myStarts')}</span>
        <div id="psSettingsList">
          {plan.personalStarts.length ? (
            plan.personalStarts.map((start) => (
              <SavedStartRow key={start.id} id={start.id} name={start.name} />
            ))
          ) : (
            <p className="ps-empty">{t('noSavedStarts')}</p>
          )}
        </div>
        <button
          type="button"
          className="ps-mini"
          style={{ marginTop: 8 }}
          onClick={() => {
            plan.setSettingsOpen(false);
            plan.setAddStartOpen(true);
          }}
        >
          {t('addMyStart')}
        </button>
      </div>
      <div className="field">
        <span className="flabel" id="weatherLabel">
          {t('weather')}
        </span>
        <div className="cond-grid" role="group" aria-labelledby="weatherLabel" id="weatherGrid">
          {WEATHER_MODES.map((key) => (
            <button
              key={key}
              type="button"
              className="cond-btn"
              data-weather={key}
              aria-pressed={state.weatherMode === key}
              onClick={() => plan.applyPlanPatch({ weatherMode: key })}
            >
              {key === 'live' ? t('wLive') : key === 'clear' ? t('wClear') : key === 'rain' ? t('wRain') : t('wWind')}
            </button>
          ))}
        </div>
        <p className="hint" id="weatherStatus">
          {state.weatherMode === 'live' ? `${t('liveWeather')}: ${state.liveWeatherStatus}` : t('simWeatherNote')}
        </p>
      </div>
      <div className="field">
        <span className="flabel" id="topoLabel2">
          {t('hillsPref')}
        </span>
        <div className="topo-grid" role="group" aria-labelledby="topoLabel2" id="topoGrid2">
          {TOPO_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className="cond-btn"
              data-topo2={key}
              aria-pressed={state.topo === key}
              onClick={() => plan.applyPlanPatch({ topo: key })}
            >
              {t(key === 'flat' ? 'tFlat' : key === 'balanced' ? 'tBal' : 'tHills')}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <button type="button" className="icon-btn" onClick={() => plan.setSettingsOpen(false)}>
          {t('done')}
        </button>
      </div>
    </Dialog>
  );
}

function SavedStartRow({ id, name }: { id: string; name: string }) {
  const plan = usePlan();
  const { t } = plan;
  return (
    <div className="ps-item">
      <div className="ps-item-top">
        <span className="ps-item-title">{name}</span>
      </div>
      <div className="ps-item-btns">
        <button
          type="button"
          className="ps-mini"
          onClick={() => {
            const start = plan.personalStarts.find((item) => item.id === id);
            if (start) {
              plan.setSettingsOpen(false);
              plan.applySavedStart(start);
            }
          }}
        >
          {t('useStart')}
        </button>
        <DeleteButton id={id} />
      </div>
    </div>
  );
}

/** How long "tap again to delete" stays armed. */
const DELETE_CONFIRM_MS = 2600;

/** Two-tap delete: the first tap arms it, a second tap within a few seconds deletes. */
function DeleteButton({ id }: { id: string }) {
  const plan = usePlan();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), DELETE_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      className={`ps-mini${armed ? ' armed' : ''}`}
      data-delete={id}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        plan.deletePersonalStart(id);
        plan.showToast(plan.t('startDeleted'));
      }}
    >
      {plan.t(armed ? 'tapAgainDelete' : 'delete')}
    </button>
  );
}
