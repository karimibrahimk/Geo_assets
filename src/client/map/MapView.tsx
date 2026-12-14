import type { FeatureCollection, Point } from 'geojson';
import maplibregl, { type GeoJSONSource, type MapGeoJSONFeature, type Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useI18n } from '../i18n/i18n.tsx';
import type { Status } from '../query/useAssetQuery.ts';
import { KSA_BOUNDS, styleFor, type BasemapConfig, type BasemapId } from './basemaps.ts';
import { clusterElement, clusterLabel, pinElement, type ClusterCounts } from './markers.ts';

/**
 * The asset map (SCR-03, ADR-0005, FR-031, FR-032). Assets come as `[id, lng, lat, status]` from the one query response
 * (P-10). Clusters and pins are DOM markers built from the visible features, so a screen reader gets one named button
 * per cluster (status counts in the label, D-02) or per pin (number, name, status).
 */
export interface MapHandle {
  home(animate?: boolean): void;
  focus(lng: number, lat: number, zoom?: number): void;
}

export interface MapPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface Props {
  points: [number, number, number, Status][];
  /** Names for the pin labels: id → "A-000001 — name". Optional while the list loads. */
  labelOf: (id: number, status: Status) => string;
  config: BasemapConfig;
  basemap: BasemapId;
  padding: MapPadding;
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Called when the basemap could not load (tiles or style); the screen switches to "no basemap" and offers a retry. */
  onBasemapFailed: () => void;
}

