// Saisie et affichage des temps au tour.
import { number } from './analysis.js';

/**
 * Convertit « 1:23.456 », « 1.23.456 » ou « 83.456 » (virgule acceptée) en secondes.
 * Retourne null si la saisie est vide ou invalide.
 */
export function parseLapTime(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!text) return null;
  // « m:ss » ou « m:ss.sss » ; avec un point, seulement « m.ss.sss » (sinon « 12.34 » serait ambigu).
  const match = text.match(/^(?:(\d{1,2})(?::(?=\d{2}(?:\.|$))|\.(?=\d{2}\.)))?(\d{1,3}(?:\.\d{1,3})?)$/);
  if (!match) return null;
  const minutes = match[1] ? Number(match[1]) : 0;
  const seconds = Number(match[2]);
  if (match[1] && seconds >= 60) return null;
  const total = Number((minutes * 60 + seconds).toFixed(3));
  return total > 0 ? total : null;
}

/** 83.456 → « 1:23.456 » ; moins d'une minute → « 59.120 ». */
export function formatLapTime(seconds) {
  if (!number(seconds)) return '—';
  const millis = Math.round(seconds * 1000); // arrondi d'abord : 119.9996 → 2:00.000
  const minutes = Math.floor(millis / 60000);
  const rest = ((millis - minutes * 60000) / 1000).toFixed(3);
  return minutes ? minutes + ':' + rest.padStart(6, '0') : rest;
}

/** Écart signé : « +1.234 s » ou « −0.500 s ». */
export function formatDelta(value, unit = ' s', digits = 3) {
  if (!number(value)) return '—';
  return (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value).toFixed(digits) + unit;
}
