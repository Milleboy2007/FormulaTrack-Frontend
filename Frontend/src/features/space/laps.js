// Validation d'un chrono saisi par l'utilisateur avant POST /user-laps.
import { parseLapTime } from '../../lib/time.js';

export const TYRES = ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET'];
export const NOTES_MAX = 255;

const sector = value => {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(3)) : NaN;
};

/**
 * Construit le corps attendu par CreateUserLapDto.
 * Avec les trois secteurs, le backend calcule lui-même le temps total (leur somme).
 * @returns {{payload?: object, error?: string}}
 */
export function buildLapPayload({ circuitKey, lapTime, sectors = [], tyreCompound, notes }) {
  const circuit = Number(circuitKey);
  if (!Number.isInteger(circuit) || circuit < 1) return { error: 'Choisis un circuit.' };

  const parsedSectors = sectors.map(sector);
  const filled = parsedSectors.filter(s => s !== null);
  const payload = { circuitKey: circuit };
  if (filled.length) {
    if (filled.length !== 3 || filled.some(Number.isNaN)) return { error: 'Indique les trois secteurs en secondes (ex. 28.512), ou laisse-les vides.' };
    payload.sectors = parsedSectors;
  } else {
    const time = parseLapTime(lapTime);
    if (time === null) return { error: 'Temps au tour invalide. Exemples : 1:23.456 ou 83.456.' };
    payload.lapTime = time;
  }

  if (tyreCompound) payload.tyreCompound = tyreCompound;
  const text = String(notes ?? '').trim();
  if (text.length > NOTES_MAX) return { error: 'Les notes sont limitées à ' + NOTES_MAX + ' caractères.' };
  if (text) payload.notes = text;
  return { payload };
}

/** Circuits sur lesquels l'utilisateur a au moins un chrono. */
export function circuitsWithLaps(laps) {
  return [...new Set((laps ?? []).map(l => l.circuitKey))];
}
