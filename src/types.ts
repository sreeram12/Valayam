export type CategoryId = 'nature' | 'art' | 'history' | 'food' | 'architecture' | 'views';
export type ModeId = 'walk' | 'bike' | 'ebike' | 'scooter';
export type PaceId = 'stops' | 'balanced' | 'moving';
export type CityId =
  | 'sf' | 'paris' | 'nyc' | 'london' | 'rome' | 'barcelona' | 'amsterdam' | 'tokyo'
  | 'la' | 'chicago' | 'boston' | 'seattle' | 'dc' | 'miami' | 'vegas' | 'neworleans'
  | 'austin' | 'sandiego';
export type LocaleCode = 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ja' | 'zh';
export type UnitSystem = 'km' | 'mi';
export type TempUnit = 'C' | 'F';
export type PaidPreference = 'free' | 'paid';
export type TopoPreference = 'flat' | 'balanced' | 'hills';
export type WeatherMode = 'live' | 'clear' | 'rain' | 'wind';
export type WeatherCondition = 'clear' | 'rain' | 'wind' | 'storm';
export type VisitKind = 'ticketed-indoor' | 'free-indoor' | 'outdoor' | 'food' | 'scenic-ride';
export type StopMode = 'entry' | 'passby';

export interface Category {
  label: string;
  color: string;
}

export interface Mode {
  label: string;
  speed: number;
  gmode: string;
  icon: string;
}

export interface Pace {
  label: string;
  short: string;
  ratio: string;
  desc: string;
  stayScale: number;
  distPenalty: number;
  stayPenalty: number;
  scenicBonus: number;
  flowBonus: number;
  maxStops: number;
}

export interface Coordinates {
  lat: number;
  lng: number;
  elev?: number;
}

export interface Place extends Coordinates {
  name: string;
  elev: number;
  cats: CategoryId[];
  /** Legacy/base stay minutes retained from the vanilla data model. */
  mins: number;
  visitTypicalMin: number;
  visitQuickMin: number;
  entryCost: number;
  visitKind: VisitKind;
  costNote?: string;
  ticketUrl?: string;
  address: string;
  blurb: string;
}

export interface StartingPoint extends Coordinates {
  label: string;
  address: string;
  elev: number;
}

export interface CustomStart extends Coordinates {
  label?: string;
  custom?: true;
}

export interface City {
  name: string;
  country: string;
  starts: StartingPoint[];
  pois: Place[];
}

export interface PersonalStart {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface DwellPlan {
  mode: StopMode;
  dwell: number;
  label: string;
  reason?: 'free' | 'pace' | 'time';
}

export interface LegInfo {
  dist: number;
  streetKm: number;
  mins: number;
  baseMins: number;
  hillMins: number;
  elevDiff: number;
  gain: number;
  grade: number;
  absGrade: number;
  steepLabel: string;
  blocked: boolean;
  detourMins: number;
  detourKm: number;
}

export interface PlannedStop extends Place {
  effMins: number;
  dwellMins: number;
  rawMins: number;
  stopMode: StopMode;
  visitLabel: string;
  downgradeReason: DwellPlan['reason'] | null;
  entryCostCharged: number;
}

export interface RouteLeg {
  from: string;
  to: string;
  dist: number;
  mins: number;
  info: LegInfo;
}

export interface WeatherInfo {
  cond: WeatherCondition;
  label: string;
  temp?: number;
  windKmh?: number;
  precip?: number;
  source: string;
}

export interface PlanRequest {
  city: CityId;
  start: StartingPoint | CustomStart;
  mode: ModeId;
  minutes: number;
  pace: PaceId;
  paidPref: PaidPreference;
  interests: CategoryId[];
}

export interface PlannedRoute {
  start: StartingPoint | CustomStart;
  stops: PlannedStop[];
  legs: RouteLeg[];
  moveMins: number;
  stayMins: number;
  elevGain: number;
  maxGrade: number;
  weather: WeatherInfo;
  totalMins: number;
  distKm: number;
  budget: number;
  pace: PaceId;
  entryCostTotal: number;
  /**
   * Where the way home bends through, when going straight back would retrace
   * the way out (e.g. a single stop). Not a stop: it only shapes the route,
   * and the final leg's time and distance already include it.
   */
  returnVia?: Coordinates & { name: string };
}

export interface ParsedChip {
  kind: 'time' | 'mode' | 'interests' | 'pace' | 'paid' | 'topo';
  label: string;
}

export interface PlanState {
  city: CityId;
  startIdx: number;
  mode: ModeId;
  minutes: number;
  pace: PaceId;
  unit: UnitSystem;
  tempUnit: TempUnit;
  unitManual: boolean;
  unitSource: 'locale' | 'location';
  unitCountry: string | null;
  interests: CategoryId[];
  extra: number;
  /** Name of a scenic ride swapped in via the alternate-option card, or null.
   * Rides never enter the candidate pool; this is the only way one joins a loop. */
  rideName: string | null;
  banned: Record<string, boolean>;
  /**
   * On route: the stops already visited, in order. Re-plans keep them as the
   * loop's fixed opening and re-plan only what comes after. null = none.
   */
  fixedPrefix: PlannedStop[] | null;
  shuffle: number;
  route: PlannedRoute | null;
  weatherMode: WeatherMode;
  topo: TopoPreference;
  blocked: Record<string, boolean>;
  liveWeather: WeatherInfo | null;
  liveWeatherStatus: string;
  /**
   * Which snapshot of real heights the planner uses (engine/realElevation).
   * Advances only at explicit refreshes, so loop options stay stable.
   */
  elevSeq?: number;
  routeSeq: number;
  realRouteCoords: [number, number][] | null;
  lang: LocaleCode;
  planned: boolean;
  customStart: CustomStart | null;
  customStartId: string | null;
  prevStartIdx: number;
  paidPref: PaidPreference;
  startTime: string;
  describeNote: string;
  pendingCapNote: string;
  parsed: ParsedChip[];
}

export interface FocusRequest {
  lat: number;
  lng: number;
  index: number;
  name?: string;
}

export interface CategoryFit {
  count: number;
  level: 'plenty' | 'limited' | 'none';
}
