import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CITIES, MODES } from '../data/cities';
import { backByMins, fmtClock, fmtDur } from '../engine/format';
import { DESKTOP_QUERY, isDesktopLayout } from '../layout';
import { usePlan } from '../state/PlanContext';
import { readStored, STORAGE_KEYS, writeStored } from '../state/storage';
import { firstScreenMode, useLocationPermission } from '../state/useLocationPermission';
import CityPicker from './CityPicker';
import DescribeBox from './DescribeBox';
import InterestsChecklist from './InterestsChecklist';
import Itinerary from './Itinerary';
import StartRouteBar from './itinerary/StartRouteBar';
import { loopGeneratedText } from './itinerary/summaries';
import ModeChips from './ModeChips';
import OnRouteMode from './OnRouteMode';
import PacePaidControls from './PacePaidControls';
import PersonalStarts from './PersonalStarts';
import PremiumScreen from './PremiumScreen';
import QuickStart from './QuickStart';
import RoutePill from './RoutePill';
import SettingsModal from './SettingsModal';
import SheetNav from './SheetNav';
import StartBar from './StartBar';
import TimeChips, { TimeSlider } from './TimeChips';
import Toast from './Toast';
import WeatherChip from './WeatherChip';
import styles from './App.module.css';
import ErrorBoundary from './ErrorBoundary';

// MapLibre is most of the JavaScript: load it in parallel with first paint
// instead of blocking the planner UI on it.
const MapView = lazy(() => import('./MapView'));

const SIDEBAR_MIN = 320;
const SIDEBAR_MAX = 720;
/** The stylesheet's default width (440px on very wide screens). */
const SIDEBAR_DEFAULT = 400;

function clampSidebar(width: number): number {
  return Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width));
}

/** null = use the stylesheet default. */
function loadSidebarWidth(): number | null {
  const saved = Number(readStored(STORAGE_KEYS.sidebarWidth));
  return saved >= SIDEBAR_MIN && saved <= SIDEBAR_MAX ? saved : null;
}

function saveSidebarWidth(width: number | null): void {
  writeStored(STORAGE_KEYS.sidebarWidth, width == null ? null : String(Math.round(width)));
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    isDesktopLayout,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(query.matches);
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);
  return isDesktop;
}

function MapUnavailable() {
  return (
    <div className="map-layer map-unavailable" role="note">
      The map couldn't load. Your stops and times are still in the itinerary.
    </div>
  );
}

function LocMessage() {
  const plan = usePlan();
  if (!plan.locMessage) return <div className="loc-msg" id="locMsg" role="status" aria-live="polite" />;
  return (
    <div className="loc-msg show" id="locMsg" role="status" aria-live="polite">
      <span>{plan.locMessage.text}</span>
      {plan.locMessage.fallbackCity ? (
        <button
          type="button"
          className="loc-fallback"
          onClick={() => {
            const city = plan.locMessage!.fallbackCity!;
            plan.setLocMessage(null);
            plan.selectCity(city);
          }}
        >
          Use {CITIES[plan.locMessage.fallbackCity].name}
        </button>
      ) : null}
    </div>
  );
}

