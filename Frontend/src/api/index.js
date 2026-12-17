// Services métier : chaque fonction correspond à une route du backend.
import { request, requestAll } from './client.js';
import { FAVORITE_KINDS, routes } from './endpoints.js';

export { ApiError, array, isAbortError } from './client.js';
export { FAVORITE_KINDS, routes } from './endpoints.js';

const AUTH_MESSAGES = {
  0: 'Le serveur est inaccessible. Réessaie plus tard.',
  401: 'Courriel ou mot de passe incorrect.',
  403: 'Courriel ou mot de passe incorrect.',
  404: 'Service d’authentification introuvable. Vérifie l’URL de l’API.',
  429: 'Trop de tentatives. Attends une minute.',
};

// Pour les routes du compte, les messages du backend (en français) sont plus précis que les nôtres.
const ACCOUNT = { serverDetail: true };

export const authApi = {
  /** POST /auth/signin → { token } (400 si identifiants invalides) */
  signin: ({ email, password }, signal) => request(routes.signin, {
    method: 'POST', body: { email, password }, auth: false, signal,
    messages: { ...AUTH_MESSAGES, 400: 'Courriel ou mot de passe incorrect.' },
  }),
  /** POST /auth/signup → { token } (400 si courriel déjà utilisé ou champs invalides) */
  signup: ({ name, email, password }, signal) => request(routes.signup, {
    method: 'POST', body: { name, email, password }, auth: false, signal,
    messages: { ...AUTH_MESSAGES, 400: 'Inscription impossible. Vérifie les champs ou connecte-toi avec ton compte.' },
  }),
  /** GET /auth/whoami → { sub, name, email, role } */
  whoami: (token, signal) => request(routes.whoami, {
    auth: token, signal,
    messages: { ...AUTH_MESSAGES, 401: 'Session expirée. Reconnecte-toi.', 403: 'Session expirée. Reconnecte-toi.' },
  }),
};

export const raceApi = {
  sessions: signal => requestAll(routes.sessions, { signal }),
  drivers: signal => requestAll(routes.drivers, { signal }),
  /** Fiche d'un pilote : identité, photo et saisons (écurie, couleur, numéro). */
  driver: (driverKey, signal) => request(routes.driver(driverKey), { signal, serverDetail: true }),
  grandPrix: signal => requestAll(routes.grandPrix, { signal }),
  circuits: signal => requestAll(routes.circuits, { signal }),
  results: (sessionKey, signal) => request(routes.results(sessionKey), { signal }),
  gold: (sessionKey, signal) => request(routes.gold(sessionKey), { signal }),
  /** Podium (non trié côté serveur), abandons, arrêts, messages de course, meilleur tour. */
  summary: (sessionKey, signal) => request(routes.summary(sessionKey), { signal }),
  /** Arrêts, dépassements et messages de la direction de course, toutes pages. */
  events: (sessionKey, signal) => requestAll(routes.events(sessionKey), { signal }),
  /** Tours et statistiques de deux pilotes : { driver1, driver2 } avec laps, bestLapTime, avgLapTime, maxSpeed. */
  comparison: (sessionKey, first, second, signal) => request(routes.comparison(sessionKey, first, second), { signal }),
};

export const profileApi = {
  /** GET /user/me → { _id, name, email, role, favorite… } */
  get: signal => request(routes.me, { signal, ...ACCOUNT }),
  /** PATCH /user/me : nom (20 caractères max) et courriel. */
  update: ({ name, email }) => request(routes.me, { method: 'PATCH', body: { name, email }, ...ACCOUNT }),
  remove: () => request(routes.me, { method: 'DELETE', ...ACCOUNT }),
};

function assertKind(kind) {
  if (!FAVORITE_KINDS.includes(kind)) throw new Error('Type de favori inconnu : ' + kind);
}

export const favoritesApi = {
  /** → { pilotes: string[], circuits: number[], courses: number[] } */
  list: signal => request(routes.favorites, { signal, ...ACCOUNT }),
  add: (kind, value) => { assertKind(kind); return request(routes.favorite(kind, value), { method: 'POST', ...ACCOUNT }); },
  remove: (kind, value) => { assertKind(kind); return request(routes.favorite(kind, value), { method: 'DELETE', ...ACCOUNT }); },
};

export const userLapApi = {
  /** Historique complet des chronos de l'utilisateur, du plus récent au plus ancien. */
  list: signal => requestAll(routes.myLaps, { signal, ...ACCOUNT }),
  /** { circuitKey, lapTime } ou { circuitKey, sectors: [s1, s2, s3] }, plus tyreCompound et notes facultatifs. */
  create: lap => request(routes.userLaps, { method: 'POST', body: lap, ...ACCOUNT }),
  remove: id => request(routes.userLap(id), { method: 'DELETE', ...ACCOUNT }),
  /** Meilleur chrono de l'utilisateur comparé au meilleur tour de chaque pilote F1 sur le circuit. */
  compare: (circuitKey, year, signal) => request(routes.myComparison(circuitKey, year), { signal, ...ACCOUNT }),
};

export const adminApi = {
  status: signal => request(routes.ingestionStatus, { signal }),
  startIngestion: () => request(routes.ingestionStart, { method: 'POST' }),
  users: signal => requestAll(routes.users, { signal, ...ACCOUNT }),
  /** Le backend n'accepte que le nom et le courriel (pas de changement de rôle). */
  updateUser: (id, { name, email }) => request(routes.user(id), { method: 'PATCH', body: { name, email }, ...ACCOUNT }),
  removeUser: id => request(routes.user(id), { method: 'DELETE', ...ACCOUNT }),
};
