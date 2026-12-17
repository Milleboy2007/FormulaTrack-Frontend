// Jeton JWT de la session courante.
// Conservé dans sessionStorage : il survit à une actualisation de la page,
// mais disparaît à la fermeture de l'onglet.
const STORAGE_KEY = 'ft-token';
const listeners = new Set();
let token = read();

function storage() {
  try { return globalThis.sessionStorage ?? null; } catch { return null; }
}
function read() {
  try { return storage()?.getItem(STORAGE_KEY) || ''; } catch { return ''; }
}

export function getToken() {
  return token;
}

export function setToken(value) {
  token = value || '';
  try {
    if (token) storage()?.setItem(STORAGE_KEY, token);
    else storage()?.removeItem(STORAGE_KEY);
  } catch { /* stockage indisponible (navigation privée) : le jeton reste en mémoire */ }
}

/** Abonnement aux réponses 401 de l'API. Retourne la fonction de désabonnement. */
export function onUnauthorized(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyUnauthorized() {
  listeners.forEach(listener => listener());
}

/**
 * Lit les revendications d'un JWT sans le vérifier.
 * Sert uniquement à restaurer l'affichage : le backend reste seul juge des droits.
 */
export function decodeToken(value) {
  try {
    const part = String(value).split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const json = decodeURIComponent([...atob(base64)].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    const claims = JSON.parse(json);
    return claims && typeof claims === 'object' ? claims : null;
  } catch {
    return null;
  }
}

export function isExpired(claims, now = Date.now()) {
  return !claims || (typeof claims.exp === 'number' && claims.exp * 1000 <= now);
}
