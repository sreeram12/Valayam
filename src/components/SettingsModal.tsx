import { useEffect, useState } from 'react';
import { LOCALES, LANG_NATIVE } from '../i18n';
import { usePlan } from '../state/PlanContext';
import type { LocaleCode, TopoPreference, UnitSystem } from '../types';
import styles from './SettingsModal.module.css';
import Dialog from './Dialog';
import DialogHandle from './DialogHandle';
import { ChevronDownIcon, ChevronRightIcon, CloseIcon, PlusIcon, SparkIcon } from './icons';

const TOPO_ORDER: TopoPreference[] = ['flat', 'balanced', 'hills'];

/**
 * Settings: Premium, then grouped preferences (language, distance units,
 * hills), then saved starting points. Weather is always live, so there is
 * no weather option here.
 */
export default function SettingsModal() {
  const plan = usePlan();
  const { state, t } = plan;
  if (!plan.settingsOpen) return null;
  const close = () => plan.setSettingsOpen(false);

  const setUnit = (unit: UnitSystem) => {
    if (unit === state.unit && state.unitManual) return;
    plan.applyPlanPatch({ unit, unitManual: true });
    plan.showToast(t(unit === 'mi' ? 'unitsSetMiles' : 'unitsSetKm'));
  };
  const unitHint = state.unitManual
    ? t('unitManualNote')
    : `${t('unitAutoNote')} ${t(state.unit === 'mi' ? 'unitMi' : 'unitKm')}${state.unitSource === 'location' ? ` · ${t('unitFromLoc')}` : ''}.`;

  return (
    <Dialog id="settingsSheet" labelledBy="settingsTitle" className={styles.modRoot} onClose={close}>
      <DialogHandle onClose={close} />
      <div className="set-head">
        <h2 id="settingsTitle">{t('settings')}</h2>
        <button type="button" className="set-close" aria-label={t('done')} onClick={close}>
          <CloseIcon size={20} />
        </button>
      </div>

      <button
        type="button"
        className="set-premium"
        id="premiumRow"
        aria-haspopup="dialog"
        onClick={() => {
          close();
          plan.setUpgradeOpen(true);
        }}
      >
        <span className="set-premium-icon" aria-hidden="true">
          <SparkIcon size={20} />
        </span>
        <span className="set-premium-text">{t('premiumRow')}</span>
        <span className="set-badge">{t('planFree')}</span>
        <ChevronRightIcon size={18} />
      </button>

      <section className="set-group">
        <div className="set-row">
          <label className="set-label" htmlFor="langSel">
            {t('language')}
          </label>
          <span className="set-select">
            <select id="langSel" value={state.lang} onChange={(event) => plan.setLanguage(event.target.value as LocaleCode)}>
              {LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LANG_NATIVE[code]}
                </option>
              ))}
            </select>
            <ChevronDownIcon size={16} />
          </span>
        </div>

        <div className="set-row set-stack">
          <span className="set-label" id="unitLabel">
            {t('units')}
          </span>
          <div className="set-seg" role="group" aria-labelledby="unitLabel" aria-describedby="unitAutoHint">
            {(['km', 'mi'] as UnitSystem[]).map((unit) => (
              <button key={unit} type="button" className="set-seg-btn" aria-pressed={state.unit === unit} onClick={() => setUnit(unit)}>
                <span>{t(unit === 'km' ? 'unitKm' : 'unitMi')}</span>
                <small>{unit === 'km' ? 'km · km/h' : 'mi · mph'}</small>
              </button>
            ))}
          </div>
          <p className="set-hint" id="unitAutoHint">
            {unitHint}
          </p>
        </div>

        <div className="set-row set-stack">
          <span className="set-label" id="topoLabel2">
            {t('hillsPref')}
          </span>
          <div className="set-seg set-seg-3" role="group" aria-labelledby="topoLabel2" id="topoGrid2">
            {TOPO_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                className="set-seg-btn"
                data-topo2={key}
                aria-pressed={state.topo === key}
                onClick={() => plan.applyPlanPatch({ topo: key })}
              >
                <span>{t(key === 'flat' ? 'tFlat' : key === 'balanced' ? 'tBal' : 'tHills')}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="set-group" aria-labelledby="startsLabel">
        <div className="set-row set-stack">
          <span className="set-label" id="startsLabel">
            {t('myStarts')}
          </span>
          <div id="psSettingsList" className="set-starts">
            {plan.personalStarts.length ? (
              plan.personalStarts.map((start) => <SavedStartRow key={start.id} id={start.id} name={start.name} />)
            ) : (
              <p className="set-hint">{t('noSavedStarts')}</p>
            )}
          </div>
          <button
            type="button"
            className="set-add"
            onClick={() => {
              close();
              plan.setAddStartOpen(true);
            }}
          >
            <PlusIcon size={18} />
            {t('addMyStart').replace(/^\+\s*/, '')}
          </button>
        </div>
      </section>

      <button type="button" className="set-done" onClick={close}>
        {t('done')}
      </button>
    </Dialog>
  );
}

function SavedStartRow({ id, name }: { id: string; name: string }) {
  const plan = usePlan();
  const { t } = plan;
  return (
    <div className="set-start">
      <span className="set-start-name">{name}</span>
      <div className="set-start-btns">
        <button
          type="button"
          className="set-mini"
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
      className={`set-mini set-mini-danger${armed ? ' armed' : ''}`}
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
