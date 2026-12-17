import { useCallback, useEffect, useMemo, useState } from 'react';
import { decodeToken, getToken, isExpired, onUnauthorized, setToken } from '../api/session.js';
import { AuthContext } from './auth-context.js';

/** Restaure le profil depuis le jeton conservé dans l'onglet, s'il est encore valide. */
function restoreProfile() {
  const token = getToken();
  const claims = decodeToken(token);
  if (!token || isExpired(claims) || !claims.email) {
    setToken(null);
    return null;
  }
  return { ...claims, token };
}

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(restoreProfile);
  const [expired, setExpired] = useState(false);

  const login = useCallback(next => {
    setToken(next?.token);
    setProfile(next);
    setExpired(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setProfile(null);
  }, []);

  // Toute réponse 401 de l'API ferme la session.
  useEffect(() => onUnauthorized(() => {
    setToken(null);
    setProfile(null);
    setExpired(true);
  }), []);

  const value = useMemo(() => ({ profile, expired, login, logout }), [profile, expired, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
