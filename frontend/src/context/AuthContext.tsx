import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getCurrentToken, setCurrentToken, type DemoToken } from '../api/client';

interface AuthValue {
  token: DemoToken;
  setToken: (t: DemoToken) => void;
}

const AuthContext = createContext<AuthValue>({ token: 'demo-reader', setToken: () => undefined });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<DemoToken>(getCurrentToken());
  const setToken = useCallback((t: DemoToken) => {
    setCurrentToken(t);
    setTokenState(t);
  }, []);
  const value = useMemo(() => ({ token, setToken }), [token, setToken]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthValue => useContext(AuthContext);
