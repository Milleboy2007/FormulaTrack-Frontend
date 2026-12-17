// Événements de course renvoyés par GET /sessions/:key/evenements.
import { fmt, number } from './analysis.js';

export const EVENT_TYPES = {
  Pit: 'Arrêt au stand',
  Overtake: 'Dépassement',
  RaceControl: 'Direction de course',
};

export const EVENT_FILTERS = [['', 'Tous'], ['Pit', 'Arrêts'], ['Overtake', 'Dépassements'], ['RaceControl', 'Direction de course']];

/** Tri chronologique (date, puis tour). */
export function sortEvents(events) {
  const time = e => Date.parse(e.date) || 0;
  return [...(events ?? [])].sort((a, b) => time(a) - time(b) || (a.lapNumber ?? 0) - (b.lapNumber ?? 0));
}

/** Texte de détail d'un événement selon son type. */
export function eventDetail(event) {
  if (event.type === 'Pit') {
    const parts = [];
    if (number(event.stopDuration)) parts.push('Arrêt ' + fmt(event.stopDuration, 1) + ' s');
    if (number(event.laneDuration)) parts.push('voie des stands ' + fmt(event.laneDuration, 1) + ' s');
    return parts.join(' · ') || 'Arrêt au stand';
  }
  const label = [event.flag, event.category].filter(Boolean).join(' · ');
  return [label, event.message].filter(Boolean).join(' — ') || EVENT_TYPES[event.type] || event.type || '—';
}

/** Nombre d'événements par type, pour les libellés des filtres. */
export function countByType(events) {
  const counts = { '': events.length };
  events.forEach(e => { counts[e.type] = (counts[e.type] ?? 0) + 1; });
  return counts;
}
