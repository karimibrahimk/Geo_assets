import { useEffect, useState } from 'react';
import { isOffline, onOfflineChange } from '../api.ts';
import { useI18n } from '../i18n/i18n.tsx';

/** "A connection is required. Your form input is kept." on every screen while offline (P-09, FR-060 AC3). */
export function OfflineBanner() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(isOffline);
  useEffect(() => onOfflineChange(setOffline), []);
  if (!offline) return null;
  return (
    <div className="banner warn" role="alert" data-testid="offline-banner">
      <i className="bi bi-wifi-off" aria-hidden="true" /> {t('offline')}
    </div>
  );
}
