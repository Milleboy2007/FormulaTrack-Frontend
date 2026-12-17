import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/index.js';
import { ADMIN_POLL_MS } from '../../config.js';
import { addRun } from './ingestion.js';

/**
 * Interroge le statut d'ingestion toutes les 12 s et expose le lancement manuel.
 * @param {(update: (history: object[]) => object[]) => void} record ajoute les exécutions observées
 */
export function useIngestionStatus(record) {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function poll() {
      try {
        const data = await adminApi.status(controller.signal);
        if (controller.signal.aborted) return;
        setState(data);
        setError('');
        if (data?.lastRun) record(history => addRun(history, data.lastRun));
      } catch (e) {
        if (controller.signal.aborted) return;
        setState(null);
        setError(e.message);
      }
      timer = setTimeout(poll, ADMIN_POLL_MS);
    }
    poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [revision, record]);

  const refresh = useCallback(() => setRevision(n => n + 1), []);

  const launch = useCallback(async () => {
    setBusy(true);
    try {
      await adminApi.startIngestion();
      setState(s => ({ ...s, running: true }));
      refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  return { state, error, busy, refresh, launch };
}
