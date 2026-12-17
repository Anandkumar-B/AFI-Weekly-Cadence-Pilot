import { createContext, useContext, useState, type ReactNode } from 'react';
import type { User } from './types';
import { getDB } from './data/store';
import { DEMO_PASSWORD } from './data/seed';

interface AuthCtx { user: User | null; login: (u: string, p: string) => string | null; logout: () => void }
const Ctx = createContext<AuthCtx>({ user: null, login: () => null, logout: () => {} });
const KEY = 'afi-cadence-user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const u = sessionStorage.getItem(KEY);
    return u ? getDB().users.find((x) => x.username === u) ?? null : null;
  });
  const login = (username: string, password: string) => {
    // DEMO ONLY: shared dummy password. Real sign-in moves to Supabase Auth / Microsoft accounts.
    const u = getDB().users.find((x) => x.username === username.trim().toLowerCase());
    if (!u || password !== DEMO_PASSWORD) return 'Wrong username or password';
    sessionStorage.setItem(KEY, u.username);
    setUser(u);
    return null;
  };
  const logout = () => { sessionStorage.removeItem(KEY); setUser(null); };
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
export const canPresent = (u: User | null) => u?.role === 'admin' || u?.role === 'presenter';
