import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.ts';
import { useI18n } from '../i18n/i18n.tsx';
import { BASEMAP_KEY, KSA_BOUNDS, pickBasemap, styleFor, type BasemapConfig } from './basemaps.ts';

/**
 * Location picker of the asset form (T-17, FR-030, D-03). Click the map or drag the pin; or, with the keyboard only, move
 * the map and press "Set location here" to take the centre (the crosshair). Other assets are drawn in one neutral style (D-02).
 */
export interface Point {
  lat: number;
  lng: number;
}

export function Picker({ value, onChange, invalid, describedBy }: { value: Point | null; onChange: (p: Point) => void; invalid?: boolean; describedBy?: string }) {
  const { t } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const initial = useRef(value);
  const placeRef = useRef<((p: Point) => void) | null>(null);
  const [ready, setReady] = useState(false);
  const [locError, setLocError] = useState(false);

  useEffect(() => {
    if (!el.current) return;
    let cancelled = false;
    void (async () => {
      let config: BasemapConfig;
      try {
        config = await api.get<BasemapConfig>('/api/config');
      } catch {
        config = { basemaps: [{ id: 'none', style: null }], default: 'none' };
      }
      if (cancelled || !el.current) return;
      const background = getComputedStyle(document.documentElement).getPropertyValue('--surface-2').trim() || '#E7F0F0';
      const start = initial.current;
      const map = new maplibregl.Map({
        container: el.current,
        style: styleFor(config, pickBasemap(config, localStorage.getItem(BASEMAP_KEY)), background),
        ...(start ? { center: [start.lng, start.lat] as [number, number], zoom: 17 } : { bounds: KSA_BOUNDS }),
        attributionControl: { compact: true },
        dragRotate: false,
      });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      // A basemap that cannot load must not stop the form: fall back to the plain background once.
      let fell = false;
      map.on('error', () => {
        if (!fell && !map.isStyleLoaded()) {
          fell = true;
          map.setStyle(styleFor(config, 'none', background), { diff: false });
        }
      });
      const place = (p: Point) => {
        if (!marker.current) {
          marker.current = new maplibregl.Marker({ draggable: true, color: '#0F8B8D' }).setLngLat([p.lng, p.lat]).addTo(map);
          marker.current.on('dragend', () => {
            const ll = marker.current?.getLngLat();
            if (ll) change.current({ lat: ll.lat, lng: ll.lng });
          });
          marker.current.getElement().setAttribute('data-testid', 'picker-pin');
        } else marker.current.setLngLat([p.lng, p.lat]);
      };
      map.on('click', (e) => {
        place({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        change.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      });
      if (start) place(start);
      // Other assets, one neutral style (D-02).
      map.on('style.load', () => {
        void api
          .get<{ points: [number, number, number, string][] }>('/api/assets')
          .then(({ points }) => {
            if (cancelled || map.getSource('others')) return;
            map.addSource('others', {
              type: 'geojson',
              data: { type: 'FeatureCollection', features: points.map(([, lng, lat]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: {} })) },
            });
            map.addLayer({ id: 'others', type: 'circle', source: 'others', paint: { 'circle-radius': 4, 'circle-color': '#8A9AA0', 'circle-opacity': 0.7, 'circle-stroke-width': 1, 'circle-stroke-color': '#fff' } });
          })
          .catch(() => undefined);
      });
      placeRef.current = place;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      marker.current = null;
      placeRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // A value changed from outside (edit mode loaded): move the pin.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    placeRef.current?.(value);
  }, [value, ready]);

  const setHere = () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const point = { lat: c.lat, lng: c.lng };
    placeRef.current?.(point);
    onChange(point);
  };

  // FR-037 (COULD): move the map to the device position. It never sets the asset location by itself (AC2).
  const myLocation = () => {
    setLocError(false);
    if (!navigator.geolocation) return setLocError(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => mapRef.current?.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 17 }),
      () => setLocError(true),
      { timeout: 10_000 },
    );
  };

  return (
    <div>
      <div className={invalid ? 'picker invalid' : 'picker'} style={{ position: 'relative' }}>
        <div ref={el} id="pick" role="application" aria-label={t('pickerLabel')} aria-describedby={describedBy} data-testid="picker" />
        <div aria-hidden="true" data-testid="crosshair" style={{ position: 'absolute', top: '50%', left: '50%', width: 22, height: 22, marginLeft: -11, marginTop: -11, pointerEvents: 'none', zIndex: 3 }}>
          <i className="bi bi-plus-lg" style={{ fontSize: 22, color: 'var(--primary)', textShadow: '0 0 3px #fff' }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn sm" onClick={setHere} data-testid="set-location">
          <i className="bi bi-crosshair" aria-hidden="true" />
          {t('setHere')}
        </button>
        <button type="button" className="btn sm" onClick={myLocation} data-testid="my-location">
          <i className="bi bi-geo" aria-hidden="true" />
          {t('myLoc')}
        </button>
        <span className="hint num" data-testid="picked-at" aria-live="polite">
          {value ? t('pickedAt').replace('{lat}', value.lat.toFixed(6)).replace('{lng}', value.lng.toFixed(6)) : t('pickHint')}
        </span>
      </div>
      {locError && (
        <div className="err-text" role="alert" data-testid="loc-denied">
          {t('locDenied')}
        </div>
      )}
    </div>
  );
}
