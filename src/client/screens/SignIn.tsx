import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError, OfflineError } from '../api.ts';
import { useI18n } from '../i18n/i18n.tsx';
import { useSession } from '../session.tsx';
import { OfflineBanner } from '../shell/OfflineBanner.tsx';
import { useTheme } from '../shell/theme.tsx';

/**
 * SCR-01 sign-in (FR-001, FR-007 AC3, FR-008, FR-050). Username and password only: no "forgot password", no
 * registration, no email. One generic message for every refusal (FR-001 AC4). The input is kept on any error (P-09).
 */
const ART_PINS = [
  { x: 70, y: 190, icon: 'lightbulb', colour: '#3FB96B', shape: 'circle' },
  { x: 150, y: 215, icon: 'tree', colour: '#3FB96B', shape: 'circle' },
  { x: 215, y: 165, icon: 'signpost-2', colour: '#F0A030', shape: 'diamond' },
  { x: 290, y: 110, icon: 'droplet', colour: '#FF6B61', shape: 'square' },
] as const;

function SignArt() {
  const { t } = useI18n();
  return (
    <div className="signart" aria-hidden="true">
      <div className="grid" />
      <div className="art">
        <svg width="360" height="300" viewBox="0 0 360 300">
          <path d="M40 210 C90 150 150 240 210 170 S320 120 330 90" fill="none" stroke="rgb(255 255 255/.25)" strokeWidth="3" strokeDasharray="6 8" />
          {ART_PINS.map((p) => (
            <g key={p.icon} transform={`translate(${p.x} ${p.y})`}>
              <circle r={p.shape === 'diamond' ? 26 : 20} fill={p.colour} opacity=".25" />
              {p.shape === 'diamond' && <rect x="-15" y="-15" width="30" height="30" rx="5" transform="rotate(45)" fill={p.colour} stroke="#fff" strokeWidth="2" />}
              {p.shape === 'square' && <rect x="-15" y="-15" width="30" height="30" rx="6" fill={p.colour} stroke="#fff" strokeWidth="2" />}
              {p.shape === 'circle' && <circle r="15" fill={p.colour} stroke="#fff" strokeWidth="2" />}
              <foreignObject x="-10" y="-11" width="20" height="22">
                <i className={`bi bi-${p.icon}`} style={{ color: '#0D1114', fontSize: 16, display: 'block', textAlign: 'center' }} />
              </foreignObject>
            </g>
          ))}
        </svg>
      </div>
      <div className="txt">
        <b>{t('signTitle')}</b>
        <span>{t('signSub')}</span>
      </div>
    </div>
  );
}

export function SignIn() {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const { me, ended, signIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: boolean; password?: boolean }>({});

  const next = new URLSearchParams(location.search).get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/assets';
  if (me) return <Navigate to={target} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const missing = { username: username.trim() === '', password: password === '' };
    setFieldErrors(missing);
    setError('');
    if (missing.username || missing.password) return;
    setBusy(true);
    try {
      await signIn(username, password);
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setError(t('badLogin'));
      else if (err instanceof ApiError && err.status === 400) setFieldErrors({ username: err.errors.some((e) => e.field === 'username'), password: err.errors.some((e) => e.field === 'password') });
      else if (!(err instanceof OfflineError)) setError(t('serverError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <OfflineBanner />
      <div className="signwrap" data-testid="app-root">
        <div className="signin">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="brand">
              <span className="logo">
                <i className="bi bi-geo-alt-fill" aria-hidden="true" />
              </span>
              {t('app')}
            </span>
            <span>
              <button type="button" className="btn icon ghost" aria-label={t('theme')} title={t('theme')} onClick={toggle} data-testid="theme-btn">
                <i className={`bi bi-${theme === 'dark' ? 'sun' : 'moon-stars'}`} aria-hidden="true" />
              </button>
              <button type="button" className="btn sm ghost" lang={lang === 'ar' ? 'en' : 'ar'} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} data-testid="lang-btn">
                {t('lang')}
              </button>
            </span>
          </div>
          <h1>{t('welcome')}</h1>
          <p className="lead">{t('signSub')}</p>
          {ended && (
            <div className="banner err" role="alert" style={{ margin: '0 0 14px' }} data-testid="session-ended">
              {t('sessionEnded')}
            </div>
          )}
          <form onSubmit={submit} noValidate data-testid="signin-form">
            <div className={fieldErrors.username ? 'field invalid' : 'field'}>
              <label htmlFor="su">{t('username')}</label>
              <input
                id="su"
                name="username"
                autoComplete="username"
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-invalid={fieldErrors.username || undefined}
                aria-describedby={fieldErrors.username ? 'su-err' : undefined}
              />
              {fieldErrors.username && (
                <div className="err-text" id="su-err">
                  {t('req')}
                </div>
              )}
            </div>
            <div className={fieldErrors.password ? 'field invalid' : 'field'}>
              <div className="row">
                <label htmlFor="sp">{t('password')}</label>
                <button
                  type="button"
                  className="btn sm ghost"
                  aria-controls="sp"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  data-testid="toggle-password"
                >
                  <i className={`bi bi-${showPassword ? 'eye-slash' : 'eye'}`} aria-hidden="true" />
                  {showPassword ? t('hide') : t('show')}
                </button>
              </div>
              <input
                id="sp"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={fieldErrors.password || undefined}
                aria-describedby={fieldErrors.password ? 'sp-err' : undefined}
              />
              {fieldErrors.password && (
                <div className="err-text" id="sp-err">
                  {t('req')}
                </div>
              )}
            </div>
            <div className="err-text" role="alert" data-testid="signin-error">
              {error}
            </div>
            <button className="btn primary" style={{ width: '100%', marginTop: 8 }} disabled={busy} aria-busy={busy} data-testid="signin-submit">
              {busy ? t('signingIn') : t('signin')}
            </button>
          </form>
        </div>
        <SignArt />
      </div>
    </>
  );
}
