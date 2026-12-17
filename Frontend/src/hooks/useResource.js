import { useEffect, useRef, useState } from 'react';
import { isAbortError } from '../api/index.js';

const IDLE = { data: null, error: '', loading: false };
const PENDING = { data: null, error: '', loading: true };

/**
 * Charge une ressource asynchrone et annule la requête précédente quand la clé change.
 * @param {string|null} key identifiant de la ressource ; null désactive le chargement
 * @param {(signal: AbortSignal) => Promise<unknown>} load fonction de chargement
 * @param {number} [revision] à incrémenter pour forcer un rechargement
 * @returns {{data: unknown, error: string, loading: boolean}}
 */
export function useResource(key, load, revision = 0) {
  const [state, setState] = useState({ key: null, revision: null, ...IDLE });
  const loader = useRef(load);
  loader.current = load;

  useEffect(() => {
    if (key == null) return undefined;
    const controller = new AbortController();
    setState({ key, revision, ...PENDING });
    loader.current(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ key, revision, data, error: '', loading: false }); },
      error => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setState({ key, revision, data: null, error: error?.message || 'Erreur inattendue.', loading: false });
      },
    );
    return () => controller.abort();
  }, [key, revision]);

  if (key == null) return IDLE;
  return state.key === key && state.revision === revision ? state : PENDING;
}
