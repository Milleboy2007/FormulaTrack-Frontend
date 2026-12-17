import { driverName, number } from '../../lib/analysis.js';
import { formatLapTime } from '../../lib/time.js';
import { FaceName } from '../../components/Portrait.jsx';
import { Panel, ResourceNotice } from '../../components/ui/index.jsx';

const count = value => number(value) ? value : '—';

/**
 * Résumé de la course (GET /sessions/:key/resume).
 * Le podium vient du classement déjà trié : celui du résumé n'est pas trié par le serveur.
 */
export function RaceSummary({ summary, ranking }) {
  const data = summary.data;
  const podium = ranking.filter(r => number(r.position) && r.position > 0).slice(0, 3);
  const fastest = data?.fastestLap;
  return <Panel title="Résumé de la course">
    {data ? <div className="summary-list">
      <div>Vainqueur <b>{podium[0] ? <FaceName id={podium[0].driverKey}>{driverName(podium[0].driverKey)}</FaceName> : '—'}</b><small>{podium.slice(1).map(r => driverName(r.driverKey)).join(' · ') || ' '}</small></div>
      <div>Meilleur tour <b>{fastest ? formatLapTime(fastest.lapTime) : '—'}</b><small>{fastest ? driverName(fastest.driverKey) + ' · tour ' + fastest.lapNumber + (fastest.tyreCompound ? ' · ' + fastest.tyreCompound : '') : ' '}</small></div>
      <div>Pilotes au départ <b>{count(data.totalDrivers)}</b><small>Classés et non classés</small></div>
      <div>Abandons <b>{count(data.retirementsCount)}</b><small>DNF, DNS et DSQ</small></div>
      <div>Arrêts au stand <b>{count(data.pitStopsCount)}</b><small>Tous pilotes confondus</small></div>
      <div>Messages de course <b>{count(data.raceControlCount)}</b><small>Direction de course</small></div>
    </div> : <ResourceNotice resource={summary} missing="Aucun résumé pour cette course."/>}
  </Panel>;
}
