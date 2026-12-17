import { ArrowRight } from 'lucide-react';
import { driverName } from '../../lib/analysis.js';
import { latestSeason, teamColor } from '../../lib/drivers.js';
import { circuitName, formatRaceDate } from '../../lib/race.js';
import { Portrait } from '../../components/Portrait.jsx';
import { Empty, ErrorNote, Panel } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';
import { useFavorites } from '../favorites/favorites-context.js';

const HINT = 'Utilise l’étoile à côté d’un pilote, d’un circuit ou d’une course pour l’ajouter ici.';

function DriverRows({ keys, roster, onOpen }) {
  if (!keys.length) return <Empty text={'Aucun pilote favori. ' + HINT}/>;
  return <div className="toplist">{keys.map(key => {
    const season = latestSeason(roster.get(key));
    return <div className="toprow" key={key} style={{ '--team': teamColor(season?.teamName) }}>
      <Portrait id={key}/><div className="driver-info"><b>{driverName(key)}</b><small>{season ? season.teamName + (season.number ? ' · n° ' + season.number : '') + ' · ' + season.year : '—'}</small></div>
      <button className="text-link" onClick={() => onOpen(key)}>Fiche <ArrowRight size={15}/></button>
      <FavoriteButton kind="pilotes" value={key}/>
    </div>;
  })}</div>;
}

function CircuitRows({ keys, circuits }) {
  if (!keys.length) return <Empty text={'Aucun circuit favori. ' + HINT}/>;
  return <div className="toplist">{keys.map(key => {
    const circuit = circuits.get(key);
    return <div className="toprow" key={key}>
      <div className="driver-info"><b>{circuitName(circuit, key)}</b><small>{[circuit?.location, circuit?.countryName].filter(Boolean).join(' · ') || '—'}</small></div>
      <FavoriteButton kind="circuits" value={key}/>
    </div>;
  })}</div>;
}

function RaceRows({ keys, sessions, titleOf, onOpen }) {
  if (!keys.length) return <Empty text={'Aucune course favorite. ' + HINT}/>;
  const bySession = new Map(sessions.map(s => [s.sessionKey, s]));
  return <div className="toplist">{keys.map(key => {
    const session = bySession.get(key);
    return <div className="toprow" key={key}>
      <div className="driver-info"><b>{session ? titleOf(session) : 'Course #' + key}</b><small>{formatRaceDate(session) || 'Course indisponible'}</small></div>
      {session && <button className="text-link" onClick={() => onOpen(session)}>Voir la course <ArrowRight size={15}/></button>}
      <FavoriteButton kind="courses" value={key}/>
    </div>;
  })}</div>;
}

/** Pilotes, circuits et courses favoris (GET /user/me/favoris). */
export function FavoritesView({ catalog, onOpenRace, onOpenDriver }) {
  const { favorites, loaded, error } = useFavorites();
  if (!loaded) return error ? <ErrorNote error={error}/> : <Empty text="Chargement…"/>;
  return <>
    <ErrorNote error={error}/>
    <div className="analysis-grid">
      <Panel title={'Pilotes favoris (' + favorites.pilotes.length + ')'}><DriverRows keys={favorites.pilotes} roster={catalog.roster} onOpen={onOpenDriver}/></Panel>
      <Panel title={'Circuits favoris (' + favorites.circuits.length + ')'}><CircuitRows keys={favorites.circuits} circuits={catalog.circuits}/></Panel>
      <Panel title={'Courses favorites (' + favorites.courses.length + ')'} wide><RaceRows keys={favorites.courses} sessions={catalog.all} titleOf={catalog.titleOf} onOpen={onOpenRace}/></Panel>
    </div>
  </>;
}
