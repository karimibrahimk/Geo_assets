import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, OfflineError, type FieldError } from '../api.ts';
import { Dialog } from '../components/Dialog.tsx';
import { useI18n, type TextKey } from '../i18n/i18n.tsx';
import { useSession } from '../session.tsx';
import { checkFullName, checkPassword, checkRole, checkUsername, normaliseName, type RoleValue } from '../../common/user-rules.ts';

/**
 * SCR-09 users (Admin only): list and add (T-06: FR-004, FR-002 AC1), edit name and role (T-07: FR-005),
 * deactivate / reactivate (T-08: FR-006) and reset password (T-09: FR-007). The own row has no role / deactivate / reset
 * actions (BR-03); the server refuses them anyway. Field errors use a red border, `aria-describedby`, and focus moves to the first invalid field (D-09).
 * There is no email or mobile field (FR-004 AC4) and no delete (FR-009).
 */
export interface UserRow {
  id: number;
  username: string;
  fullName: string;
  role: RoleValue;
  active: boolean;
  version: number;
}

type Errors = Partial<Record<'username' | 'fullName' | 'role' | 'password' | 'form', TextKey>>;

/** One message per field error code (P-02). */
export function messageFor(field: string, code: string): TextKey {
  if (code === 'REQUIRED') return 'req';
  if (code === 'DUPLICATE') return 'userDup';
  if (field === 'username') return 'userBad';
  if (field === 'fullName') return 'maxChars';
  if (field === 'password') return code === 'TOO_SHORT' ? 'pwShort' : code === 'TOO_LONG' ? 'pwLong' : 'pwCommon';
  return 'serverError';
}

function fromIssues(issues: { field: string; code: string }[]): Errors {
  const out: Errors = {};
  for (const issue of issues) {
    if (issue.field in { username: 1, fullName: 1, role: 1, password: 1 }) out[issue.field as keyof Errors] ??= messageFor(issue.field, issue.code);
  }
  return out;
}

const ORDER = ['username', 'fullName', 'role', 'password'] as const;
const FIELD_ID = { username: 'nu', fullName: 'nn', role: 'nr', password: 'np' } as const;

function AddUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { t } = useI18n();
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<RoleValue>('VIEWER');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = ORDER.find((f) => next[f]);
    if (first) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`#${FIELD_ID[first]}`)?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const local = fromIssues(
      [checkUsername(normaliseName(username)), checkFullName(normaliseName(fullName)), checkRole(role), checkPassword(password)].filter((i) => i !== undefined),
    );
    if (Object.keys(local).length > 0) return showErrors(local);
    setBusy(true);
    try {
      await api.post('/api/users', { username, fullName, role, password });
      onCreated();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 400 || err.status === 409) && err.errors.length > 0) showErrors(fromIssues(err.errors as FieldError[]));
      else if (!(err instanceof OfflineError)) setErrors({ form: 'serverError' });
    } finally {
      setBusy(false);
    }
  };

  const field = (name: keyof typeof FIELD_ID) => ({
    id: FIELD_ID[name],
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${FIELD_ID[name]}-err` : undefined,
  });
  const err = (name: keyof typeof FIELD_ID) =>
    errors[name] && (
      <div className="err-text" id={`${FIELD_ID[name]}-err`}>
        {t(errors[name])}
      </div>
    );

  return (
    <Dialog title={t('addUser')} onClose={onClose} label="user-dialog">
      <form ref={form} onSubmit={submit} noValidate data-testid="user-form">
        <div className={errors.username ? 'field invalid' : 'field'}>
          <label htmlFor="nu">{t('username')} *</label>
          <input {...field('username')} name="username" dir="ltr" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
          <div className="hint">{t('userRule')}</div>
          {err('username')}
        </div>
        <div className={errors.fullName ? 'field invalid' : 'field'}>
          <div className="row">
            <label htmlFor="nn">{t('fullName')} *</label>
            <span className="hint">{[...fullName].length}/100</span>
          </div>
          <input {...field('fullName')} name="fullName" autoComplete="off" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          {err('fullName')}
        </div>
        <div className="field">
          <label htmlFor="nr">{t('role')}</label>
          <select {...field('role')} name="role" value={role} onChange={(e) => setRole(e.target.value as RoleValue)}>
            <option value="VIEWER">{t('viewer')}</option>
            <option value="ADMIN">{t('admin')}</option>
          </select>
        </div>
        <div className={errors.password ? 'field invalid' : 'field'}>
          <label htmlFor="np">{t('initPw')} *</label>
          <input {...field('password')} name="password" type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="hint">{t('pwRule')}</div>
          {err('password')}
        </div>
        <div className="err-text" role="alert">
          {errors.form ? t(errors.form) : ''}
        </div>
        <div className="actions">
          <button className="btn primary" disabled={busy} aria-busy={busy} data-testid="user-save">
            {t('save')}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Business refusals that are not a field error (BR-03, P-04): one message each. */
function refusalFor(err: unknown): TextKey | null {
  if (!(err instanceof ApiError)) return err instanceof OfflineError ? null : 'serverError';
  if (err.code === 'LAST_ADMIN') return 'lastAdmin';
  if (err.code === 'SELF_ACTION') return 'selfAction';
  if (err.code === 'STALE') return 'stale';
  return 'serverError';
}

function Actions({ busy, label, onClose, danger }: { busy: boolean; label: string; onClose: () => void; danger?: boolean }) {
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

interface ChangeProps {
  user: UserRow;
  onClose: () => void;
  /** `stale` is true when the record changed under the Admin: the list is read again and the dialog closes. */
  onDone: (message: TextKey, stale?: boolean) => void;
}

function EditUserDialog({ user, self, onClose, onDone }: ChangeProps & { self: boolean }) {
  const { t } = useI18n();
  const [fullName, setFullName] = useState(user.fullName);
  const [role, setRole] = useState<RoleValue>(user.role);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const local = fromIssues([checkFullName(normaliseName(fullName))].filter((i) => i !== undefined));
    setErrors(local);
    if (local.fullName) return document.getElementById('en')?.focus();
    setBusy(true);
    try {
      await api.patch(`/api/users/${user.id}`, { fullName, role, version: user.version });
      onDone('userSaved');
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.errors.length > 0) setErrors(fromIssues(err.errors));
      else if (err instanceof ApiError && err.code === 'STALE') onDone('stale', true);
      else {
        const form = refusalFor(err);
        if (form) setErrors({ form });
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={t('edit')} onClose={onClose} label="edit-dialog">
      <form onSubmit={submit} noValidate data-testid="edit-form">
        <div className="field">
          <span className="lbl">{t('username')}</span>
          <div className="num" data-testid="edit-username">
            {user.username}
          </div>
        </div>
        <div className={errors.fullName ? 'field invalid' : 'field'}>
          <div className="row">
            <label htmlFor="en">{t('fullName')} *</label>
            <span className="hint">{[...fullName].length}/100</span>
          </div>
          <input id="en" name="fullName" autoComplete="off" value={fullName} onChange={(e) => setFullName(e.target.value)} aria-invalid={errors.fullName ? true : undefined} aria-describedby={errors.fullName ? 'en-err' : undefined} />
          {errors.fullName && (
            <div className="err-text" id="en-err">
              {t(errors.fullName)}
            </div>
          )}
        </div>
        <div className="field">
          <label htmlFor="er">{t('role')}</label>
          {self ? (
            <div data-testid="edit-role-fixed">{t(user.role === 'ADMIN' ? 'admin' : 'viewer')}</div>
          ) : (
            <select id="er" name="role" value={role} onChange={(e) => setRole(e.target.value as RoleValue)}>
              <option value="VIEWER">{t('viewer')}</option>
              <option value="ADMIN">{t('admin')}</option>
            </select>
          )}
        </div>
        <div className="err-text" role="alert" data-testid="dialog-error">
          {errors.form ? t(errors.form) : ''}
        </div>
        <Actions busy={busy} label={t('save')} onClose={onClose} />
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose, onDone }: ChangeProps) {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const local = fromIssues([checkPassword(password)].filter((i) => i !== undefined));
    setErrors(local);
    if (local.password) return document.getElementById('rp')?.focus();
    setBusy(true);
    try {
      await api.post(`/api/users/${user.id}/password`, { password, version: user.version });
      onDone('pwReset');
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.errors.length > 0) setErrors(fromIssues(err.errors));
      else if (err instanceof ApiError && err.code === 'STALE') onDone('stale', true);
      else {
        const form = refusalFor(err);
        if (form) setErrors({ form });
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={`${t('resetPw')} — ${user.username}`} onClose={onClose} label="password-dialog">
      <form onSubmit={submit} noValidate data-testid="password-form">
        <div className={errors.password ? 'field invalid' : 'field'}>
          <label htmlFor="rp">{t('newPw')} *</label>
          <input id="rp" name="password" type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={errors.password ? true : undefined} aria-describedby={errors.password ? 'rp-err' : undefined} />
          <div className="hint">{t('pwRule')}</div>
          {errors.password && (
            <div className="err-text" id="rp-err">
              {t(errors.password)}
            </div>
          )}
        </div>
        <div className="err-text" role="alert" data-testid="dialog-error">
          {errors.form ? t(errors.form) : ''}
        </div>
        <Actions busy={busy} label={t('save')} onClose={onClose} />
      </form>
    </Dialog>
  );
}

function DeactivateDialog({ user, onClose, onDone }: ChangeProps) {
  const { t } = useI18n();
  const [error, setError] = useState<TextKey | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post(`/api/users/${user.id}/active`, { active: false, version: user.version });
      onDone('userDeactivated');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'STALE') onDone('stale', true);
      else setError(refusalFor(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={t('deactivate')} onClose={onClose} label="deactivate-dialog">
      <form onSubmit={submit} data-testid="deactivate-form">
        <p>{t('deactQ').replace('{name}', user.fullName)}</p>
        <div className="err-text" role="alert" data-testid="dialog-error">
          {error ? t(error) : ''}
        </div>
        <Actions busy={busy} label={t('deactivate')} onClose={onClose} danger />
      </form>
    </Dialog>
  );
}

export function Users() {
  const { t } = useI18n();
  const { me } = useSession();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'password' | 'deactivate'; user: UserRow } | null>(null);
  const [notice, setNotice] = useState('');

  // `reloads` is bumped to read the list again (after an add, or on retry).
  const [reloads, setReloads] = useState(0);
  useEffect(() => {
    let live = true;
    api
      .get<UserRow[]>('/api/users')
      .then((list) => {
        if (!live) return;
        setUsers(list);
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [reloads]);
  const reload = () => setReloads((n) => n + 1);

  const reactivate = async (u: UserRow) => {
    try {
      await api.post('/api/users/' + u.id + '/active', { active: true, version: u.version });
      setNotice(t('userReactivated'));
    } catch (err) {
      setNotice(t(err instanceof ApiError && err.code === 'STALE' ? 'stale' : 'serverError'));
    }
    reload();
  };

  return (
    <div className="page" data-testid="users-page">
      <div className="head">
        <h1>{t('users')}</h1>
        <button className="btn primary" onClick={() => setAdding(true)} data-testid="add-user">
          <i className="bi bi-person-plus" aria-hidden="true" />
          {t('addUser')}
        </button>
      </div>
      <div role="status" className="hint" data-testid="users-notice">
        {notice}
      </div>
      {failed && (
        <div className="empty" role="alert">
          <p>{t('usersLoadError')}</p>
          <button className="btn" onClick={() => reload()}>
            {t('retry')}
          </button>
        </div>
      )}
      {!failed && users === null && <div className="empty">{t('loading')}</div>}
      {users && users.length === 0 && <div className="empty">{t('usersEmpty')}</div>}
      {users && users.length > 0 && (
        <div className="tablewrap">
          <table className="stack" data-testid="users-table">
            <thead>
              <tr>
                <th>{t('username')}</th>
                <th>{t('fullName')}</th>
                <th>{t('role')}</th>
                <th>{t('accStatus')}</th>
                <th>
                  <span className="sr-only">{t('actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} data-testid={`user-${u.username}`}>
                  <td data-label={t('username')}>
                    <span className="num">{u.username}</span> {u.id === me?.id && <span style={{ color: 'var(--text-2)' }}>{t('you')}</span>}
                  </td>
                  <td data-label={t('fullName')}>{u.fullName}</td>
                  <td data-label={t('role')}>{t(u.role === 'ADMIN' ? 'admin' : 'viewer')}</td>
                  <td data-label={t('accStatus')}>{u.active ? t('active') : <span style={{ color: 'var(--danger)' }}>{t('inactive')}</span>}</td>
                  <td className="acts">
                    <button className="btn sm" onClick={() => setDialog({ kind: 'edit', user: u })} data-testid={`edit-${u.username}`}>
                      {t('edit')}
                    </button>{' '}
                    {u.id !== me?.id && (
                      <>
                        <button className="btn sm" onClick={() => setDialog({ kind: 'password', user: u })} data-testid={`pw-${u.username}`}>
                          {t('resetPw')}
                        </button>{' '}
                        {u.active ? (
                          <button className="btn sm" onClick={() => setDialog({ kind: 'deactivate', user: u })} data-testid={`off-${u.username}`}>
                            {t('deactivate')}
                          </button>
                        ) : (
                          <button className="btn sm" onClick={() => void reactivate(u)} data-testid={`on-${u.username}`}>
                            {t('reactivate')}
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dialog && (() => {
        const done = (message: TextKey) => {
          setDialog(null);
          setNotice(t(message));
          reload();
        };
        const props = { user: dialog.user, onClose: () => setDialog(null), onDone: done };
        if (dialog.kind === 'edit') return <EditUserDialog {...props} self={dialog.user.id === me?.id} />;
        if (dialog.kind === 'password') return <ResetPasswordDialog {...props} />;
        return <DeactivateDialog {...props} />;
      })()}
      {adding && (
        <AddUserDialog
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            setNotice(t('userCreated'));
            reload();
          }}
        />
      )}
    </div>
  );
}
