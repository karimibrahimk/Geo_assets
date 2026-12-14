import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, OfflineError } from '../api.ts';
import { Dialog } from '../components/Dialog.tsx';
import { Actions } from '../components/DialogActions.tsx';
import { useI18n, type TextKey } from '../i18n/i18n.tsx';
import { checkCategoryName, normaliseName, lengthOf } from '../../common/user-rules.ts';

/**
 * SCR-08 categories (Admin only): list with the active-asset count, add (T-10: FR-020), rename (T-11: FR-022),
 * delete when never used (T-12: FR-023). Field errors: red border, `aria-describedby`, focus to the first one (D-09).
 */
export interface CategoryRow {
  id: number;
  nameAr: string;
  nameEn: string;
  activeAssets: number;
  version: number;
}

type Field = 'nameAr' | 'nameEn';
type Errors = Partial<Record<Field | 'form', TextKey>>;

const messageFor = (field: Field, code: string): TextKey =>
  code === 'REQUIRED' ? 'req' : code === 'DUPLICATE' ? (field === 'nameAr' ? 'dupAr' : 'dupEn') : 'maxChars50';

/** One message per field error code (P-02); the limit text is the same for both names. */
function toErrors(issues: { field: string; code: string }[]): Errors {
  const out: Errors = {};
  for (const i of issues) if (i.field === 'nameAr' || i.field === 'nameEn') out[i.field] ??= messageFor(i.field, i.code);
  return out;
}

function NamesDialog({ category, onClose, onDone }: { category: CategoryRow | null; onClose: () => void; onDone: (m: TextKey, stale?: boolean) => void }) {
  const { t } = useI18n();
  const [nameAr, setNameAr] = useState(category?.nameAr ?? '');
  const [nameEn, setNameEn] = useState(category?.nameEn ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const show = (next: Errors) => {
    setErrors(next);
    const first = next.nameAr ? 'cn-ar' : next.nameEn ? 'cn-en' : null;
    if (first) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`#${first}`)?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const local = toErrors([checkCategoryName('nameAr', normaliseName(nameAr)), checkCategoryName('nameEn', normaliseName(nameEn))].filter((i) => i !== undefined));
    if (local.nameAr || local.nameEn) return show(local);
    setBusy(true);
    try {
      if (category) await api.patch(`/api/categories/${category.id}`, { nameAr, nameEn, version: category.version });
      else await api.post('/api/categories', { nameAr, nameEn });
      onDone('catSaved');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'STALE') onDone('catStale', true);
      else if (err instanceof ApiError && (err.status === 400 || err.status === 409) && err.errors.length > 0) show(toErrors(err.errors));
      else if (!(err instanceof OfflineError)) setErrors({ form: 'serverError' });
    } finally {
      setBusy(false);
    }
  };

  const input = (field: Field, id: string, label: TextKey, value: string, set: (v: string) => void, dir?: 'ltr') => (
    <div className={errors[field] ? 'field invalid' : 'field'}>
      <div className="row">
        <label htmlFor={id}>{t(label)} *</label>
        <span className="hint">{lengthOf(value)}/50</span>
      </div>
      <input id={id} name={field} dir={dir} autoComplete="off" value={value} onChange={(e) => set(e.target.value)} aria-invalid={errors[field] ? true : undefined} aria-describedby={errors[field] ? `${id}-err` : undefined} />
      {errors[field] && (
        <div className="err-text" id={`${id}-err`}>
          {t(errors[field])}
        </div>
      )}
    </div>
  );

  return (
    <Dialog title={t(category ? 'rename' : 'addCat')} onClose={onClose} label="category-dialog">
      <form ref={form} onSubmit={submit} noValidate data-testid="category-form">
        {input('nameAr', 'cn-ar', 'catAr', nameAr, setNameAr)}
        {input('nameEn', 'cn-en', 'catEn', nameEn, setNameEn, 'ltr')}
        <div className="err-text" role="alert">
          {errors.form ? t(errors.form) : ''}
        </div>
        <Actions busy={busy} label={t('save')} onClose={onClose} />
      </form>
    </Dialog>
  );
}

