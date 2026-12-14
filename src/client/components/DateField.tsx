import { useRef, useState } from 'react';
import { formatDate, maskDate, parseDate } from '../dates.ts';
import { useI18n } from '../i18n/i18n.tsx';

/**
 * Date input (T-27, FR-051, ADR-0015): a masked DD/MM/YYYY text field plus a calendar from the browser's own date
 * picker, so a date can be typed with the keyboard only. `value` and `onChange` use ISO `YYYY-MM-DD`; an empty field is
 * `''`. A text that is not a real date is an error next to the field and the value is not applied.
 */
export function DateField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (iso: string) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState(formatDate(value));
  const [bad, setBad] = useState(false);
  const [shown, setShown] = useState(value);
  const picker = useRef<HTMLInputElement>(null);

  // The value changed from outside (Clear, back / forward): show it. Done during render, the documented derive-state pattern.
  if (value !== shown) {
    setShown(value);
    setText(formatDate(value));
    setBad(false);
  }

  const apply = (next: string) => {
    setText(next);
    if (next === '') {
      setBad(false);
      setShown('');
      onChange('');
      return;
    }
    if (next.length < 10) {
      setBad(false);
      return;
    }
    const iso = parseDate(next);
    setBad(iso === null);
    if (iso !== null) {
      setShown(iso);
      onChange(iso);
    }
  };

  return (
    <div className={bad ? 'field invalid' : 'field'}>
      <label htmlFor={id}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          id={id}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          placeholder="DD/MM/YYYY"
          value={text}
          onChange={(e) => apply(maskDate(e.target.value))}
          onBlur={() => text.length > 0 && text.length < 10 && setBad(true)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${id}-err` : undefined}
        />
        <button type="button" className="btn icon" aria-label={`${label} — ${t('calendar')}`} onClick={() => picker.current?.showPicker?.()}>
          <i className="bi bi-calendar3" aria-hidden="true" />
        </button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden="true" value={value} onChange={(e) => apply(formatDate(e.target.value))} style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }} />
      </div>
      {bad && (
        <div className="err-text" id={`${id}-err`}>
          {t('badDate')}
        </div>
      )}
    </div>
  );
}
