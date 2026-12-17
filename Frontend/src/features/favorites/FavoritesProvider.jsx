import { useCallback, useEffect, useMemo, useState } from 'react';
import { favoritesApi } from '../../api/index.js';
import { FavoritesContext } from './favorites-context.js';
import { EMPTY_FAVORITES, hasFavorite, normalizeFavorites, toggleFavorite } from './favorites.js';

/** Charge les favoris une fois, puis les synchronise à chaque ajout ou retrait. */
export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(EMPTY_FAVORITES);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    favoritesApi.list(controller.signal).then(
      data => { setFavorites(normalizeFavorites(data)); setLoaded(true); },
      err => { if (!controller.signal.aborted) setError(err.message); },
    );
    return () => controller.abort();
  }, []);

  const toggle = useCallback(async (kind, value) => {
    const active = hasFavorite(favorites, kind, value);
    setFavorites(current => toggleFavorite(current, kind, value)); // affichage immédiat
    setError('');
    try {
      const data = await (active ? favoritesApi.remove(kind, value) : favoritesApi.add(kind, value));
      setFavorites(normalizeFavorites(data)); // la réponse du serveur fait foi
    } catch (err) {
      setFavorites(current => toggleFavorite(current, kind, value)); // annulation
      setError(err.message);
    }
  }, [favorites]);

  const value = useMemo(() => ({
    favorites,
    loaded,
    error,
    has: (kind, key) => hasFavorite(favorites, kind, key),
    toggle,
  }), [favorites, loaded, error, toggle]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
