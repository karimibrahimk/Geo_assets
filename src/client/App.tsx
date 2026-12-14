import { useEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { I18nProvider, useI18n, type TextKey } from './i18n/i18n.tsx';
import { SessionProvider, useSession } from './session.tsx';
import { Categories } from './screens/Categories.tsx';
import { SignIn } from './screens/SignIn.tsx';
import { Users } from './screens/Users.tsx';
import { AppShell, CanvasShell } from './shell/AppShell.tsx';
import { ThemeProvider } from './shell/theme.tsx';

/**
 * Routes and shells (SCR-02). Each screen fills its route in its own task: SCR-03 map (T-22), SCR-04 list (T-23),
 * SCR-07 dashboard (T-26), SCR-08 categories (T-10…T-12), SCR-09 users (T-06…T-09).
 */
function PageTitle({ title }: { title: TextKey }) {
  const { t } = useI18n();
  return (
    <div className="page">
      <h1>{t(title)}</h1>
    </div>
  );
}

/** FR-003 AC3: a page the role may not open shows "no access" with a link home. The API refuses it anyway. */
function NoAccess() {
  const { t } = useI18n();
  return (
    <div className="page" data-testid="no-access">
      <div className="empty">
        <i className="bi bi-shield-lock" aria-hidden="true" />
        <p>{t('noAccess')}</p>
        <Link className="btn" to="/assets">
          {t('home')}
        </Link>
      </div>
    </div>
  );
}

/** FR-001 AC1: a visitor who is not signed in is sent to sign-in, then back to the page they asked for. */
function RequireSignIn() {
  const { me, loading, signedOut, refresh } = useSession();
  const location = useLocation();
  // UF-02: each page change asks the server again, so the role and status shown are the current ones (BR-02).
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    refresh();
  }, [location.pathname, refresh]);
  if (loading) return null;
  if (!me && signedOut) return <Navigate to="/signin" replace />;
  if (!me) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { me, loading } = useSession();
  if (loading) return null;
  return me?.role === 'ADMIN' ? children : <NoAccess />;
}

function MapPage() {
  const { t } = useI18n();
  return (
    <CanvasShell>
      {(menuButton) => (
        <div className="stage">
          <div className="overlay">
            <div className="toprow">
              <div className="titlecard glass pe">
                <div className="t">
                  {menuButton}
                  <h1>{t('assets')}</h1>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </CanvasShell>
  );
}

function MorePage() {
  const { t } = useI18n();
  return (
    <div className="page">
      <h1>{t('more')}</h1>
      <div className="actions">
        <Link className="btn" to="/categories">
          <i className="bi bi-tags" aria-hidden="true" />
          {t('categories')}
        </Link>
        <Link className="btn" to="/users">
          <i className="bi bi-people" aria-hidden="true" />
          {t('users')}
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <SessionProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/signin" element={<SignIn />} />
              <Route element={<RequireSignIn />}>
                <Route path="/" element={<Navigate to="/assets" replace />} />
                <Route path="/assets" element={<MapPage />} />
                <Route path="/dashboard" element={<AppShell><PageTitle title="dashboard" /></AppShell>} />
                <Route path="/categories" element={<AppShell><AdminOnly><Categories /></AdminOnly></AppShell>} />
                <Route path="/users" element={<AppShell><AdminOnly><Users /></AdminOnly></AppShell>} />
                <Route path="/more" element={<AppShell><AdminOnly><MorePage /></AdminOnly></AppShell>} />
                <Route path="*" element={<Navigate to="/assets" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SessionProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
