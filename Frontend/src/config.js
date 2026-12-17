// Configuration lue au moment du build (variables VITE_*). Aucun secret ici :
// tout ce qui est préfixé VITE_ finit dans le JavaScript envoyé au navigateur.
const env = import.meta.env ?? {};

/**
 * Origine de l'API NestJS, sans le préfixe /api.
 * Accepte « https://api.exemple.com », « https://api.exemple.com/ » ou « https://api.exemple.com/api ».
 * Vide en développement : les appels relatifs passent par le proxy Vite.
 */
export function normalizeApiOrigin(value) {
  return String(value ?? '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}

export const API_ORIGIN = normalizeApiOrigin(env.VITE_API_URL);
export const API_PREFIX = '/api/v1';

/** Délai maximal d'une requête. Large, car un service Render gratuit peut mettre ~1 min à se réveiller. */
export const REQUEST_TIMEOUT_MS = Number(env.VITE_API_TIMEOUT_MS) || 90_000;

export const ATLAS_BASE_URL = env.VITE_ATLAS_BASE_URL || 'https://charts.mongodb.com/charts-project-0-lnoddry';
export const ATLAS_RACE_DASHBOARD_ID = env.VITE_ATLAS_RACE_DASHBOARD_ID || 'a0f878fe-3526-410c-8e46-da3510246d5a';
export const ATLAS_ADMIN_DASHBOARD_ID = env.VITE_ATLAS_ADMIN_DASHBOARD_ID || '5caf0643-73b1-4a51-b0c3-baa59b20eea6';
/** URL complète d'intégration du tableau de course ; prioritaire si fournie. */
export const ATLAS_RACE_EMBED_URL = env.VITE_ATLAS_EMBED_URL || '';

/** Intervalle de rafraîchissement du statut d'ingestion (Admin). */
export const ADMIN_POLL_MS = 12_000;
