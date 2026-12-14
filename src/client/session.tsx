import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Role } from './shell/nav.ts';

/**
 * The signed-in user, from `GET /api/me` (tech spec §4). The navigation is built from this role; the server still
 * checks every request. Sign-in, sign-out and the redirect to the sign-in page come with T-04.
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
}

const SessionContext = createContext<Session>({ me: null, loading: true });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ me: null, loading: true });
  useEffect(() => {
    let live = true;
    fetch('/api/me', { headers: { accept: 'application/json' } })
      .then(async (res) => (res.ok ? ((await res.json()) as Me) : null))
      .catch(() => null)
      .then((me) => {
        if (live) setSession({ me, loading: false });
      });
    return () => {
      live = false;
    };
  }, []);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  return useContext(SessionContext);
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
