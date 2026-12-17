// Calculs sur les exécutions d'ingestion renvoyées par GET /data-update/status.
export const HISTORY_LIMIT = 50;

export const formatDateTime = value => value ? new Date(value).toLocaleString('fr-CA') : '—';

/** Durée d'une exécution en secondes (arrondie). */
export const durationSeconds = run => Math.round((new Date(run.endedAt) - new Date(run.startedAt)) / 1000);

/** Ajoute une exécution en tête de l'historique si elle n'y est pas déjà. */
export function addRun(history, run) {
  if (!run || history.some(r => r.startedAt === run.startedAt)) return history;
  return [run, ...history].slice(0, HISTORY_LIMIT);
}
