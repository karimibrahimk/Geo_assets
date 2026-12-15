import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../../api.ts';
import { StatusSymbol, STATUS_ORDER } from '../../components/StatusSymbol.tsx';
import { useI18n } from '../../i18n/i18n.tsx';
import { BASEMAP_KEY, pickBasemap, type BasemapConfig, type BasemapId } from '../../map/basemaps.ts';
import { MapView, type MapHandle, type MapPadding } from '../../map/MapView.tsx';
import { useAssetQuery, type Status } from '../../query/useAssetQuery.ts';
import { useSession } from '../../session.tsx';
import { CanvasShell } from '../../shell/AppShell.tsx';
import { AssetCard } from './AssetCard.tsx';
import { EmptyMessage, FilterPanel, KpiTiles, ViewSwitch, statusKey } from './parts.tsx';
import { useCategories } from './useCategories.ts';

/**
 * SCR-03 the map (F-04, FR-031…FR-034). Canvas page: the map fills the screen and the panels float on it. The free
 * area of the map is set from the panels' rectangles so pins are never hidden behind them (house style §2).
 */
const NO_PADDING: MapPadding = { top: 0, right: 0, bottom: 0, left: 0 };

export function AssetMap() {
  const { t, lang } = useI18n();
  const { me } = useSession();
  const location = useLocation();
  const query = useAssetQuery(false);
  const categories = useCategories();
  const [config, setConfig] = useState<BasemapConfig | null>(null);
  const [basemap, setBasemap] = useState<BasemapId>('streets');
  const [failedFrom, setFailedFrom] = useState<BasemapId | null>(null);
  const [popup, setPopup] = useState<'layers' | 'gallery' | null>(null);
  const [assetsVisible, setAssetsVisible] = useState(true);
  const [folded, setFolded] = useState(() => localStorage.getItem('ga-fold') === '1');
  const [selected, setSelected] = useState<number | null>(() => {
    const id = Number((location.state as { focus?: number } | null)?.focus);
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  const [padding, setPadding] = useState<MapPadding>(NO_PADDING);
  const map = useRef<MapHandle>(null);
  const stage = useRef<HTMLDivElement>(null);
  const toprow = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const botrow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    api
      .get<BasemapConfig>('/api/config')
      .then((c) => {
        if (!live) return;
        setConfig(c);
        setBasemap(pickBasemap(c, localStorage.getItem(BASEMAP_KEY)));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  // Free area of the map (house style §2): the rectangles of the floating panels, on wide screens only.
  useEffect(() => {
    const compute = () => {
      const st = stage.current;
      if (!st || window.innerWidth < 1024 || !toprow.current || !panel.current || !botrow.current) {
        for (const side of ['top', 'bottom', 'left', 'right']) st?.style.removeProperty(`--map-inset-${side}`);
        return setPadding(NO_PADDING);
      }
      const s = st.getBoundingClientRect();
      const tr = toprow.current.getBoundingClientRect();
      const fp = panel.current.getBoundingClientRect();
      const br = botrow.current.getBoundingClientRect();
      const rtl = getComputedStyle(st).direction === 'rtl';
      const gap = 12;
      const startWidth = !folded && fp.width ? (rtl ? s.right - fp.left : fp.right - s.left) + gap : 0;
      const top = Math.round(Math.max(tr.bottom, folded ? fp.bottom : tr.bottom) - s.top + gap);
      const next = { top, bottom: Math.round(s.bottom - br.top + gap), right: Math.round(rtl ? startWidth : 0), left: Math.round(rtl ? 0 : startWidth) };
      for (const side of ['top', 'bottom', 'left', 'right'] as const) st.style.setProperty(`--map-inset-${side}`, `${next[side]}px`);
      setPadding((old) => (old.top === next.top && old.bottom === next.bottom && old.left === next.left && old.right === next.right ? old : next));
    };
    compute();
    const observer = new ResizeObserver(compute);
    [stage.current, toprow.current, panel.current, botrow.current].forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [folded, lang]);

  const choose = useCallback((id: BasemapId) => {
    localStorage.setItem(BASEMAP_KEY, id);
    setBasemap(id);
    setFailedFrom(null);
  }, []);
  const failed = useCallback(() => {
    // ADR-0005 / T-39: a satellite that cannot load (free limit reached, key refused) falls back to streets; any other basemap to "no basemap".
    setBasemap((current) => {
      if (current !== 'none') setFailedFrom(current);
      return current === 'satellite' ? 'streets' : 'none';
    });
  }, []);

  const rowsById = useMemo(() => new Map((query.data?.rows ?? []).map((r) => [r.id, r])), [query.data]);
  const labelOf = useCallback((id: number, status: Status) => `${rowsById.get(id)?.number ?? `#${id}`} — ${rowsById.get(id)?.name ?? ''} — ${t(statusKey(status))}`, [rowsById, t]);

  // Focus an asset from "Show on map" (FR-013): open the card; once its point is known, jump there.
  // The list sends only the id; the point comes from the same query response (the link keeps the filters, so it is there).
  const focusId = (location.state as { focus?: number } | null)?.focus;
  const focusPoint = useMemo(() => {
    const state = location.state as { focus?: number; lng?: number; lat?: number } | null;
    if (state?.lng !== undefined && state.lat !== undefined) return { lng: state.lng, lat: state.lat };
    const found = query.data?.points.find((p) => p[0] === focusId);
    return found ? { lng: found[1], lat: found[2] } : null;
  }, [location.state, query.data, focusId]);
  const focused = useRef(false);
  useEffect(() => {
    if (focused.current || !focusPoint || !config) return;
    focused.current = true;
    // Not cleared on re-render: `focused` already guards against a second jump, and a cleared timer would lose the only one.
    setTimeout(() => map.current?.focus(focusPoint.lng, focusPoint.lat, 17), 400);
  }, [focusPoint, config]);

  const total = query.data?.total ?? 0;
  const legend = (
    <div className="legend glass" aria-label={t('legend')}>
      {STATUS_ORDER.map((s) => (
        <div key={s}>
          <StatusSymbol status={s} size={13} /> {t(statusKey(s))}
        </div>
      ))}
    </div>
  );
  const gallery: { id: BasemapId; label: string; bg: string }[] = [
    { id: 'satellite', label: t('satellite'), bg: 'linear-gradient(135deg,#3b5b3f,#6b7c52 50%,#8a7a5a)' },
    { id: 'streets', label: t('streets'), bg: 'linear-gradient(135deg,#f3efe6 0 40%,#e2ddd0 40% 42%,#f3efe6 42% 70%,#a3ccd7 70%)' },
    { id: 'dark', label: t('darkMap'), bg: 'linear-gradient(135deg,#1c2327 0 40%,#2d363b 40% 42%,#1c2327 42% 70%,#14303a 70%)' },
    { id: 'none', label: t('noBase'), bg: 'var(--surface-2)' },
  ];

  return (
    <CanvasShell>
      {(menuButton) => (
        <div className={assetsVisible ? 'stage' : 'stage hide-assets'} ref={stage} data-testid="map-stage">
          {config && <MapView ref={map} points={query.data?.points ?? []} labelOf={labelOf} config={config} basemap={basemap} padding={padding} selectedId={selected} onSelect={setSelected} onBasemapFailed={failed} />}
          {basemap === 'satellite' && (
            <div className="glass" style={{ position: 'absolute', insetInlineEnd: 8, bottom: 26, zIndex: 5, padding: '3px 8px', fontSize: 10, direction: 'ltr' }} data-testid="esri-attribution">
              Powered by Esri · Esri, Vantor, Earthstar Geographics, and the GIS User Community
            </div>
          )}
          <div className="mapcol" data-testid="map-tools">
            <button type="button" className="mbtn" aria-expanded={popup === 'layers'} aria-label={t('layers')} title={t('layers')} onClick={() => setPopup(popup === 'layers' ? null : 'layers')} data-testid="btn-layers">
              <i className="bi bi-layers" aria-hidden="true" />
            </button>
            <button type="button" className="mbtn" aria-expanded={popup === 'gallery'} aria-label={t('basemap')} title={t('basemap')} onClick={() => setPopup(popup === 'gallery' ? null : 'gallery')} data-testid="btn-basemap">
              <i className="bi bi-map" aria-hidden="true" />
            </button>
            <button type="button" className="mbtn" aria-label={t('homeView')} title={t('homeView')} onClick={() => map.current?.home(true)} data-testid="btn-home">
              <i className="bi bi-house" aria-hidden="true" />
            </button>
            {popup === 'layers' && (
              <div className="pop layers glass" role="dialog" aria-label={t('layers')} style={{ top: 35 }} onKeyDown={(e) => e.key === 'Escape' && setPopup(null)}>
                <h3>{t('layers')}</h3>
                <label>
                  <input type="checkbox" checked={assetsVisible} onChange={(e) => setAssetsVisible(e.target.checked)} data-testid="layer-assets" />
                  <span className="itile sm">
                    <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                  </span>
                  {t('assets')}
                  <span className="n num">{total}</span>
                </label>
              </div>
            )}
            {popup === 'gallery' && (
              <div className="pop gallery glass" role="dialog" aria-label={t('basemap')} style={{ top: 70 }} onKeyDown={(e) => e.key === 'Escape' && setPopup(null)} data-testid="gallery">
                <h3>{t('basemap')}</h3>
                {gallery
                  .filter((g) => config?.basemaps.some((b) => b.id === g.id))
                  .map((g) => (
                    <button type="button" key={g.id} className="thumb" aria-pressed={basemap === g.id} onClick={() => choose(g.id)} data-testid={`basemap-${g.id}`}>
                      <span style={{ background: g.bg }} />
                      {g.label}
                    </button>
                  ))}
              </div>
            )}
            {failedFrom && (
              <div className="pop glass" role="alert" style={{ top: 0, width: 230, padding: 10, fontSize: 12 }} data-testid="tiles-failed">
                {t('tilesFailed')}
                <div className="actions" style={{ marginTop: 8 }}>
                  <button type="button" className="btn sm primary" onClick={() => choose(failedFrom)}>
                    {t('retry')}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="overlay">
            <div className="toprow" ref={toprow}>
              <div className="titlecard glass pe">
                <div className="t">
                  {menuButton}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h1>{t('mapOf')}</h1>
                    <div className="s">{t('subOf').replace('{n}', String(total))}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <ViewSwitch mode="map" search={query.search} />
                  {me?.role === 'ADMIN' && (
                    <Link className="btn primary sm" to="/assets/new" data-testid="add-asset">
                      <i className="bi bi-plus-lg" aria-hidden="true" />
                      {t('addAsset')}
                    </Link>
                  )}
                </div>
              </div>
              <div className="kpirow" data-testid="kpis">
                <KpiTiles query={query} />
              </div>
            </div>
            <div className="midrow">
              <section className="fpanel glass pe" ref={panel} data-folded={folded} aria-labelledby="fpt" data-testid="filter-panel">
                <div className="ph">
                  <span className="itile sm">
                    <i className="bi bi-funnel" aria-hidden="true" />
                  </span>
                  <b id="fpt">{t('filters')}</b>
                  <button
                    type="button"
                    className="fold"
                    aria-expanded={!folded}
                    aria-controls="fpb"
                    aria-label={t('filters')}
                    onClick={() => {
                      localStorage.setItem('ga-fold', folded ? '0' : '1');
                      setFolded(!folded);
                    }}
                    data-testid="fold-filters"
                  >
                    <i className={`bi bi-chevron-${folded ? 'down' : 'up'}`} aria-hidden="true" />
                  </button>
                </div>
                <div className="pb scroll-thin" id="fpb">
                  <FilterPanel query={query} categories={categories} />
                </div>
              </section>
            </div>
            <div className="botrow" ref={botrow}>
              <div className="legend-wrap pe">{legend}</div>
              <div className="pe" style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                {selected !== null && <AssetCard key={selected} id={selected} onClose={() => setSelected(null)} onChanged={() => { setSelected(null); query.reload(); }} />}
                {selected === null && query.data && query.data.total === 0 && (
                  <div className="glass selcard">
                    <EmptyMessage data={query.data} state={query.state} onClear={() => query.change({ q: '', cat: '', st: '', from: '', to: '' })} />
                  </div>
                )}
                {query.failed && (
                  <div className="glass selcard" role="alert">
                    <p>{t('listLoadError')}</p>
                    <button type="button" className="btn sm" onClick={query.reload}>
                      {t('retry')}
                    </button>
                  </div>
                )}
              </div>
              <div style={{ width: 120 }} aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
    </CanvasShell>
  );
}
