import { useCallback, useEffect, useState } from 'react';
import { authApi, clearToken, getToken, setToken } from '../services/api';
import { AuthContext } from './auth-context';

const fetchCurrentUser = () =>
  authApi.whoami().catch((e) => {
    if (e.status === 401) clearToken();
    return null;
  });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    fetchCurrentUser()
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(async (request) => {
    const { token } = await request;
    setToken(token);
    setUser(await fetchCurrentUser());
  }, []);

  const login = (credentials) => authenticate(authApi.signin(credentials));
  const register = (data) => authenticate(authApi.signup(data));

  const logout = () => {
    clearToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
