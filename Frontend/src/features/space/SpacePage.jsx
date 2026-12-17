import { FavoritesView } from './FavoritesView.jsx';
import { MyLapsView } from './MyLapsView.jsx';
import { ProfileView } from './ProfileView.jsx';

const SPACE_VIEWS = [['favorites', 'Favoris'], ['laps', 'Mes tours'], ['profile', 'Profil']];

/**
 * Onglet « Mon espace » : favoris, chronos personnels et profil.
 * La vue active est tenue par le parent pour survivre aux changements d'onglet.
 */
export function SpacePage({ view, onViewChange, catalog, onOpenRace, onOpenDriver }) {
  return <section className="space">
    <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / MON ESPACE</div><h2>Mon espace</h2></div>
      <div className="view-switch">{SPACE_VIEWS.map(([id, label]) => <button key={id} aria-pressed={view === id} onClick={() => onViewChange(id)}>{label}</button>)}</div></div>
    {view === 'favorites' && <FavoritesView catalog={catalog} onOpenRace={onOpenRace} onOpenDriver={onOpenDriver}/>}
    {view === 'laps' && <MyLapsView catalog={catalog}/>}
    {view === 'profile' && <ProfileView/>}
  </section>;
}
