// Client HTTP unique vers l'API NestJS : URL de base, jeton, délais, erreurs et pagination.
import { API_ORIGIN, REQUEST_TIMEOUT_MS } from '../config.js';
import { getToken, notifyUnauthorized } from './session.js';

export const PAGE_SIZE = 100; // maximum accepté par PaginationQueryDto côté backend

const DEFAULT_MESSAGES = {
  0: 'Le serveur est inaccessible. Vérifie ta connexion ou réessaie dans un instant.',
  401: 'Session expirée.',
  403: 'Accès refusé.',
  404: 'Données indisponibles pour cette course.',
  409: 'Ingestion déjà en cours.',
  408: 'Le serveur met trop de temps à répondre. Réessaie dans un instant.',
  429: 'Limite de requêtes atteinte. Réessayez dans une minute.',
};

export class ApiError extends Error {
  constructor(message, { status = 0, detail = '', errors } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.errors = errors;
  }
}

export const isAbortError = error => error?.name === 'AbortError';

/** Accepte un tableau brut ou une réponse paginée { data }. */
export function array(value) {
  return Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : [];
}

export function apiUrl(path) {
  return API_ORIGIN + path;
}

/** Combine le signal de l'appelant et un délai maximal. */
function withTimeout(signal, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), ms);
  const forward = () => controller.abort(signal.reason);
  if (signal?.aborted) forward();
  else signal?.addEventListener('abort', forward, { once: true });
  return {
    signal: controller.signal,
    done: () => { clearTimeout(timer); signal?.removeEventListener('abort', forward); },
  };
}

async function readBody(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

/**
 * Envoie une requête à l'API.
 * @param {string} path chemin commençant par /api/v1
 * @param {object} [options]
 * @param {'GET'|'POST'|'PATCH'|'DELETE'} [options.method]
 * @param {unknown} [options.body] sérialisé en JSON
 * @param {AbortSignal} [options.signal]
 * @param {boolean|string} [options.auth] true : jeton de session ; chaîne : jeton explicite ; false : aucun
 * @param {Record<number,string>} [options.messages] messages d'erreur propres à l'appel
 * @param {boolean} [options.serverDetail] pour les erreurs 4xx métier (400, 403, 404, 409), afficher le détail du serveur
 */
export async function request(path, { method = 'GET', body, signal, auth = true, messages = {}, serverDetail = false } = {}) {
  const token = typeof auth === 'string' ? auth : auth ? getToken() : '';
  if (auth && !token) throw new ApiError('Connectez-vous pour accéder aux courses.', { status: 401 });

  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const timeout = withTimeout(signal, REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: timeout.signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (signal?.aborted) throw error; // annulé par l'appelant : on laisse remonter l'AbortError
    const status = timeout.signal.aborted ? 408 : 0;
    throw new ApiError(messages[status] || DEFAULT_MESSAGES[status], { status });
  } finally {
    timeout.done();
  }

  const data = await readBody(response).catch(() => null);
  if (response.ok) {
    // Une page HTML à la place du JSON : l'appel n'a pas atteint NestJS (VITE_API_URL absent ou erroné).
    if (typeof data === 'string') throw new ApiError('Réponse inattendue du serveur : vérifie l’URL de l’API (VITE_API_URL).', { status: response.status });
    return data;
  }

  // Le backend répond en application/problem+json : { status, detail, errors? }
  const detail = typeof data?.detail === 'string' ? data.detail : '';
  if (response.status === 401 && auth === true && getToken() === token) notifyUnauthorized();
  const useDetail = serverDetail && detail && [400, 403, 404, 409].includes(response.status);
  const message = messages[response.status]
    || (useDetail && detail)
    || DEFAULT_MESSAGES[response.status]
    || (response.status === 400 && detail)
    || (response.status >= 500 ? 'Service indisponible. Réessaie plus tard.' : 'Erreur du serveur (' + response.status + ')');
  throw new ApiError(message, { status: response.status, detail, errors: data?.errors });
}

function withPage(path, page, limit) {
  return path + (path.includes('?') ? '&' : '?') + 'limit=' + limit + '&page=' + page;
}

/**
 * Récupère toutes les pages d'une ressource paginée ({ data, total, page, limit }).
 * La première page donne le total ; les suivantes sont demandées en parallèle.
 */
export async function requestAll(path, { signal, limit = PAGE_SIZE, ...options } = {}) {
  const first = await request(withPage(path, 1, limit), { ...options, signal });
  if (Array.isArray(first)) return first;
  if (!Array.isArray(first?.data) || !Number.isInteger(first.total)) throw new ApiError('Réponse paginée invalide.');

  const pages = Math.ceil(first.total / limit);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
    request(withPage(path, i + 2, limit), { ...options, signal })));
  const rows = [first, ...rest].flatMap(page => array(page));
  if (rows.length < first.total) throw new ApiError('Résultats incomplets. Actualisez la page.');
  return rows;
}
