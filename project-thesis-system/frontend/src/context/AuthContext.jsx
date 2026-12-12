import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints';
import { setAccessToken } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((d) => {
    setAccessToken(d.accessToken || null);
    setUser(d.user);
    setStudent(d.student || null);
  }, []);
  const clear = useCallback(() => { setAccessToken(null); setUser(null); setStudent(null); }, []);

  // Restore the session from the refresh cookie on page load.
  useEffect(() => {
    (async () => {
      try {
        const { accessToken } = await authApi.refresh();
        setAccessToken(accessToken);
        apply({ accessToken, ...(await authApi.me()) });
      } catch { clear(); } finally { setLoading(false); }
    })();
    window.addEventListener('auth:logout', clear);
    return () => window.removeEventListener('auth:logout', clear);
  }, [apply, clear]);

  const value = useMemo(() => ({
    user, student, loading,
    login: async (b) => { const d = await authApi.login(b); apply(d); return d.user; },
    register: async (b) => { const d = await authApi.register(b); apply(d); return d.user; },
    logout: async () => { try { await authApi.logout(); } finally { clear(); } },
  }), [user, student, loading, apply, clear]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
