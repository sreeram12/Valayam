import { useEffect, useRef, useState } from 'react';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import { detailedCoords } from '../engine/geo';
import { webglSupported } from '../map/config';
import { createMap, maplibregl } from '../map/createMap';
import { usePlan } from '../state/PlanContext';
import { useAltRouteGeometry } from '../state/useLiveData';
import { readStored, STORAGE_KEYS, writeStored } from '../state/storage';
import type { PlannedRoute } from '../types';
import { MAP_COVER_EVENT } from './mapShared';
import styles from './MapView.module.css';
import { isDesktopLayout } from '../layout';


const FOCUS_ZOOM = 15;
/** Route colours come from the theme tokens (they change with dark mode). */
function token(name: string, fallback: string): string {
  if (typeof window === 'undefined' || !window.getComputedStyle) return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
const routeColour = () => token('--color-route', '#00766B');
const ALT_COLOUR = '#9AA59E';

/** Straight lines start → stops (→ bend home) → start: an honest sketch of a loop not yet routed. */
function sketchCoords(route: PlannedRoute): [number, number][] {
  const points = [route.start, ...route.stops, ...(route.returnVia ? [route.returnVia] : []), route.start];
  return points.map((point) => [point.lng, point.lat]);
}

/** Plan frames this far around the start (km), whatever the time picked. */
const PLAN_FRAME_KM = 1.6;

/** A circle polygon (64 points) of `radiusKm` around a point: the area the Plan map frames. */
function circlePolygon(lng: number, lat: number, radiusKm: number): Feature<Polygon> {
  const ring: [number, number][] = [];
  const latR = radiusKm / 110.574;
  const lngR = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    ring.push([lng + lngR * Math.cos(angle), lat + latR * Math.sin(angle)]);
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} };
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
/** Show the schematic diagram if the basemap style hasn't loaded by then. */
const LOAD_TIMEOUT_MS = 12000;

/**
 * Padding that keeps the route inside the part of the map you can see.
 * Desktop: the sidebar sits beside the map, so a plain margin. Phone: the
 * top bar, route pill and the Plan sheet / Stops panel cover the map, so
 * fit the loop into the strip between them.
 */
function visiblePadding(): maplibregl.PaddingOptions {
  if (isDesktopLayout()) return { top: 48, bottom: 48, left: 48, right: 48 };
  const h = window.innerHeight;
  // Each screen marks what lies over the map: sheets and cards at the bottom
  // (data-map-cover), the top bar or banner at the top.
  let coveredFrom = h;
  document.querySelectorAll<HTMLElement>('.stage [data-map-cover]').forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height > 0) coveredFrom = Math.min(coveredFrom, rect.top);
  });
  let topCover = 0;
  document.querySelectorAll<HTMLElement>('.stage .v2-topbar, .stage .onloop-banner').forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height > 0) topCover = Math.max(topCover, rect.bottom);
  });
  const top = Math.max(48, topCover + 24);
  const bottom = Math.max(24, h - coveredFrom + 24);
  // Never squeeze the visible strip below ~100px; MapLibre rejects padding larger than the map.
  return { top: Math.min(top, h - 140), bottom: Math.max(16, Math.min(bottom, h - top - 100)), left: 32, right: 32 };
}

/** 3D tilts the map and raises the buildings; 2D is flat, north-up, and can't be tilted or turned by accident. */
type MapViewMode = '2d' | '3d';
const PITCH_3D = 55;
const BUILDINGS_3D_LAYER = 'building-3d';

/**
 * Calmer gestures than MapLibre's defaults: panning glides to a stop
 * instead of flinging, and the wheel and trackpad zoom in smaller steps.
 */
function smoothGestures(map: maplibregl.Map) {
  map.dragPan.enable({ linearity: 0.2, easing: (t: number) => 1 - (1 - t) ** 3, deceleration: 3200, maxSpeed: 1000 });
  map.scrollZoom.enable();
  map.scrollZoom.setWheelZoomRate(1 / 650);
  map.scrollZoom.setZoomRate(1 / 160);
  map.touchZoomRotate.enable();
}

/** Apply a view mode: pitch, buildings and which gestures may tilt or turn the map. */
function applyViewMode(map: maplibregl.Map, mode: MapViewMode, animate: boolean) {
  const is3d = mode === '3d';
  if (map.getLayer(BUILDINGS_3D_LAYER)) map.setLayoutProperty(BUILDINGS_3D_LAYER, 'visibility', is3d ? 'visible' : 'none');
  map.setMaxPitch(is3d ? 70 : 0);
  if (is3d) {
    map.dragRotate.enable();
    map.touchPitch.enable();
    map.touchZoomRotate.enableRotation();
    map.keyboard.enableRotation();
  } else {
    map.dragRotate.disable();
    map.touchPitch.disable();
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
  }
  const camera = { pitch: is3d ? PITCH_3D : 0, bearing: is3d ? map.getBearing() : 0 };
  if (animate) map.easeTo({ ...camera, duration: 600 });
  else map.jumpTo(camera);
}

