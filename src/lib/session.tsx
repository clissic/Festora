import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './http';

export type SessionUser = { email: string; name: string; role: 'organizer' | 'platform_admin' | 'door' } | null;

type SessionValue = {
  user: SessionUser;
  ready: boolean;
  refresh: () => Promise<void>;
};

const SessionContext = createContext<SessionValue>({ user: null, ready: false, refresh: async () => undefined });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser>(null);
  const [ready, setReady] = useState(false);

  async function refresh() {
    const data = await api<{ user: SessionUser }>('/api/auth/session');
    setUser(data.user);
    setReady(true);
  }

  useEffect(() => {
    void refresh().catch(() => setReady(true));
  }, []);

  const value = useMemo(() => ({ user, ready, refresh }), [user, ready]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  return useContext(SessionContext);
}
