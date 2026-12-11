import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CITIES } from '../data/cities';
import { parseDescribeText, type DescribeDescriptor } from '../engine/describe';
import { backByMins, fmtClock, fmtDist, fmtDistAlt, fmtDistDual, fmtDur, fmtSpeed } from '../engine/format';
import { nearestCityTo, nearestKnownElev } from '../engine/geo';
import type { GenerateOptions } from '../engine/planner';
import { coarseCountryFromCoords, tempUnitForCountry, unitForCountry } from '../engine/units';
import { categoryLabel, modeLabel, paceLabel, translate } from '../i18n';
import { isDesktopLayout } from '../layout';
import type {
  CityId,
  FocusRequest,
  LocaleCode,
  ParsedChip,
  PersonalStart,
  PlannedRoute,
  PlannedStop,
  PlanState,
  SheetState,
} from '../types';
import { loadPersonalStarts, storePersonalStarts } from './personalStarts';
import { routeOf, usePlanStore, withNewRoute } from './planStore';
import { useLiveRouteData, useLiveWeather } from './useLiveData';
import { useToast } from './useToast';

export interface LocMessage {
  text: string;
  fallbackCity?: CityId;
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
  /** The loop before "I'm behind", so Undo can put it back exactly. */
  undo: { extra: number; banned: Record<string, boolean>; stops: PlannedStop[] } | null;
  reason: string | null;
}

/**
 * Which panel is in front: the trip setup ("plan") or the itinerary
 * ("stops"). Desktop shows it as sidebar tabs; phone as the Plan sheet or
 * the Stops panel over the map.
 */
export type PanelView = 'plan' | 'stops';

/** Fields every "start a fresh loop from here" action resets. */
const FRESH_LOOP: Partial<PlanState> = {
  banned: {},
  rideName: null,
  extra: 0,
  describeNote: '',
  pendingCapNote: '',
};

/** Farther than this from every city's centre counts as "outside our cities". */
const MAX_CITY_DISTANCE_KM = 40;

/** GeolocationPositionError.PERMISSION_DENIED (a literal, so plain error objects work too). */
const GEO_PERMISSION_DENIED = 1;

const DEFAULT_ON_ROUTE: OnRouteState = { active: false, idx: 0, undo: null, reason: null };

interface PlanContextValue {
  state: PlanState;
  route: PlannedRoute;
  personalStarts: PersonalStart[];
  toastMessage: string;
  toastVisible: boolean;
  showToast: (message: string) => void;
  /** Change plan inputs and re-plan. Returns the new route. */
  applyPlanPatch: (patch: Partial<PlanState>, options?: PlanPatchOptions) => PlannedRoute;
  /** Change fields that don't affect the route (no re-plan). */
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
  selectCity: (city: CityId) => void;
  setLanguage: (lang: LocaleCode) => void;
  sheetState: SheetState;
  setSheetState: (state: SheetState) => void;
  panelView: PanelView;
  /** Show the trip setup; on phone optionally also set the sheet height. */
  showPlanView: (sheet?: SheetState) => void;
  goToStops: () => void;
  focus: FocusRequest | null;
  focusOnStop: (lat: number, lng: number, index: number, name?: string) => void;
  clearFocus: () => void;
  /** Stop highlighted in the itinerary (from a map pin or a row tap); -1 = start. */
  selectedStop: number | null;
  selectStop: (index: number | null) => void;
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
  clearParsedChip: (chip: ParsedChip) => void;
  refreshWeather: () => void;
}