const SOURCE = 'assets';
const css = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const MapView = forwardRef<MapHandle, Props>(function MapView({ points, labelOf, config, basemap, padding, selectedId, onSelect, onBasemapFailed }, ref) {
  const { t, lang } = useI18n();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const onScreen = useRef(new Map<string, Marker>());
  // Latest props for the long-lived map callbacks.
  const live = useRef({ points, labelOf, selectedId, onSelect, onBasemapFailed, t, lang });
  live.current = { points, labelOf, selectedId, onSelect, onBasemapFailed, t, lang };
  const tileErrors = useRef(0);
  const styleFailed = useRef(false);

  const resetMarkers = () => {
    onScreen.current.forEach((m) => m.remove());
    onScreen.current.clear();
    markers.current.clear();
  };

  const updateMarkers = () => {
    const map = mapRef.current;
    if (!map || !map.getSource(SOURCE) || !map.isSourceLoaded(SOURCE)) return;
    const { selectedId: selected, onSelect: select, labelOf: label, t: text, lang: language } = live.current;
    const statusText: Record<Status, string> = { GOOD: text('stGOOD'), MAINT: text('stMAINT'), OUT: text('stOUT') };
    const next = new Map<string, Marker>();
    for (const feature of map.querySourceFeatures(SOURCE) as MapGeoJSONFeature[]) {
      const p = feature.properties as Record<string, number | string | boolean>;
      const [lng, lat] = (feature.geometry as Point).coordinates as [number, number];
      let key: string;
      if (p.cluster) {
        key = `c${p.cluster_id}`;
        if (!markers.current.has(key)) {
          const counts: ClusterCounts = { count: Number(p.point_count), GOOD: Number(p.g), MAINT: Number(p.m), OUT: Number(p.o) };
          const clusterId = Number(p.cluster_id);
          const open = () =>
            void (map.getSource(SOURCE) as GeoJSONSource).getClusterExpansionZoom(clusterId).then((zoom) => map.easeTo({ center: [lng, lat], zoom: zoom + 0.2 }));
          markers.current.set(key, new maplibregl.Marker({ element: clusterElement(counts, clusterLabel(counts, statusText, language === 'ar' ? '، ' : ', '), open) }).setLngLat([lng, lat]));
        }
      } else {
        const id = Number(p.id);
        const status = p.st as Status;
        const on = id === selected;
        key = `p${id}${on ? 's' : ''}`;
        if (!markers.current.has(key)) markers.current.set(key, new maplibregl.Marker({ element: pinElement(id, status, `${label(id, status)}`, on, () => select(id)) }).setLngLat([lng, lat]));
      }
      const marker = markers.current.get(key);
      if (!marker || next.has(key)) continue;
      next.set(key, marker);
      if (!onScreen.current.has(key)) marker.addTo(map);
    }
    onScreen.current.forEach((m, k) => {
      if (!next.has(k)) m.remove();
    });
    onScreen.current = next;
    if (container.current) container.current.dataset.markers = String(next.size);
  };

  const addSource = () => {
    const map = mapRef.current;
    if (!map || map.getSource(SOURCE)) return;
    map.addSource(SOURCE, {
      type: 'geojson',
      data: toGeoJson(live.current.points),
      cluster: true,
      clusterRadius: 56,
      clusterMaxZoom: 15,
      clusterProperties: {
        g: ['+', ['case', ['==', ['get', 'st'], 'GOOD'], 1, 0]],
        m: ['+', ['case', ['==', ['get', 'st'], 'MAINT'], 1, 0]],
        o: ['+', ['case', ['==', ['get', 'st'], 'OUT'], 1, 0]],
      },
    });
    map.addLayer({ id: 'assets-hit', type: 'circle', source: SOURCE, paint: { 'circle-radius': 1, 'circle-opacity': 0 } });
  };

  // BUG-02: until the user (or a "show on map" call) moves the map, a change of the free area refits the Kingdom into it.
  const moved = useRef(false);

  useImperativeHandle(ref, () => ({
    home: (animate = false) => mapRef.current?.fitBounds(KSA_BOUNDS, { padding: 24, animate, duration: 600 }),
    focus: (lng, lat, zoom = 17) => {
      moved.current = true;
      mapRef.current?.jumpTo({ center: [lng, lat], zoom });
    },
  }));

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        updateMarkers();
      });
    };
    const map = new maplibregl.Map({
      container: container.current,
      style: styleFor(config, basemap, css('--surface-2') || '#E7F0F0'),
      bounds: KSA_BOUNDS,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');
    map.on('style.load', () => {
      resetMarkers();
      addSource();
      tileErrors.current = 0;
    });
    map.on('render', schedule);
    map.on('idle', updateMarkers);
    map.on('sourcedata', (e) => {
      if (e.sourceId === SOURCE && e.isSourceLoaded) updateMarkers();
    });
    map.on('movestart', (e) => {
      if ((e as { originalEvent?: unknown }).originalEvent) moved.current = true;
    });
    map.on('zoom', () => container.current?.classList.toggle('near', map.getZoom() >= 15));
    map.on('moveend', () => {
      if (container.current) container.current.dataset.zoom = map.getZoom().toFixed(1); // read by the E2E tests
    });
    map.on('error', (e) => {
      // A basemap that cannot be reached (offline, blocked, over the free limit) falls back to "no basemap" (ADR-0005).
      if ((e as { sourceId?: string }).sourceId === SOURCE) return;
      const notLoaded = !map.isStyleLoaded();
      tileErrors.current += 1;
      if ((notLoaded || tileErrors.current >= 8) && !styleFailed.current) {
        styleFailed.current = true;
        live.current.onBasemapFailed();
      }
    });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resetMarkers();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once; later changes go through the effects below
  }, []);

  // New points (a new query response).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource(SOURCE) as GeoJSONSource | undefined;
    if (container.current) container.current.dataset.pointCount = String(points.length);
    if (!source) return;
    resetMarkers();
    source.setData(toGeoJson(points));
  }, [points]);

  // Selection, language: rebuild markers so labels and the highlighted pin are current.
  useEffect(() => {
    resetMarkers();
    updateMarkers();
  }, [selectedId, lang]);

  // Basemap change.
  const firstBasemap = useRef(true);
  useEffect(() => {
    if (firstBasemap.current) {
      firstBasemap.current = false;
      return;
    }
    styleFailed.current = basemap === 'none' ? styleFailed.current : false;
    mapRef.current?.setStyle(styleFor(config, basemap, css('--surface-2') || '#E7F0F0'), { diff: false });
  }, [basemap, config]);

  // The free area of the map (house style §2).
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    m.setPadding(padding);
    if (!moved.current) m.fitBounds(KSA_BOUNDS, { padding: 24, animate: false });
  }, [padding]);

  return <div ref={container} className="map-root" role="region" aria-label={t('map')} data-testid="map" data-point-count={points.length} />;
});

function toGeoJson(points: Props['points']): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: points.map(([id, lng, lat, status]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { id, st: status } })),
  };
}
