import test from 'node:test';
import assert from 'node:assert/strict';
import { driverFilters, searchDrivers, seasonsOfDriver, teamHex } from '../src/lib/drivers.js';
import { raceApi, routes } from '../src/api/index.js';
import { setToken } from '../src/api/session.js';

const drivers = [
  { driverKey: 'max-verstappen', fullName: 'Max VERSTAPPEN', firstName: 'Max', lastName: 'Verstappen', acronym: 'VER', seasons: [{ year: 2025, teamName: 'Red Bull Racing', teamColour: '3671C6', number: 1 }, { year: 2026, teamName: 'Red Bull Racing', teamColour: '3671C6', number: 3 }] },
  { driverKey: 'sergio-perez', fullName: 'Sergio PÉREZ', firstName: 'Sergio', lastName: 'Pérez', acronym: 'PER', seasons: [{ year: 2024, teamName: 'Red Bull Racing', number: 11 }, { year: 2026, teamName: 'Cadillac', number: 11 }] },
  { driverKey: 'lewis-hamilton', fullName: 'Lewis HAMILTON', lastName: 'Hamilton', acronym: 'HAM', seasons: [{ year: 2024, teamName: 'Mercedes', number: 44 }, { year: 2025, teamName: 'Ferrari', number: 44 }] },
];
const keys = rows => rows.map(d => d.driverKey);

test('Recherche : nom sans accents, acronyme, numéro, écurie', () => {
  assert.deepEqual(keys(searchDrivers(drivers, { query: 'perez' })), ['sergio-perez']);
  assert.deepEqual(keys(searchDrivers(drivers, { query: 'ham' })), ['lewis-hamilton']);
  assert.deepEqual(keys(searchDrivers(drivers, { query: '44' })), ['lewis-hamilton']);
  assert.deepEqual(keys(searchDrivers(drivers, { query: 'red bull' })).sort(), ['max-verstappen', 'sergio-perez']);
  assert.deepEqual(keys(searchDrivers(drivers, { query: 'max ver' })), ['max-verstappen']);
  assert.equal(searchDrivers(drivers, { query: 'inconnu' }).length, 0);
});

test('Filtres saison et écurie (même saison quand les deux sont choisis)', () => {
  assert.deepEqual(keys(searchDrivers(drivers, { year: 2024 })).sort(), ['lewis-hamilton', 'sergio-perez']);
  assert.deepEqual(keys(searchDrivers(drivers, { team: 'Ferrari' })), ['lewis-hamilton']);
  assert.deepEqual(keys(searchDrivers(drivers, { year: 2026, team: 'Red Bull Racing' })), ['max-verstappen']);
  assert.deepEqual(driverFilters(drivers), { years: [2026, 2025, 2024], teams: ['Cadillac', 'Ferrari', 'Mercedes', 'Red Bull Racing'] });
});

test('Tri : pilotes les plus récents d’abord', () => {
  assert.equal(searchDrivers(drivers).at(-1).driverKey, 'lewis-hamilton');
});

test('Saisons et couleurs d’écurie', () => {
  assert.deepEqual(seasonsOfDriver(drivers[0]).map(s => s.year), [2026, 2025]);
  assert.equal(teamHex('3671C6'), '#3671C6');
  assert.equal(teamHex('#ff8000'), '#ff8000');
  assert.equal(teamHex('rouge'), null);
});

test('Fiche pilote : GET /pilotes/:id, message du serveur si introuvable', async t => {
  setToken('test');
  t.after(() => setToken(null));
  assert.equal(routes.driver('max-verstappen'), '/api/v1/pilotes/max-verstappen');
  t.mock.method(globalThis, 'fetch', async path => {
    assert.equal(path, '/api/v1/pilotes/inconnu');
    return new Response(JSON.stringify({ status: 404, detail: 'Le pilote est introuvable' }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } });
  });
  await assert.rejects(raceApi.driver('inconnu'), /Le pilote est introuvable/);
});
