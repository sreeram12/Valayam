import { useRef, useState } from 'react';
import { CITIES } from '../data/cities';
import { fmtClock, nowHHMM, startMinutes } from '../engine/format';
import { currentStart } from '../engine/geo';
import { fill } from '../i18n';
import { nextQuarterHour } from '../state/defaultState';
import { usePlan } from '../state/PlanContext';
import { ChevronDownIcon, GearIcon, GlobeIcon, PinIcon } from './icons';
import LanguageMenu from './LanguageMenu';
import styles from './StartBar.module.css';

/** The globe button and its menu (Welcome and the Plan top bar both use it). */
export function LanguageButton({ onDark = false }: { onDark?: boolean }) {
  const { t } = usePlan();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  return (
    <>
      <button
        type="button"
        className={`v2-ib${onDark ? ' v2-ib-dark' : ''} ${styles.modRoot}`}
        id="langBtn"
        aria-label={t('v2Language')}
        aria-haspopup="menu"
        aria-expanded={open}
        ref={buttonRef}
        onClick={() => {
          setAnchor(buttonRef.current?.getBoundingClientRect() ?? null);
          setOpen((value) => !value);
        }}
      >
        <GlobeIcon />
      </button>
      <LanguageMenu open={open} anchor={anchor} onClose={() => setOpen(false)} />
    </>
  );
}

/** Plan's top bar: the start pill (city + start point), language and settings. */
export default function StartBar() {
  const plan = usePlan();
  const { state, t } = plan;
  const start = currentStart(state, t('myLocation'));
  const place = start.label || t('myLocation');
  return (
    <div className={`v2-topbar ${styles.modRoot}`}>
      <button
        type="button"
        className="start-pill"
        id="startPill"
        aria-haspopup="dialog"
        aria-label={fill(t('v2ChangeStart'), { place: `${place}, ${CITIES[state.city].name}` })}
        onClick={() => plan.setStartPickerOpen(true)}
      >
        <span className="start-pill-pin">
          <PinIcon />
        </span>
        <span className="start-pill-text">
          <span className="start-pill-name">{place}</span>
          <span className="start-pill-sub">{fill(t('v2StartPillSub'), { city: CITIES[state.city].name })}</span>
        </span>
        <span className="start-pill-chev">
          <ChevronDownIcon size={18} />
        </span>
      </button>
      <LanguageButton />
      <button type="button" className="v2-ib" id="gearBtn" aria-label={t('settings')} onClick={() => plan.setSettingsOpen(true)}>
        <GearIcon />
      </button>
    </div>
  );
}

/** True when the start time is "now" in the sense the default uses: within the next quarter hour. */
function isLeavingNow(startTime: string, now: Date = new Date()): boolean {
  const diff = startMinutes(startTime) - startMinutes(nowHHMM(now));
  return diff >= -5 && diff <= 15;
}

/**
 * "Leave now ▾ · back by 6:00 PM" above the time chips. Tapping it opens a
 * time field (the old start-time input) to leave later; "back by" is the
 * start plus the whole time budget.
 */
export function LeaveControl() {
  const plan = usePlan();
  const { state, t } = plan;
  const [open, setOpen] = useState(false);
  const leavingNow = isLeavingNow(state.startTime);
  const backBy = fmtClock(startMinutes(state.startTime) + state.minutes);
  return (
    <div className={`leave ${styles.modRoot}`}>
      <button
        type="button"
        className="leave-toggle"
        id="leaveToggle"
        aria-expanded={open}
        aria-controls="leaveRow"
        aria-label={`${t('v2ChangeLeave')}. ${t('v2Leave')} ${leavingNow ? t('v2Now') : fmtClock(startMinutes(state.startTime))}, ${t('v2BackByLower')} ${backBy}`}
        onClick={() => setOpen((value) => !value)}
      >
        {t('v2Leave')} <strong className="leave-when">{leavingNow ? t('v2Now') : fmtClock(startMinutes(state.startTime))} ▾</strong> ·{' '}
        {t('v2BackByLower')} <strong className="leave-back">{backBy}</strong>
      </button>
      <div className="leave-row" id="leaveRow" hidden={!open}>
        <label className="leave-label" htmlFor="startTime">
          {t('v2LeaveAt')}
        </label>
        <input
          className="time-input"
          type="time"
          id="startTime"
          value={state.startTime}
          onChange={(event) => {
            if (event.target.value) plan.applyPlanPatch({ startTime: event.target.value });
          }}
        />
        <button
          type="button"
          className="v2-chip leave-now"
          aria-pressed={leavingNow}
          onClick={() => {
            plan.applyPlanPatch({ startTime: nextQuarterHour() });
            setOpen(false);
          }}
        >
          {t('v2LeaveNow')}
        </button>
      </div>
    </div>
  );
}
