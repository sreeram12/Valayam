import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CITIES } from '../data/cities';
import { parseDescribeText, type DescribeDescriptor } from '../engine/describe';
import { fmtClock, fmtDist, fmtDur, startMinutes } from '../engine/format';
import { currentStart, nearestCityTo, nearestKnownElev } from '../engine/geo';
import { generateRoute } from '../engine/planner';
import { checkOverpassBlockages, fetchRealRouting, routingServiceName } from '../engine/routing';
import { coarseCountryFromCoords, tempUnitForCountry, unitForCountry } from '../engine/units';
import { loadLiveWeather } from '../engine/weather';
import { categoryLabel, modeLabel, paceLabel, translate } from '../i18n';
import type {
  FocusRequest,
  LocaleCode,
  PersonalStart,
  PlanState,
  PlannedRoute,
  SheetState,
} from '../types';
import { createDefaultPlanState } from './defaultState';

export interface LocMessage {
  text: string;
  fallbackCity?: import('../types').CityId;
}

export interface ReplanNotice {
  kind: 'dropped' | 'absorbed';
  dropped: string[];
  backBy: string;
  minutes: number;
}

export interface OnRouteState {
  active: boolean;
  idx: number;
  undo: { extra: number; banned: Record<string, boolean> } | null;
  reason: string | null;
}

interface PlanContextValue {
  state: PlanState;
  route: PlannedRoute;
  personalStarts: PersonalStart[];
  toastMessage: string;
  toastVisible: boolean;
  showToast: (message: string) => void;
  applyPlanPatch: (patch: Partial<PlanState>, options?: { keepFocus?: boolean }) => PlannedRoute;
  setPlanFields: (patch: Partial<PlanState>) => void;
  t: (key: string) => string;
  catLabel: (key: PlanState['interests'][number]) => string;
  modeLabel: (key: PlanState['mode']) => string;
  paceLabel: (key: PlanState['pace']) => string;
  fmtDist: (km: number) => string;
  fmtDistAlt: (km: number) => string;
  fmtDistDual: (km: number) => string;
  fmtSpeed: (kmh: number) => string;
  locMessage: LocMessage | null;
  setLocMessage: (message: LocMessage | null) => void;
  locating: boolean;
  requestMyLocation: () => void;
  applySavedStart: (start: PersonalStart) => void;
  savePersonalStart: (start: PersonalStart) => void;
  deletePersonalStart: (id: string) => void;
  selectCity: (city: PlanState['city']) => void;
  setLanguage: (lang: LocaleCode) => void;
  sheetState: SheetState;
  setSheetState: (state: SheetState) => void;
  goToStops: () => void;
  focus: FocusRequest | null;
  focusOnStop: (lat: number, lng: number, index: number, name?: string) => void;
  clearFocus: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  upgradeOpen: boolean;
  setUpgradeOpen: (open: boolean) => void;
  addStartOpen: boolean;
  setAddStartOpen: (open: boolean) => void;
  notice: ReplanNotice | null;
  onRoute: OnRouteState;
  setOnRoute: React.Dispatch<React.SetStateAction<OnRouteState>>;
  routingSourceText: string;
  weatherSourceText: string;
  blockageSourceText: string;
  routeDetailNote: string;
  applyDescribe: (raw: string) => void;
  clearParsedChip: (chip: PlanState['parsed'][number]) => void;
  refreshWeather: () => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);

const LS_STARTS = 'loop.personalStarts.v1';

function loadPersonalStarts(): PersonalStart[] {
  try {
    const raw = localStorage.getItem(LS_STARTS);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (point): point is PersonalStart =>
            !!point &&
            typeof point === 'object' &&
            'name' in point &&
            'lat' in point &&
            'lng' in point &&
            typeof (point as PersonalStart).name === 'string' &&
            (point as PersonalStart).name.length <= 100 &&
            typeof (point as PersonalStart).id === 'string' &&
            typeof (point as PersonalStart).lat === 'number' &&
            Number.isFinite((point as PersonalStart).lat) &&
            Math.abs((point as PersonalStart).lat) <= 90 &&
            typeof (point as PersonalStart).lng === 'number' &&
            Number.isFinite((point as PersonalStart).lng) &&
            Math.abs((point as PersonalStart).lng) <= 180,
        )
      : [];
  } catch {
    return [];
  }
}

