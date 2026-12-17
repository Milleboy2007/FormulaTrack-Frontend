// État des favoris : { pilotes: string[], circuits: number[], courses: number[] }.
export const EMPTY_FAVORITES = { pilotes: [], circuits: [], courses: [] };

/** Les clés de circuit et de course sont numériques côté backend. */
export const normalizeFavoriteKey = (kind, value) => kind === 'pilotes' ? String(value) : Number(value);

export function normalizeFavorites(data) {
  return {
    pilotes: (data?.pilotes ?? []).map(String),
    circuits: (data?.circuits ?? []).map(Number),
    courses: (data?.courses ?? []).map(Number),
  };
}

export function hasFavorite(favorites, kind, value) {
  return favorites[kind].includes(normalizeFavoriteKey(kind, value));
}

/** Ajoute ou retire une clé (mise à jour optimiste avant la réponse du serveur). */
export function toggleFavorite(favorites, kind, value) {
  const keyValue = normalizeFavoriteKey(kind, value);
  const list = favorites[kind];
  return { ...favorites, [kind]: list.includes(keyValue) ? list.filter(k => k !== keyValue) : [...list, keyValue] };
}
