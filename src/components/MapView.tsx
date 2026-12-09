import { useEffect, useRef, useState } from 'react';
import { CITIES } from '../data/cities';
import { detailedCoords } from '../engine/geo';
import { usePlan } from '../state/PlanContext';
import type { PlannedRoute } from '../types';
import styles from './MapView.module.css';

void styles;

const FOCUS_ZOOM = 15;

export default function MapView() {
  const { state, route, focus } = usePlan();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState<PlannedRoute | null>(null);

  useEffect(() => {
    const mapElement = mapRef.current;
    if (!mapElement) return;
    let handle: MapHandle | null = null;
    let destroyed = false;
    try {
      if (!window.MapHelpers?.mountPlaceListMap) throw new Error('MapHelpers unavailable');
      const places: MapPlace[] = route.stops.map((stop) => ({
        label: stop.name,
        lat: stop.lat,
        lng: stop.lng,
        locality: CITIES[state.city].name,
      }));
      if (!places.length) throw new Error('no places');
      const coords = state.realRouteCoords ?? detailedCoords(route);
      const overlays: unknown[] = [];
      if (route.stops.length) {
        overlays.push({
          id: 'route',
          data: {
            type: 'FeatureCollection',
            features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: {} }],
          },
          layers: [
            {
              id: 'route-line',
              type: 'line',
              source: 'route',
              layout: { 'line-cap': 'round', 'line-join': 'round' },
              paint: { 'line-color': '#e4572e', 'line-width': 4, 'line-opacity': 0.9 },
            },
          ],
        });
      }
      if ('custom' in route.start && route.start.custom) {
        overlays.push({
          id: 'you',
          data: {
            type: 'FeatureCollection',
            features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [route.start.lng, route.start.lat] }, properties: {} }],
          },
          layers: [
            { id: 'you-halo', type: 'circle', source: 'you', paint: { 'circle-radius': 12, 'circle-color': '#0e7c66', 'circle-opacity': 0.3 } },
            {
              id: 'you-dot',
              type: 'circle',
              source: 'you',
              paint: { 'circle-radius': 6.5, 'circle-color': '#0e7c66', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 },
            },
          ],
        });
      }
      const rows = Array.prototype.slice.call(
        document.querySelectorAll('#timeline .tl-item[data-stop]'),
      ) as HTMLElement[];
      const narrowMap = window.innerWidth < 1024;
      const mountOptions: MapHelpersMountOptions = {
        places,
        rows,
        baseStyle: 'light',
        overlays,
        showNavigationControl: !narrowMap,
        navigationControlPosition: 'bottom-end',
        hideNavigationCompass: false,
        touchZoomRotate: true,
      };
      if (focus && typeof focus.lat === 'number' && typeof focus.lng === 'number') {
        mountOptions.center = { lat: focus.lat, lng: focus.lng };
        mountOptions.zoom = FOCUS_ZOOM;
      }
      mapElement.innerHTML = '';
      handle = window.MapHelpers.mountPlaceListMap(mapElement, mountOptions, () => {
        if (!destroyed) setFallback(route);
      });
      if (!handle) {
        setFallback(route);
        return;
      }
      setFallback(null);
      if (focus && handle.selectPlace && typeof focus.index === 'number' && focus.index >= 0) {
        try {
          handle.selectPlace(focus.index);
        } catch {
          // Marker selection is best-effort, as in the vanilla code.
        }
        rows.forEach((row, index) => row.classList.toggle('map-selected', index === focus.index));
      }
    } catch {
      setFallback(route);
    }
    return () => {
      destroyed = true;
      try {
        handle?.destroy?.();
      } catch {
        // Ignore teardown errors from the vendor runtime.
      }
    };
  }, [route, state.realRouteCoords, state.city, focus]);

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
