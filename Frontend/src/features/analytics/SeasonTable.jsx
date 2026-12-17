import { useEffect, useState } from 'react';
import { array, raceApi } from '../../api/index.js';
import { fmt, number } from '../../lib/analysis.js';
import { FACTOR_SHORT_LABELS } from './labels.js';

/** Nombre de requêtes Gold simultanées : ménage la limite de 100 requêtes/min du backend. */
const CONCURRENCY = 2;
const STOP_COLUMNS = [['gains', '#4ce6ba'], ['pertes', '#ff665f'], ['sansChangement', '#d6deef']];

function heat(r) {
  if (!number(r)) return {};
  const color = r < 0 ? '255,50,40' : '47,220,181';
  return { background: 'rgba(' + color + ',' + (.08 + .69 * Math.abs(r)) + ')' };
}

/** Charge l'analyse Gold de chaque course ; une course sans Gold n'interrompt pas les autres. */
function useSeasonGold(races) {
  const [items, set] = useState([]);
  const [count, progress] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let cursor = 0;
    set([]);
    progress(0);
    async function worker() {
      while (cursor < races.length && !controller.signal.aborted) {
        const session = races[cursor++];
        try {
          const data = await raceApi.gold(session.sessionKey, controller.signal);
          if (!controller.signal.aborted && data) set(prev => [...prev, { data, session }]);
        } catch { /* Une session manquante ne bloque pas les autres. */ }
        if (!controller.signal.aborted) progress(n => n + 1);
      }
    }
    for (let i = 0; i < CONCURRENCY; i++) worker();
    return () => controller.abort();
  }, [races]);
  return { items, count };
}

/** Comparaison des circuits d'une saison (Q2, Q6, Q7.1). */
export function SeasonTable({ races, active, select, title }) {
  const { items, count } = useSeasonGold(races);
  const rows = [...items].sort((a, b) => (b.data.q2?.r ?? -2) - (a.data.q2?.r ?? -2));
  return <div className="panel season"><h3>Comparaison des circuits</h3>
    <p>Q2 · Vitesse au radar et temps au tour &nbsp; / &nbsp; Q6 · Corrélations par facteur &nbsp; / &nbsp; Q7.1 · Arrêts comparés</p>
    <p>{count < races.length ? 'Chargement… ' + count + ' / ' + races.length : rows.length + ' courses disponibles sur ' + races.length}. Sélectionnez un circuit pour ouvrir son analyse.</p>
    <div className="table-scroll"><table><thead><tr><th>Circuit</th><th>Q2 · r</th>{Object.values(FACTOR_SHORT_LABELS).map(f => <th key={f}>{f}</th>)}<th>Gains</th><th>Pertes</th><th>Stables</th></tr></thead>
      <tbody>{rows.map(({ session: s, data: d }) => <tr key={s.sessionKey} className={s.sessionKey === active ? 'picked' : ''}>
        <td><button onClick={() => select(s.sessionKey)}>{d.circuit || title(s)}</button></td>
        <td><div className="rbar">{number(d.q2?.r) && <i style={{ left: (50 + Math.min(0, d.q2.r) * 50) + '%', width: Math.abs(d.q2.r) * 50 + '%' }}/>}</div>{fmt(d.q2?.r, 2)}</td>
        {Object.keys(FACTOR_SHORT_LABELS).map(f => { const r = array(d.q6).find(v => v.facteur === f)?.r; return <td key={f} style={heat(r)}>{fmt(r, 2)}</td>; })}
        {STOP_COLUMNS.map(([key, color]) => <td key={key} style={{ color }}>{d.q7?.[key] ?? '—'}</td>)}
      </tr>)}</tbody></table></div>
    <p>Rouge · corrélation négative &nbsp; / &nbsp; Vert · corrélation positive &nbsp; / &nbsp; — donnée manquante. Les coefficients vont de −1 à 1.</p></div>;
}
