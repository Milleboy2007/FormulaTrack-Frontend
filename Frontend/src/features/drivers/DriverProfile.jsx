import { ArrowLeft } from 'lucide-react';
import { raceApi } from '../../api/index.js';
import { driverName } from '../../lib/analysis.js';
import { seasonsOfDriver, teamColor, teamHex } from '../../lib/drivers.js';
import { useResource } from '../../hooks/useResource.js';
import { Portrait } from '../../components/Portrait.jsx';
import { Empty, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';

/** Fiche d'un pilote (GET /pilotes/:id) : identité, photo et parcours par saison. */
export function DriverProfile({ driverKey, onBack }) {
  const resource = useResource('driver:' + driverKey, signal => raceApi.driver(driverKey, signal));
  const driver = resource.data;
  const seasons = seasonsOfDriver(driver);
  const current = seasons[0];
  const teams = [...new Set(seasons.map(s => s.teamName).filter(Boolean))];
  const numbers = [...new Set(seasons.map(s => s.number).filter(Boolean))];
  const color = teamHex(current?.teamColour) || teamColor(current?.teamName);

  return <>
    <button className="text-link back-link" onClick={onBack}><ArrowLeft size={15}/> Tous les pilotes</button>
    {!driver ? <Panel title="Fiche pilote"><ResourceNotice resource={resource} missing="Pilote introuvable."/></Panel> : <>
      <div className="matchup driver-hero">
        <div className="match-driver" style={{ borderColor: color }}>
          <Portrait id={driver.driverKey} large/>
          <div><small>{[driver.acronym, current?.number && 'N° ' + current.number].filter(Boolean).join(' · ') || 'PILOTE'}</small><strong>{driverName(driver.driverKey)}</strong>{current && <small>{current.teamName} · saison {current.year}</small>}</div>
          <FavoriteButton kind="pilotes" value={driver.driverKey}/>
        </div>
      </div>
      <div className="analysis-grid">
        <Panel title="Identité">
          <div className="summary-list">
            <div>Prénom <b>{driver.firstName || '—'}</b></div>
            <div>Nom <b>{driver.lastName || '—'}</b></div>
            <div>Acronyme <b>{driver.acronym || '—'}</b></div>
            <div>Saisons <b>{seasons.length}</b><small>{seasons.length ? seasons.at(-1).year + ' – ' + current.year : ' '}</small></div>
            <div>Écuries <b>{teams.length}</b><small>{teams.join(' · ') || ' '}</small></div>
            <div>Numéros <b>{numbers.join(' · ') || '—'}</b></div>
          </div>
        </Panel>
        <Panel title="Parcours">
          {!seasons.length ? <Empty text="Aucune saison enregistrée pour ce pilote."/> : <div className="table-scroll"><table><thead><tr><th>SAISON</th><th>ÉCURIE</th><th>NUMÉRO</th></tr></thead><tbody>
            {seasons.map(s => <tr key={s.year + s.teamName}><td>{s.year}</td><td className="driver-cell"><span className="team-swatch" style={{ background: teamHex(s.teamColour) || teamColor(s.teamName) }}/>{s.teamName || '—'}</td><td>{s.number ?? '—'}</td></tr>)}
          </tbody></table></div>}
        </Panel>
      </div>
      <p className="footnote">Données de la fiche pilote (/api/v1/pilotes). Les résultats de carrière ne sont pas encore exposés par l’API.</p>
    </>}
  </>;
}