export default function App() {
  const plan = usePlan();
  const { state, route, t } = plan;
  const isDesktop = useIsDesktop();
  const [deskTarget, setDeskTarget] = useState<HTMLElement | null>(null);
  const [phoneSheetTarget, setPhoneSheetTarget] = useState<HTMLElement | null>(null);
  const [phoneBelowTarget, setPhoneBelowTarget] = useState<HTMLElement | null>(null);
  const [sideCollapsed, setSideCollapsed] = useState(false);
  // Desktop sidebar width: null = stylesheet default (400px, 440px on
  // very wide screens). Dragging the edge sets an explicit width that
  // persists on this device; double-clicking the edge resets it.
  const [sideWidth, setSideWidth] = useState<number | null>(loadSidebarWidth);
  const [phoneBelow, setPhoneBelow] = useState<HTMLElement | null>(null);
  const { panelView } = plan;

  // Location-permission-aware first screen: when permission is already
  // granted we silently run the normal 📍 locate flow once on load (no
  // prompt appears — permission is already given), so the quick-start
  // card opens on the GPS city/start. Without granted permission the
  // card leads with the city picker instead; geolocation is never
  // requested on load in that case.
  const permission = useLocationPermission();
  const hasGpsFix = !!state.customStart && !state.customStartId;
  const cityFirst = firstScreenMode(permission, hasGpsFix) === 'city-first';
  const interactedRef = useRef(false);
  const autoLocatedRef = useRef(false);
  const { requestMyLocation } = plan;
  useEffect(() => {
    if (permission !== 'granted' || autoLocatedRef.current || interactedRef.current) return;
    autoLocatedRef.current = true;
    requestMyLocation();
  }, [permission, requestMyLocation]);

  // One Surprise handler shared by the quick-start preset and the
  // Stops-view shuffle button — same context action, same toast.
  const surpriseMe = () => {
    plan.applyPlanPatch({ shuffle: state.shuffle + 1, banned: {} });
    plan.showToast('New variation generated');
  };

  // Switching panels starts the newly shown one at the top.
  const sheetRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const scroller = isDesktop ? deskTarget : panelView === 'stops' ? phoneBelow : sheetRef.current;
    scroller?.scrollTo?.({ top: 0 });
  }, [panelView, isDesktop, deskTarget, phoneBelow]);

  const sheet = (
    <section
      className={`sheet-bottom controls ${plan.sheetState}${state.planned ? ' is-planned' : ''}`}
      id="planSheet"
      ref={sheetRef}
      aria-label="Trip setup"
    >
      <SheetNav />
      <QuickStart cityFirst={cityFirst} onSurprise={surpriseMe} />
      <div className="sheet-controls" id="sheetMore">
        {cityFirst ? null : <CityPicker />}
        <ModeChips />
        <TimeChips />
        <TimeSlider />
        <InterestsChecklist />
        <PacePaidControls />
        <DescribeBox />
        <p className="hint" style={{ textAlign: 'center' }}>
          <span>{t('settingsHint')}</span> →{' '}
          <button
            type="button"
            id="openSettings2"
            style={{ border: 'none', background: 'none', color: 'var(--accent)', fontWeight: 600, padding: 4, minHeight: 32 }}
            onClick={() => plan.setSettingsOpen(true)}
          >
            {t('settings')}
          </button>
        </p>
      </div>
      <button
        type="button"
        className="gen-btn"
        id="genBtn"
        onClick={() => {
          const generated = plan.applyPlanPatch({ banned: {}, planned: true, describeNote: '', pendingCapNote: '' });
          plan.showToast(loopGeneratedText(state, generated));
          if (plan.sheetState === 'expanded') plan.setSheetState('peek');
          plan.goToStops();
        }}
      >
        <span>{t('generate')}</span> →
      </button>
      <button
        type="button"
        className="see-stops-row"
        id="seeStopsRow"
        hidden={!route.stops.length}
        onClick={plan.goToStops}
      >
        <span>
          See the stops · <span id="seeStopsCount">{route.stops.length}</span>
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </section>
  );

  const below = (
    <main className="below" id="below" ref={setPhoneBelow}>
      <StartRouteBar />
      <button type="button" className="shuffle-btn" id="shuffleBtn" onClick={surpriseMe}>
        ↻ <span>{t('shuffle')}</span>
      </button>
      {!isDesktop ? <OnRouteMode /> : null}
      <Itinerary />
    </main>
  );

  const backBy = fmtClock(backByMins(state, route));

  return (
    <div
      className={`app${sideCollapsed ? ' side-collapsed' : ''}${!isDesktop && panelView === 'stops' ? ' phone-stops' : ''} ${styles.modRoot}`}
      onPointerDownCapture={() => {
        interactedRef.current = true;
      }}
      onKeyDownCapture={() => {
        interactedRef.current = true;
      }}
    >
      <header className="sr-only">
        <h1>Valayam</h1>
        <a className="visually-hidden" href="#results">
          Skip to your loop
        </a>
      </header>

      <aside
        className="desk-sidebar"
        id="deskSidebar"
        aria-label="Planner sidebar"
        style={sideWidth != null && !sideCollapsed ? { width: sideWidth } : undefined}
      >
        <div className="desk-chrome">
          <button
            type="button"
            className="desk-tab"
            data-desk-tab="plan"
            aria-pressed={panelView === 'plan'}
            onClick={() => plan.showPlanView()}
          >
            {t('planTab')}
          </button>
          <button
            type="button"
            className="desk-tab"
            data-desk-tab="stops"
            aria-pressed={panelView === 'stops'}
            onClick={plan.goToStops}
          >
            {t('stops')} · {route.stops.length}
          </button>
          <button
            type="button"
            className="desk-collapse"
            id="deskCollapse"
            aria-label={t('collapseSidebar')}
            aria-expanded={!sideCollapsed}
            onClick={() => setSideCollapsed(true)}
          >
            ‹
          </button>
        </div>
        <div className="desk-scroll" id="deskScroll" ref={setDeskTarget}>
          {isDesktop ? <OnRouteMode /> : null}
          {isDesktop ? <StartBar onOpenSettings={() => plan.setSettingsOpen(true)} /> : null}
          {isDesktop ? <LocMessage /> : null}
        </div>
        <button
          type="button"
          className="desk-rail"
          id="deskRail"
          aria-label={t('expandSidebar')}
          aria-expanded={sideCollapsed}
          onClick={() => setSideCollapsed(false)}
        >
          <span className="desk-rail-chev" aria-hidden="true">›</span>
          <span className="desk-rail-text" id="deskRailText">
            {MODES[state.mode].label} · {fmtDur(state.minutes)} · {state.interests.length} interests
          </span>
          <span className="desk-rail-meta" id="deskRailMeta">
            {route.stops.length ? `${plan.fmtDist(route.distKm)} · back ${backBy}` : ''}
          </span>
        </button>
        <div
          className="desk-resize"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={SIDEBAR_MIN}
          aria-valuemax={SIDEBAR_MAX}
          aria-valuenow={Math.round(sideWidth ?? SIDEBAR_DEFAULT)}
          title="Drag to resize · double-click to reset"
          tabIndex={0}
          onPointerDown={(event) => {
            const handle = event.currentTarget;
            const aside = handle.parentElement;
            if (!aside) return;
            const startX = event.clientX;
            const startWidth = aside.getBoundingClientRect().width;
            let latest = startWidth;
            handle.setPointerCapture(event.pointerId);
            const onMove = (move: PointerEvent) => {
              latest = clampSidebar(startWidth + move.clientX - startX);
              setSideWidth(latest);
            };
            const onUp = () => {
              handle.removeEventListener('pointermove', onMove);
              handle.removeEventListener('pointerup', onUp);
              handle.removeEventListener('pointercancel', onUp);
              saveSidebarWidth(latest); // once per drag, not on every move
            };
            handle.addEventListener('pointermove', onMove);
            handle.addEventListener('pointerup', onUp);
            handle.addEventListener('pointercancel', onUp);
          }}
          onDoubleClick={() => {
            setSideWidth(null);
            saveSidebarWidth(null);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const aside = event.currentTarget.parentElement;
            const current = sideWidth ?? aside?.getBoundingClientRect().width ?? SIDEBAR_DEFAULT;
            const next = clampSidebar(current + (event.key === 'ArrowRight' ? 16 : -16));
            setSideWidth(next);
            saveSidebarWidth(next);
          }}
        />
      </aside>

      <section className="stage" aria-label="Map and planner">
        <ErrorBoundary fallback={<MapUnavailable />}>
          <Suspense fallback={<div className="map-layer" aria-busy="true" />}>
            <MapView />
          </Suspense>
        </ErrorBoundary>
        {!isDesktop ? <StartBar onOpenSettings={() => plan.setSettingsOpen(true)} /> : null}
        {!isDesktop ? <LocMessage /> : null}
        <RoutePill />
        <WeatherChip />
        <div ref={setPhoneSheetTarget} />
      </section>
      <div ref={setPhoneBelowTarget} />

      {isDesktop && deskTarget
        ? panelView === 'plan'
          ? createPortal(sheet, deskTarget)
          : createPortal(below, deskTarget)
        : phoneSheetTarget
          ? createPortal(sheet, phoneSheetTarget)
          : null}
      {!isDesktop && phoneBelowTarget ? createPortal(below, phoneBelowTarget) : null}

      <SettingsModal />
      <PremiumScreen />
      <PersonalStarts />
      <Toast />
    </div>
  );
}
