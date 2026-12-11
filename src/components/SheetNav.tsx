import { useRef } from 'react';
import { backByMins, fmtClock, fmtDist, fmtDur } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import { interestsSummaryText } from './itinerary/summaries';
import styles from './SheetNav.module.css';
import { isDesktopLayout } from '../layout';

void styles;

export default function SheetNav() {
  const plan = usePlan();
  const { state, route, sheetState, setSheetState, goToStops, t } = plan;
  const drag = useRef<{ y: number; dy: number; from: typeof sheetState } | null>(null);
  const handledAt = useRef(0);

  const miniSummary = `${plan.modeLabel(state.mode)} · ${fmtDur(state.minutes)} · ${interestsSummaryText(plan)}`;
  const miniMeta = route.stops.length
    ? `${fmtDist(state, route.distKm)} · ${t('backBy').toLowerCase()} ${fmtClock(backByMins(state, route))}`
    : '';
  const ariaLabel = sheetState === 'minimized' ? 'Show trip options' : sheetState === 'expanded' ? 'Show fewer trip options' : 'Show all trip options';
  const handleLabel = sheetState === 'expanded' ? 'Fewer options' : 'More options';

  const tapCycle = () => {
    if (sheetState === 'minimized') setSheetState('peek');
    else if (sheetState === 'peek') setSheetState('expanded');
    else setSheetState('peek');
  };

  const section = (target: EventTarget | null): HTMLElement | null =>
    target instanceof Element ? (target.closest('.sheet-bottom') as HTMLElement | null) : null;

  const snapBack = (el: HTMLElement | null) => {
    if (!el) return;
    el.classList.add('snapping');
    el.style.transform = '';
    window.setTimeout(() => el.classList.remove('snapping'), 300);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (isDesktopLayout()) return;
    const el = section(event.currentTarget);
    el?.classList.remove('snapping');
    drag.current = { y: event.clientY, dy: 0, from: sheetState };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort, as in the vanilla handler.
    }
  };
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    drag.current.dy = event.clientY - drag.current.y;
    if (Math.abs(drag.current.dy) > 6) {
      const el = section(event.currentTarget);
      if (el) el.style.transform = `translateY(${Math.max(-90, Math.min(170, drag.current.dy))}px)`;
    }
  };
  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const { dy, from } = drag.current;
    drag.current = null;
    handledAt.current = Date.now();
    snapBack(section(event.currentTarget));
    if (Math.abs(dy) <= 10) {
      tapCycle();
      return;
    }
    if (from === 'minimized') {
      if (dy < -130) setSheetState('expanded');
      else if (dy < -32) setSheetState('peek');
    } else if (from === 'peek') {
      if (dy > 42) setSheetState('minimized');
      else if (dy < -42) setSheetState('expanded');
    } else {
      if (dy > 150) setSheetState('minimized');
      else if (dy > 42) setSheetState('peek');
    }
  };
  const cancelDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    drag.current = null;
    snapBack(section(event.currentTarget));
    handledAt.current = Date.now();
  };

  return (
    <div className={`sheet-handle-wrap ${styles.modRoot}`}>
      <button
        type="button"
        className="sheet-handle"
        id="sheetHandle"
        aria-expanded={sheetState === 'expanded'}
        aria-controls="sheetMore"
        aria-label={ariaLabel}
        onClick={() => {
          if (Date.now() - handledAt.current < 400) return;
          tapCycle();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
      >
        <span className="grip" aria-hidden="true" />
        <span className="sheet-handle-row">
          <span className="sheet-handle-label" id="sheetHandleLabel">
            {handleLabel}
          </span>
          <span className="sheet-mini-summary" id="sheetMiniSummary">
            {miniSummary}
          </span>
          <span className="sheet-mini-meta" id="sheetMiniMeta">
            {miniMeta}
          </span>
          <span className="chev" aria-hidden="true">
            ⌃
          </span>
        </span>
      </button>
      <button
        type="button"
        className="sheet-stops-btn"
        id="sheetStopsBtn"
        aria-label="Show the stops list"
        disabled={!route.stops.length}
        onClick={(event) => {
          event.stopPropagation();
          goToStops();
        }}
      >
        {t('stops')} · <span id="sheetStopsCount">{route.stops.length}</span> <span aria-hidden="true">⌃</span>
      </button>
      <button
        type="button"
        className="sheet-min-btn"
        id="sheetMinBtn"
        aria-label="Minimize panel — show the full map"
        title="Minimize — show the full map"
        onClick={(event) => {
          event.stopPropagation();
          setSheetState('minimized');
        }}
      >
        ⌄
      </button>
    </div>
  );
}
