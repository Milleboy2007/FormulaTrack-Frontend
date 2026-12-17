import test from 'node:test';
import assert from 'node:assert/strict';
import { circuitLabel, pastRaces, raceTitler, racesOfSeason, seasonsOf } from '../src/lib/race.js';
import { localPortrait, teamColor } from '../src/lib/drivers.js';
import { addRun } from '../src/features/admin/ingestion.js';
import { paceRanking, tyreAgeSeries } from '../src/features/analytics/gold.js';

const now = Date.parse('2026-06-01T00:00:00Z');
const sessions = [
  { sessionKey: 1, sessionType: 'Race', year: 2026, meetingKey: 10, circuitKey: 5, startDateTime: '2026-05-01T12:00:00Z' },
  { sessionKey: 2, sessionType: 'Race', year: 2026, meetingKey: 11, circuitKey: 6, startDateTime: '2026-05-20T12:00:00Z' },
  { sessionKey: 3, sessionType: 'Race', year: 2026, startDateTime: '2026-07-01T12:00:00Z' },
  { sessionKey: 4, sessionType: 'Race', year: 2025, isCanceled: true, startDateTime: '2025-05-01T12:00:00Z' },
  { sessionKey: 5, sessionType: 'Qualifying', year: 2025, startDateTime: '2025-05-01T12:00:00Z' },
  { sessionKey: 6, sessionType: 'Race', year: 2025, startDateTime: '2025-04-01T12:00:00Z' },
];

test('Seules les courses passées et non annulées sont proposées', () => {
  const races = pastRaces(sessions, now);
  assert.deepEqual(races.map(s => s.sessionKey), [1, 2, 6]);
  assert.deepEqual(seasonsOf(races), [2026, 2025]);
  assert.deepEqual(racesOfSeason(races, '2026').map(s => s.sessionKey), [2, 1]);
});

test('Le titre vient du Grand Prix, sinon du circuit', () => {
  const title = raceTitler([{ meetingKey: 10, name: 'Grand Prix du Canada' }]);
  assert.equal(title(sessions[0]), 'Grand Prix du Canada');
  assert.equal(title(sessions[1]), 'Circuit #6 · 2026');
  assert.equal(title(undefined), 'Grand Prix');
  assert.equal(circuitLabel('Grand Prix • Monza'), 'Monza');
  assert.equal(circuitLabel('Canadian Grand Prix'), 'Canadian');
});

test('Portraits locaux et couleurs d’écurie', () => {
  assert.equal(localPortrait('Andrea Kimi Antonelli'), '/pilotes/kimi-antonelli.webp');
  assert.equal(localPortrait('inconnu'), undefined);
  assert.equal(teamColor('McLaren F1 Team'), '#ff8700');
  assert.equal(teamColor(''), '#8faffa');
});

test('L’historique d’ingestion ignore les doublons et reste borné', () => {
  const run = { startedAt: '2026-01-01T00:00:00Z' };
  assert.equal(addRun([run], { ...run }).length, 1);
  const many = Array.from({ length: 60 }, (_, i) => ({ startedAt: String(i) }));
  assert.equal(many.reduce(addRun, []).length, 50);
});

test('Mise en forme Gold : classement Q1 et séries Q4', () => {
  assert.deepEqual(paceRanking({ q1: [{ mediane: 91 }, { mediane: null }, { mediane: 90 }] }).map(r => r.mediane), [90, 91]);
  const series = tyreAgeSeries([{ parAge: [{ tyreAge: 2, median: 91 }, { tyreAge: 1, median: 90 }] }, { parAge: [{ tyreAge: 1, median: null }] }]);
  assert.deepEqual(series, [{ age: 1, t0: 90 }, { age: 2, t0: 91 }]);
});
