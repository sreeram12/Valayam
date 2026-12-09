import { useRef, useState } from 'react';
import { CITIES } from '../data/cities';
import { currentStart } from '../engine/geo';
import { usePlan } from '../state/PlanContext';
import LanguageMenu from './LanguageMenu';
import styles from './StartBar.module.css';

void styles;

export default function StartBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const plan = usePlan();
  const { state, t } = plan;
  const [langOpen, setLangOpen] = useState(false);
  const [langAnchor, setLangAnchor] = useState<DOMRect | null>(null);
  const langButtonRef = useRef<HTMLButtonElement | null>(null);
  const city = CITIES[state.city];
  const start = currentStart(state, t('myLocation'));
  const startSelectValue = state.customStart ? 'custom' : String(state.startIdx);

  const onStartChange = (value: string) => {
    if (value.startsWith('saved:')) {
      const saved = plan.personalStarts.find((item) => item.id === value.slice('saved:'.length));
      if (saved) plan.applySavedStart(saved);
      return;
    }
    if (value === 'mine') {
      plan.setAddStartOpen(true);
      return;
    }
    if (value === 'custom') return;
    if (value === 'myloc') {
      plan.requestMyLocation();
      return;
    }
    plan.applyPlanPatch({
      startIdx: parseInt(value, 10) || 0,
      customStart: null,
      customStartId: null,
      banned: {},
      extra: 0,
      describeNote: '',
      pendingCapNote: '',
    });
  };

  return (
    <>
      <div className={`top-float ${styles.modRoot}`}>
        <div className="search-pill" role="search" aria-label="Starting point and departure time">
          <span className="search-pin" aria-hidden="true" />
          <label className="visually-hidden" htmlFor="startSel">
            {t('startingPoint')}
          </label>
          <select
            id="startSel"
            aria-label={t('startingPoint')}
            value={startSelectValue}
            onChange={(event) => onStartChange(event.target.value)}
          >
            {state.customStart ? (
              <option value="custom">📍 {start.label}</option>
            ) : null}
            <optgroup label={city.name}>
              {city.starts.map((item, index) => (
                <option key={`${item.label}-${index}`} value={index}>
                  {item.label}
                </option>
              ))}
            </optgroup>
            {plan.personalStarts.length ? (
              <optgroup label={t('mineGroup')}>
                {plan.personalStarts.map((item) => (
                  <option key={item.id} value={`saved:${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <option value="mine">{t('addMyStart')}</option>
            <option value="myloc">📍 {t('myLocation')}</option>
          </select>
          <span className="search-div" aria-hidden="true" />
          <label className="visually-hidden" htmlFor="startTime">
            {t('startAt')}
          </label>
          <input
            className="time-input"
            type="time"
            id="startTime"
            value={state.startTime}
            aria-label={t('startAt')}
            onChange={(event) => {
              if (event.target.value) plan.applyPlanPatch({ startTime: event.target.value });
            }}
          />
          <button
            type="button"
            className="loc-icon"
            id="locBtn"
            aria-label={t('useMyLocation')}
            aria-pressed={!!state.customStart && !state.customStartId}
            disabled={plan.locating}
            onClick={plan.requestMyLocation}
          >
            ◎
          </button>
        </div>
        <button
          type="button"
          className="icon-float"
          id="langBtn"
          aria-label="Language"
          aria-haspopup="menu"
          aria-expanded={langOpen}
          ref={langButtonRef}
          onClick={() => {
            setLangAnchor(langButtonRef.current?.getBoundingClientRect() ?? null);
            setLangOpen((open) => !open);
          }}
        >
          🌐
        </button>
        <button type="button" className="icon-float" id="gearBtn" aria-label={t('settings')} onClick={onOpenSettings}>
          ⚙
        </button>
      </div>
      <LanguageMenu open={langOpen} anchor={langAnchor} onClose={() => setLangOpen(false)} />
    </>
  );
}
