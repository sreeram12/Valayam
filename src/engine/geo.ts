import { elevAt, legClimbAt } from './realElevation';
import { CITIES, MODES } from '../data/cities';
import type { CityId, Coordinates, CustomStart, LegInfo, ModeId, Place, PlanState, PlannedRoute, StartingPoint } from '../types';
import { weatherSpeedFactor } from './weather';

export function haversine(a: Coordinates, b: Coordinates): number {
  const radius = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * radius * Math.asin(Math.sqrt(s));
}

export function currentStart(state: PlanState, myLocationLabel = 'My location'): StartingPoint | CustomStart {
  if (state.customStart) {
    return {
      label: state.customStart.label || myLocationLabel,
      lat: state.customStart.lat,
      lng: state.customStart.lng,
      elev: state.customStart.elev,
      custom: true,
    };
  }
  return CITIES[state.city].starts[state.startIdx]!;
}

export function cityCenter(key: CityId): Coordinates {
  const city = CITIES[key];
  const points: Coordinates[] = [...city.starts, ...city.pois];
  let lat = 0;
  let lng = 0;
  points.forEach((point) => {
    lat += point.lat;
    lng += point.lng;
  });
  return { lat: lat / points.length, lng: lng / points.length };
}

export function nearestCityTo(lat: number, lng: number): { key: CityId; distKm: number } {
  let best: CityId = 'sf';
  let bestDistance = Infinity;
  const point = { lat, lng };
  (Object.keys(CITIES) as CityId[]).forEach((key) => {
    const distance = haversine(point, cityCenter(key));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = key;
    }
  });
  return { key: best, distKm: bestDistance };
}

export function nearestKnownElev(key: CityId, lat: number, lng: number): number {
  const city = CITIES[key];
  let bestElev: number | null = null;
  let bestDistance = Infinity;
  const point = { lat, lng };
  [...city.starts, ...city.pois].forEach((candidate) => {
    const distance = haversine(point, candidate);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestElev = candidate.elev;
    }
  });
  return bestElev || 10;
}

const UPHILL_COEFF: Record<ModeId, number> = { walk: 0.14, bike: 0.2, ebike: 0.06, scooter: 0.15 };

export function isExposed(place: Place): boolean {
  return place.cats.indexOf('views') >= 0 || place.cats.indexOf('nature') >= 0;
}

export function isSheltered(place: Place): boolean {
  return (place.cats.indexOf('art') >= 0 || place.cats.indexOf('history') >= 0 || place.cats.indexOf('food') >= 0) && !isExposed(place);
}

export function legInfo(state: PlanState, a: Coordinates & { name?: string; label?: string }, b: Place | StartingPoint | CustomStart, modeKey: ModeId): LegInfo {
  const distKm = haversine(a, b);
  let streetKm = distKm * 1.35;
  // Heights: real where known (by this plan's snapshot), else the dataset's.
  const seq = state.elevSeq ?? 0;
  const elevDiff = elevAt(b, seq) - elevAt(a, seq);
  const realLeg = legClimbAt(modeKey, a, b, seq);
  let totalGain: number;
  let grade: number;
  if (realLeg) {
    // Measured along this leg's actual streets.
    totalGain = realLeg.gain;
    grade = (elevDiff < 0 ? -1 : 1) * realLeg.maxGrade;
  } else {
    // Estimate: the height difference plus an allowance for ups and downs on the way.
    totalGain = Math.max(0, elevDiff) + Math.round(distKm * 6);
    grade = distKm > 0.05 ? (elevDiff / (distKm * 1000)) * 100 : 0;
  }
  const absGrade = Math.abs(grade);
  const base = (streetKm / MODES[modeKey].speed) * 60 / weatherSpeedFactor(state, modeKey);
  const coeff = UPHILL_COEFF[modeKey] || 0.12;
  const topoMult = state.topo === 'flat' ? 1.7 : state.topo === 'hills' ? 0.45 : 1;
  const hillMins = totalGain * coeff * topoMult;
  let mins = base + hillMins;
  const steepLabel = absGrade < 2 ? 'Flat' : absGrade < 4 ? 'Gentle' : absGrade < 7 ? 'Steep' : absGrade < 10 ? 'Very steep' : 'Extreme — consider e-bike';
  const blockedKey = ('name' in b && b.name) || ('label' in b && b.label) || '';
  const blocked =
    !!blockedKey &&
    Object.prototype.hasOwnProperty.call(state.blocked, blockedKey) &&
    !!state.blocked[blockedKey];
  let detourMins = 0;
  let detourKm = 0;
  if (blocked) {
    detourKm = streetKm * 0.42;
    detourMins = mins * 0.42 + 4;
    mins += detourMins;
    streetKm += detourKm;
  }
  return {
    dist: distKm,
    streetKm,
    mins,
    baseMins: base,
    hillMins,
    elevDiff,
    gain: totalGain,
    grade,
    absGrade,
    steepLabel,
    blocked,
    detourMins,
    detourKm,
  };
}

export function travelMins(distKm: number, speed: number): number {
  return (distKm * 1.35) / speed * 60;
}

export function gridPath(a: Coordinates, b: Coordinates, legIdx: number, blocked: boolean): [number, number][] {
  const dist = haversine(a, b);
  const steps = Math.max(3, Math.min(16, Math.round(dist / 0.14)));
  const points: [number, number][] = [[a.lng, a.lat]];
  let currentLat = a.lat;
  let currentLng = a.lng;
  for (let step = 1; step <= steps; step++) {
    const targetLat = a.lat + ((b.lat - a.lat) * step) / steps;
    const targetLng = a.lng + ((b.lng - a.lng) * step) / steps;
    if (blocked && step === Math.floor(steps / 2)) {
      const midLat = (a.lat + b.lat) / 2;
      const midLng = (a.lng + b.lng) / 2;
      const perpLat = -(b.lng - a.lng) * 0.45;
      const perpLng = (b.lat - a.lat) * 0.45;
      points.push([midLng + perpLng, midLat + perpLat]);
    }
    if ((legIdx + step) % 2 === 0) {
      points.push([targetLng, currentLat]);
      if (targetLat !== currentLat || step === steps) points.push([targetLng, targetLat]);
    } else {
      points.push([currentLng, targetLat]);
      if (targetLng !== currentLng || step === steps) points.push([targetLng, targetLat]);
    }
    currentLat = targetLat;
    currentLng = targetLng;
  }
  points.push([b.lng, b.lat]);
  return points;
}

export function detailedCoords(route: PlannedRoute): [number, number][] {
  // The way home bends through returnVia (if any); both halves belong to the last leg.
  const pointsArr: Coordinates[] = [route.start, ...route.stops, ...(route.returnVia ? [route.returnVia] : []), route.start];
  const output: [number, number][] = [];
  for (let i = 0; i < pointsArr.length - 1; i++) {
    const leg = route.legs[Math.min(i, route.legs.length - 1)];
    const segment = gridPath(pointsArr[i]!, pointsArr[i + 1]!, i, !!(leg?.info.blocked));
    segment.forEach((coordinate, index) => {
      if (output.length && index === 0) return;
      output.push(coordinate);
    });
  }
  return output.length ? output : [[route.start.lng, route.start.lat]];
}