export interface PlanPatchOptions extends GenerateOptions {
  /** Keep the map focused on the current stop instead of refitting the loop. */
  keepFocus?: boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

function chipLabel(lang: LocaleCode, minutesFallback: number, descriptor: DescribeDescriptor): string {
  switch (descriptor.kind) {
    case 'time':
      return `⏱ ${fmtDur(descriptor.minutes ?? minutesFallback)}`;
    case 'mode':
      return modeLabel(lang, descriptor.mode!);
    case 'interests':
      return (descriptor.interests ?? []).map((category) => categoryLabel(lang, category)).join(' + ');
    case 'pace':
      return paceLabel(lang, descriptor.pace!);
    case 'paid':
      return translate(lang, descriptor.paidPref === 'free' ? 'preferFree' : 'paidOk');
    case 'topo':
      return translate(lang, descriptor.topo === 'flat' ? 'tFlat' : descriptor.topo === 'balanced' ? 'tBal' : 'tHills');
  }
}

/** What clearing a "heard from your words" chip resets, per chip kind. */
const CHIP_DEFAULTS: Record<ParsedChip['kind'], Partial<PlanState>> = {
  time: { minutes: 90 },
  mode: { mode: 'bike' },
  interests: { interests: ['nature', 'art'], describeNote: '', pendingCapNote: '' },
  pace: { pace: 'balanced' },
  paid: { paidPref: 'free' },
  topo: { topo: 'balanced' },
};

function sameStopNames(a: PlannedStop[] | null, b: PlannedStop[] | null): boolean {
  const left = a ?? [];
  const right = b ?? [];
  return left.length === right.length && left.every((stop, index) => stop.name === right[index]!.name);
}

function outsideMessage(state: PlanState, near: { key: CityId; distKm: number }): LocMessage {
  const t = (key: string) => translate(state.lang, key);
  return {
    text: `${t('locOutside')} — ${t('nearestIs')} ${CITIES[near.key].name}, ~${fmtDist(state, near.distKm)} ${t('away')}.`,
    fallbackCity: near.key,
  };
}

export function PlanProvider({ children }: { children: ReactNode }) {
  const store = usePlanStore();
  const { state, stateRef, commit } = store;
  const toast = useToast();
  const showToast = toast.show;
  const { weatherSourceText, refreshWeather } = useLiveWeather(store);
  const { routingSourceText, blockageSourceText, routeDetailNote } = useLiveRouteData(store);

  const [personalStarts, setPersonalStarts] = useState<PersonalStart[]>(loadPersonalStarts);
  const [locMessage, setLocMessage] = useState<LocMessage | null>(null);
  const [locating, setLocating] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>('peek');
  const [panelView, setPanelView] = useState<PanelView>('plan');
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [addStartOpen, setAddStartOpen] = useState(false);
  const [notice, setNotice] = useState<ReplanNotice | null>(null);
  const [onRoute, setOnRoute] = useState<OnRouteState>(DEFAULT_ON_ROUTE);

  const applyPlanPatch = useCallback(
    (patch: Partial<PlanState>, options?: PlanPatchOptions) => {
      const previous = stateRef.current;
      const next = withNewRoute({ ...previous, ...patch }, previous, options);
      const route = routeOf(next);
      commit(next);
      setSelectedStop(null);
      if (!options?.keepFocus) setFocus(null);
      const extraChanged = 'extra' in patch && patch.extra !== previous.extra;
      if (extraChanged && next.extra > 0 && previous.route) {
        const dropped = previous.route.stops
          .map((stop) => stop.name)
          .filter((name) => !route.stops.some((stop) => stop.name === name));
        setNotice({
          kind: dropped.length ? 'dropped' : 'absorbed',
          dropped,
          backBy: fmtClock(backByMins(next, route)),
          minutes: next.minutes,
        });
      } else {
        // Any other re-plan (ride swap, shuffle, removing a stop…) makes the
        // "Re-planned / Absorbed" comparison stale.
        setNotice(null);
      }
      return route;
    },
    [stateRef, commit],
  );

  const setPlanFields = useCallback(
    (patch: Partial<PlanState>) => commit({ ...stateRef.current, ...patch }),
    [stateRef, commit],
  );

  // On route, the stops before `idx` are behind you. Hand them to the planner
  // as a fixed opening so any re-plan ("I'm behind", Undo, removing a stop,
  // a weather update) only changes the rest of the loop. Cleared when the
  // route ends. This doesn't re-plan by itself: the route already starts
  // with exactly these stops.
  useEffect(() => {
    const current = stateRef.current;
    const visited = onRoute.active ? routeOf(current).stops.slice(0, onRoute.idx) : [];
    const next = visited.length ? visited : null;
    if (sameStopNames(current.fixedPrefix, next)) return;
    commit({ ...current, fixedPrefix: next });
  }, [onRoute.active, onRoute.idx, stateRef, commit]);

  // Scrolling the panels into place is the layout's job (App), not state's.
  const goToStops = useCallback(() => setPanelView('stops'), []);

  const showPlanView = useCallback((sheet?: SheetState) => {
    setPanelView('plan');
    if (sheet) setSheetState(sheet);
  }, []);

  const focusOnStop = useCallback(
    (lat: number, lng: number, index: number, name?: string) => {
      if (onRoute.active || !stateRef.current.route) return;
      setFocus({ lat, lng, index, name });
      setSelectedStop(index);
      if (!isDesktopLayout()) {
        // Phone: get the panels out of the way so the focused stop is visible.
        setPanelView('plan');
        setSheetState('minimized');
      }
    },
    [onRoute.active, stateRef],
  );

  const clearFocus = useCallback(() => setFocus(null), []);

  const updatePersonalStarts = useCallback((update: (current: PersonalStart[]) => PersonalStart[]) => {
    setPersonalStarts((current) => {
      const next = update(current);
      storePersonalStarts(next);
      return next;
    });
  }, []);

  const savePersonalStart = useCallback(
    (start: PersonalStart) => updatePersonalStarts((current) => [start, ...current]),
    [updatePersonalStarts],
  );

  const deletePersonalStart = useCallback(
    (id: string) => {
      updatePersonalStarts((current) => current.filter((start) => start.id !== id));
      if (stateRef.current.customStartId === id) applyPlanPatch({ customStart: null, customStartId: null });
    },
    [updatePersonalStarts, applyPlanPatch, stateRef],
  );

  const selectCity = useCallback(
    (city: CityId) => {
      if (!CITIES[city]) return;
      setLocMessage(null);
      applyPlanPatch({ ...FRESH_LOOP, city, startIdx: 0, customStart: null, customStartId: null, shuffle: 0 });
    },
    [applyPlanPatch],
  );

  const applySavedStart = useCallback(
    (start: PersonalStart) => {
      const near = nearestCityTo(start.lat, start.lng);
      if (near.distKm > MAX_CITY_DISTANCE_KM) {
        setLocMessage(outsideMessage(stateRef.current, near));
        return;
      }
      setLocMessage(null);
      applyPlanPatch({
        ...FRESH_LOOP,
        city: near.key,
        customStart: { lat: start.lat, lng: start.lng, elev: nearestKnownElev(near.key, start.lat, start.lng), label: start.name },
        customStartId: start.id,
      });
      showToast(`📍 ${start.name} — ${CITIES[near.key].name}`);
    },
    [applyPlanPatch, showToast, stateRef],
  );

  /**
   * Pick units from where the user is. Temperature always follows location;
   * a manual distance choice is kept (a UK user can pick miles and still
   * get Celsius).
   */
  const applyAutoUnit = useCallback(
    (lat: number, lng: number) => {
      const current = stateRef.current;
      const country = coarseCountryFromCoords(lat, lng);
      const tempUnit = tempUnitForCountry(country) ?? current.tempUnit;
      const unitCountry = country ?? current.unitCountry;
      if (current.unitManual) {
        if (tempUnit !== current.tempUnit || unitCountry !== current.unitCountry) setPlanFields({ tempUnit, unitCountry });
        return;
      }
      const unit = unitForCountry(country);
      if (!unit) return;
      setPlanFields({ unit, tempUnit, unitCountry, unitSource: 'location' });
      if (unit !== current.unit) showToast(translate(current.lang, unit === 'mi' ? 'unitsSetMilesLoc' : 'unitsSetKmLoc'));
    },
    [setPlanFields, showToast, stateRef],
  );

  const requestMyLocation = useCallback(() => {
    const current = stateRef.current;
    const t = (key: string) => translate(stateRef.current.lang, key);
    if (!navigator.geolocation?.getCurrentPosition) {
      setLocMessage({ text: t('locUnsupported') });
      return;
    }
    setPlanFields({ prevStartIdx: current.startIdx });
    setLocating(true);
    setLocMessage({ text: t('locating') });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const { latitude: lat, longitude: lng } = position.coords;
        applyAutoUnit(lat, lng);
        const near = nearestCityTo(lat, lng);
        if (near.distKm > MAX_CITY_DISTANCE_KM) {
          setLocMessage(outsideMessage(stateRef.current, near));
          return;
        }
        applyPlanPatch({
          ...FRESH_LOOP,
          city: near.key,
          customStart: { lat, lng, elev: nearestKnownElev(near.key, lat, lng) },
          customStartId: null,
        });
        setLocMessage({ text: `📍 ${t('usingLoc')} — ${CITIES[near.key].name}` });
        showToast(`📍 ${t('myLocation')} — ${CITIES[near.key].name}`);
      },
      (error) => {
        setLocating(false);
        setLocMessage({ text: t(error?.code === GEO_PERMISSION_DENIED ? 'locDenied' : 'locUnavailable') });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }, [applyAutoUnit, applyPlanPatch, setPlanFields, showToast, stateRef]);

  const setLanguage = useCallback((lang: LocaleCode) => applyPlanPatch({ lang }), [applyPlanPatch]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  const applyDescribe = useCallback(
    (raw: string) => {
      const result = parseDescribeText(raw);
      const current = stateRef.current;
      const parsed: ParsedChip[] = result.descriptors.map((descriptor) => ({
        kind: descriptor.kind,
        label: chipLabel(current.lang, current.minutes, descriptor),
      }));
      applyPlanPatch({
        ...result.updates,
        parsed,
        describeNote: result.pendingCapNote,
        pendingCapNote: result.pendingCapNote,
      });
      showToast(
        parsed.length
          ? 'Filled in from your words — check the chips, then Plan my loop'
          : "Couldn't pick that up — try '90 min, bike, art and parks'",
      );
    },
    [applyPlanPatch, showToast, stateRef],
  );

  const clearParsedChip = useCallback(
    (chip: ParsedChip) => {
      const current = stateRef.current;
      applyPlanPatch({ ...CHIP_DEFAULTS[chip.kind], parsed: current.parsed.filter((item) => item !== chip) });
    },
    [applyPlanPatch, stateRef],
  );

  const localizers = useMemo(
    () => ({
      t: (key: string) => translate(state.lang, key),
      catLabel: (key: PlanState['interests'][number]) => categoryLabel(state.lang, key),
      modeLabel: (key: PlanState['mode']) => modeLabel(state.lang, key),
      paceLabel: (key: PlanState['pace']) => paceLabel(state.lang, key),
    }),
    [state.lang],
  );

  const value = useMemo<PlanContextValue>(
    () => ({
      state,
      route: routeOf(state),
      personalStarts,
      toastMessage: toast.message,
      toastVisible: toast.visible,
      showToast,
      applyPlanPatch,
      setPlanFields,
      ...localizers,
      fmtDist: (km: number) => fmtDist(state, km),
      fmtDistAlt: (km: number) => fmtDistAlt(state, km),
      fmtDistDual: (km: number) => fmtDistDual(state, km),
      fmtSpeed: (kmh: number) => fmtSpeed(state, kmh),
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
      panelView,
      showPlanView,
      goToStops,
      focus,
      focusOnStop,
      clearFocus,
      selectedStop,
      selectStop: setSelectedStop,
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
    }),
    [
      state,
      personalStarts,
      toast.message,
      toast.visible,
      showToast,
      applyPlanPatch,
      setPlanFields,
      localizers,
      locMessage,
      locating,
      requestMyLocation,
      applySavedStart,
      savePersonalStart,
      deletePersonalStart,
      selectCity,
      setLanguage,
      sheetState,
      panelView,
      showPlanView,
      goToStops,
      focus,
      focusOnStop,
      clearFocus,
      selectedStop,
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
    ],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const value = useContext(PlanContext);
  if (!value) throw new Error('usePlan must be used inside PlanProvider');
  return value;
}

/** The whole context value, for helpers that take "the plan" as one argument. */
export type Plan = PlanContextValue;
