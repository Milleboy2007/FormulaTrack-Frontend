import { useCallback, useRef, useState } from 'react';

/**
 * Exécute une action asynchrone (envoi de formulaire, suppression…) en gérant
 * l'état « en cours » et le message d'erreur. Ignore les doubles clics.
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

  const run = useCallback(async action => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      return await action();
    } catch (err) {
      setError(err?.message || 'Erreur inattendue.');
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { run, busy, error, setError };
}