/** FR-023: a linked category shows the reason; an unused one asks for a confirmation. */
function DeleteDialog({ category, onClose, onDone }: { category: CategoryRow; onClose: () => void; onDone: (m: TextKey, stale?: boolean) => void }) {
  const { t, lang } = useI18n();
  const [linked, setLinked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.delete(`/api/categories/${category.id}`);
      onDone('catDeleted');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CATEGORY_IN_USE') setLinked(Number(err.errors[0]?.params?.assets ?? 0));
      else if (err instanceof ApiError && err.code === 'NOT_FOUND') onDone('catDeleted');
      else if (!(err instanceof OfflineError)) setError(true);
    } finally {
      setBusy(false);
    }
  };
  const name = lang === 'ar' ? category.nameAr : category.nameEn;
  if (linked !== null) {
    return (
      <Dialog title={t('delCat')} onClose={() => onDone('catSaved', true)} label="delete-dialog">
        <p data-testid="category-linked">{t('catLinked').replace('{n}', String(linked))}</p>
        <div className="actions">
          <button className="btn primary" onClick={() => onDone('catSaved', true)} data-testid="dialog-ok">
            {t('ok')}
          </button>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog title={t('delCat')} onClose={onClose} label="delete-dialog">
      <form onSubmit={submit} data-testid="delete-form">
        <p>{t('delCatQ').replace('{name}', name)}</p>
        <div className="err-text" role="alert">
          {error ? t('serverError') : ''}
        </div>
        <Actions busy={busy} label={t('del')} onClose={onClose} danger />
      </form>
    </Dialog>
  );
}

export function Categories() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState<CategoryRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloads, setReloads] = useState(0);
  const [dialog, setDialog] = useState<{ kind: 'add' } | { kind: 'rename' | 'delete'; category: CategoryRow } | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let live = true;
    api
      .get<CategoryRow[]>('/api/categories')
      .then((list) => {
        if (!live) return;
        setRows(list);
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [reloads]);
  const reload = () => setReloads((n) => n + 1);
  const done = (message: TextKey, quiet?: boolean) => {
    setDialog(null);
    setNotice(quiet ? '' : t(message));
    reload();
  };

  return (
    <div className="page" data-testid="categories-page">
      <div className="head">
        <h1>{t('categories')}</h1>
        <button className="btn primary" onClick={() => setDialog({ kind: 'add' })} data-testid="add-category">
          <i className="bi bi-plus-lg" aria-hidden="true" />
          {t('addCat')}
        </button>
      </div>
      <div role="status" className="hint" data-testid="categories-notice">
        {notice}
      </div>
      {failed && (
        <div className="empty" role="alert">
          <p>{t('catsLoadError')}</p>
          <button className="btn" onClick={reload}>
            {t('retry')}
          </button>
        </div>
      )}
      {!failed && rows === null && <div className="empty">{t('loading')}</div>}
      {rows && rows.length === 0 && <div className="empty">{t('noCats')}</div>}
      {rows && rows.length > 0 && (
        <div className="tablewrap">
          <table className="stack" data-testid="categories-table">
            <thead>
              <tr>
                <th>{t('catAr')}</th>
                <th>{t('catEn')}</th>
                <th>{t('activeAssets')}</th>
                <th>
                  <span className="sr-only">{t('actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} data-testid={`category-${c.id}`}>
                  <td data-label={t('catAr')}>{c.nameAr}</td>
                  <td data-label={t('catEn')} dir="ltr" lang="en" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>
                    {c.nameEn}
                  </td>
                  <td data-label={t('activeAssets')} className="num">
                    {c.activeAssets}
                  </td>
                  <td className="acts">
                    <button className="btn sm" onClick={() => setDialog({ kind: 'rename', category: c })} data-testid={`rename-${c.id}`}>
                      {t('rename')}
                    </button>{' '}
                    <button className="btn sm" onClick={() => setDialog({ kind: 'delete', category: c })} data-testid={`delete-${c.id}`}>
                      {t('del')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dialog?.kind === 'add' && <NamesDialog category={null} onClose={() => setDialog(null)} onDone={(m, stale) => done(m, stale)} />}
      {dialog?.kind === 'rename' && <NamesDialog category={dialog.category} onClose={() => setDialog(null)} onDone={(m, stale) => done(m, stale)} />}
      {dialog?.kind === 'delete' && <DeleteDialog category={dialog.category} onClose={() => setDialog(null)} onDone={(m, quiet) => done(m, quiet)} />}
    </div>
  );
}
