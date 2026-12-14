import { useEffect, useState } from 'react';
import { AssetImage } from '../../components/AssetImage.tsx';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api.ts';
import { StatusSymbol } from '../../components/StatusSymbol.tsx';
import { formatDate } from '../../dates.ts';
import { useI18n } from '../../i18n/i18n.tsx';
import { useSession } from '../../session.tsx';
import { AppShell } from '../../shell/AppShell.tsx';
import { ArchiveDialog } from './ArchiveDialog.tsx';
import { statusKey } from './parts.tsx';
import type { AssetDetail } from './types.ts';

/** SCR-05 asset details (FR-013): all fields, "Show on map", Edit and Delete for the Admin. An archived or unknown id shows "not available". */
export function AssetDetails() {
  const { t, lang } = useI18n();
  const { me } = useSession();
  const navigate = useNavigate();
  const { id } = useParams();
  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'error'>('loading');
  const [deleting, setDeleting] = useState(false);
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let live = true;
    api
      .get<AssetDetail>(`/api/assets/${id}`)
      .then((a) => {
        if (!live) return;
        setAsset(a);
        setState('ready');
      })
      .catch((error: { status?: number }) => live && setState(error.status === 404 ? 'gone' : 'error'));
    return () => {
      live = false;
    };
  }, [id, reloads]);

  return (
    <AppShell>
      <div className="page details" data-testid="asset-details">
        <p>
          <Link to="/assets">
            <i className={`bi bi-arrow-${lang === 'ar' ? 'right' : 'left'}`} aria-hidden="true" /> {t('assets')}
          </Link>
        </p>
        {state === 'loading' && <div className="empty">{t('loading')}</div>}
        {state === 'error' && (
          <div className="empty" role="alert">
            <p>{t('listLoadError')}</p>
            <button type="button" className="btn" onClick={() => setReloads((n) => n + 1)}>
              {t('retry')}
            </button>
          </div>
        )}
        {state === 'gone' && (
          <div className="empty" role="alert" data-testid="not-available">
            {t('notAvail')}
            <br />
            <Link to="/assets">{t('home')}</Link>
          </div>
        )}
        {state === 'ready' && asset && (
          <>
            <h1>{asset.name}</h1>
            <div className="grid2">
              <div className="card">
                <dl className="kv">
                  <dt>{t('number')}</dt>
                  <dd className="num" data-testid="d-number">
                    {asset.number}
                  </dd>
                  <dt>{t('name')}</dt>
                  <dd data-testid="d-name">{asset.name}</dd>
                  <dt>{t('category')}</dt>
                  <dd data-testid="d-category">{lang === 'ar' ? asset.categoryNameAr : asset.categoryNameEn}</dd>
                  <dt>{t('status')}</dt>
                  <dd data-testid="d-status">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <StatusSymbol status={asset.status} />
                      {t(statusKey(asset.status))}
                    </span>
                  </dd>
                  <dt>{t('regDate')}</dt>
                  <dd className="num" data-testid="d-date">
                    {formatDate(asset.registeredOn)}
                  </dd>
                  <dt>{t('location')}</dt>
                  <dd className="num" data-testid="d-location">
                    {asset.lat.toFixed(6)}, {asset.lng.toFixed(6)}
                  </dd>
                  <dt>{t('notes')}</dt>
                  <dd data-testid="d-notes" style={{ whiteSpace: 'pre-wrap' }}>
                    {asset.notes ? asset.notes : <span style={{ color: 'var(--text-2)' }}>{t('noNotes')}</span>}
                  </dd>
                  <dt>{t('image')}</dt>
                  <dd data-testid="d-image">
                    {asset.image ? <AssetImage src={asset.image} alt={asset.name} /> : <span style={{ color: 'var(--text-2)' }}>{t('noImage')}</span>}
                  </dd>
                </dl>
                <div className="actions">
                  <Link className="btn" to="/assets" state={{ focus: asset.id, lng: asset.lng, lat: asset.lat }} data-testid="show-on-map">
                    <i className="bi bi-geo-alt" aria-hidden="true" />
                    {t('showOnMap')}
                  </Link>
                  {me?.role === 'ADMIN' && (
                    <>
                      <Link className="btn primary" to={`/assets/${asset.id}/edit`} data-testid="details-edit">
                        {t('edit')}
                      </Link>
                      <button type="button" className="btn" onClick={() => setDeleting(true)} data-testid="details-delete">
                        {t('del')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            {deleting && <ArchiveDialog asset={asset} onClose={() => setDeleting(false)} onDone={() => navigate('/assets', { replace: true })} />}
          </>
        )}
      </div>
    </AppShell>
  );
}
