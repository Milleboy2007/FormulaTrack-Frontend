// Chemins des contrôleurs NestJS (préfixe global /api, versionnement URI v1).
import { API_PREFIX } from '../config.js';

const key = value => encodeURIComponent(value);
const session = sessionKey => API_PREFIX + '/sessions/' + key(sessionKey);

/** Types de favoris acceptés par /user/me/favoris/:type/:clé. */
export const FAVORITE_KINDS = ['pilotes', 'circuits', 'courses'];

export const routes = {
  // Authentification
  signin: API_PREFIX + '/auth/signin',
  signup: API_PREFIX + '/auth/signup',
  whoami: API_PREFIX + '/auth/whoami',

  // Données de course
  sessions: API_PREFIX + '/sessions?type=Race',
  drivers: API_PREFIX + '/pilotes',
  driver: driverKey => API_PREFIX + '/pilotes/' + key(driverKey),
  grandPrix: API_PREFIX + '/grand-prix',
  circuits: API_PREFIX + '/circuits',
  circuit: circuitKey => API_PREFIX + '/circuits/' + key(circuitKey),
  results: sessionKey => session(sessionKey) + '/resultats',
  gold: sessionKey => session(sessionKey) + '/gold',
  summary: sessionKey => session(sessionKey) + '/resume',
  // Sans filtre ?type : le contrôleur refuse tout paramètre hors pagination.
  events: sessionKey => session(sessionKey) + '/evenements',
  comparison: (sessionKey, first, second) => session(sessionKey) + '/comparaison?pilote1=' + key(first) + '&pilote2=' + key(second),

  // Compte de l'utilisateur connecté
  me: API_PREFIX + '/user/me',
  favorites: API_PREFIX + '/user/me/favoris',
  favorite: (kind, value) => API_PREFIX + '/user/me/favoris/' + kind + '/' + key(value),
  userLaps: API_PREFIX + '/user-laps',
  userLap: id => API_PREFIX + '/user-laps/' + key(id),
  myLaps: API_PREFIX + '/user-laps/me',
  myComparison: (circuitKey, year) => API_PREFIX + '/user-laps/me/circuits/' + key(circuitKey) + '/comparaison' + (year ? '?year=' + key(year) : ''),

  // Administration
  users: API_PREFIX + '/user',
  user: id => API_PREFIX + '/user/' + key(id),
  ingestionStatus: API_PREFIX + '/data-update/status',
  ingestionStart: API_PREFIX + '/data-update/start',
};
