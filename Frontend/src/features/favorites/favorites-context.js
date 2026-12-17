import { createContext, useContext } from 'react';

export const FavoritesContext = createContext(null);

/** Favoris de l'utilisateur connecté : { has(kind, key), toggle(kind, key), favorites, error }. */
export function useFavorites() {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error('useFavorites doit être utilisé sous <FavoritesProvider>.');
  return value;
}
