// Mise en forme des données Gold (gold.py) pour les graphiques.
import { array } from '../../api/index.js';
import { number } from '../../lib/analysis.js';

/** Q1 triée du rythme médian le plus rapide au plus lent. */
export const paceRanking = gold => array(gold?.q1).filter(r => number(r.mediane)).sort((a, b) => a.mediane - b.mediane);

/** Q4 : une ligne par âge de pneu, une colonne t{i} par composé. */
export function tyreAgeSeries(q4) {
  const ages = new Map();
  array(q4).forEach((tyre, i) => array(tyre.parAge).forEach(p => {
    const row = ages.get(p.tyreAge) || { age: p.tyreAge };
    if (number(p.median)) row['t' + i] = p.median;
    ages.set(p.tyreAge, row);
  }));
  return [...ages.values()].sort((a, b) => a.age - b.age);
}
