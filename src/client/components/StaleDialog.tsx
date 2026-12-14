import { useState, type ReactNode } from 'react';
import { Dialog } from './Dialog.tsx';
import { useI18n } from '../i18n/i18n.tsx';

/**
 * T-37, NFR-012, P-04: shown when a save finds the record changed by someone else. The Admin's input is kept. "View latest"
 * shows the differing fields side by side; "Retry with my input" saves again on top of the latest version. If the record
 * was archived meanwhile, saving is disabled.
 */
export interface StaleRow {
  label: string;
  mine: ReactNode;
  latest: ReactNode;
}

export function StaleDialog({ rows, archived, onRetry, onCancel }: { rows: StaleRow[]; archived: boolean; onRetry: () => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [view, setView] = useState(false);
  return (
    <Dialog title={t('staleTitle')} onClose={onCancel} label="stale-dialog">
      <p>{archived ? t('staleArchived') : t('assetStale')}</p>
      {view && !archived && (
        <div className="tablewrap" style={{ marginBottom: 12 }}>
          <table data-testid="stale-diff">
            <thead>
              <tr>
                <th />
                <th>{t('staleMine')}</th>
                <th>{t('staleLatest')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td>{r.mine}</td>
                  <td>{r.latest}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3}>{t('staleSame')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <div className="actions">
        {!archived && !view && (
          <button type="button" className="btn" onClick={() => setView(true)} data-testid="stale-view">
            {t('staleView')}
          </button>
        )}
        <button type="button" className="btn primary" disabled={archived} onClick={onRetry} data-testid="stale-retry">
          {t('staleRetry')}
        </button>
        <button type="button" className="btn" onClick={onCancel} data-testid="stale-cancel">
          {t('close')}
        </button>
      </div>
    </Dialog>
  );
}
