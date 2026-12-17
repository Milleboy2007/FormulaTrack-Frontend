import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { array } from '../../api/index.js';
import { driverName } from '../../lib/analysis.js';
import { driverFilters, latestSeason, searchDrivers, teamColor, teamHex } from '../../lib/drivers.js';
import { Portrait } from '../../components/Portrait.jsx';
import { Empty, Pager, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';
import { useFavorites } from '../favorites/favorites-context.js';

/** Ligne « écurie · n° · saison » du pilote, pour la saison filtrée ou la plus récente. */
function seasonFor(driver, year) {
  return (year && driver.seasons?.find(s => String(s.year) === String(year))) || latestSeason(driver);
}

/** Recherche dans GET /pilotes (filtrage local : l'API n'a pas de paramètre de recherche). */
export function DriverList({ resource, onOpen }) {
  const { has } = useFavorites();
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [team, setTeam] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const drivers = array(resource.data);
  const { years, teams } = useMemo(() => driverFilters(drivers), [drivers]);
  const rows = searchDrivers(drivers, { query, year, team }).filter(d => !onlyFavorites || has('pilotes', d.driverKey));
  const reset = () => { setQuery(''); setYear(''); setTeam(''); setOnlyFavorites(false); };

  return <Panel title={'Pilotes (' + drivers.length + ')'}>
    <div className="tools filter-tools">
      <input aria-label="Rechercher un pilote" type="search" placeholder="Nom, acronyme, numéro ou écurie" value={query} onChange={e => setQuery(e.target.value)}/>
      <select aria-label="Saison" value={year} onChange={e => setYear(e.target.value)}><option value="">Toutes les saisons</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
      <select aria-label="Écurie" value={team} onChange={e => setTeam(e.target.value)}><option value="">Toutes les écuries</option>{teams.map(t => <option key={t}>{t}</option>)}</select>
      <button aria-pressed={onlyFavorites} className={onlyFavorites ? 'on' : ''} onClick={() => setOnlyFavorites(v => !v)}>Favoris seulement</button>
      <button onClick={reset}>Réinitialiser</button>
    </div>
    {!drivers.length ? <ResourceNotice resource={resource} missing="Aucun pilote dans la base."/>
      : !rows.length ? <Empty text="Aucun pilote ne correspond à cette recherche."/>
      : <Pager key={[query, year, team, onlyFavorites].join(':')} rows={rows}>{page => <div className="toplist">{page.map(driver => {
        const season = seasonFor(driver, year);
        return <div className="toprow" key={driver.driverKey} style={{ '--team': teamHex(season?.teamColour) || teamColor(season?.teamName) }}>
          <Portrait id={driver.driverKey}/>
          <div className="driver-info"><b>{driverName(driver.driverKey)}</b><small>{season ? [season.teamName, season.number && 'n° ' + season.number, season.year].filter(Boolean).join(' · ') : '—'}</small></div>
          {driver.acronym && <span className="gap">{driver.acronym}</span>}
          <button className="text-link" onClick={() => onOpen(driver.driverKey)}>Fiche <ArrowRight size={15}/></button>
          <FavoriteButton kind="pilotes" value={driver.driverKey}/>
        </div>;
      })}</div>}</Pager>}
  </Panel>;
}
