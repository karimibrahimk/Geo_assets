import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, onForbidden, onUnauthorized } from './api.ts';
import type { Role } from './shell/nav.ts';

/**
 * The signed-in user (FR-001). `GET /api/me` tells who is signed in; the navigation is built from the role, and the
 * server still checks every request (BR-02). A 401 "session ended" anywhere sends the user to sign-in (P-09).
 */
export interface Me {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

interface Session {
  me: Me | null;
  loading: boolean;
  /** True after the server ended the session (sign-in shows "Your session ended"). */
  ended: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Reads the current user again (UF-02): called on every page change and after a 403, so a role change shows at the
   * next action and a deactivated user sees "session ended".
   */
  refresh: () => void;
  /** True after the user signed out on purpose: protected pages then go to plain /signin, not ?next=. */
  signedOut: boolean;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [ended, setEnded] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  // Not quiet: a 401 here is a session the server ended, so sign-in shows "session ended" (P-09).
  const refresh = useCallback(() => {
    api
      .get<Me>('/api/me')
      .then(setMe)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let live = true;
    api
      .get<Me>('/api/me', { quiet401: true })
      .then((user) => live && setMe(user))
      .catch(() => live && setMe(null))
      .finally(() => live && setLoading(false));
    onUnauthorized(() => {
      setMe(null);
      setEnded(true);
    });
    onForbidden(() => refresh());
    return () => {
      live = false;
      onUnauthorized(undefined);
      onForbidden(undefined);
    };
  }, [refresh]);

  const signIn = useCallback(async (username: string, password: string) => {
    const user = await api.post<Me>('/api/session', { username, password }, { quiet401: true });
    setEnded(false);
    setSignedOut(false);
    setMe(user);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.delete('/api/session', { quiet401: true });
    } finally {
      setEnded(false);
      setSignedOut(true);
      setMe(null);
    }
  }, []);

  const value = useMemo<Session>(() => ({ me, loading, ended, signIn, signOut, refresh, signedOut }), [me, loading, ended, signIn, signOut, refresh, signedOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession outside SessionProvider');
  return value;
}

/** Avatar initials as in the prototype: first letters of the first two words, without the Arabic article "ال". */
export function initials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.replace(/^ال/, '').charAt(0))
    .join('');
}
