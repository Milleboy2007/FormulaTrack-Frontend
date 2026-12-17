import { useState } from 'react';
import { raceApi } from '../../api/index.js';
import { number, fmt, seconds, driverName, lapStats, lapTrace } from '../../lib/analysis.js';
import { useResource } from '../../hooks/useResource.js';
import { Lines } from '../../components/charts/Lines.jsx';
import { FaceName, Portrait } from '../../components/Portrait.jsx';
import { Empty, ErrorNote, Panel, Section } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function StatsTable({ entries }) {
  return <div className="table-scroll"><table><thead><tr><th>PILOTE</th><th>MEILLEUR TOUR</th><th>MOYENNE</th><th>VITESSE MAX</th><th>TOURS DANS LE SEUIL</th><th>PROPORTION</th><th>PLUS LONGUE SÉRIE</th></tr></thead><tbody>
    {entries.map(([k, s, server]) => <tr key={k}><td><FaceName id={k}>{driverName(k)}</FaceName></td><td>{seconds(s.best)}</td><td>{seconds(server?.avgLapTime)}</td><td>{number(server?.maxSpeed) ? fmt(server.maxSpeed, 0) + ' km/h' : '—'}</td><td>{s.count} / {s.valid.length}</td><td>{number(s.pct) ? fmt(s.pct, 1) + ' %' : '—'}</td><td>{s.valid.length ? s.streak + ' tours' : '—'}</td></tr>)}
  </tbody></table></div>;
}

/**
 * Comparaison de régularité de deux pilotes.
 * Les tours des deux pilotes viennent de GET /sessions/:key/comparaison : une seule requête par paire.
 */
function PaceComparison({ sessionKey, drivers, loading }) {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(null);
  const [threshold, setThreshold] = useState(0.5);
  const [clean, setClean] = useState(false);

  const aKey = drivers.includes(first) ? first : drivers[0];
  const bKey = drivers.includes(second) && second !== aKey ? second : drivers.find(k => k !== aKey);
  const pair = aKey ? [aKey, bKey || aKey] : null;
  const comparison = useResource(pair ? 'cmp:' + sessionKey + ':' + pair.join(':') : null,
    signal => raceApi.comparison(sessionKey, pair[0], pair[1], signal));

  const servers = [comparison.data?.driver1, bKey ? comparison.data?.driver2 : null];
  const laps = servers.flatMap(d => d?.laps ?? []);
  const maximum = Math.max(1, ...laps.map(l => number(l.lapNumber) ? l.lapNumber : 0));
  const hi = Math.min(end ?? maximum, maximum);
  const a = lapStats(laps, aKey, start, hi, threshold, clean);
  const b = lapStats(laps, bKey, start, hi, threshold, clean);

  if (!drivers.length) return <Panel title="Comparer deux pilotes"><Empty text={loading ? 'Chargement…' : 'Aucun pilote classé pour cette course.'}/></Panel>;
  return <Panel title="Comparer deux pilotes">
    <div className="matchup">{[aKey, bKey].filter(Boolean).map((id, i) => <div key={id} className="match-driver">
      <Portrait id={id} large/><div><small>PILOTE {i ? 'B' : 'A'}</small><strong>{driverName(id)}</strong><FavoriteButton kind="pilotes" value={id}/></div>
    </div>)}</div>
    <div className="pace-controls">
      <label>Pilote A<select value={aKey || ''} onChange={e => setFirst(e.target.value)}>{drivers.map(k => <option key={k} value={k}>{driverName(k)}</option>)}</select></label>
      <label>Pilote B<select value={bKey || ''} onChange={e => setSecond(e.target.value)}>{!bKey && <option value="">Aucun autre pilote</option>}{drivers.filter(k => k !== aKey).map(k => <option key={k} value={k}>{driverName(k)}</option>)}</select></label>
      <label>Tour de début<input type="number" min="1" max={hi} value={start} onChange={e => setStart(clamp(Number(e.target.value) || 1, 1, hi))}/></label>
      <label>Tour de fin<input type="number" min={start} max={maximum} value={hi} onChange={e => setEnd(clamp(Number(e.target.value) || start, start, maximum))}/></label>
      <label>Seuil de régularité (s)<input type="number" min="0" max="5" step=".05" value={threshold} onChange={e => setThreshold(clamp(Number(e.target.value) || 0, 0, 5))}/></label>
      <label className="check-label"><input type="checkbox" checked={clean} onChange={e => setClean(e.target.checked)}/> Tours propres seulement</label>
    </div>
    {comparison.error ? <ErrorNote error={comparison.error}/>
      : comparison.loading ? <Empty text="Chargement…"/>
      : !laps.length ? <Empty text="Aucun tour disponible."/>
      : <>
        <Lines data={lapTrace(a, b)} series={[{ key: 'a', name: driverName(aKey) }, ...(bKey ? [{ key: 'b', name: driverName(bKey) }] : [])]}/>
        <StatsTable entries={[[aKey, a, servers[0]], [bKey, b, servers[1]]].filter(([k]) => k)}/>
      </>}
    <p className="footnote">Chaque pilote est comparé à son meilleur tour dans la plage sélectionnée. Un tour absent ou hors seuil interrompt la série. Moyenne et vitesse maximale couvrent toute la course. Ce calcul descriptif est distinct des analyses Gold.</p>
  </Panel>;
}

export function PacePage({ title, sessionKey, drivers, loading }) {
  return <><Section title="Rythme et régularité" desc={title}/><PaceComparison key={sessionKey} sessionKey={sessionKey} drivers={drivers} loading={loading}/></>;
}
