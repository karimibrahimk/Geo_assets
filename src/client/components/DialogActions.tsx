import { useI18n } from '../i18n/i18n.tsx';

/** The button row of a form dialog: the confirm button (submits the form) and Cancel. */
export function Actions({ busy, label, onClose, danger }: { busy: boolean; label: string; onClose: () => void; danger?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="actions">
      <button className={danger ? 'btn danger' : 'btn primary'} disabled={busy} aria-busy={busy} data-testid="dialog-confirm">
        {label}
      </button>
      <button type="button" className="btn" onClick={onClose}>
        {t('close')}
      </button>
    </div>
  );
}
