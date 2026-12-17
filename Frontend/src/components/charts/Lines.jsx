import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { array } from '../../api/index.js';
import { seconds } from '../../lib/analysis.js';
import { Empty } from '../ui/index.jsx';
import { AXIS_TICK, GRID, SERIES_COLORS, TOOLTIP } from './theme.js';

/** Couleur distincte par série pour les graphiques de positions (angle d'or). */
const positionColor = i => 'hsl(' + Math.round(i * 137.5) % 360 + ',85%,70%)';

/**
 * Courbes par tour. `reversed` sert aux positions (1 en haut, valeurs entières).
 * @param {{key: string, name: string, color?: string}[]} series
 */
export function Lines({ data, series, x = 'tour', reversed = false }) {
  if (!array(data).length || !series.length) return <Empty/>;
  return <ResponsiveContainer width="100%" height={300}>
    <LineChart data={data} margin={{ top: 10, right: 20, bottom: 8, left: 0 }}>
      <CartesianGrid stroke={GRID} strokeDasharray="3 5"/>
      <XAxis dataKey={x} type="number" domain={['dataMin', 'dataMax']} tick={AXIS_TICK}/>
      <YAxis domain={reversed ? [1, 'dataMax'] : ['auto', 'auto']} reversed={reversed} allowDecimals={!reversed} tick={AXIS_TICK}/>
      <Tooltip {...TOOLTIP} formatter={(v, n) => [reversed ? v : seconds(v), n]}/><Legend/>
      {series.map((s, i) => <Line isAnimationActive={false} key={s.key} dataKey={s.key} name={s.name}
        stroke={s.color || (reversed ? positionColor(i) : SERIES_COLORS[i % SERIES_COLORS.length])}
        strokeWidth={2} dot={false} connectNulls={false}/>)}
    </LineChart>
  </ResponsiveContainer>;
}
