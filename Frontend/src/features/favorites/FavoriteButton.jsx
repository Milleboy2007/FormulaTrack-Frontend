import { Star } from 'lucide-react';
import { useFavorites } from './favorites-context.js';

const NOUNS = { pilotes: 'ce pilote', circuits: 'ce circuit', courses: 'cette course' };

/** Étoile de favori ; `kind` : pilotes, circuits ou courses. */
export function FavoriteButton({ kind, value, size = 17 }) {
  const { has, toggle } = useFavorites();
  if (value == null || value === '') return null;
  const active = has(kind, value);
  const label = (active ? 'Retirer ' : 'Ajouter ') + NOUNS[kind] + (active ? ' des favoris' : ' aux favoris');
  return <button type="button" className={'fav' + (active ? ' on' : '')} aria-pressed={active} aria-label={label} title={label}
    onClick={event => { event.stopPropagation(); toggle(kind, value); }}>
    <Star size={size} fill={active ? 'currentColor' : 'none'}/>
  </button>;
}