function isDesktopLayout(): boolean {
  return !!(window.matchMedia && window.matchMedia('(min-width: 1024px)').matches);
}

export function PlanProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlanState>(() => {
    const initial = createDefaultPlanState();
    initial.route = generateRoute(initial);
    initial.routeSeq = 1;
    return initial;
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const [personalStarts, setPersonalStarts] = useState<PersonalStart[]>(loadPersonalStarts);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const [locMessage, setLocMessage] = useState<LocMessage | null>(null);
  const [locating, setLocating] = useState(false);
  const [sheetState, setSheetStateInternal] = useState<SheetState>('peek');
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [addStartOpen, setAddStartOpen] = useState(false);
  const [notice, setNotice] = useState<ReplanNotice | null>(null);
  const [onRoute, setOnRoute] = useState<OnRouteState>({ active: false, idx: 0, undo: null, reason: null });
  const [routingSourceText, setRoutingSourceText] = useState('');
  const [weatherSourceText, setWeatherSourceText] = useState('');
  const [blockageSourceText, setBlockageSourceText] = useState('');
  const [routeDetailNote, setRouteDetailNote] = useState('');
  const weatherRequest = useRef(0);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastVisible(false), 2400);
  }, []);

  const applyPlanPatch = useCallback(
    (patch: Partial<PlanState>, options?: { keepFocus?: boolean }) => {
      const previous = stateRef.current;
      const next: PlanState = { ...previous, ...patch };
      const route = generateRoute(next);
      next.route = route;
      next.routeSeq = previous.routeSeq + 1;
      next.realRouteCoords = null;
      stateRef.current = next;
      setState(next);
      if (!options?.keepFocus) setFocus(null);
      if (next.extra > 0 && previous.route) {
        const dropped = previous.route.stops
          .map((stop) => stop.name)
          .filter((name) => !route.stops.some((stop) => stop.name === name));
        setNotice({
          kind: dropped.length ? 'dropped' : 'absorbed',
          dropped,
          backBy: fmtClock(startMinutes(next.startTime) + route.totalMins + next.extra),
          minutes: next.minutes,
        });
      } else if (next.extra === 0) {
        setNotice(null);
      }
      return route;
    },
    [],
  );

  const setPlanFields = useCallback((patch: Partial<PlanState>) => {
    const next = { ...stateRef.current, ...patch };
    stateRef.current = next;
    setState(next);
  }, []);

  const setSheetState = useCallback((next: SheetState) => {
    setSheetStateInternal(next);
  }, []);

  const goToStops = useCallback(() => {
    if (isDesktopLayout()) {
      // The desktop sidebar has real Plan/Stops tabs (state lives in App);
      // ask it to show the Stops tab. Phone ignores this event.
      window.dispatchEvent(new CustomEvent('valayam:show-stops'));
      const timeline = document.getElementById('timeline');
      const scroller = document.getElementById('deskScroll');
      if (timeline && scroller) {
        scroller.scrollTo({
          top: Math.max(0, timeline.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 70),
          behavior: 'smooth',
        });
      }
      return;
    }
    setSheetState('expanded');
    document.getElementById('stopsBar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [setSheetState]);

  const focusOnStop = useCallback(
    (lat: number, lng: number, index: number, name?: string) => {
      if (onRoute.active) return;
      if (!stateRef.current.route) return;
      setFocus({ lat, lng, index, name });
      if (!isDesktopLayout()) {
        setSheetState('minimized');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [onRoute.active, setSheetState],
  );

  const clearFocus = useCallback(() => setFocus(null), []);

  const savePersonalStart = useCallback((start: PersonalStart) => {
    setPersonalStarts((current) => {
      const next = [start, ...current];
      try {
        localStorage.setItem(LS_STARTS, JSON.stringify(next));
      } catch {
        // Vanilla silently ignored storage failures.
      }
      return next;
    });
  }, []);

  const deletePersonalStart = useCallback((id: string) => {
    setPersonalStarts((current) => {
      const next = current.filter((start) => start.id !== id);
      try {
        localStorage.setItem(LS_STARTS, JSON.stringify(next));
      } catch {
        // Vanilla silently ignored storage failures.
      }
      return next;
    });
    if (stateRef.current.customStartId === id) {
      applyPlanPatch({ customStart: null, customStartId: null });
    }
  }, [applyPlanPatch]);

  const selectCity = useCallback(
    (city: PlanState['city']) => {
      if (!CITIES[city]) return;
      setLocMessage(null);
      applyPlanPatch({
        city,
        startIdx: 0,
        customStart: null,
        customStartId: null,
        banned: {},
        rideName: null,
        extra: 0,
        shuffle: 0,
        describeNote: '',
        pendingCapNote: '',
      });
    },
    [applyPlanPatch],
  );

  const applySavedStart = useCallback(
    (start: PersonalStart) => {
      const near = nearestCityTo(start.lat, start.lng);
      const current = stateRef.current;
      if (near.distKm > 40) {
        setLocMessage({
          text: `${translate(current.lang, 'locOutside')} — ${translate(current.lang, 'nearestIs')} ${CITIES[near.key].name}, ~${fmtDist(current, near.distKm)} ${translate(current.lang, 'away')}.`,
          fallbackCity: near.key,
        });
        return;
      }
      setLocMessage(null);
      applyPlanPatch({
        city: near.key,
        customStart: { lat: start.lat, lng: start.lng, elev: nearestKnownElev(near.key, start.lat, start.lng), label: start.name },
        customStartId: start.id,
        banned: {},
        rideName: null,
        extra: 0,
        describeNote: '',
        pendingCapNote: '',
      });
      showToast(`📍 ${start.name} — ${CITIES[near.key].name}`);
    },
    [applyPlanPatch, showToast],
  );

  const applyAutoUnit = useCallback(
    (lat: number, lng: number) => {
      const current = stateRef.current;
      const country = coarseCountryFromCoords(lat, lng);
      // Temperature follows location even when distance units were set
      // manually — the manual choice is a distance-only override (a UK
      // user can pick miles and still gets Celsius).
      const tempUnit = tempUnitForCountry(country) ?? current.tempUnit;
      if (current.unitManual) {
        if (tempUnit !== current.tempUnit || country !== current.unitCountry) {
          setPlanFields({ tempUnit, unitCountry: country ?? current.unitCountry });
        }
        return;
      }
      const unit = unitForCountry(country);
      if (!unit) return;
      if (current.unit === unit) {
        setPlanFields({ unitCountry: country ?? current.unitCountry, unitSource: 'location', tempUnit });
        return;
      }
      const next = { ...current, unit, tempUnit, unitSource: 'location' as const, unitCountry: country };
      stateRef.current = next;
      setState(next);
      showToast(translate(next.lang, unit === 'mi' ? 'unitsSetMilesLoc' : 'unitsSetKmLoc'));
    },
    [setPlanFields, showToast],
  );

  const requestMyLocation = useCallback(() => {
    const current = stateRef.current;
    if (!('geolocation' in navigator) || !navigator.geolocation?.getCurrentPosition) {
      setLocMessage({ text: translate(current.lang, 'locUnsupported') });
      return;
    }
    setPlanFields({ prevStartIdx: current.startIdx });
    setLocating(true);
    setLocMessage({ text: translate(current.lang, 'locating') });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        applyAutoUnit(lat, lng);
        const near = nearestCityTo(lat, lng);
        const latest = stateRef.current;
        if (near.distKm <= 40) {
          applyPlanPatch({
            city: near.key,
            customStart: { lat, lng, elev: nearestKnownElev(near.key, lat, lng) },
            customStartId: null,
            banned: {},
            rideName: null,
            extra: 0,
            describeNote: '',
            pendingCapNote: '',
          });
          setLocMessage({ text: `📍 ${translate(latest.lang, 'usingLoc')} — ${CITIES[near.key].name}` });
          showToast(`📍 ${translate(latest.lang, 'myLocation')} — ${CITIES[near.key].name}`);
        } else {
          setLocMessage({
            text: `${translate(latest.lang, 'locOutside')} — ${translate(latest.lang, 'nearestIs')} ${CITIES[near.key].name}, ~${fmtDist(latest, near.distKm)} ${translate(latest.lang, 'away')}.`,
            fallbackCity: near.key,
          });
        }
      },
      (error) => {
        setLocating(false);
        const latest = stateRef.current;
        setLocMessage({ text: translate(latest.lang, error && error.code === 1 ? 'locDenied' : 'locUnavailable') });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }, [applyAutoUnit, applyPlanPatch, setPlanFields, showToast]);

  const setLanguage = useCallback(
    (lang: LocaleCode) => {
      applyPlanPatch({ lang });
    },
    [applyPlanPatch],
  );

  const refreshWeather = useCallback(() => {
    const current = stateRef.current;
    if (current.weatherMode !== 'live') return;
    const request = ++weatherRequest.current;
    const start = currentStart(current, translate(current.lang, 'myLocation'));
    setPlanFields({ liveWeatherStatus: 'loading…' });
    loadLiveWeather(start)
      .then((weather) => {
        if (weatherRequest.current !== request) return;
        setWeatherSourceText(`Live — Open-Meteo fetched for ${start.label}`);
        const latest = stateRef.current;
        const next = { ...latest, liveWeather: weather, liveWeatherStatus: 'loaded' };
        next.route = generateRoute(next);
        next.routeSeq = latest.routeSeq + 1;
        next.realRouteCoords = null;
        stateRef.current = next;
        setState(next);
      })
      .catch(() => {
        if (weatherRequest.current !== request) return;
        const latest = stateRef.current;
        const next = { ...latest, liveWeather: null, liveWeatherStatus: 'unavailable (network) — showing modelled fallback' };
        next.route = generateRoute(next);
        next.routeSeq = latest.routeSeq + 1;
        next.realRouteCoords = null;
        stateRef.current = next;
        setState(next);
      });
  }, [setPlanFields]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather, state.city, state.customStart, state.weatherMode]);

  useEffect(() => {
    const route = state.route;
    if (!route) return;
    setRouteDetailNote(
      state.realRouteCoords
        ? `✓ Live street routing (OpenStreetMap, ${state.mode === 'walk' ? 'foot' : 'bike'} profile).`
        : 'Modelled street-grid path — live routing loading…',
    );
    let cancelled = false;
    checkOverpassBlockages(route)
      .then((text) => {
        if (!cancelled) setBlockageSourceText(text);
      })
      .catch(() => {
        if (!cancelled) setBlockageSourceText('Not verified — OSM/Overpass check could not load; simulated mode available');
      });
    return () => {
      cancelled = true;
    };
  }, [state.route, state.realRouteCoords, state.mode]);

  useEffect(() => {
    const route = state.route;
    if (!route || state.realRouteCoords) return;
    const seq = state.routeSeq;
    let cancelled = false;
    fetchRealRouting(route, state.mode)
      .then((coords) => {
        if (cancelled || !coords || stateRef.current.routeSeq !== seq) return;
        setRoutingSourceText(`Live — FOSSGIS ${routingServiceName(state.mode)} route loaded`);
        setRouteDetailNote(`✓ Live street routing (OpenStreetMap · FOSSGIS ${routingServiceName(state.mode)}) — ${coords.length} pts.`);
        const next = { ...stateRef.current, realRouteCoords: coords };
        stateRef.current = next;
        setState(next);
      })
      .catch(() => {
        // Keep the modelled grid, exactly as the vanilla fetcher did.
      });
    return () => {
      cancelled = true;
    };
  }, [state.route, state.routeSeq, state.mode, state.realRouteCoords]);

  const applyDescribe = useCallback(
    (raw: string) => {
      const result = parseDescribeText(raw);
      const current = stateRef.current;
      const parsed = result.descriptors.map((descriptor: DescribeDescriptor) => {
        switch (descriptor.kind) {
          case 'time':
            return { kind: 'time' as const, label: `⏱ ${fmtDur(descriptor.minutes ?? current.minutes)}` };
          case 'mode':
            return { kind: 'mode' as const, label: modeLabel(current.lang, descriptor.mode!) };
          case 'interests':
            return {
              kind: 'interests' as const,
              label: (descriptor.interests ?? []).map((category) => categoryLabel(current.lang, category)).join(' + '),
            };
          case 'pace':
            return { kind: 'pace' as const, label: paceLabel(current.lang, descriptor.pace!) };
          case 'paid':
            return { kind: 'paid' as const, label: translate(current.lang, descriptor.paidPref === 'free' ? 'preferFree' : 'paidOk') };
          case 'topo':
            return { kind: 'topo' as const, label: translate(current.lang, descriptor.topo === 'flat' ? 'tFlat' : descriptor.topo === 'balanced' ? 'tBal' : 'tHills') };
        }
      });
      const route = applyPlanPatch({
        ...result.updates,
        parsed,
        describeNote: result.pendingCapNote,
        pendingCapNote: result.pendingCapNote,
      });
      void route;
      showToast(
        parsed.length
          ? 'Filled in from your words — check the chips, then Plan my loop'
          : "Couldn't pick that up — try '90 min, bike, art and parks'",
      );
    },
    [applyPlanPatch, showToast],
  );

  const clearParsedChip = useCallback(
    (chip: PlanState['parsed'][number]) => {
      const current = stateRef.current;
      const patch: Partial<PlanState> = { parsed: current.parsed.filter((item) => item !== chip) };
      if (chip.kind === 'time') patch.minutes = 90;
      if (chip.kind === 'mode') patch.mode = 'bike';
      if (chip.kind === 'interests') {
        patch.interests = ['nature', 'art'];
        patch.describeNote = '';
        patch.pendingCapNote = '';
      }
      if (chip.kind === 'pace') patch.pace = 'balanced';
      if (chip.kind === 'paid') patch.paidPref = 'free';
      if (chip.kind === 'topo') patch.topo = 'balanced';
      applyPlanPatch(patch);
    },
    [applyPlanPatch],
  );

  const value = useMemo<PlanContextValue>(() => {
    const route = state.route ?? generateRoute(state);
    return {
      state,
      route,
      personalStarts,
      toastMessage,
      toastVisible,
      showToast,
      applyPlanPatch,
      setPlanFields,
      t: (key: string) => translate(state.lang, key),
      catLabel: (key) => categoryLabel(state.lang, key),
      modeLabel: (key) => modeLabel(state.lang, key),
      paceLabel: (key) => paceLabel(state.lang, key),
      fmtDist: (km: number) => fmtDist(state, km),
      fmtDistAlt: (km: number) => {
        return state.unit === 'mi' ? `${km.toFixed(1)} km` : `${(km * 0.621371).toFixed(1)} mi`;
      },
      fmtDistDual: (km: number) => `${fmtDist(state, km)} (${state.unit === 'mi' ? `${km.toFixed(1)} km` : `${(km * 0.621371).toFixed(1)} mi`})`,
      fmtSpeed: (kmh: number) => (state.unit === 'mi' ? `~${(kmh * 0.621371).toFixed(1).replace(/\.0$/, '')} mph` : `~${kmh} km/h`),
      locMessage,
      setLocMessage,
      locating,
      requestMyLocation,
      applySavedStart,
      savePersonalStart,
      deletePersonalStart,
      selectCity,
      setLanguage,
      sheetState,
      setSheetState,
      goToStops,
      focus,
      focusOnStop,
      clearFocus,
      settingsOpen,
      setSettingsOpen,
      upgradeOpen,
      setUpgradeOpen,
      addStartOpen,
      setAddStartOpen,
      notice,
      onRoute,
      setOnRoute,
      routingSourceText,
      weatherSourceText,
      blockageSourceText,
      routeDetailNote,
      applyDescribe,
      clearParsedChip,
      refreshWeather,
    };
  }, [
    state,
    personalStarts,
    toastMessage,
    toastVisible,
    showToast,
    applyPlanPatch,
    setPlanFields,
    locMessage,
    locating,
    requestMyLocation,
    applySavedStart,
    savePersonalStart,
    deletePersonalStart,
    selectCity,
    setLanguage,
    sheetState,
    setSheetState,
    goToStops,
    focus,
    focusOnStop,
    clearFocus,
    settingsOpen,
    upgradeOpen,
    addStartOpen,
    notice,
    onRoute,
    routingSourceText,
    weatherSourceText,
    blockageSourceText,
    routeDetailNote,
    applyDescribe,
    clearParsedChip,
    refreshWeather,
  ]);

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const value = useContext(PlanContext);
  if (!value) throw new Error('usePlan must be used inside PlanProvider');
  return value;
}
