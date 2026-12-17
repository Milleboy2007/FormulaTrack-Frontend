import { Flag, RefreshCw } from 'lucide-react';
import { Empty, ErrorNote } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';

/** Barre « Calendrier » : choix de la saison et de la course, état de l'API et actualisation. */
export function RaceControls({ catalog, onRefresh }) {
  const { sessions, years, activeYear, races, active, titleOf, selectYear, selectRace } = catalog;
  const key = active?.sessionKey;
  const status = sessions.loading ? 'Connexion…' : sessions.error ? 'API inaccessible' : 'API connectée';
  return <>
    <div className="control-bar"><div className="control-label"><Flag size={20}/><div><strong>Calendrier</strong></div></div>
      <div className="select-wrap season-select"><select aria-label="Saison" value={activeYear} disabled={!years.length} onChange={e => selectYear(e.target.value)}>{years.length ? years.map(y => <option key={y}>{y}</option>) : <option value="">Saison</option>}</select></div>
      <div className="select-wrap"><select aria-label="Course" value={key ?? ''} disabled={!races.length} onChange={e => selectRace(e.target.value)}>{races.length ? races.map(s => <option key={s.sessionKey} value={s.sessionKey}>{titleOf(s)}</option>) : <option value="">{sessions.loading ? 'Chargement…' : 'Aucune course disponible'}</option>}</select></div>
      <FavoriteButton kind="courses" value={key}/>
      <div className="control-meta"><span className={'status-dot ' + (sessions.error ? 'offline' : '')}/>{status}<button className="refresh" title="Actualiser" onClick={onRefresh}><RefreshCw size={17}/></button></div>
    </div>
    <ErrorNote error={sessions.error ? 'Sessions : ' + sessions.error : ''}/>
    {!sessions.loading && !sessions.error && !key && <Empty text="Aucune session de type Race dans la base."/>}
  </>;
}
