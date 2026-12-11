import { useEffect, useRef } from 'react';
import { createMap, type maplibregl } from '../map/createMap';

interface Props {
  /** Where the map opens (the current pin, or the city's first start). */
  center: { lat: number; lng: number };
  /** The pin follows a GPS fix etc.: re-centre when this changes. */
  followKey: string;
  label: string;
  onPick: (lat: number, lng: number) => void;
}

/**
 * "Move the map under the pin": a real street map with a pin fixed in
 * the middle. Panning, or tapping a spot (which recentres there), sets
 * the starting point to the map centre — easier to aim on a phone than
 * dragging a small marker, and the streets make the hotel findable.
 */
export default function PinMap({ center, followKey, label, onPick }: Props) {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    let map: maplibregl.Map | null = null;
    try {
      map = createMap({
        container: element,
        center: [center.lng, center.lat],
        zoom: 14,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      return;
    }
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.on('moveend', (event) => {
      // Only user moves (pan, pinch, tap) set the point — not our own flyTo.
      if (!(event as { originalEvent?: unknown }).originalEvent && !(event as { fromTap?: boolean }).fromTap) return;
      const c = map!.getCenter();
      onPickRef.current(c.lat, c.lng);
    });
    map.on('click', (event) => {
      map!.easeTo({ center: event.lngLat, duration: 250 }, { fromTap: true });
    });
    return () => {
      map?.remove();
      mapRef.current = null;
    };
    // Create once; re-centring is handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.jumpTo({ center: [center.lng, center.lat] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followKey]);

  return (
    <div className="pin-map-wrap">
      <div className="pin-map" ref={elementRef} role="application" aria-label={label} />
      <span className="pin-map-pin" aria-hidden="true">
        📍
      </span>
    </div>
  );
}
