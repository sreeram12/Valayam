import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CITIES } from '../data/cities';
import { parseDescribeText, type DescribeDescriptor } from '../engine/describe';
import { backByMins, fmtClock, fmtDist, fmtDistAlt, fmtDistDual, fmtDur, fmtSpeed } from '../engine/format';
import { nearestCityTo, nearestKnownElev } from '../engine/geo';
import type { GenerateOptions } from '../engine/planner';
import { coarseCountryFromCoords, tempUnitForCountry, unitForCountry } from '../engine/units';
import { categoryLabel, modeLabel, paceLabel, translate } from '../i18n';
import { getCurrentLocation, locationErrorKey } from '../native/location';
import type {
  CityId,
  FocusRequest,
  LocaleCode,
  ParsedChip,
  PersonalStart,
  PlannedRoute,
  PlannedStop,
  PlanState,
} from '../types';
import { loadPersonalStarts, storePersonalStarts } from './personalStarts';
import { routeOf, usePlanStore, withNewRoute } from './planStore';
import { readStored, STORAGE_KEYS, writeStored } from './storage';
import { useLiveRouteData, useLiveWeather } from './useLiveData';
import { useRealElevation } from './useRealElevation';
import { useToast } from './useToast';

export interface LocMessage {
  text: string;
  /**
   * What the message is about, so the UI can pick the right card:
   * progress or success ('status'), a failed location request ('error'),
   * or a position outside every city we cover ('outside').
   */
  kind: 'status' | 'error' | 'outside';
  fallbackCity?: CityId;
  /** 'outside' only: how far away the nearest covered city is. */
  distKm?: number;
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
 * Which screen is in front: the trip setup ("plan"), the loop suggestions
 * ("results") or one loop's stop-by-stop timeline ("details"). Phone shows
 * them as full screens over the map; desktop as sidebar tabs. On the loop
 * (onRoute.active) and the first-launch Welcome sit above all three.
 */
export type Screen = 'plan' | 'results' | 'details';

/** Has this device seen the first-launch Welcome screen? */
export function loadWelcomeSeen(): boolean {
  return readStored(STORAGE_KEYS.welcomeSeen) === '1';
}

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
  screen: Screen;
  showPlanView: () => void;
  showResults: () => void;
  showDetails: () => void;
  /** False until the first-launch Welcome has been dismissed on this device. */
  welcomeSeen: boolean;
  finishWelcome: () => void;
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
  startPickerOpen: boolean;
  setStartPickerOpen: (open: boolean) => void;
  /** The loop options Results offers besides the selected one (drawn faint on the map). */
  altRoutes: PlannedRoute[];
  setAltRoutes: (routes: PlannedRoute[]) => void;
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
    kind: 'outside',
    fallbackCity: near.key,
    distKm: near.distKm,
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
  const [screen, setScreen] = useState<Screen>('plan');
  const [welcomeSeen, setWelcomeSeen] = useState(loadWelcomeSeen);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [startPickerOpen, setStartPickerOpen] = useState(false);
  const [altRoutes, setAltRoutes] = useState<PlannedRoute[]>([]);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [addStartOpen, setAddStartOpen] = useState(false);
  const [notice, setNotice] = useState<ReplanNotice | null>(null);
  const [onRoute, setOnRoute] = useState<OnRouteState>(DEFAULT_ON_ROUTE);
  useRealElevation(store, screen, onRoute.active);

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
  const showPlanView = useCallback(() => setScreen('plan'), []);
  const showResults = useCallback(() => setScreen('results'), []);
  const showDetails = useCallback(() => setScreen('details'), []);

  const finishWelcome = useCallback(() => {
    writeStored(STORAGE_KEYS.welcomeSeen, '1');
    setWelcomeSeen(true);
  }, []);

  const focusOnStop = useCallback(
    (lat: number, lng: number, index: number, name?: string) => {
      if (onRoute.active || !stateRef.current.route) return;
      setFocus({ lat, lng, index, name });
      setSelectedStop(index);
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
    setPlanFields({ prevStartIdx: current.startIdx });
    setLocating(true);
    setLocMessage({ text: t('locating'), kind: 'status' });
    getCurrentLocation().then(
      ({ lat, lng }) => {
        setLocating(false);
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
        setLocMessage({ text: `📍 ${t('usingLoc')} — ${CITIES[near.key].name}`, kind: 'status' });
        showToast(`📍 ${t('myLocation')} — ${CITIES[near.key].name}`);
      },
      (error: unknown) => {
        setLocating(false);
        setLocMessage({ text: t(locationErrorKey(error)), kind: 'error' });
      },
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
      screen,
      showPlanView,
      showResults,
      showDetails,
      welcomeSeen,
      finishWelcome,
      filtersOpen,
      setFiltersOpen,
      startPickerOpen,
      setStartPickerOpen,
      altRoutes,
      setAltRoutes,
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
      screen,
      showPlanView,
      showResults,
      showDetails,
      welcomeSeen,
      finishWelcome,
      filtersOpen,
      startPickerOpen,
      altRoutes,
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
