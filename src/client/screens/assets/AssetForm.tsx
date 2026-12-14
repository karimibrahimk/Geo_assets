import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, ApiError, OfflineError } from '../../api.ts';
import { AssetImage } from '../../components/AssetImage.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { FormError } from '../../components/FormError.tsx';
import { StaleDialog, type StaleRow } from '../../components/StaleDialog.tsx';
import { lengthOf, normaliseName } from '../../../common/user-rules.ts';
import { rules } from '../../../common/rules.ts';
import { formatDate } from '../../dates.ts';
import { useI18n, type TextKey } from '../../i18n/i18n.tsx';
import { Picker, type Point } from '../../map/Picker.tsx';
import type { Status } from '../../query/useAssetQuery.ts';
import { AppShell } from '../../shell/AppShell.tsx';
import { statusKey } from './parts.tsx';
import type { AssetDetail } from './types.ts';
import { useCategories } from './useCategories.ts';

/**
 * SCR-06 register / edit an asset (F-02: FR-010, FR-011, FR-014, FR-021; F-04: FR-030, FR-035, FR-036). The input is kept
 * on every error (P-09). Number and date are shown read-only and are never sent (BR-06, BR-07). Before saving a new asset,
 * or when the location or the category changed, the nearby check runs; the Admin may save anyway (BR-13).
 */
type Field = 'name' | 'categoryId' | 'status' | 'notes' | 'location' | 'image';
type Errors = Partial<Record<Field | 'form', TextKey>>;
const ORDER: Field[] = ['name', 'categoryId', 'status', 'notes', 'image', 'location'];
const IDS: Record<Field, string> = { name: 'an', categoryId: 'ac', status: 'as', notes: 'ano', image: 'aimg', location: 'pick' };
const STATUSES: Status[] = ['GOOD', 'MAINT', 'OUT'];

function messageFor(field: Field, code: string): TextKey {
  if (field === 'image') return code === 'IMAGE_TOO_LARGE' ? 'imageLarge' : 'imageType';
  if (field === 'location') return code === 'OUTSIDE_KSA' ? 'outKsa' : 'pickReq';
  if (code === 'REQUIRED' || code === 'INVALID_CATEGORY' || code === 'INVALID_STATUS') return field === 'categoryId' ? 'catReq' : field === 'status' ? 'statusReq' : 'req';
  return field === 'notes' ? 'maxNotes' : 'maxName';
}

interface NearMatch {
  id: number;
  number: string;
  name: string;
  distance: number;
}

