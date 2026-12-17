import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiOrigin } from '../src/config.js';
import { request } from '../src/api/client.js';
import { adminApi, authApi, raceApi, routes } from '../src/api/index.js';
import { decodeToken, isExpired, onUnauthorized, setToken } from '../src/api/session.js';

const json = (body, status = 200, type = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } });
const problem = (status, detail) => json({ type: 'about:blank', status, detail }, status, 'application/problem+json');

test('URL de l’API : barre finale et suffixe /api retirés', () => {
  assert.equal(normalizeApiOrigin('https://api.exemple.com/'), 'https://api.exemple.com');
  assert.equal(normalizeApiOrigin('https://api.exemple.com/api/'), 'https://api.exemple.com');
  assert.equal(normalizeApiOrigin(' http://localhost:3001/api '), 'http://localhost:3001');
  assert.equal(normalizeApiOrigin(undefined), '');
});

test('Les routes suivent les contrôleurs NestJS v1', () => {
  assert.equal(routes.signin, '/api/v1/auth/signin');
  assert.equal(routes.whoami, '/api/v1/auth/whoami');
  assert.equal(routes.drivers, '/api/v1/pilotes');
  assert.equal(routes.grandPrix, '/api/v1/grand-prix');
  assert.equal(routes.ingestionStart, '/api/v1/data-update/start');
});

test('Sessions, tours, pilotes et Grands Prix : toutes les pages, authentifiées', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.headers.Authorization, 'Bearer test');
    const url = new URL(path, 'http://localhost');
    assert.equal(url.searchParams.get('limit'), '100');
    const page = Number(url.searchParams.get('page'));
    return json({ data: Array(page < 3 ? 100 : 1).fill(page), total: 201, page, limit: 100 });
  });
  for (const rows of [await raceApi.grandPrix(), await raceApi.sessions(), await raceApi.laps(1), await raceApi.drivers()]) {
    assert.equal(rows.length, 201);
    assert.equal(rows.at(-1), 3);
  }
});

test('Sans jeton, aucune requête protégée n’est envoyée', async t => {
  setToken(null);
  const fetch = t.mock.method(globalThis, 'fetch', async () => json({}));
  await assert.rejects(raceApi.sessions(), /Connectez/);
  assert.equal(fetch.mock.callCount(), 0);
});

test('Connexion : corps JSON, sans en-tête Authorization, erreur 400 traduite', async t => {
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/api/v1/auth/signin');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers.Authorization, undefined);
    assert.deepEqual(JSON.parse(options.body), { email: 'a@b.ca', password: 'x' });
    return problem(400, 'User invalide');
  });
  await assert.rejects(authApi.signin({ email: 'a@b.ca', password: 'x', extra: 'ignoré' }), /Courriel ou mot de passe incorrect/);
});

test('whoami utilise le jeton fourni', async t => {
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.headers.Authorization, 'Bearer neuf');
    return json({ email: 'a@b.ca', role: 'user' });
  });
  assert.equal((await authApi.whoami('neuf')).email, 'a@b.ca');
});

test('Le détail problem+json est affiché pour une requête invalide', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', async () => problem(400, 'Paramètre invalide'));
  await assert.rejects(request('/api/v1/x'), err => err.status === 400 && err.message === 'Paramètre invalide');
});

test('Serveur injoignable : message en français, statut 0', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(raceApi.results(1), err => err.status === 0 && /inaccessible/.test(err.message));
});

test('Une annulation par l’appelant reste une AbortError', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', (path, { signal }) => new Promise((_, reject) =>
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))));
  const controller = new AbortController();
  const pending = raceApi.gold(1, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('Un 401 avec le jeton courant ferme la session', async t => {
  setToken('test');
  t.after(() => setToken(null));
  let expired = 0;
  const stop = onUnauthorized(() => { expired++; });
  t.after(stop);
  t.mock.method(globalThis, 'fetch', async () => problem(401, 'Token invalide ou expiré'));
  await assert.rejects(raceApi.gold(1), /Session expirée/);
  assert.equal(expired, 1);
});

test('Le lancement manuel gère le conflit si la collecte est en cours', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.method, 'POST');
    assert.equal(path, '/api/v1/data-update/start');
    return problem(409, 'Une ingestion est déjà en cours');
  });
  await assert.rejects(adminApi.startIngestion(), /déjà en cours/);
});

test('Le jeton est décodé pour restaurer le profil, et l’expiration respectée', () => {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = encode({ alg: 'HS256' }) + '.' + encode({ name: 'Élodie', email: 'e@x.ca', role: 'admin', exp: 2000 }) + '.sig';
  const claims = decodeToken(token);
  assert.equal(claims.name, 'Élodie');
  assert.equal(claims.role, 'admin');
  assert.equal(isExpired(claims, 1_999_000), false);
  assert.equal(isExpired(claims, 2_000_000), true);
  assert.equal(decodeToken('pas-un-jwt'), null);
});

test('Une page HTML à la place du JSON signale une URL d’API erronée', async t => {
  setToken('test');
  t.after(() => setToken(null));
  t.mock.method(globalThis, 'fetch', async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
  await assert.rejects(raceApi.results(1), /VITE_API_URL/);
});
