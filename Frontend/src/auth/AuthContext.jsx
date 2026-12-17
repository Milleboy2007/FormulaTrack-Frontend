import { useCallback, useEffect, useMemo, useState } from 'react';
import { profileApi } from '../api/index.js';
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

  /** Met à jour le nom ou le courriel affichés (le rôle reste celui confirmé par le serveur). */
  const updateProfile = useCallback(({ name, email }) => {
    setProfile(current => current ? { ...current, name: name ?? current.name, email: email ?? current.email } : current);
  }, []);

  // Le JWT fige le nom et le courriel au moment de la connexion : on les relit depuis /user/me.
  const token = profile?.token;
  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    profileApi.get(controller.signal).then(updateProfile, () => { /* affichage du jeton conservé */ });
    return () => controller.abort();
  }, [token, updateProfile]);

  // Toute réponse 401 de l'API ferme la session.
  useEffect(() => onUnauthorized(() => {
    setToken(null);
    setProfile(null);
    setExpired(true);
  }), []);

  const value = useMemo(() => ({ profile, expired, login, logout, updateProfile }), [profile, expired, login, logout, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
