import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import { StatusSymbol, STATUS_ORDER, STATUS_TONE } from '../components/StatusSymbol.tsx';
import { useI18n } from '../i18n/i18n.tsx';
import type { Status } from '../query/useAssetQuery.ts';
import { statusKey } from './assets/parts.tsx';

/** SCR-07 dashboard (F-05, FR-040…FR-042): total, per status, per category. Counts are exact numbers, active assets only. */
interface DashboardDto {
  total: number;
  byStatus: Record<Status, number>;
  byCategory: { id: number; nameAr: string; nameEn: string; count: number }[];
}

export function Dashboard() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<DashboardDto | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloads, setReloads] = useState(0);
  useEffect(() => {
    let live = true;
    api
      .get<DashboardDto>('/api/dashboard')
      .then((d) => {
        if (!live) return;
        setData(d);
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [reloads]);

  if (failed) {
    return (
      <div className="page" data-testid="dashboard">
        <div className="empty" role="alert">
          <p>{t('dashLoadError')}</p>
          <button type="button" className="btn" onClick={() => setReloads((n) => n + 1)}>
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="page" data-testid="dashboard">
        <div className="empty">{t('loading')}</div>
      </div>
    );
  }
  const total = data.total;
  const max = Math.max(1, ...data.byCategory.map((c) => c.count));
  const r = 52;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const tile = (key: string, icon: React.ReactNode, tone: string, label: string, value: number, share: number | null) => (
    <div className="kpi" key={key} data-testid={`dash-${key}`}>
      <span className="itile" style={{ background: `color-mix(in srgb, var(${tone}) 14%, transparent)`, color: `var(${tone})` }}>
        {icon}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="k">{label}</div>
        <div className="v num" data-testid={`dash-${key}-value`}>
          {value}
        </div>
        {share !== null && (
          <div className="meter" aria-hidden="true">
            <i style={{ width: `${share}%`, background: `var(${tone})` }} />
          </div>
        )}
        {share !== null && <div className="k" style={{ marginTop: 4 }}>{Math.round(share)}%</div>}
      </div>
    </div>
  );
  return (
    <div className="page page-fade" data-testid="dashboard">
      <div className="head">
        <div>
          <h1>{t('dashTitle')}</h1>
          <div className="lead" style={{ margin: 0 }}>
            {t('subOf').replace('{n}', String(total))}
          </div>
        </div>
      </div>
      {total === 0 && (
        <div className="card empty" style={{ marginBottom: 12 }}>
          <i className="bi bi-bar-chart" aria-hidden="true" />
          {t('noAssets')}
        </div>
      )}
      <div className="kpis">
        {tile('total', <i className="bi bi-geo-alt-fill" aria-hidden="true" />, '--primary', t('total'), total, null)}
        {STATUS_ORDER.map((s) => tile(s, <StatusSymbol status={s} />, STATUS_TONE[s], t(statusKey(s)), data.byStatus[s], total ? (data.byStatus[s] * 100) / total : 0))}
      </div>
      <div className="grid2" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.6fr)' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="itile">
              <i className="bi bi-pie-chart" aria-hidden="true" />
            </span>
            <b style={{ fontSize: 13 }}>{t('byStatus')}</b>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={t('byStatus')}>
              {total === 0 ? (
                <circle r={r} cx="70" cy="70" fill="none" style={{ stroke: 'var(--surface-2)' }} strokeWidth="16" />
              ) : (
                STATUS_ORDER.map((s) => {
                  const length = (circumference * data.byStatus[s]) / total;
                  const circle = <circle key={s} r={r} cx="70" cy="70" fill="none" style={{ stroke: `var(${STATUS_TONE[s]})` }} strokeWidth="16" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />;
                  offset += length;
                  return circle;
                })
              )}
              <text x="70" y="64" textAnchor="middle" fontSize="26" fontWeight="800" style={{ fill: 'var(--text)', fontFamily: 'Tajawal' }}>
                {total}
              </text>
              <text x="70" y="86" textAnchor="middle" fontSize="11" style={{ fill: 'var(--text-2)', fontFamily: 'Tajawal' }}>
                {t('total')}
              </text>
            </svg>
            <div style={{ display: 'grid', gap: 8, fontSize: 12, flex: 1 }}>
              {STATUS_ORDER.map((s) => (
                <div key={s} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <StatusSymbol status={s} size={13} />
                    {t(statusKey(s))}
                  </span>
                  <b className="num">{data.byStatus[s]}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="itile">
              <i className="bi bi-bar-chart-line" aria-hidden="true" />
            </span>
            <b style={{ fontSize: 13 }}>{t('byCat')}</b>
          </div>
          <div style={{ display: 'grid', gap: 10 }} data-testid="by-category">
            {data.byCategory.map((c) => (
              <div key={c.id} data-testid={`cat-row-${c.id}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px,1fr) minmax(0,2fr) 44px', gap: 10, alignItems: 'center', fontSize: 12 }}>
                <span>{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                <div className="meter" style={{ height: 8, margin: 0 }} aria-hidden="true">
                  <i style={{ width: `${(c.count * 100) / max}%`, background: 'var(--primary)' }} />
                </div>
                <b className="num" style={{ textAlign: 'end' }}>
                  {c.count}
                </b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
