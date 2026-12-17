// Services métier : chaque fonction correspond à une route du backend.
import { request, requestAll } from './client.js';
import { routes } from './endpoints.js';

export { ApiError, array, isAbortError } from './client.js';
export { routes } from './endpoints.js';

const AUTH_MESSAGES = {
  0: 'Le serveur est inaccessible. Réessaie plus tard.',
  401: 'Courriel ou mot de passe incorrect.',
  403: 'Courriel ou mot de passe incorrect.',
  404: 'Service d’authentification introuvable. Vérifie l’URL de l’API.',
  429: 'Trop de tentatives. Attends une minute.',
};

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
  grandPrix: signal => requestAll(routes.grandPrix, { signal }),
  results: (sessionKey, signal) => request(routes.results(sessionKey), { signal }),
  gold: (sessionKey, signal) => request(routes.gold(sessionKey), { signal }),
  laps: (sessionKey, signal) => requestAll(routes.laps(sessionKey), { signal }),
};

export const adminApi = {
  status: signal => request(routes.ingestionStatus, { signal }),
  startIngestion: () => request(routes.ingestionStart, { method: 'POST' }),
};
