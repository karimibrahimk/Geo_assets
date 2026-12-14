import { useEffect, useState } from 'react';
import { AssetImage } from '../../components/AssetImage.tsx';
import { Link } from 'react-router';
import { api } from '../../api.ts';
import { StatusSymbol, STATUS_TONE } from '../../components/StatusSymbol.tsx';
import { formatDate } from '../../dates.ts';
import { useI18n } from '../../i18n/i18n.tsx';
import { useSession } from '../../session.tsx';
import { ArchiveDialog } from './ArchiveDialog.tsx';
import { statusKey } from './parts.tsx';
import type { AssetDetail } from './types.ts';

/** FR-033: selecting an asset shows number, name, category, status, date and image, with a link to the details. Edit and Delete are for the Admin only. */
export function AssetCard({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const { t, lang } = useI18n();
  const { me } = useSession();
  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'gone'>('loading');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .get<AssetDetail>(`/api/assets/${id}`)
      .then((a) => {
        if (!live) return;
        setAsset(a);
        setState('ready');
      })
      .catch(() => live && setState('gone'));
    return () => {
      live = false;
    };
  }, [id]);

  if (state === 'loading') return <div className="glass selcard">{t('loading')}</div>;
  if (state === 'gone' || !asset) {
    return (
      <div className="glass selcard" role="alert" data-testid="asset-card">
        {t('notAvail')}
        <div className="actions">
          <button type="button" className="btn sm" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    );
  }
  const category = lang === 'ar' ? asset.categoryNameAr : asset.categoryNameEn;
  return (
    <div className="glass selcard" aria-live="polite" data-testid="asset-card">
      <div className="top">
        <span className="itile" style={{ background: `color-mix(in srgb, var(${STATUS_TONE[asset.status]}) 16%, transparent)`, color: 'var(--text)' }}>
          <StatusSymbol status={asset.status} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="nm" data-testid="card-name">
            {asset.name}
          </div>
          <div className="id">
            <span className="num" data-testid="card-number">
              {asset.number}
            </span>{' '}
            · {category}
          </div>
        </div>
        <button type="button" className="fold" aria-label={t('close')} onClick={onClose} data-testid="card-close">
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      </div>
      <div className="stats">
        <div>
          <span>{t('status')}</span>
          <b>{t(statusKey(asset.status))}</b>
        </div>
        <div>
          <span>{t('regDate')}</span>
          <b className="num">{formatDate(asset.registeredOn)}</b>
        </div>
        <div>
          <span>{t('image')}</span>
          {asset.image ? <i className="bi bi-image" aria-hidden="true" /> : t('noImage')}
        </div>
      </div>
      {asset.image && <AssetImage src={asset.image} alt={asset.name} />}
      <div className="actions" style={{ marginTop: 4 }}>
        <Link className="btn sm primary" to={`/assets/${asset.id}`} data-testid="card-details">
          <i className="bi bi-card-text" aria-hidden="true" />
          {t('details')}
        </Link>
        {me?.role === 'ADMIN' && (
          <>
            <Link className="btn sm" to={`/assets/${asset.id}/edit`} data-testid="card-edit">
              <i className="bi bi-pencil" aria-hidden="true" />
              {t('edit')}
            </Link>
            <button type="button" className="btn sm" onClick={() => setDeleting(true)} data-testid="card-delete">
              <i className="bi bi-trash3" aria-hidden="true" />
              {t('del')}
            </button>
          </>
        )}
      </div>
      {deleting && <ArchiveDialog asset={asset} onClose={() => setDeleting(false)} onDone={onChanged} />}
    </div>
  );
}
