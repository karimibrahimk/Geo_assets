import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { useI18n, type TextKey } from '../i18n/i18n.tsx';
import { initials, useSession } from '../session.tsx';
import { navFor } from './nav.ts';
import { OfflineBanner } from './OfflineBanner.tsx';
import { useTheme } from './theme.tsx';

/** Shared controls of both shells: appearance and language (FR-050, DD-07). */
function ThemeButton({ withLabel = false }: { withLabel?: boolean }) {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const icon = <i className={`bi bi-${theme === 'dark' ? 'sun' : 'moon-stars'}`} aria-hidden="true" />;
  return withLabel ? (
    <button type="button" className="btn ghost" style={{ justifyContent: 'flex-start' }} onClick={toggle} data-testid="theme-btn">
      {icon}
      {t('theme')}
    </button>
  ) : (
    <button type="button" className="btn icon ghost" aria-label={t('theme')} title={t('theme')} onClick={toggle} data-testid="theme-btn">
      {icon}
    </button>
  );
}

function LangButton({ withIcon = false }: { withIcon?: boolean }) {
  const { lang, t, setLang } = useI18n();
  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <button
      type="button"
      className={withIcon ? 'btn ghost' : 'btn sm ghost'}
      style={withIcon ? { justifyContent: 'flex-start' } : undefined}
      lang={other}
      onClick={() => setLang(other)}
      data-testid="lang-btn"
    >
      {withIcon && <i className="bi bi-translate" aria-hidden="true" />}
      {t('lang')}
    </button>
  );
}

/** FR-001 AC5: sign-out ends the session on the server; protected pages then need signing in again. */
function SignOutButton({ withLabel = false }: { withLabel?: boolean }) {
  const { t, lang } = useI18n();
  const { signOut } = useSession();
  const navigate = useNavigate();
  const icon = <i className={`bi bi-box-arrow-${lang === 'ar' ? 'left' : 'right'}`} aria-hidden="true" />;
  const onClick = () => {
    void signOut().finally(() => navigate('/signin', { replace: true }));
  };
  return withLabel ? (
    <button type="button" className="btn" onClick={onClick} data-testid="signout-btn">
      {icon}
      {t('signout')}
    </button>
  ) : (
    <button type="button" className="btn icon ghost" aria-label={t('signout')} title={t('signout')} onClick={onClick} data-testid="signout-btn">
      {icon}
    </button>
  );
}

function roleText(role: string): TextKey {
  return role === 'ADMIN' ? 'roleAdmin' : 'roleViewer';
}

function NavLinks() {
  const { t } = useI18n();
  const { me } = useSession();
  return navFor(me?.role).map((item) => (
    <NavLink key={item.path} to={item.path} data-testid={`nav-${item.key}`}>
      <i className={`bi bi-${item.icon}`} aria-hidden="true" />
      {t(item.key)}
    </NavLink>
  ));
}

/** Mobile bottom bar: Assets · Dashboard · More (Admin only; opens Categories and Users). */
function BottomBar() {
  const { t } = useI18n();
  const { me } = useSession();
  return (
    <nav className="bottombar" aria-label={t('mobileNav')}>
      <NavLink to="/assets">
        <i className="bi bi-map" aria-hidden="true" />
        {t('assets')}
      </NavLink>
      <NavLink to="/dashboard">
        <i className="bi bi-speedometer2" aria-hidden="true" />
        {t('dashboard')}
      </NavLink>
      {me?.role === 'ADMIN' && (
        <NavLink to="/more">
          <i className="bi bi-grid" aria-hidden="true" />
          {t('more')}
        </NavLink>
      )}
    </nav>
  );
}

function Brand() {
  const { t } = useI18n();
  return (
    <span className="brand">
      <span className="logo">
        <i className="bi bi-geo-alt-fill" aria-hidden="true" />
      </span>
      {t('app')}
    </span>
  );
}

/** SCR-02 shell for pages: top bar on desktop, top bar + bottom bar on mobile. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { me } = useSession();
  return (
    <>
      <header className="topbar" data-testid="topbar">
        <Brand />
        <nav className="nav" aria-label={t('mainNav')}>
          <NavLinks />
        </nav>
        <div className="tools">
          <ThemeButton />
          <LangButton />
          {me && (
            <span className="who" data-testid="who">
              <span>
                {me.fullName} · {t(roleText(me.role))}
              </span>
              <span className="avatar" aria-hidden="true">
                {initials(me.fullName)}
              </span>
            </span>
          )}
          {me && <SignOutButton />}
        </div>
      </header>
      <OfflineBanner />
      {/* tabIndex 0: the page body scrolls inside <main>, so a keyboard user must be able to focus it and scroll (WCAG 2.1.1) */}
      <main id="main" data-testid="app-root" tabIndex={0}>
        {children}
      </main>
      <BottomBar />
    </>
  );
}

/**
 * SCR-03 canvas shell (DD-12, geo-ui-house-style): no top bar; the same entries open as a drawer from the menu button
 * in the page's title card. The page renders the button through `MenuButton`.
 */
export function CanvasShell({ children }: { children: (menuButton: ReactNode) => ReactNode }) {
  const { t } = useI18n();
  const { me } = useSession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) drawerRef.current?.querySelector<HTMLElement>('nav a')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    menuRef.current?.focus();
  };

  const menuButton = (
    <button
      ref={menuRef}
      type="button"
      className="menubtn"
      aria-label={t('menu')}
      aria-controls="drawer"
      aria-expanded={open}
      onClick={() => setOpen(true)}
      data-testid="menu-btn"
    >
      <i className="bi bi-list" aria-hidden="true" />
    </button>
  );

  return (
    <>
      <OfflineBanner />
      <main id="main" style={{ overflow: 'hidden' }} data-testid="app-root">
        {children(menuButton)}
      </main>
      <div className={open ? 'scrim on' : 'scrim'} onClick={close} />
      <aside
        ref={drawerRef}
        id="drawer"
        className={open ? 'drawer on' : 'drawer'}
        aria-label={t('menu')}
        aria-hidden={!open}
        inert={!open}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
        data-testid="drawer"
      >
        <div className="dh">
          <Brand />
          <button type="button" className="menubtn" aria-label={t('close')} onClick={close}>
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label={t('mainNav')}>
          <NavLinks />
        </nav>
        <div className="foot">
          <ThemeButton withLabel />
          <LangButton withIcon />
          {me && (
            <div className="row">
              <span className="avatar" aria-hidden="true">
                {initials(me.fullName)}
              </span>
              <span style={{ fontSize: 12 }}>
                {me.fullName}
                <br />
                <span style={{ color: 'var(--text-2)' }}>{t(roleText(me.role))}</span>
              </span>
            </div>
          )}
          {me && <SignOutButton withLabel />}
        </div>
      </aside>
      <BottomBar />
    </>
  );
}