export function AssetForm({ mode }: { mode: 'create' | 'edit' }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { id } = useParams();
  const categories = useCategories();
  const [loaded, setLoaded] = useState<'loading' | 'ready' | 'gone'>(mode === 'edit' ? 'loading' : 'ready');
  const [original, setOriginal] = useState<AssetDetail | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<Status | ''>('');
  const [notes, setNotes] = useState('');
  const [point, setPoint] = useState<Point | null>(null);
  // FR-015: a newly chosen file, or the wish to remove the current image. Nothing is sent until Save.
  // The preview address is made when a file is chosen (not while rendering) and released when it is replaced or the form closes.
  const [chosen, setChosen] = useState<{ file: File; url: string } | null>(null);
  const file = chosen?.file ?? null;
  const preview = chosen?.url ?? null;
  const setFile = (next: File | null) => setChosen(next ? { file: next, url: URL.createObjectURL(next) } : null);
  const [removeImage, setRemoveImage] = useState(false);
  useEffect(() => () => { if (chosen) URL.revokeObjectURL(chosen.url); }, [chosen]);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<NearMatch[] | null>(null);
  // T-37: the latest saved record when a save found it changed (null = it was archived meanwhile).
  const [stale, setStale] = useState<{ latest: AssetDetail | null } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // One id per form, so a re-submit after a lost answer cannot register the asset twice (P-09).
  const requestId = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    if (mode !== 'edit') return;
    let live = true;
    api
      .get<AssetDetail>(`/api/assets/${id}`)
      .then((a) => {
        if (!live) return;
        setOriginal(a);
        setName(a.name);
        setCategoryId(String(a.categoryId));
        setStatus(a.status);
        setNotes(a.notes ?? '');
        setPoint({ lat: a.lat, lng: a.lng });
        setLoaded('ready');
      })
      .catch(() => live && setLoaded('gone'));
    return () => {
      live = false;
    };
  }, [mode, id]);

  const show = (next: Errors) => {
    setErrors(next);
    const first = ORDER.find((f) => next[f]);
    if (first) requestAnimationFrame(() => document.getElementById(IDS[first])?.focus());
  };

  const local = (): Errors => {
    const e: Errors = {};
    const n = normaliseName(name);
    if (n === '') e.name = 'req';
    else if (lengthOf(n) > rules.assetName.max) e.name = 'maxName';
    if (categoryId === '') e.categoryId = 'catReq';
    if (status === '') e.status = 'statusReq';
    if (lengthOf(notes) > rules.notes.max) e.notes = 'maxNotes';
    if (!point) e.location = 'pickReq';
    if (file) {
      const okName = /\.(jpe?g|png)$/i.test(file.name) || file.type === 'image/jpeg' || file.type === 'image/png';
      if (file.size > rules.image.maxBytes) e.image = 'imageLarge';
      else if (!okName) e.image = 'imageType';
    }
    return e;
  };

  const body = () => ({ name, categoryId: Number(categoryId), status, notes, lat: point?.lat, lng: point?.lng });

  /** JSON when the image is untouched; multipart (`data` + `image` / `removeImage`) when it changes (tech spec §4). */
  const payload = (extra: Record<string, unknown>): unknown => {
    if (!file && !removeImage) return { ...body(), ...extra };
    const form = new FormData();
    form.append('data', JSON.stringify({ ...body(), ...extra }));
    if (file) form.append('image', file);
    else form.append('removeImage', 'true');
    return form;
  };

  const save = async (version = original?.version) => {
    setBusy(true);
    try {
      const saved =
        mode === 'create'
          ? await api.post<AssetDetail>('/api/assets', payload({ createRequestId: requestId }))
          : await api.patch<AssetDetail>(`/api/assets/${id}`, payload({ version }));
      navigate(`/assets/${saved.id}`, { replace: true, state: { saved: saved.number } });
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'IMAGE_TOO_LARGE' || err.code === 'IMAGE_TYPE')) show({ image: messageFor('image', err.code) });
      else if (err instanceof ApiError && err.status === 400 && err.errors.length > 0) {
        const next: Errors = {};
        for (const e of err.errors) if ((ORDER as string[]).includes(e.field)) next[e.field as Field] ??= messageFor(e.field as Field, e.code);
        show(next);
      } else if (err instanceof ApiError && err.code === 'STALE') {
        const latest = await api.get<AssetDetail>(`/api/assets/${id}`).catch(() => null);
        setStale({ latest });
      }
      else if (err instanceof ApiError && err.code === 'NOT_FOUND') setLoaded('gone');
      else if (!(err instanceof OfflineError)) setErrors({ form: 'assetFormError' });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const e = local();
    if (Object.keys(e).length > 0) return show(e);
    setErrors({});
    // FR-035: on create, and on edit only when the location or the category changed (AC2, AC5).
    const needsCheck = mode === 'create' || (original !== null && (original.lat !== point?.lat || original.lng !== point?.lng || String(original.categoryId) !== categoryId));
    if (needsCheck && point) {
      setBusy(true);
      try {
        const { matches } = await api.post<{ matches: NearMatch[] }>('/api/assets/nearby-check', { lat: point.lat, lng: point.lng, categoryId: Number(categoryId), ...(mode === 'edit' ? { excludeId: Number(id) } : {}) });
        if (matches.length > 0) {
          setBusy(false);
          return setNear(matches);
        }
      } catch (err) {
        setBusy(false);
        if (!(err instanceof OfflineError)) setErrors({ form: 'assetFormError' });
        return;
      }
      setBusy(false);
    }
    await save();
  };

  const err = (f: Field) =>
    errors[f] && (
      <div className="err-text" id={`${IDS[f]}-err`} data-testid={`err-${f}`}>
        {t(errors[f])}
      </div>
    );
  const aria = (f: Field) => ({ 'aria-invalid': errors[f] ? true : undefined, 'aria-describedby': errors[f] ? `${IDS[f]}-err` : undefined });
  const title = t(mode === 'create' ? 'newAsset' : 'editAsset');
  const staleRows = (): StaleRow[] => {
    const latest = stale?.latest;
    if (!latest) return [];
    const catName = (cid: number) => { const c = categories.find((x) => x.id === cid); return c ? (lang === 'ar' ? c.nameAr : c.nameEn) : String(cid); };
    const rows: StaleRow[] = [
      { label: t('name'), mine: normaliseName(name), latest: latest.name },
      { label: t('category'), mine: catName(Number(categoryId)), latest: lang === 'ar' ? latest.categoryNameAr : latest.categoryNameEn },
      { label: t('status'), mine: status ? t(statusKey(status)) : '', latest: t(statusKey(latest.status)) },
      { label: t('notes'), mine: notes, latest: latest.notes ?? '' },
      { label: t('location'), mine: point ? `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}` : '', latest: `${latest.lat.toFixed(6)}, ${latest.lng.toFixed(6)}` },
    ];
    return rows.filter((r) => String(r.mine) !== String(r.latest));
  };

  if (loaded === 'loading') return <AppShell><div className="page"><div className="empty">{t('loading')}</div></div></AppShell>;
  if (loaded === 'gone') {
    return (
      <AppShell>
        <div className="page">
          <div className="empty" role="alert" data-testid="not-available">
            {t('notAvail')}
            <br />
            <Link to="/assets">{t('home')}</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="page" data-testid="asset-form-page">
        <p>
          <Link to={mode === 'edit' ? `/assets/${id}` : '/assets'}>
            <i className={`bi bi-arrow-${lang === 'ar' ? 'right' : 'left'}`} aria-hidden="true" /> {t('assets')}
          </Link>
        </p>
        <h1>{title}</h1>
        <form ref={form} onSubmit={submit} noValidate data-testid="asset-form">
          <div className="grid2">
            <div className="card">
              <div className="field">
                <span className="lbl">{t('number')}</span>
                <div className="num" data-testid="f-number">{original ? original.number : t('numberAuto')}</div>
              </div>
              <div className="field">
                <span className="lbl">{t('regDate')}</span>
                <div className="num" data-testid="f-date">{original ? formatDate(original.registeredOn) : t('dateAuto')}</div>
              </div>
              <div className={errors.name ? 'field invalid' : 'field'}>
                <div className="row">
                  <label htmlFor="an">{t('name')} *</label>
                  <span className="hint">{lengthOf(name)}/{rules.assetName.max}</span>
                </div>
                <input id="an" name="name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} {...aria('name')} />
                {err('name')}
              </div>
              <div className={errors.categoryId ? 'field invalid' : 'field'}>
                <label htmlFor="ac">{t('category')} *</label>
                <select id="ac" name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} {...aria('categoryId')}>
                  <option value="">{t('choose')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
                {err('categoryId')}
              </div>
              <div className={errors.status ? 'field invalid' : 'field'}>
                <label htmlFor="as">{t('status')} *</label>
                <select id="as" name="status" value={status} onChange={(e) => setStatus(e.target.value as Status)} {...aria('status')}>
                  <option value="">{t('choose')}</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t(statusKey(s))}
                    </option>
                  ))}
                </select>
                {err('status')}
              </div>
              <div className={errors.notes ? 'field invalid' : 'field'}>
                <div className="row">
                  <label htmlFor="ano">{t('notes')}</label>
                  <span className="hint">{lengthOf(notes)}/{rules.notes.max}</span>
                </div>
                <textarea id="ano" name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} {...aria('notes')} />
                {err('notes')}
              </div>
              <div className={errors.image ? 'field invalid' : 'field'} data-testid="image-field">
                <span className="lbl">{t('image')}</span>
                {preview ? (
                  <img src={preview} alt={t('imageChosen')} style={{ maxWidth: '100%', maxHeight: 160, height: 'auto', borderRadius: 8 }} data-testid="image-preview" />
                ) : original?.image && !removeImage ? (
                  <AssetImage src={original.image} alt={original.name} maxWidth={240} />
                ) : (
                  <div style={{ color: 'var(--text-2)' }} data-testid="image-none">{removeImage ? t('imageWillRemove') : t('noImage')}</div>
                )}
                <div className="actions" style={{ marginTop: 6, position: 'relative' }}>
                  <label className="btn" htmlFor="aimg">
                    <i className="bi bi-image" aria-hidden="true" />
                    {t(original?.image || file ? 'imageReplace' : 'imageChoose')}
                  </label>
                  <input
                    id="aimg"
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png"
                    data-testid="image-input"
                    {...aria('image')}
                    onChange={(e) => {
                      setFile(e.target.files?.[0] ?? null);
                      setRemoveImage(false);
                      setErrors((prev) => ({ ...prev, image: undefined }));
                      e.target.value = '';
                    }}
                  />
                  {file ? (
                    <button type="button" className="btn" data-testid="image-clear" onClick={() => setFile(null)}>
                      {t('imageRemove')}
                    </button>
                  ) : original?.image ? (
                    <button type="button" className="btn" data-testid="image-remove" onClick={() => setRemoveImage((v) => !v)}>
                      {t(removeImage ? 'imageKeep' : 'imageRemove')}
                    </button>
                  ) : null}
                </div>
                <span className="hint">{t('imageHint')}</span>
                {err('image')}
              </div>
            </div>
            <div className="card">
              <div className={errors.location ? 'field invalid' : 'field'}>
                <span className="lbl">{t('location')} *</span>
                <Picker value={point} onChange={setPoint} invalid={Boolean(errors.location)} {...(errors.location ? { describedBy: 'pick-err' } : {})} />
                {err('location')}
              </div>
            </div>
          </div>
          <FormError k={errors.form} />
          <div className="actions">
            <button className="btn primary" disabled={busy} aria-busy={busy} data-testid="asset-save">
              {t('save')}
            </button>
            <Link className="btn" to={mode === 'edit' ? `/assets/${id}` : '/assets'}>
              {t('close')}
            </Link>
          </div>
        </form>
        {stale && (
          <StaleDialog
            rows={staleRows()}
            archived={stale.latest === null}
            onCancel={() => setStale(null)}
            onRetry={() => {
              const latest = stale.latest;
              setStale(null);
              if (latest) {
                setOriginal(latest);
                void save(latest.version);
              }
            }}
          />
        )}
        {near && (
          <Dialog title={`⚠ ${t('nearTitle')}`} onClose={() => setNear(null)} label="near-dialog">
            <p>{t('nearText').replace('{n}', String(near.length))}</p>
            <ul style={{ paddingInlineStart: 18 }} data-testid="near-list">
              {near.map((m) => (
                <li key={m.id}>
                  <span className="num">{m.number}</span> — {m.name} — <span className="num">{m.distance.toFixed(1)} {t('meters')}</span>{' '}
                  <Link to={`/assets/${m.id}`} target="_blank" rel="noopener">
                    {t('view')}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="actions">
              <button
                type="button"
                className="btn primary"
                data-testid="near-save"
                onClick={() => {
                  setNear(null);
                  void save();
                }}
              >
                {t('saveAnyway')}
              </button>
              <button type="button" className="btn" onClick={() => setNear(null)} data-testid="near-back">
                {t('backToForm')}
              </button>
            </div>
          </Dialog>
        )}
      </div>
    </AppShell>
  );
}
