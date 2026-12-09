import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';

// NOTE: maplibregl.setWorkerUrl is called inside the mount effect
// below, not at module scope — Rollup tree-shakes a top-level call
// whose result is unused, which silently removed it from the bundle
// once before (the map then never loads: MapLibre v6 resolves its
// worker as a sibling of the bundled module, that file 404s, and no
// tile is ever parsed). scripts/assert-bundle.mjs guards the build.
import type { Feature, LineString, Point } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import { detailedCoords } from '../engine/geo';
import { usePlan } from '../state/PlanContext';
import type { PlannedRoute } from '../types';
import styles from './MapView.module.css';

void styles;

const FOCUS_ZOOM = 15;
// OpenFreeMap "Liberty" basemap (free, keyless, no request limits,
// commercial use allowed). Style, tiles, glyphs and sprites are all
// served from tiles.openfreemap.org; see vercel.json CSP.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const ACCENT = '#0e7c66';

function webglSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

function itineraryRows(): HTMLElement[] {
  return Array.prototype.slice.call(
    document.querySelectorAll('#timeline .tl-item[data-stop]'),
  ) as HTMLElement[];
}

function highlightRow(index: number | null, scroll: boolean) {
  const rows = itineraryRows();
  rows.forEach((row, i) => row.classList.toggle('map-selected', i === index));
  if (scroll && index !== null && rows[index]) {
    rows[index].scrollIntoView({ block: 'nearest' });
  }
}

export default function MapView() {
  const { state, route, focus } = usePlan();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const mapLoadedRef = useRef(false);
  const [fallback, setFallback] = useState<PlannedRoute | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;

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
      // The worker file is copied into /maplibre/ at build time
      // (scripts/copy-maplibre-worker.mjs via the prebuild hook).
      maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
      map = new maplibregl.Map({
        container: mapElement,
        style: STYLE_URL,
        center: [routeRef.current.start.lng, routeRef.current.start.lat],
        zoom: 12,
        attributionControl: { compact: true },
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
    }, 12000);
    map.on('load', () => {
      mapLoadedRef.current = true;
      window.clearTimeout(loadTimeout);
      // Explicitly on (they are defaults) so no handler state can
      // silently leave the map un-zoomable.
      map?.touchZoomRotate.enable();
      map?.dragPan.enable();
      map?.scrollZoom.enable();
    });
    if (window.innerWidth >= 1024) {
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

  // Sync route geometry, the "you" overlay and markers whenever the plan
  // (or the fetched real-route geometry) changes.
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
      const routeGeoJson: Feature<LineString> = {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coords },
        properties: {},
      };
      const routeSource = map.getSource('route') as maplibregl.GeoJSONSource | undefined;
      if (routeSource) {
        routeSource.setData(routeGeoJson);
      } else {
        map.addSource('route', { type: 'geojson', data: routeGeoJson });
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ACCENT, 'line-width': 4, 'line-opacity': 0.9 },
        });
      }

      const isCustomStart = 'custom' in route.start && route.start.custom;
      const youGeoJson: Feature<Point> = {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [route.start.lng, route.start.lat] },
        properties: {},
      };
      const youSource = map.getSource('you') as maplibregl.GeoJSONSource | undefined;
      if (isCustomStart) {
        if (youSource) {
          youSource.setData(youGeoJson);
        } else {
          map.addSource('you', { type: 'geojson', data: youGeoJson });
          map.addLayer({
            id: 'you-halo',
            type: 'circle',
            source: 'you',
            paint: { 'circle-radius': 12, 'circle-color': ACCENT, 'circle-opacity': 0.3 },
          });
          map.addLayer({
            id: 'you-dot',
            type: 'circle',
            source: 'you',
            paint: {
              'circle-radius': 6.5,
              'circle-color': ACCENT,
              'circle-stroke-color': '#ffffff',
              'circle-stroke-width': 2.5,
            },
          });
        }
      } else if (youSource) {
        youSource.setData({ type: 'FeatureCollection', features: [] });
      }

      // Rebuild markers: start/finish pin, then one numbered pin per stop.
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      const startElement = document.createElement('div');
      startElement.className = 'pin pin--start';
      startElement.textContent = 'S';
      markersRef.current.push(
        new maplibregl.Marker({ element: startElement })
          .setLngLat([route.start.lng, route.start.lat])
          .addTo(map),
      );
      route.stops.forEach((stop, index) => {
        const element = document.createElement('div');
        element.className = 'pin';
        element.textContent = String(index + 1);
        element.addEventListener('click', () => {
          markersRef.current.forEach((marker, markerIndex) =>
            marker.getElement().classList.toggle('pin--on', markerIndex === index + 1),
          );
          highlightRow(index, true);
        });
        markersRef.current.push(
          new maplibregl.Marker({ element }).setLngLat([stop.lng, stop.lat]).addTo(map),
        );
      });

      if (!focus) {
        const bounds = coords.reduce(
          (acc, coord) => acc.extend(coord as [number, number]),
          new maplibregl.LngLatBounds(coords[0], coords[0]),
        );
        map.fitBounds(bounds, { padding: 48, animate: false });
      }
    };

    if (mapLoadedRef.current) {
      applyData();
    } else {
      map.once('load', applyData);
    }
    // `focus` is only read to decide whether to fit bounds when data is
    // applied; focus changes themselves are handled by the effect below.
  }, [route, state.realRouteCoords, fallback]);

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
    markersRef.current.forEach((marker, markerIndex) =>
      marker.getElement().classList.toggle('pin--on', markerIndex === focus.index + 1),
    );
    if (typeof focus.index === 'number' && focus.index >= 0) {
      highlightRow(focus.index, false);
    }
  }, [focus, fallback]);

  return (
    <div className={`map-layer ${styles.modRoot}`}>
      <div id="mapFallback" style={{ display: fallback ? 'block' : 'none' }}>
        {fallback ? <FallbackDiagram route={fallback} /> : null}
      </div>
      <div id="map" ref={mapRef} role="application" aria-label="Route map" style={{ display: fallback ? 'none' : '' }} />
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
        <path d={path} fill="none" stroke="#e4572e" strokeWidth="3.5" strokeLinejoin="round" strokeDasharray="1 0" />
        {projected.map((q) =>
          q.index === 0 ? (
            <g key={q.index}>
              <circle cx={q.x} cy={q.y} r="13" fill="#0e7c66" />
              <text x={q.x} y={q.y + 5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800" fontFamily="Archivo">
                S
              </text>
            </g>
          ) : (
            <g key={q.index}>
              <circle cx={q.x} cy={q.y} r="13" fill="#e4572e" />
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
