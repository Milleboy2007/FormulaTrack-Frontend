// Sélection des courses à partir des sessions et Grands Prix renvoyés par l'API.
import { number } from './analysis.js';

/** Courses (sessionType Race) non annulées et déjà commencées. */
export function pastRaces(sessions, now = Date.now()) {
  return (sessions ?? []).filter(s => s.sessionType === 'Race' && !s.isCanceled && number(s.sessionKey)
    && (!s.startDateTime || Date.parse(s.startDateTime) <= now));
}

/** Saisons disponibles, de la plus récente à la plus ancienne. */
export function seasonsOf(races) {
  return [...new Set(races.map(s => s.year))].sort((a, b) => b - a);
}

/** Courses d'une saison, de la plus récente à la plus ancienne. */
export function racesOfSeason(races, year) {
  return races.filter(s => String(s.year) === String(year))
    .sort((a, b) => new Date(b.startDateTime) - new Date(a.startDateTime));
}

/** Nom lisible d'un circuit (/circuits), sinon son numéro. */
export function circuitName(circuit, circuitKey) {
  return circuit?.shortName || circuit?.location || 'Circuit #' + circuitKey;
}

/** Fabrique la fonction qui donne le nom d'une course à partir des Grands Prix, puis des circuits. */
export function raceTitler(grandPrix, circuits) {
  const byMeeting = new Map((grandPrix ?? []).map(g => [g.meetingKey, g]));
  const byCircuit = circuits instanceof Map ? circuits : new Map((circuits ?? []).map(c => [c.circuitKey, c]));
  return session => byMeeting.get(session?.meetingKey)?.name
    || (session ? circuitName(byCircuit.get(session.circuitKey), session.circuitKey) + ' · ' + session.year : 'Grand Prix');
}

/** Nom court du circuit affiché dans le bandeau d'accueil. */
export function circuitLabel(title) {
  return String(title).replace(/^Grand Prix[ •]+| Grand Prix$/i, '');
}

export function formatRaceDate(session) {
  return session?.startDateTime
    ? new Date(session.startDateTime).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
}
