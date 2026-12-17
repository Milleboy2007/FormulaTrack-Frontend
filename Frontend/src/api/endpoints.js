// Chemins des contrôleurs NestJS (préfixe global /api, versionnement URI v1).
import { API_PREFIX } from '../config.js';

const key = value => encodeURIComponent(value);

export const routes = {
  signin: API_PREFIX + '/auth/signin',
  signup: API_PREFIX + '/auth/signup',
  whoami: API_PREFIX + '/auth/whoami',
  sessions: API_PREFIX + '/sessions?type=Race',
  drivers: API_PREFIX + '/pilotes',
  grandPrix: API_PREFIX + '/grand-prix',
  results: sessionKey => API_PREFIX + '/sessions/' + key(sessionKey) + '/resultats',
  gold: sessionKey => API_PREFIX + '/sessions/' + key(sessionKey) + '/gold',
  laps: sessionKey => API_PREFIX + '/sessions/' + key(sessionKey) + '/tours',
  ingestionStatus: API_PREFIX + '/data-update/status',
  ingestionStart: API_PREFIX + '/data-update/start',
};
