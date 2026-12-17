import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDelta, formatLapTime, parseLapTime } from '../src/lib/time.js';
import { countByType, eventDetail, sortEvents } from '../src/lib/events.js';
import { buildLapPayload, circuitsWithLaps } from '../src/features/space/laps.js';
import { readIdentity } from '../src/features/space/identity.js';
import { EMPTY_FAVORITES, hasFavorite, normalizeFavorites, toggleFavorite } from '../src/features/favorites/favorites.js';
import { filterUsers, plural } from '../src/features/admin/users.js';

test('Saisie des temps au tour', () => {
  assert.equal(parseLapTime('1:23.456'), 83.456);
  assert.equal(parseLapTime('1.23.456'), 83.456);
  assert.equal(parseLapTime('83,456'), 83.456);
  assert.equal(parseLapTime('1:23'), 83);
  assert.equal(parseLapTime('12.34'), 12.34);
  assert.equal(parseLapTime('1:75.000'), null);
  assert.equal(parseLapTime('abc'), null);
  assert.equal(parseLapTime(''), null);
  assert.equal(parseLapTime('0'), null);
});

test('Affichage des temps et des écarts', () => {
  assert.equal(formatLapTime(83.456), '1:23.456');
  assert.equal(formatLapTime(59.12), '59.120');
  assert.equal(formatLapTime(119.9996), '2:00.000');
  assert.equal(formatLapTime(null), '—');
  assert.equal(formatDelta(1.2345), '+1.234 s');
  assert.equal(formatDelta(-0.5), '−0.500 s');
  assert.equal(formatDelta(2.5, ' %', 2), '+2.50 %');
});

test('Chrono : temps total ou trois secteurs', () => {
  assert.deepEqual(buildLapPayload({ circuitKey: '7', lapTime: '1:23.456', tyreCompound: 'SOFT', notes: '  simu ' }).payload,
    { circuitKey: 7, lapTime: 83.456, tyreCompound: 'SOFT', notes: 'simu' });
  assert.deepEqual(buildLapPayload({ circuitKey: 7, lapTime: '', sectors: ['28.5', '30,1', '24.84'] }).payload,
    { circuitKey: 7, sectors: [28.5, 30.1, 24.84] });
  assert.match(buildLapPayload({ circuitKey: 7, sectors: ['28.5', '', ''] }).error, /trois secteurs/);
  assert.match(buildLapPayload({ circuitKey: 7, lapTime: 'vite' }).error, /invalide/);
  assert.match(buildLapPayload({ circuitKey: '', lapTime: '1:20' }).error, /circuit/);
  assert.match(buildLapPayload({ circuitKey: 7, lapTime: '1:20', notes: 'x'.repeat(256) }).error, /255/);
  assert.deepEqual(circuitsWithLaps([{ circuitKey: 7 }, { circuitKey: 3 }, { circuitKey: 7 }]), [7, 3]);
});

test('Événements : tri, détail et compteurs', () => {
  const events = sortEvents([
    { type: 'RaceControl', date: '2026-01-01T12:10:00Z', lapNumber: 5, flag: 'YELLOW', message: 'Incident virage 3' },
    { type: 'Pit', date: '2026-01-01T12:05:00Z', lapNumber: 3, stopDuration: 2.43, laneDuration: 22.1 },
  ]);
  assert.equal(events[0].type, 'Pit');
  assert.equal(eventDetail(events[0]), 'Arrêt 2.4 s · voie des stands 22.1 s');
  assert.equal(eventDetail(events[1]), 'YELLOW — Incident virage 3');
  assert.deepEqual(countByType(events), { '': 2, Pit: 1, RaceControl: 1 });
});

test('Favoris : clés normalisées et bascule', () => {
  const favorites = normalizeFavorites({ pilotes: ['a'], circuits: ['7'], courses: [9158] });
  assert.equal(hasFavorite(favorites, 'circuits', 7), true);
  assert.equal(hasFavorite(favorites, 'courses', '9158'), true);
  const removed = toggleFavorite(favorites, 'pilotes', 'a');
  assert.deepEqual(removed.pilotes, []);
  assert.deepEqual(toggleFavorite(EMPTY_FAVORITES, 'courses', '12').courses, [12]);
});

test('Identité : nom de 20 caractères maximum et courriel valide', () => {
  const form = values => Object.entries(values).reduce((f, [k, v]) => { f.append(k, v); return f; }, new FormData());
  assert.deepEqual(readIdentity(form({ name: ' Léa ', email: ' Lea@Exemple.CA ' })).values, { name: 'Léa', email: 'lea@exemple.ca' });
  assert.match(readIdentity(form({ name: 'x'.repeat(21), email: 'a@b.ca' })).error, /20/);
  assert.match(readIdentity(form({ name: 'Léa', email: 'pas-un-courriel' })).error, /Courriel/);
  assert.match(readIdentity(form({ name: '  ', email: 'a@b.ca' })).error, /nom/);
});

test('Recherche de comptes par nom ou courriel', () => {
  const users = [{ name: 'Alice', email: 'alice@ft.ca' }, { name: 'Bob', email: 'bob@ft.ca' }];
  assert.equal(filterUsers(users, 'ALI').length, 1);
  assert.equal(filterUsers(users, 'ft.ca').length, 2);
  assert.equal(filterUsers(users, '').length, 2);
});

test('Pluriel français', () => {
  assert.equal(plural(0, 'pilote'), '0 pilote');
  assert.equal(plural(1, 'course'), '1 course');
  assert.equal(plural(3, 'circuit'), '3 circuits');
  assert.equal(plural(undefined, 'course'), '0 course');
});
