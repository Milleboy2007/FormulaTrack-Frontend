import { useMemo, useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { array, userLapApi } from '../../api/index.js';
import { driverName, fmt, number } from '../../lib/analysis.js';
import { circuitName } from '../../lib/race.js';
import { formatDelta, formatLapTime } from '../../lib/time.js';
import { useAction } from '../../hooks/useAction.js';
import { useResource } from '../../hooks/useResource.js';
import { Bars } from '../../components/charts/Bars.jsx';
import { NEGATIVE, POSITIVE } from '../../components/charts/theme.js';
import { FaceName } from '../../components/Portrait.jsx';
import { Empty, ErrorNote, Pager, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { buildLapPayload, circuitsWithLaps, NOTES_MAX, TYRES } from './laps.js';

const formatDate = value => value ? new Date(value).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const sectorsText = sectors => Array.isArray(sectors) && sectors.length ? sectors.map(s => fmt(s, 3)).join(' / ') : '—';

function sortedCircuits(circuits) {
  return [...circuits.values()].sort((a, b) => circuitName(a, a.circuitKey).localeCompare(circuitName(b, b.circuitKey), 'fr'));
}

/** Formulaire d'ajout d'un chrono (POST /user-laps). */
function LapForm({ circuits, onSaved }) {
  const { run, busy, error, setError } = useAction();
  const [success, setSuccess] = useState('');
  const options = useMemo(() => sortedCircuits(circuits), [circuits]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSuccess('');
    const { payload, error: invalid } = buildLapPayload({
      circuitKey: data.get('circuitKey'),
      lapTime: data.get('lapTime'),
      sectors: [data.get('s1'), data.get('s2'), data.get('s3')],
      tyreCompound: data.get('tyreCompound'),
      notes: data.get('notes'),
    });
    if (invalid) return setError(invalid);
    const saved = await run(() => userLapApi.create(payload));
    if (!saved) return;
    form.reset();
    setSuccess(saved.isPersonalBest
      ? 'Nouveau record personnel : ' + formatLapTime(saved.lapTime) + ' !'
      : 'Chrono enregistré : ' + formatLapTime(saved.lapTime) + '.');
    onSaved(saved);
  }

  return <Panel title="Ajouter un chrono">
    <form onSubmit={submit} className="lap-form">
      <div className="pace-controls">
        <label>Circuit<select name="circuitKey" required defaultValue="">
          <option value="" disabled>{options.length ? 'Choisir un circuit' : 'Chargement…'}</option>
          {options.map(c => <option key={c.circuitKey} value={c.circuitKey}>{circuitName(c, c.circuitKey)}{c.countryName ? ' · ' + c.countryName : ''}</option>)}
        </select></label>
        <label>Temps au tour<input name="lapTime" inputMode="decimal" placeholder="1:23.456" autoComplete="off"/></label>
        <label>Pneu<select name="tyreCompound" defaultValue=""><option value="">Non précisé</option>{TYRES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Secteur 1 (s)<input name="s1" inputMode="decimal" placeholder="28.512" autoComplete="off"/></label>
        <label>Secteur 2 (s)<input name="s2" inputMode="decimal" placeholder="30.104" autoComplete="off"/></label>
        <label>Secteur 3 (s)<input name="s3" inputMode="decimal" placeholder="24.840" autoComplete="off"/></label>
        <label className="wide">Notes<input name="notes" maxLength={NOTES_MAX} placeholder="Jeu, simulateur, réglages, conditions…" autoComplete="off"/></label>
      </div>
      {error && <ErrorNote error={error}/>}
      {success && <p className="notice ok" role="status">{success}</p>}
      <button className="race-btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le chrono'}<ArrowRight size={18}/></button>
      <p className="footnote">Saisis le temps total, ou les trois secteurs : le temps total est alors leur somme.</p>
    </form>
  </Panel>;
}

/** Historique des chronos (GET /user-laps/me) avec suppression. */
function LapHistory({ resource, circuits, onDeleted }) {
  const { run, busy, error } = useAction();
  const laps = array(resource.data);
  async function remove(lap) {
    if (!window.confirm('Supprimer ce chrono de ' + formatLapTime(lap.lapTime) + ' ?')) return;
    await run(async () => { await userLapApi.remove(lap._id); onDeleted(); });
  }
  return <Panel title={'Mes chronos (' + laps.length + ')'} wide>
    <ErrorNote error={error}/>
    {!laps.length ? <ResourceNotice resource={resource} missing="Aucun chrono enregistré pour l’instant."/> : <Pager rows={laps} label="chrono">{page => <div className="table-scroll"><table><thead><tr><th>DATE</th><th>CIRCUIT</th><th>TEMPS</th><th>SECTEURS</th><th>PNEU</th><th>NOTES</th><th>RECORD</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
      {page.map(lap => <tr key={lap._id}><td>{formatDate(lap.createdAt)}</td><td>{circuitName(circuits.get(lap.circuitKey), lap.circuitKey)}</td><td className="driver-cell">{formatLapTime(lap.lapTime)}</td><td>{sectorsText(lap.sectors)}</td><td>{lap.tyreCompound || '—'}</td><td className="event-detail">{lap.notes || '—'}</td><td>{lap.isPersonalBest ? <span className="record">Meilleur</span> : '—'}</td>
        <td><button className="row-action" disabled={busy} aria-label="Supprimer ce chrono" title="Supprimer" onClick={() => remove(lap)}><Trash2 size={15}/></button></td></tr>)}
    </tbody></table></div>}</Pager>}
  </Panel>;
}

/** Comparaison du meilleur chrono avec les pilotes F1 (GET /user-laps/me/circuits/:key/comparaison). */
function LapComparison({ laps, circuits, years, revision }) {
  const keys = useMemo(() => circuitsWithLaps(laps), [laps]);
  const [choice, setChoice] = useState('');
  const [year, setYear] = useState('');
  const circuitKey = keys.includes(Number(choice)) ? Number(choice) : keys[0];
  const result = useResource(circuitKey ? 'ucmp:' + circuitKey + ':' + year : null,
    signal => userLapApi.compare(circuitKey, year, signal), revision);
  const data = result.data;
  const rows = array(data?.comparison);
  const chart = rows.slice(0, 20).map(r => ({ pilote: driverName(r.driverKey), deltaSeconds: r.deltaSeconds, color: r.deltaSeconds > 0 ? NEGATIVE : POSITIVE }));

  return <Panel title="Moi contre les pilotes F1" wide>
    {!keys.length ? <Empty text="Enregistre un chrono pour te comparer aux pilotes de Formule 1."/> : <>
      <div className="pace-controls">
        <label>Circuit<select value={circuitKey ?? ''} onChange={e => setChoice(e.target.value)}>{keys.map(k => <option key={k} value={k}>{circuitName(circuits.get(k), k)}</option>)}</select></label>
        <label>Saison des pilotes<select value={year} onChange={e => setYear(e.target.value)}><option value="">Toutes les saisons</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
      </div>
      {!data ? <ResourceNotice resource={result} missing="Aucune donnée de comparaison."/> : <>
        <div className="summary-list">
          <div>Rang virtuel <b>{data.virtualRank} / {(data.totalComparedDrivers ?? 0) + 1}</b><small>Parmi les meilleurs tours des pilotes F1</small></div>
          <div>Mon meilleur tour <b>{formatLapTime(data.userBestLap?.lapTime)}</b><small>{[data.userBestLap?.tyreCompound, formatDate(data.userBestLap?.recordedAt)].filter(Boolean).join(' · ')}</small></div>
          <div>Référence F1 <b>{data.referenceFastestF1 ? <FaceName id={data.referenceFastestF1.driverKey}>{driverName(data.referenceFastestF1.driverKey)}</FaceName> : '—'}</b><small>{data.referenceFastestF1 ? formatLapTime(data.referenceFastestF1.lapTime) + ' · écart ' + formatDelta(data.referenceFastestF1.deltaSeconds) : 'Aucun tour F1 sur ce circuit'}</small></div>
        </div>
        {rows.length ? <>
          <Bars data={chart} x="pilote" y="deltaSeconds" vertical/>
          <p className="footnote">Écart avec mon meilleur tour : en rouge, le pilote est plus rapide ; en vert, je suis plus rapide. 20 premiers pilotes affichés.</p>
          <Pager rows={rows}>{page => <div className="table-scroll"><table><thead><tr><th>PILOTE</th><th>MEILLEUR TOUR</th><th>ÉCART</th><th>ÉCART %</th><th>PNEU</th><th>SAISON</th><th>ÉCART PAR SECTEUR</th></tr></thead><tbody>
            {page.map(r => <tr key={r.driverKey}><td className="driver-cell"><FaceName id={r.driverKey}>{driverName(r.driverKey)}</FaceName></td><td>{formatLapTime(r.lapTime)}</td><td>{formatDelta(r.deltaSeconds)}</td><td>{number(r.deltaPercent) ? formatDelta(r.deltaPercent, ' %', 2) : '—'}</td><td>{r.tyreCompound || '—'}</td><td>{r.year ?? '—'}</td><td>{Array.isArray(r.sectorDeltas) ? r.sectorDeltas.map(d => formatDelta(d, '')).join(' / ') : '—'}</td></tr>)}
          </tbody></table></div>}</Pager>
        </> : <Empty text="Aucun tour F1 enregistré sur ce circuit pour cette saison."/>}
      </>}
    </>}
  </Panel>;
}

/** Onglet « Mes tours » de l'espace personnel. */
export function MyLapsView({ catalog }) {
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);
  const laps = useResource('my-laps', userLapApi.list, revision);
  return <div className="analysis-grid">
    <div className="wide"><LapForm circuits={catalog.circuits} onSaved={refresh}/></div>
    <LapComparison laps={array(laps.data)} circuits={catalog.circuits} years={catalog.years} revision={revision}/>
    <LapHistory resource={laps} circuits={catalog.circuits} onDeleted={refresh}/>
  </div>;
}
