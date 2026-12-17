// Une valeur absente n'est jamais interprétée comme zéro.
export const number = x => typeof x === 'number' && Number.isFinite(x);
export const fmt = (x, digits = 3) => number(x) ? x.toFixed(digits) : '—';
export const seconds = x => number(x) ? fmt(x) + ' s' : '—';
export const driverName = key => String(key || '—').replaceAll('-', ' ').replace(/\b\w/g,c=>c.toUpperCase());

export function sortResults(results) {
  const pos = r => number(r.position) && r.position > 0 ? r.position : Infinity;
  return [...results].sort((a,b) => pos(a) - pos(b));
}

export function resultGap(r) {
  if (r.position === 1) return 'Vainqueur';
  if (number(r.lapsBehind) && r.lapsBehind > 0) return '+' + r.lapsBehind + ' tour(s)';
  return number(r.gapToLeader) ? '+' + seconds(r.gapToLeader) : '—';
}

export function lapStats(laps, key, start, end, threshold, cleanOnly) {
  const valid = laps.filter(l => l.driverKey === key && Number.isInteger(l.lapNumber)
    && l.lapNumber >= start && l.lapNumber <= end
    && number(l.lapTime) && l.lapTime > 0 && (!cleanOnly || l.isCleanLap === true))
    .sort((a,b) => a.lapNumber - b.lapNumber);
  if (!valid.length) return { valid, best: null, count: 0, streak: 0, pct: null };
  const best = Math.min(...valid.map(l => l.lapTime));
  let count = 0, streak = 0, current = 0, previous = null;
  for (const lap of valid) {
    if (lap.lapTime - best <= threshold + 1e-9) {
      count++;
      current = previous === lap.lapNumber - 1 ? current + 1 : 1;
      streak = Math.max(streak,current);
    } else current = 0;
    previous = lap.lapNumber;
  }
  return { valid, best, count, streak, pct: count / valid.length * 100 };
}

export function lapTrace(a,b) {
  const byLap = new Map();
  for (const [series, key] of [[a,'a'],[b,'b']]) {
    for (const lap of series.valid) {
      const point = byLap.get(lap.lapNumber) || { tour: lap.lapNumber };
      point[key] = lap.lapTime;
      byLap.set(lap.lapNumber,point);
    }
  }
  return [...byLap.values()].sort((a,b)=>a.tour-b.tour);
}
