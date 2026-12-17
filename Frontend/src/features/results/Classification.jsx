import { useState } from 'react';
import { number, seconds, driverName, resultGap } from '../../lib/analysis.js';
import { teamColor } from '../../lib/drivers.js';
import { FaceName, Portrait } from '../../components/Portrait.jsx';
import { Empty, Pager, ResourceNotice } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';

const statusOf = r => r.dsq ? 'DSQ' : r.dns ? 'DNS' : r.dnf ? 'DNF' : null;
const isClassified = r => number(r.position) && r.position > 0;

function TopFive({ rows }) {
  return <div className="toplist">{rows.map(r => <div className="toprow" key={r.driverKey} style={{ '--team': teamColor(r.teamName) }}>
    <span className={'position p' + r.position}>{String(r.position).padStart(2, '0')}</span><Portrait id={r.driverKey}/><div className="driver-info"><b>{driverName(r.driverKey)}</b><small>{r.teamName || '—'}</small></div><span className="gap">{resultGap(r)}</span>
  </div>)}</div>;
}

function ResultsTable({ rows }) {
  return <div className="table-scroll"><table><thead><tr><th>POS</th><th>PILOTE</th><th>ÉCURIE</th><th>DÉPART</th><th>TOURS</th><th>ÉCART</th><th>MEILLEUR TOUR</th></tr></thead><tbody>
    {rows.map(r => <tr key={r.driverKey}><td><span className={'position p' + r.position}>{r.position ?? (statusOf(r) || 'NC')}</span></td><td className="driver-cell"><FaceName id={r.driverKey}>{driverName(r.driverKey)}</FaceName><FavoriteButton kind="pilotes" value={r.driverKey} size={15}/></td><td>{r.teamName || '—'}</td><td>{r.startPosition ?? '—'}</td><td>{r.numberOfLaps ?? '—'}</td><td>{statusOf(r) || resultGap(r)}</td><td>{seconds(r.fastestLapTime)}</td></tr>)}
  </tbody></table></div>;
}

/** Classement de course : version complète filtrable, ou top 5 (`compact`). */
export function Classification({ results, resource, compact = false }) {
  const [search, change] = useState('');
  const [team, choose] = useState('');
  const teams = [...new Set(results.map(r => r.teamName).filter(Boolean))].sort();
  const query = search.trim().toLowerCase();
  const filtered = results.filter(r => (!team || team === r.teamName) && driverName(r.driverKey).toLowerCase().includes(query));
  const rows = compact ? results.filter(isClassified).slice(0, 5) : filtered;

  if (!results.length || (compact && !rows.length)) return <ResourceNotice resource={resource} missing="Aucun résultat pour cette course."/>;
  if (compact) return <TopFive rows={rows}/>;
  return <><div className="tools filter-tools">
    <input aria-label="Rechercher un pilote" type="search" placeholder="Rechercher un pilote" value={search} onChange={e => change(e.target.value)}/>
    <select aria-label="Écurie" value={team} onChange={e => choose(e.target.value)}><option value="">Toutes les écuries</option>{teams.map(t => <option key={t}>{t}</option>)}</select>
    <button onClick={() => { change(''); choose(''); }}>Réinitialiser</button></div>
    {!rows.length ? <Empty text="Aucun pilote ne correspond à ces filtres."/> : <Pager key={team + ':' + search} rows={rows}>{page => <ResultsTable rows={page}/>}</Pager>}</>;
}
