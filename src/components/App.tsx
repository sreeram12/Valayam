import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { backByMins, fmtClock, fmtDur } from '../engine/format';
import { DESKTOP_QUERY, isDesktopLayout } from '../layout';
import { useBackButton } from '../native/useBackButton';
import { usePlan, type Screen } from '../state/PlanContext';
import { readStored, STORAGE_KEYS, writeStored } from '../state/storage';
import { useLocationPermission } from '../state/useLocationPermission';
import { BrandBadge } from './brand';
import Details from './Details';
import ErrorBoundary from './ErrorBoundary';
import FiltersSheet from './FiltersSheet';
import OnRouteMode from './OnRouteMode';
import PersonalStarts from './PersonalStarts';
import PlanScreen from './PlanScreen';
import PremiumScreen from './PremiumScreen';
import Results from './Results';
import SettingsModal from './SettingsModal';
import StartPicker from './StartPicker';
import Toast from './Toast';
import Welcome from './Welcome';
import styles from './App.module.css';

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
  const [isDesktop, setIsDesktop] = useState(isDesktopLayout);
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
  const { t } = usePlan();
  return (
    <div className="map-layer map-unavailable" role="note">
      {t('v2MapUnavailable')}
    </div>
  );
}

/** The screen in front: On the loop when a loop is running, else Plan / Results / Details. */
function ScreenContent({ screen, onRoute }: { screen: Screen; onRoute: boolean }) {
  if (onRoute) return <OnRouteMode />;
  if (screen === 'results') return <Results />;
  if (screen === 'details') return <Details />;
  return <PlanScreen />;
}

export default function App() {
  const plan = usePlan();
  const { state, route, t, screen, onRoute, welcomeSeen } = plan;
  useBackButton(plan);
  const isDesktop = useIsDesktop();
  const [sideCollapsed, setSideCollapsed] = useState(false);
  // Desktop sidebar width: null = stylesheet default (400px, 440px on
  // very wide screens). Dragging the edge sets an explicit width that
  // persists on this device; double-clicking the edge resets it.
  const [sideWidth, setSideWidth] = useState<number | null>(loadSidebarWidth);

  // When location permission is already granted we silently run the normal
  // locate flow once on load (no prompt appears), so Plan opens on the
  // user's own city and start. Without it, geolocation is never requested
  // on load: the user taps "Use my location" or picks a start.
  const permission = useLocationPermission();
  const interactedRef = useRef(false);
  const autoLocatedRef = useRef(false);
  const { requestMyLocation } = plan;
  useEffect(() => {
    if (!welcomeSeen || permission !== 'granted' || autoLocatedRef.current || interactedRef.current) return;
    autoLocatedRef.current = true;
    requestMyLocation();
  }, [permission, requestMyLocation, welcomeSeen]);

  // Desktop shortcut: Esc steps back Details → Results → Plan when no
  // dialog or menu is open (those close on Esc themselves).
  const { showPlanView, showResults } = plan;
  useEffect(() => {
    if (!isDesktop) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || onRoute.active) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"], #langMenu')) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (screen === 'details') showResults();
      else if (screen === 'results') showPlanView();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isDesktop, screen, onRoute.active, showPlanView, showResults]);

  // Each screen starts at the top of the sidebar.
  const deskScrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    deskScrollRef.current?.scrollTo?.({ top: 0 });
  }, [screen, onRoute.active]);

  const content = <ScreenContent screen={screen} onRoute={onRoute.active} />;
  const backBy = fmtClock(backByMins(state, route));
  const tabs: { key: Screen; label: string }[] = [
    { key: 'plan', label: t('planTab') },
    { key: 'results', label: t('v2TabLoops') },
    { key: 'details', label: t('v2TabDetails') },
  ];

  return (
    <div
      className={`app${sideCollapsed ? ' side-collapsed' : ''} ${styles.modRoot}`}
      data-screen={onRoute.active ? 'onloop' : screen}
      onPointerDownCapture={() => {
        interactedRef.current = true;
      }}
      onKeyDownCapture={() => {
        interactedRef.current = true;
      }}
    >
      <header className="sr-only">
        <h1>Valayam</h1>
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
            className="desk-brand"
            id="homeBtn"
            aria-label={t('v2Home')}
            title={t('v2Home')}
            onClick={() => {
              if (!onRoute.active) plan.showPlanView();
            }}
          >
            <BrandBadge size={30} />
          </button>
          {onRoute.active ? (
            <span className="desk-onroute">{t('onRoute')}</span>
          ) : (
            <div className="desk-tabs" role="group" aria-label="Screens">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className="desk-tab"
                  data-desk-tab={tab.key}
                  aria-pressed={screen === tab.key}
                  onClick={() =>
                    tab.key === 'plan' ? plan.showPlanView() : tab.key === 'results' ? plan.showResults() : plan.showDetails()
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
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
        <div className="desk-scroll" id="deskScroll" ref={deskScrollRef}>
          {isDesktop ? content : null}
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
            {plan.modeLabel(state.mode)} · {fmtDur(state.minutes)}
            {route.stops.length ? ` · ${plan.fmtDist(route.distKm)} · ${t('v2BackByLower')} ${backBy}` : ''}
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

      <section className="stage" aria-label="Map">
        <ErrorBoundary fallback={<MapUnavailable />}>
          <Suspense fallback={<div className="map-layer" aria-busy="true" />}>
            <MapView />
          </Suspense>
        </ErrorBoundary>
        {!isDesktop ? content : null}
      </section>

      {welcomeSeen ? null : <Welcome />}
      <SettingsModal />
      <PremiumScreen />
      <PersonalStarts />
      <FiltersSheet />
      <StartPicker />
      <Toast />
    </div>
  );
}
