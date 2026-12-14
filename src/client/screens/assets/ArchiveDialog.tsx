import { useState, type FormEvent } from 'react';
import { api, ApiError, OfflineError } from '../../api.ts';
import { Dialog } from '../../components/Dialog.tsx';
import { Actions } from '../../components/DialogActions.tsx';
import { useI18n } from '../../i18n/i18n.tsx';

/** FR-012 AC1: "delete" asks for a confirmation, then archives. Cancel changes nothing. */
export function ArchiveDialog({ asset, onClose, onDone }: { asset: { id: number; number: string; version: number }; onClose: () => void; onDone: (number: string) => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post(`/api/assets/${asset.id}/archive`, { version: asset.version });
      onDone(asset.number);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') onDone(asset.number); // already gone
      else if (!(err instanceof OfflineError)) setError(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={t('delTitle')} onClose={onClose} label="archive-dialog">
      <form onSubmit={submit} data-testid="archive-form">
        <p>{t('delText').replace('{n}', asset.number)}</p>
        <div className="err-text" role="alert">
          {error ? t('serverError') : ''}
        </div>
        <Actions busy={busy} label={t('del')} onClose={onClose} danger />
      </form>
    </Dialog>
  );
}
