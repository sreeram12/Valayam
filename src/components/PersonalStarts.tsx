import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CITIES } from '../data/cities';
import { fmtDist } from '../engine/format';
import { haversine, nearestCityTo } from '../engine/geo';
import { webglSupported } from '../map/config';
import { usePlan } from '../state/PlanContext';
import type { PersonalStart } from '../types';
import styles from './PersonalStarts.module.css';
import Dialog from './Dialog';

// The street map (and the MapLibre library) loads only when the dialog needs it.
const PinMap = lazy(() => import('./PinMap'));


interface DraftPoint {
  lat: number;
  lng: number;
}

export default function PersonalStarts() {
  const plan = usePlan();
  const { state, t } = plan;
  const [name, setName] = useState('');
  const [point, setPoint] = useState<DraftPoint | null>(null);
  const [source, setSource] = useState<'gps' | 'pin' | null>(null);
  const [message, setMessage] = useState('');
  const padRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const [useRealMap] = useState(() => webglSupported());

  useEffect(() => {
    if (plan.addStartOpen) {
      setName('');
      setPoint(null);
      setSource(null);
      setMessage('');
    }
  }, [plan.addStartOpen]);

  if (!plan.addStartOpen) return null;
  const city = CITIES[state.city];
  const allPoints = [...city.starts, ...city.pois];
  const lats = allPoints.map((item) => item.lat);
  const lngs = allPoints.map((item) => item.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const padRatio = 0.08;
  const latSpan = (maxLat - minLat || 0.01) * (1 + padRatio * 2);
  const lngSpan = (maxLng - minLng || 0.01) * (1 + padRatio * 2);
  const lat0 = minLat - (maxLat - minLat || 0.01) * padRatio;
  const lng0 = minLng - (maxLng - minLng || 0.01) * padRatio;
  const marker = point
    ? { x: ((point.lng - lng0) / lngSpan) * 100, y: (1 - (point.lat - lat0) / latSpan) * 100 }
    : { x: 50, y: 50 };

  const setFromPad = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    setPoint({ lat: lat0 + (1 - y) * latSpan, lng: lng0 + x * lngSpan });
    setSource('pin');
    setMessage('');
  };

  const useGps = () => {
    if (!('geolocation' in navigator) || !navigator.geolocation?.getCurrentPosition) {
      setMessage(t('locUnsupported'));
      return;
    }
    setMessage(t('locating'));
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPoint({ lat: position.coords.latitude, lng: position.coords.longitude });
        setSource('gps');
        setMessage('');
      },
      (error) => setMessage(t(error && error.code === 1 ? 'locDenied' : 'locUnavailable')),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage(t('nameYourStart'));
      return;
    }
    if (!point) {
      setMessage(t('pickPointFirst'));
      return;
    }
    const near = nearestCityTo(point.lat, point.lng);
    const nearestDistance = Math.min(...CITIES[near.key].pois.map((poi) => haversine(point, poi)));
    if (near.distKm > 40 || nearestDistance > 40) {
      setMessage(
        `${t('tooFarStart')} ${CITIES[near.key].name} (${fmtDist(state, nearestDistance)} ${t('away')}). ${t('tooFarStart2')}`,
      );
      return;
    }
    const saved: PersonalStart = {
      id: `ps${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      name: trimmed,
      lat: Math.round(point.lat * 1e6) / 1e6,
      lng: Math.round(point.lng * 1e6) / 1e6,
    };
    plan.savePersonalStart(saved);
    plan.setAddStartOpen(false);
    plan.showToast(`📍 ${saved.name} — ${t('startSaved')}`);
    plan.applySavedStart(saved);
  };

  return (
    <Dialog id="addStartSheet" labelledBy="addStartTitle" className={styles.modRoot} onClose={() => plan.setAddStartOpen(false)}>
      <h2 id="addStartTitle">{t('addMyStartTitle')}</h2>
      <p className="up-note">{t('addStartNote')}</p>
      <div className="field">
        <label htmlFor="psName">{t('startName')}</label>
        <input
          className="ps-input"
          id="psName"
          type="text"
          maxLength={48}
          placeholder={t('startNamePh')}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="field">
        <span className="flabel">{t('whereIsIt')}</span>
        <div className="ps-loc-row">
          <button type="button" id="psGpsBtn" aria-pressed={source === 'gps'} onClick={useGps}>
            📍 {t('useMyLocation')}
          </button>
          <button
            type="button"
            id="psPinBtn"
            aria-pressed={source === 'pin'}
            onClick={() => {
              // Drop the pin where the map is looking now; pan to adjust.
              const at = point ?? { lat: city.starts[0]!.lat, lng: city.starts[0]!.lng };
              setPoint(at);
              setSource('pin');
              setMessage('');
            }}
          >
            📌 {t('dropPin')}
          </button>
        </div>
        {useRealMap ? (
          <Suspense fallback={<div className="pin-map-wrap" aria-busy="true" />}>
          <PinMap
            center={point ?? { lat: city.starts[0]!.lat, lng: city.starts[0]!.lng }}
            followKey={source === 'gps' && point ? `${point.lat},${point.lng}` : state.city}
            label={`Map of ${city.name} — move the map to put the pin on your starting point`}
            onPick={(lat, lng) => {
              setPoint({ lat, lng });
              setSource('pin');
              setMessage('');
            }}
          />
          </Suspense>
        ) : (
        <div
          id="pinPad"
          ref={padRef}
          aria-label={`Map of ${city.name} — drag the pin to set your starting point`}
          onPointerDown={(event) => {
            dragging.current = true;
            padRef.current?.setPointerCapture?.(event.pointerId);
            setFromPad(event.clientX, event.clientY);
          }}
          onPointerMove={(event) => {
            if (dragging.current) setFromPad(event.clientX, event.clientY);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        >
          {allPoints.map((item, index) => (
            <span
              key={index}
              className={`pin-dot${index < city.starts.length ? ' start' : ''}`}
              style={{
                left: `${((item.lng - lng0) / lngSpan) * 100}%`,
                top: `${(1 - (item.lat - lat0) / latSpan) * 100}%`,
              }}
            />
          ))}
          <span id="pinMarker" style={{ left: `${marker.x}%`, top: `${marker.y}%` }} aria-hidden="true">
            📍
          </span>
        </div>
        )}
        <p className="ps-coords" id="psCoords">
          {point
            ? `${source === 'gps' ? `📍 ${t('usingLoc')}` : `📌 ${t('pinSet')}`} · ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)} · ${CITIES[nearestCityTo(point.lat, point.lng).key].name}`
            : t('noPointYet')}
        </p>
        {message ? (
          <p className="ps-coords" id="psMsg" role="status">
            {message}
          </p>
        ) : null}
      </div>
      <button type="button" className="ps-save" id="psSaveBtn" onClick={save}>
        {t('saveStart')}
      </button>
      <div className="field" style={{ marginTop: 14 }}>
        <button type="button" className="icon-btn" onClick={() => plan.setAddStartOpen(false)}>
          {t('cancel')}
        </button>
      </div>
      <h3 className="ps-section-title">{t('myStarts')}</h3>
      <div id="psSheetList">
        {plan.personalStarts.length ? (
          plan.personalStarts.map((start) => (
            <div className="ps-item" key={start.id}>
              <div className="ps-item-top">
                <span className="ps-item-title">{start.name}</span>
              </div>
              <div className="ps-item-detail">
                {CITIES[nearestCityTo(start.lat, start.lng).key].name} · {start.lat.toFixed(4)}, {start.lng.toFixed(4)}
              </div>
              <div className="ps-item-btns">
                <button
                  type="button"
                  className="ps-mini"
                  onClick={() => {
                    plan.setAddStartOpen(false);
                    plan.applySavedStart(start);
                  }}
                >
                  {t('useStart')}
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="ps-empty">{t('noSavedStarts')}</p>
        )}
      </div>
    </Dialog>
  );
}