export default function MapView() {
  const { state, route, focus, screen, onRoute, altRoutes, selectedStop, selectStop, t } = usePlan();
  const [viewMode, setViewMode] = useState<MapViewMode>(() => (readStored(STORAGE_KEYS.mapView) === '3d' ? '3d' : '2d'));
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const altGeometry = useAltRouteGeometry(altRoutes, state.mode, !!state.realRouteCoords);
  // Plan shows only the start; the loop appears from Results on.
  const showLoop = onRoute.active || screen !== 'plan';
  // What the camera last framed: it only reframes when that changes, so
  // picking a time on Plan never moves the map.
  const lastFitKeyRef = useRef('');
  const lastCoordsRef = useRef<number[][] | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const mapLoadedRef = useRef(false);
  const [fallback, setFallback] = useState<PlannedRoute | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;
  // Read (not reacted to) when route data lands: a focused stop keeps the
  // camera instead of refitting. Focus changes have their own effect below.
  const focusRef = useRef(focus);
  focusRef.current = focus;
  // Marker click handlers outlive renders; read the latest action through a ref.
  const selectStopRef = useRef(selectStop);
  selectStopRef.current = selectStop;

  // Create the map once. Any failure (no WebGL, constructor throw, style
  // error before load) falls back to the schematic diagram, as before.
  useEffect(() => {
    const mapElement = mapRef.current;
    if (!mapElement) return;
    if (!webglSupported()) {
      setFallback(routeRef.current);
      return;
    }
    let map: maplibregl.Map | null = null;
    let destroyed = false;
    try {
      map = createMap({
        container: mapElement,
        center: [routeRef.current.start.lng, routeRef.current.start.lat],
        zoom: 12,
      });
    } catch {
      setFallback(routeRef.current);
      return;
    }
    mapInstanceRef.current = map;
    // MapLibre reports recoverable problems (a missing glyph range, one
    // failed tile) through the same 'error' event as fatal ones, so an
    // error must NOT tear the map down — an earlier version did exactly
    // that and showed the fallback diagram everywhere. Record the first
    // error on the container for diagnosis and keep going; the diagram
    // is only for no-WebGL, a constructor throw, or a style that never
    // finishes loading at all.
    map.on('error', (event) => {
      if (!mapElement.dataset.mapError) {
        const message = event?.error?.message ?? 'unknown map error';
        mapElement.dataset.mapError = String(message).slice(0, 200);
      }
    });
    const loadTimeout = window.setTimeout(() => {
      if (!destroyed && !mapLoadedRef.current) setFallback(routeRef.current);
    }, LOAD_TIMEOUT_MS);
    map.on('load', () => {
      mapLoadedRef.current = true;
      window.clearTimeout(loadTimeout);
      // Explicitly on (they are defaults) so no handler state can
      // silently leave the map un-zoomable.
      if (!map) return;
      smoothGestures(map);
      applyViewMode(map, viewModeRef.current, false);
    });
    if (isDesktopLayout()) {
      map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'bottom-right');
    }
    return () => {
      destroyed = true;
      window.clearTimeout(loadTimeout);
      mapLoadedRef.current = false;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      try {
        map?.remove();
      } catch {
        // Ignore teardown errors.
      }
      mapInstanceRef.current = null;
    };
  }, []);

  // Sync route geometry, the "you" overlay, the other loop
  // options and the markers whenever the plan (or fetched geometry) changes.
  useEffect(() => {
    if (fallback) {
      // Keep the fallback diagram showing the current route.
      setFallback(route);
      return;
    }
    const map = mapInstanceRef.current;
    if (!map) return;

    const applyData = () => {
      if (!mapInstanceRef.current) return;
      const coords = state.realRouteCoords ?? detailedCoords(route);
      const line = (points: [number, number][]): Feature<LineString> => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: points },
        properties: {},
      });
      const setSource = (id: string, data: Feature | FeatureCollection) => {
        const source = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
        if (source) {
          source.setData(data);
          return false;
        }
        map.addSource(id, { type: 'geojson', data });
        return true;
      };

      // Plan (and "nothing fits") frames the neighbourhood around the start,
      // the same size whatever the time.
      const ring = circlePolygon(route.start.lng, route.start.lat, PLAN_FRAME_KM);

      // The other loop options, faint grey under the selected one: on real
      // streets once routed, until then a dashed sketch straight between
      // their stops (never a made-up street path).
      const altData: FeatureCollection = {
        type: 'FeatureCollection',
        features: showLoop
          ? altRoutes.map((alt) => {
              const streets = altGeometry(alt);
              const feature = line(streets ?? sketchCoords(alt));
              feature.properties = { routed: !!streets };
              return feature;
            })
          : [],
      };
      if (setSource('alts', altData)) {
        map.addLayer({
          id: 'alt-lines',
          type: 'line',
          source: 'alts',
          filter: ['==', ['get', 'routed'], true],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ALT_COLOUR, 'line-width': 4, 'line-opacity': 0.6 },
        });
        map.addLayer({
          id: 'alt-sketch',
          type: 'line',
          source: 'alts',
          filter: ['==', ['get', 'routed'], false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ALT_COLOUR, 'line-width': 3, 'line-opacity': 0.55, 'line-dasharray': [1.5, 2] },
        });
      }

      if (setSource('route', showLoop ? line(coords) : EMPTY)) {
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': routeColour(), 'line-width': 5, 'line-opacity': 0.95 },
        });
      }

      const isCustomStart = 'custom' in route.start && route.start.custom;
      const youGeoJson: Feature<Point> = {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [route.start.lng, route.start.lat] },
        properties: {},
      };
      if (setSource('you', isCustomStart ? youGeoJson : EMPTY)) {
        map.addLayer({
          id: 'you-halo',
          type: 'circle',
          source: 'you',
          paint: { 'circle-radius': 12, 'circle-color': token('--color-you', '#2F6FDE'), 'circle-opacity': 0.25 },
        });
      }

      // Rebuild markers: the start/finish dot, then one numbered pin per stop.
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      const startElement = document.createElement('div');
      startElement.className = 'pin pin--start';
      startElement.setAttribute('role', 'img');
      startElement.setAttribute('aria-label', route.start.label || 'Start');
      markersRef.current.push(
        new maplibregl.Marker({ element: startElement })
          .setLngLat([route.start.lng, route.start.lat])
          .addTo(map),
      );
      if (showLoop) {
        route.stops.forEach((stop, index) => {
          const element = document.createElement('div');
          element.className = 'pin';
          element.textContent = String(index + 1);
          element.setAttribute('role', 'button');
          element.setAttribute('aria-label', `Stop ${index + 1}: ${stop.name}`);
          element.tabIndex = 0;
          element.addEventListener('click', () => selectStopRef.current(index));
          element.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            selectStopRef.current(index);
          });
          markersRef.current.push(
            new maplibregl.Marker({ element }).setLngLat([stop.lng, stop.lat]).addTo(map),
          );
        });
      }

      const fitCoords = (showLoop && route.stops.length ? coords : ring.geometry.coordinates[0]!) as number[][];
      lastCoordsRef.current = fitCoords;
      const fitKey = fitCoords.map((coord) => `${coord[0]!.toFixed(5)},${coord[1]!.toFixed(5)}`).join(';');
      if (!focusRef.current && fitKey !== lastFitKeyRef.current) {
        lastFitKeyRef.current = fitKey;
        const bounds = fitCoords.reduce(
          (acc, coord) => acc.extend(coord as [number, number]),
          new maplibregl.LngLatBounds(fitCoords[0] as [number, number], fitCoords[0] as [number, number]),
        );
        map.fitBounds(bounds, { padding: visiblePadding(), animate: false, pitch: map.getPitch(), bearing: map.getBearing() });
      }
    };

    if (mapLoadedRef.current) {
      applyData();
    } else {
      map.once('load', applyData);
    }
  }, [route, state.realRouteCoords, fallback, showLoop, altRoutes, altGeometry]);

  // Dark mode changes the route colour token: repaint the line layers.
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) return;
    const repaint = () => {
      const map = mapInstanceRef.current;
      if (!map || !mapLoadedRef.current) return;
      if (map.getLayer('route-line')) map.setPaintProperty('route-line', 'line-color', routeColour());
    };
    query.addEventListener?.('change', repaint);
    return () => query.removeEventListener?.('change', repaint);
  }, []);

  // Phone: when a different screen (or a resized sheet) covers the map,
  // refit the loop into the strip that is still visible.
  useEffect(() => {
    if (fallback) return;
    let timer = 0;
    const refit = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const map = mapInstanceRef.current;
        const coords = lastCoordsRef.current;
        if (!map || !coords?.length || isDesktopLayout() || focusRef.current) return;
        const bounds = coords.reduce(
          (acc, coord) => acc.extend(coord as [number, number]),
          new maplibregl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number]),
        );
        map.fitBounds(bounds, { padding: visiblePadding(), duration: 300, pitch: map.getPitch(), bearing: map.getBearing() });
      }, 300);
    };
    refit();
    window.addEventListener(MAP_COVER_EVENT, refit);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(MAP_COVER_EVENT, refit);
    };
  }, [screen, onRoute.active, fallback]);

  // Focus requests from itinerary-row taps: centre on the stop at zoom 15,
  // select its pin and highlight its row. The name pill is rendered below
  // from the same focus state, as before.
  useEffect(() => {
    if (!focus || fallback) return;
    const map = mapInstanceRef.current;
    if (!map) return;
    if (typeof focus.lat === 'number' && typeof focus.lng === 'number') {
      map.easeTo({ center: [focus.lng, focus.lat], zoom: FOCUS_ZOOM });
    }
  }, [focus, fallback]);

  // Selected stop (from a pin or an itinerary row) → highlight its pin.
  // Markers are MapLibre-owned DOM, so this is the one place we toggle a
  // class by hand; marker 0 is the start pin, stop i is marker i + 1.
  useEffect(() => {
    markersRef.current.forEach((marker, markerIndex) =>
      marker.getElement().classList.toggle('pin--on', selectedStop != null && markerIndex === selectedStop + 1),
    );
  }, [selectedStop, route, state.realRouteCoords]);

  // Switching between 2D and 3D (and remembering it for next time).
  useEffect(() => {
    writeStored(STORAGE_KEYS.mapView, viewMode);
    const map = mapInstanceRef.current;
    if (map && mapLoadedRef.current) applyViewMode(map, viewMode, true);
  }, [viewMode]);

  return (
    <div className={`map-layer ${styles.modRoot}`}>
      <div id="mapFallback" style={{ display: fallback ? 'block' : 'none' }}>
        {fallback ? <FallbackDiagram route={fallback} /> : null}
      </div>
      <div id="map" ref={mapRef} role="application" aria-label="Route map" style={{ display: fallback ? 'none' : '' }} />
      {!fallback ? (
        <div className="map-view-toggle" role="group" aria-label={t('v2MapView')}>
          {(['2d', '3d'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={viewMode === mode}
              aria-label={t(mode === '2d' ? 'v2Map2d' : 'v2Map3d')}
              title={t(mode === '2d' ? 'v2Map2d' : 'v2Map3d')}
              onClick={() => setViewMode(mode)}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>
      ) : null}
      <div className="focus-label" id="focusLabel" hidden={!focus}>
        {focus?.name ?? ''}
      </div>
    </div>
  );
}

function FallbackDiagram({ route }: { route: PlannedRoute }) {
  const points = [route.start, ...route.stops];
  if (!points.length) return null;
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const W = 640;
  const H = 340;
  const X = (lng: number) => 30 + ((lng - minLng) / (maxLng - minLng || 1)) * (W - 60);
  const Y = (lat: number) => 20 + ((maxLat - lat) / (maxLat - minLat || 1)) * (H - 40);
  const seen = new Set<string>();
  const projected = points.map((point, index) => {
    let x = X(point.lng);
    let y = Y(point.lat);
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (seen.has(key)) {
      x += 14;
      y -= 10;
    }
    seen.add(key);
    return { x, y, point, index };
  });
  const path =
    detailedCoords(route)
      .map((coord, index) => {
        const px = 30 + ((coord[0] - minLng) / (maxLng - minLng || 1)) * (W - 60);
        const py = 20 + ((maxLat - coord[1]) / (maxLat - minLat || 1)) * (H - 40);
        return `${index ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join(' ') + ' Z';
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Route diagram for your loop">
        <path d={path} fill="none" stroke="var(--color-route)" strokeWidth="3.5" strokeLinejoin="round" strokeDasharray="1 0" />
        {projected.map((q) =>
          q.index === 0 ? (
            <g key={q.index}>
              <circle cx={q.x} cy={q.y} r="13" fill="var(--color-start)" />
              <text x={q.x} y={q.y + 5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800" fontFamily="Archivo">
                S
              </text>
            </g>
          ) : (
            <g key={q.index}>
              <circle cx={q.x} cy={q.y} r="13" fill="var(--color-accent)" />
              <text x={q.x} y={q.y + 5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800" fontFamily="Archivo">
                {q.index}
              </text>
            </g>
          ),
        )}
        {projected.map((q) => (
          <text key={`label-${q.index}`} x={q.x + 17} y={q.y + 4} fontSize="11.5" fontWeight="700" fill="currentColor" fontFamily="Archivo">
            {(('name' in q.point && q.point.name) || ('label' in q.point && q.point.label) || '').slice(0, 26)}
          </text>
        ))}
      </svg>
      <p style={{ margin: '4px 2px 0', color: 'var(--muted)', fontSize: '12.5px' }}>
        Route diagram — the interactive map could not load here, but your numbered stops are in order below.
      </p>
    </>
  );
}
