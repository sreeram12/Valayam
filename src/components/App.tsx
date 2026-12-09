import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CITIES, MODES } from '../data/cities';
import { fmtClock, fmtDur, startMinutes } from '../engine/format';
import { usePlan } from '../state/PlanContext';
import { firstScreenMode, useLocationPermission } from '../state/useLocationPermission';
import CityPicker from './CityPicker';
import DescribeBox from './DescribeBox';
import InterestsChecklist from './InterestsChecklist';
import Itinerary, { StartRouteBar } from './Itinerary';
import MapView from './MapView';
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

void styles;

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(query.matches);
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);
  return isDesktop;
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
  const [sideWidth, setSideWidth] = useState<number | null>(() => {
    try {
      const saved = Number(window.localStorage.getItem('loop.sidebarWidth.v1'));
      return saved >= 320 && saved <= 720 ? saved : null;
    } catch {
      return null;
    }
  });
  const applySideWidth = (width: number | null) => {
    setSideWidth(width);
    try {
      if (width == null) window.localStorage.removeItem('loop.sidebarWidth.v1');
      else window.localStorage.setItem('loop.sidebarWidth.v1', String(Math.round(width)));
    } catch {
      // Private mode etc. — the width just won't persist.
    }
  };
  const [deskTab, setDeskTab] = useState<'plan' | 'stops'>('plan');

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

  // PlanContext.goToStops() asks for the Stops view via this event so the
  // desktop sidebar can switch to its (real) Stops tab; on phone the event
  // is a no-op because there is no tab state.
  useEffect(() => {
    const onShowStops = () => {
      setDeskTab('stops');
      requestAnimationFrame(() => {
        document.getElementById('deskScroll')?.scrollTo({ top: 0 });
      });
    };
    window.addEventListener('valayam:show-stops', onShowStops);
    return () => window.removeEventListener('valayam:show-stops', onShowStops);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (plan.upgradeOpen) plan.setUpgradeOpen(false);
      else if (plan.addStartOpen) plan.setAddStartOpen(false);
      else if (plan.settingsOpen) plan.setSettingsOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [plan]);

  const sheet = (
    <section
      className={`sheet-bottom controls ${plan.sheetState}${state.planned ? ' is-planned' : ''}`}
      id="planSheet"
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
          plan.showToast(
            `Loop generated — ${generated.stops.length} stops, back by ${fmtClock(startMinutes(state.startTime) + generated.totalMins + state.extra)}`,
          );
          if (plan.sheetState === 'expanded') plan.setSheetState('peek');
          if (window.matchMedia?.('(min-width: 1024px)').matches) {
            setDeskTab('stops');
            plan.goToStops();
          } else {
            window.setTimeout(() => {
              document.querySelector('.results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          }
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
        See the stops · <span id="seeStopsCount">{route.stops.length}</span> <span aria-hidden="true">→</span>
      </button>
    </section>
  );

  const below = (
    <main className="below" id="below">
      <StartRouteBar />
      <button type="button" className="shuffle-btn" id="shuffleBtn" onClick={surpriseMe}>
        ↻ <span>{t('shuffle')}</span>
      </button>
      {!isDesktop ? <OnRouteMode /> : null}
      <Itinerary />
    </main>
  );

  const backBy = fmtClock(startMinutes(state.startTime) + route.totalMins + state.extra);

  return (
    <div
      className={`app${sideCollapsed ? ' side-collapsed' : ''} ${styles.modRoot}`}
      onPointerDownCapture={() => {
        interactedRef.current = true;
      }}
      onKeyDownCapture={() => {
        interactedRef.current = true;
      }}
    >
      <header className="sr-only">
        <h1>City Exploration App</h1>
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
            aria-pressed={deskTab === 'plan'}
            onClick={() => {
              setDeskTab('plan');
              document.getElementById('deskScroll')?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {t('planTab')}
          </button>
          <button
            type="button"
            className="desk-tab"
            data-desk-tab="stops"
            aria-pressed={deskTab === 'stops'}
            onClick={() => {
              setDeskTab('stops');
              plan.goToStops();
            }}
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
          title="Drag to resize · double-click to reset"
          tabIndex={0}
          onPointerDown={(event) => {
            const handle = event.currentTarget;
            const aside = handle.parentElement;
            if (!aside) return;
            const startX = event.clientX;
            const startWidth = aside.getBoundingClientRect().width;
            handle.setPointerCapture(event.pointerId);
            const onMove = (move: PointerEvent) => {
              applySideWidth(Math.min(720, Math.max(320, startWidth + move.clientX - startX)));
            };
            const onUp = () => {
              handle.removeEventListener('pointermove', onMove);
              handle.removeEventListener('pointerup', onUp);
              handle.removeEventListener('pointercancel', onUp);
            };
            handle.addEventListener('pointermove', onMove);
            handle.addEventListener('pointerup', onUp);
            handle.addEventListener('pointercancel', onUp);
          }}
          onDoubleClick={() => applySideWidth(null)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const aside = event.currentTarget.parentElement;
            const current = sideWidth ?? (aside ? aside.getBoundingClientRect().width : 400);
            applySideWidth(Math.min(720, Math.max(320, current + (event.key === 'ArrowRight' ? 16 : -16))));
          }}
        />
      </aside>

      <section className="stage" aria-label="Map and planner">
        <MapView />
        {!isDesktop ? <StartBar onOpenSettings={() => plan.setSettingsOpen(true)} /> : null}
        {!isDesktop ? <LocMessage /> : null}
        <RoutePill />
        <WeatherChip />
        <div ref={setPhoneSheetTarget} />
      </section>
      <div ref={setPhoneBelowTarget} />

      {isDesktop && deskTarget
        ? deskTab === 'plan'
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
