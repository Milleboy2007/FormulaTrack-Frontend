import { useState } from 'react';
import { array } from '../../api/index.js';
import { number } from '../../lib/analysis.js';
import { Lines } from '../../components/charts/Lines.jsx';
import { FaceName } from '../../components/Portrait.jsx';
import { Panel } from '../../components/ui/index.jsx';

/** Évolution des positions en fin de tour (gold.classement). */
export function Positions({ gold }) {
  const [choice, setChoice] = useState([]);
  const pilots = array(gold?.classement?.pilotes);
  const tours = array(gold?.classement?.tours);
  if (!pilots.length || !tours.length) return null;

  const selected = choice.length ? pilots.filter(p => choice.includes(p.driverKey)) : pilots;
  const data = tours.map((tour, i) => {
    const row = { tour };
    selected.forEach(p => { row[p.driverKey] = number(p.positions?.[i]) ? p.positions[i] : null; });
    return row;
  });
  const toggle = key => setChoice(old => old.includes(key) ? old.filter(k => k !== key) : [...old, key]);

  return <Panel title="Évolution du classement par tour">
    <div className="driver-toggles">{pilots.map(p => <button key={p.driverKey} className={choice.includes(p.driverKey) ? 'chosen' : ''} onClick={() => toggle(p.driverKey)}><FaceName id={p.driverKey}>{p.pilote}</FaceName></button>)}<button onClick={() => setChoice([])}>Tous</button></div>
    <Lines data={data} series={selected.map(p => ({ key: p.driverKey, name: p.pilote }))} reversed/>
    <p className="footnote">Positions observées en fin de tour. Les valeurs manquantes restent absentes.</p>
  </Panel>;
}
