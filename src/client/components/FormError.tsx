import { getLastTraceId } from '../api.ts';
import { useI18n, type TextKey } from '../i18n/i18n.tsx';

/** A form-level error (not tied to one field), as a live region. A server error also shows its trace id (T-28, P-08). */
export function FormError({ k, testId = 'form-error' }: { k: TextKey | null | undefined; testId?: string }) {
  const { t } = useI18n();
  const trace = k === 'serverError' || k === 'assetFormError' ? getLastTraceId() : undefined;
  return (
    <div className="err-text" role="alert" data-testid={testId}>
      {k ? t(k) : ''}
      {k && trace ? <span className="num" dir="ltr"> ({trace})</span> : null}
    </div>
  );
}
