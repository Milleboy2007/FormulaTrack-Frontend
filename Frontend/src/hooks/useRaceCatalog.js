import { useMemo, useState } from 'react';
import { raceApi } from '../api/index.js';
import { pastRaces, raceTitler, racesOfSeason, seasonsOf } from '../lib/race.js';
import { useResource } from './useResource.js';

/**
 * Charge pilotes, sessions de course et Grands Prix, puis gère la saison et la course choisies.
 * @param {number} revision incrémenté par le bouton « Actualiser »
 */
export function useRaceCatalog(revision) {
  const drivers = useResource('drivers', raceApi.drivers, revision);
  const sessions = useResource('sessions', raceApi.sessions, revision);
  // Les noms de Grands Prix sont un bonus : en cas d'échec on affiche « Circuit #… ».
  const grandPrix = useResource('grand-prix', raceApi.grandPrix, revision);

  const [year, setYear] = useState('');
  const [race, setRace] = useState('');

  const roster = useMemo(() => new Map((drivers.data ?? []).map(d => [d.driverKey, d])), [drivers.data]);
  const all = useMemo(() => pastRaces(sessions.data), [sessions.data]);
  const years = useMemo(() => seasonsOf(all), [all]);
  const activeYear = years.some(y => String(y) === year) ? year : String(years[0] ?? '');
  const races = useMemo(() => racesOfSeason(all, activeYear), [all, activeYear]);
  const active = races.find(s => String(s.sessionKey) === race) || races[0];
  const titleOf = useMemo(() => raceTitler(grandPrix.data), [grandPrix.data]);

  return {
    roster,
    sessions,
    years,
    activeYear,
    races,
    active,
    titleOf,
    selectYear: value => { setYear(value); setRace(''); },
    selectRace: value => setRace(String(value)),
  };
}
