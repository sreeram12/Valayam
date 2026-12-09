import type { ModeId, PlannedRoute } from '../types';

interface RoutingResponse {
  routes?: { geometry?: { coordinates?: [number, number][] } }[];
}

interface OverpassResponse {
  elements?: unknown[];
}

export async function fetchRealRouting(route: PlannedRoute, mode: ModeId): Promise<[number, number][] | null> {
  const pointsArr = [route.start, ...route.stops, route.start];
  if (pointsArr.length < 2) return null;
  const coordString = pointsArr.map((point) => `${point.lng},${point.lat}`).join(';');
  const service = mode === 'walk' ? 'routed-foot' : 'routed-bike';
  const url = `https://routing.openstreetmap.de/${service}/route/v1/driving/${coordString}?overview=full&geometries=geojson&steps=false`;
  const response = await fetch(url);
  if (!response.ok) return null;
  const json = (await response.json()) as RoutingResponse;
  const coordinates = json.routes?.[0]?.geometry?.coordinates;
  if (!coordinates || coordinates.length <= 4) return null;
  const valid = coordinates.every(
    (pair) =>
      Array.isArray(pair) &&
      pair.length === 2 &&
      Number.isFinite(pair[0]) &&
      Number.isFinite(pair[1]),
  );
  return valid ? coordinates : null;
}

export function routingServiceName(mode: ModeId): string {
  return mode === 'walk' ? 'routed-foot' : 'routed-bike';
}

export async function checkOverpassBlockages(route: PlannedRoute): Promise<string> {
  const points = [route.start, ...route.stops];
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const bbox = `${Math.min(...lats) - 0.01},${Math.min(...lngs) - 0.01},${Math.max(...lats) + 0.01},${Math.max(...lngs) + 0.01}`;
  const query = `[out:json][timeout:8];(way[highway=construction](${bbox});way[access=no][highway](${bbox}););out 5;`;
  const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(`overpass ${response.status}`);
  const json = (await response.json()) as OverpassResponse;
  const count = (json.elements || []).length;
  return count
    ? `Live OSM check: ${count} mapped construction / closed way(s) in this area — check legs in Google Maps before you go`
    : 'Live OSM check done: no mapped construction in OpenStreetMap for this area — still Not verified for unmapped closures';
}
