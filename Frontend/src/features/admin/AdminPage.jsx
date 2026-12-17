import { Play, RefreshCw, Activity, Clock3, Timer, Flag } from 'lucide-react';
import { ATLAS_ADMIN_DASHBOARD_ID, ATLAS_BASE_URL } from '../../config.js';
import { Board } from '../../components/Board.jsx';
import { useIngestionStatus } from './useIngestionStatus.js';
import { durationSeconds, formatDateTime } from './ingestion.js';
import { UsersPanel } from './UsersPanel.jsx';

const ADMIN_VIEWS = [['ingestion', 'Ingestion'], ['users', 'Utilisateurs']];

function Plot({ title, items }) {
  const max = Math.max(1, ...items.map(x => x[1]));
  return <section className="panel"><h3>{title}</h3>{items.length ? items.map(([label, n], i) => <div className="meterline" key={i}><span>{label}</span><div><i style={{ width: n / max * 100 + '%' }}/></div><b>{n}</b></div>) : <p>Aucune exécution observée.</p>}</section>;
}

function Archive() {
  const url = ATLAS_BASE_URL + '/embed/dashboards?id=' + ATLAS_ADMIN_DASHBOARD_ID + '&autoRefresh=true&maxDataAge=14400&showTitleAndDesc=false&scalingHeight=fixed';
  return <Board name="Historique des ingestions" title="Administration · historique des ingestions Atlas" url={url} link={ATLAS_BASE_URL + '/dashboards/' + ATLAS_ADMIN_DASHBOARD_ID}/>;
}

function Metric({ icon: Icon, label, value, detail, tone }) {
  return <div className="instrument"><span><Icon size={16}/>{label}</span>
    <strong className={tone}>{value}</strong><small>{detail}</small></div>;
}

function serviceLabel(state, error) {
  if (!state) return error ? 'Indisponible' : 'Connexion…';
  return state.running ? 'En cours' : 'Disponible';
}

function processLabel(run) {
  if (!run) return '—';
  return run.exitCode === 0 ? 'Terminé' : run.exitCode == null ? 'Interrompu' : 'Échec';
}

/**
 * Administration de la collecte OpenF1 (GET /data-update/status, POST /data-update/start).
 * `history`/`record` et `view` sont tenus par le parent pour survivre aux changements d'onglet.
 * La vue « Utilisateurs » gère les comptes (GET, PATCH, DELETE /user).
 */
export function AdminPage({ history, record, view = 'ingestion', onViewChange, currentUserId }) {
  const { state, error, busy, refresh, launch } = useIngestionStatus(record);
  const last = state?.lastRun;
  const count = predicate => history.filter(predicate).length;
  const time = last ? Math.max(0, durationSeconds(last)) : 0;
  const started = last && new Date(last.startedAt);

  async function confirmLaunch() {
    if (window.confirm('Lancer la collecte OpenF1 et la mise à jour de la base ?')) await launch();
  }

  return <section className="operations">
    <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / OPENF1</div><h2>Administration</h2></div>
      {view === 'ingestion' && <div className="job-actions">
        <button className="manual-refresh" title="Actualiser l’état du service" aria-label="Actualiser" onClick={refresh}><RefreshCw size={17}/></button>
        <button className="race-btn launch" disabled={busy || !state || state.running} onClick={confirmLaunch}><Play size={15} fill="currentColor"/> {state?.running ? 'Ingestion en cours' : busy ? 'Lancement…' : 'Lancer une ingestion'}</button></div>}</div>
    <div className="modes">{ADMIN_VIEWS.map(([id, label]) => <button key={id} className={view === id ? 'on' : ''} aria-pressed={view === id} onClick={() => onViewChange(id)}>{label}</button>)}</div>
    {view === 'users' ? <UsersPanel currentUserId={currentUserId}/> : <>
    {error && <p className="notice" role="alert">{error}</p>}
    <div className="instruments" aria-live="polite">
      <Metric icon={Activity} label="Service" value={serviceLabel(state, error)} detail="Actualisation toutes les 12 s" tone={state ? 'online' : ''}/>
      <Metric icon={Clock3} label="Dernier départ" value={started ? started.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }) : '—'} detail={started ? started.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aucun départ enregistré'}/>
      <Metric icon={Timer} label="Dernière durée" value={!last ? '—' : Math.floor(time / 60) + ' min ' + String(time % 60).padStart(2, '0') + ' s'} detail={last ? last.trigger === 'cron' ? 'Lancement planifié' : 'Lancement manuel' : 'En attente'}/>
      <Metric icon={Flag} label="Dernier processus" value={processLabel(last)} detail={last?.exitCode != null ? 'Code de sortie ' + last.exitCode : 'Aucun code de sortie'} tone={last && last.exitCode !== 0 ? 'bad' : ''}/>
    </div>
    {state && <Archive/>}
    <details className="history"><summary>Activité de cette visite ({history.length})</summary>
      <p>Le serveur conserve la dernière exécution depuis son redémarrage. Un code 0 peut inclure des sessions échouées.</p>
      <div className="two-col"><Plot title="Déclenchement" items={[['Manuel', count(r => r.trigger === 'manuel')], ['Planifié', count(r => r.trigger === 'cron')]]}/>
        <Plot title="Fin du processus" items={[['Code 0', count(r => r.exitCode === 0)], ['Autre issue', count(r => r.exitCode !== 0)]]}/></div>
      <Plot title="Durée par exécution (s)" items={history.slice(0, 10).map(r => [formatDateTime(r.startedAt), durationSeconds(r)])}/>
    </details></>}</section>;
}
