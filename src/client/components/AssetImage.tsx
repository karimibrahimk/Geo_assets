import { useState } from 'react';
import { useI18n } from '../i18n/i18n.tsx';

/** The asset picture, or "Image unavailable" when its file cannot be loaded (ADR-0009: a row whose file is gone). */
export function AssetImage({ src, alt, maxWidth = '100%' }: { src: string; alt: string; maxWidth?: number | string }) {
  const { t } = useI18n();
  // Keyed by the address: a new image after a replace gets a fresh chance.
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === src) return <span style={{ color: 'var(--text-2)' }} data-testid="image-unavailable">{t('imageGone')}</span>;
  return <img src={src} alt={alt} style={{ maxWidth, height: 'auto' }} onError={() => setFailed(src)} data-testid="asset-image" />;
}
