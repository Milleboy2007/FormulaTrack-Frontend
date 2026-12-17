import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { array } from '../../api/index.js';
import { number, fmt } from '../../lib/analysis.js';
import { Empty } from '../ui/index.jsx';
import { AXIS_TICK, GRID, SERIES_COLORS, TOOLTIP } from './theme.js';

const ZOOMABLE = new Set(['mediane', 'tempsMedianSec']);

function shortDriverLabel(label) {
  return String(label).split(' ').slice(1).join(' ') || label;
}

/**
 * Histogramme. `correlation` fixe l'axe entre -1 et 1 ; `vertical` couche les barres.
 * Les valeurs non numériques sont ignorées (jamais converties en zéro).
 */
export function Bars({ data, x, y, unit = 's', correlation = false, vertical = false }) {
  const valid = array(data).filter(d => number(d[y]));
  const [zoom, setZoom] = useState(true);
  if (!valid.length) return <Empty/>;

  const values = valid.map(d => d[y]);
  const adjustable = ZOOMABLE.has(y);
  const domain = correlation
    ? [-1, 1]
    : [Math.min(0, ...values), Math.max(0, ...values) || (values.every(v => v === 0) ? 1 : 0)];
  if (adjustable && zoom) domain[0] = Math.max(0, Math.floor(Math.min(...values)) - 1);
  if (!correlation) domain[1] = Math.ceil(domain[1]);
  domain[0] = Math.floor(domain[0]);

  const tooltipLabel = item => correlation ? 'Corrélation r'
    : unit === 'positions' ? (item.payload.compares ?? '—') + ' arrêts comparés' : 'Valeur';

  return <>{adjustable && <div className="zoom"><span>Axe à partir de {domain[0]} s</span><button aria-pressed={zoom} onClick={() => setZoom(v => !v)}>{zoom ? 'Voir depuis zéro' : 'Zoomer'}</button></div>}
    <ResponsiveContainer width="100%" height={vertical ? Math.max(220, valid.length * 27 + 40) : 250}>
      <BarChart data={valid} layout={vertical ? 'vertical' : 'horizontal'} margin={{ top: 22, bottom: 8, right: adjustable && vertical ? 60 : 20, left: 8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 5"/>
        {vertical
          ? <XAxis type="number" domain={domain} tick={AXIS_TICK}/>
          : <XAxis dataKey={x} tick={AXIS_TICK} interval={0} height={52} angle={-18} textAnchor="end"/>}
        {vertical
          ? <YAxis type="category" dataKey={x} width={112} interval={0} tick={AXIS_TICK} tickFormatter={label => x === 'pilote' ? shortDriverLabel(label) : label}/>
          : <YAxis domain={domain} tick={AXIS_TICK} width={42}/>}
        <Tooltip {...TOOLTIP} cursor={{ fill: '#ffffff0c' }} formatter={(v, n, item) => [fmt(v, unit === 'positions' ? 2 : 3) + (unit ? ' ' + unit : ''), tooltipLabel(item)]}/>
        <Bar isAnimationActive={false} dataKey={y} radius={vertical ? [0, 3, 3, 0] : [3, 3, 0, 0]} maxBarSize={52} label={adjustable ? { position: vertical ? 'right' : 'top', fill: '#f4f4f4', fontSize: 11, formatter: v => fmt(v, 3) } : false}>
          {valid.map((d, i) => <Cell key={i} fill={d.color || (correlation && d[y] < 0 ? '#adb4bf' : SERIES_COLORS[0])}/>)}
        </Bar>
      </BarChart>
    </ResponsiveContainer></>;
}
