import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'ruangkita_user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  }, [user]);

  const value = useMemo(() => ({
    user,
    isAdmin: user?.peran === 'admin',
    login: (pengguna) => setUser(pengguna),
    logout: () => setUser(null),
    updateUser: (patch) => setUser((u) => (u ? { ...u, ...patch } : u)),
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
