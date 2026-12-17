import { array } from '../../api/index.js';
import { number, fmt, seconds } from '../../lib/analysis.js';
import { Bars } from '../../components/charts/Bars.jsx';
import { Lines } from '../../components/charts/Lines.jsx';
import { NEGATIVE, NEUTRAL, POSITIVE, TYRE_COLORS } from '../../components/charts/theme.js';
import { FaceName } from '../../components/Portrait.jsx';
import { Empty, Pager, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { factorLabel } from './labels.js';
import { paceRanking, tyreAgeSeries } from './gold.js';

const temperatureColor = condition => /chaud/i.test(condition) ? '#ff3028' : /froid/i.test(condition) ? '#f2f2f2' : '#a2aec7';

function PaceTable({ rows }) {
  return <Pager rows={rows}>{page => <div className="table-scroll"><table><thead><tr><th>PILOTE</th><th>TOURS</th><th>MÉDIANE</th><th>MOYENNE</th><th>ÉCART-TYPE</th><th>MEILLEUR TOUR</th></tr></thead><tbody>
    {page.map(r => <tr key={r.driverKey}><td><FaceName id={r.driverKey || r.pilote}>{r.pilote}</FaceName></td><td>{r.tours ?? '—'}</td><td>{seconds(r.mediane)}</td><td>{seconds(r.moyenne)}</td><td>{seconds(r.ecartType)}</td><td>{seconds(r.meilleurTemps)}</td></tr>)}
  </tbody></table></div>}</Pager>;
}

function Summary({ synthese }) {
  return <Panel title="Synthèse des résultats mesurés"><div className="summary-list"><div>Le meilleur rythme médian <b>{synthese.plusRapide ?? '—'}</b></div><div>Le plus faible écart-type <b>{synthese.plusRegulier ?? '—'}</b></div><div>Facteur le plus corrélé <b>{synthese.facteurPrincipal ? factorLabel(synthese.facteurPrincipal) : '—'}</b></div></div><p className="footnote">Interprétation : pneus, trafic, météo, carburant et déroulement de la course peuvent influencer les chronos.</p></Panel>;
}

/** Les sept questions de l'analyse Python (GET /sessions/:key/gold). */
export function GoldPage({ gold, resource }) {
  if (!gold) return <ResourceNotice resource={resource} missing="Aucune analyse Gold pour cette course."/>;
  const q1 = paceRanking(gold);
  const q4 = array(gold.q4);
  const q7 = gold.q7;
  return <>
    <div className="data-update">Dernière mise à jour : {gold.updatedAt ? new Date(gold.updatedAt).toLocaleString('fr-CA') : 'non fournie'}</div>
    <div className="analysis-grid">
      <Panel title="Q1 · Temps médian au tour par pilote"><Bars data={q1} x="pilote" y="mediane" vertical/><p className="footnote">Un temps médian plus faible signifie un rythme typique plus rapide sur les tours retenus.</p></Panel>
      <Panel title="Q2 · Vitesse et temps au tour"><strong className="big-value">{fmt(gold.q2?.r)}</strong>
        <div className="meter">{number(gold.q2?.r) && <i style={{ left: ((gold.q2.r + 1) * 50) + '%' }}/>}</div>
        <div className="limits"><span>−1</span><span>0</span><span>+1</span></div><p className="footnote">{gold.q2?.n ?? '—'} observations. Coefficient de Pearson de −1 à +1. Une corrélation ne garantit pas un lien causal.</p></Panel>
      <Panel title="Q3 · Évolution du temps médian" wide><Lines data={array(gold.q3?.tours).map(r => ({ tour: r.lapNumber, mediane: r.mediane }))} series={[{ key: 'mediane', name: 'Médiane (s)', color: '#ff3028' }]}/></Panel>
      <Panel title="Q4.1 · Corrélation âge des pneus / chrono"><Bars data={q4.map(t => ({ ...t, color: TYRE_COLORS[t.pneu] }))} x="pneu" y="r" unit="" correlation/></Panel>
      <Panel title="Q4.2 · Rythme selon l’âge des pneus"><Lines data={tyreAgeSeries(q4)} x="age" series={q4.map((t, i) => ({ key: 't' + i, name: t.pneu, color: TYRE_COLORS[t.pneu] }))}/></Panel>
      <Panel title="Q5 · Température de piste et performance"><p className="footnote">Température médiane : {fmt(gold.q5?.medianeC, 1)} °C · r = {fmt(gold.q5?.r)}</p><Bars data={array(gold.q5?.groupes).map(g => ({ ...g, color: temperatureColor(g.condition) }))} x="condition" y="tempsMedianSec"/></Panel>
      <Panel title="Q6 · Facteurs associés au temps au tour"><Bars data={array(gold.q6).map(r => ({ ...r, label: factorLabel(r.facteur) }))} x="label" y="r" unit="" correlation vertical/><p className="footnote">Associations statistiques, et non effets causaux.</p></Panel>
      <Panel title="Q7.1 · Variation du classement après un arrêt">{q7 ? <><Bars data={[{ label: 'Gains', value: q7.gains, color: POSITIVE }, { label: 'Pertes', value: q7.pertes, color: NEGATIVE }, { label: 'Identiques', value: q7.sansChangement, color: NEUTRAL }]} x="label" y="value" unit="arrêts"/><p className="footnote">{q7.compares ?? '—'} arrêts comparés sur {q7.arrets ?? '—'}. Variation mesurée jusqu’à la fin du tour suivant.</p></> : <Empty/>}</Panel>
      <Panel title="Q7.2 · Variation moyenne par pilote"><Bars data={array(q7?.pilotes).filter(r => number(r.gainMoyen)).sort((a, b) => b.gainMoyen - a.gainMoyen).map(r => ({ ...r, color: r.gainMoyen >= 0 ? POSITIVE : NEGATIVE }))} x="pilote" y="gainMoyen" unit="positions" vertical/><p className="footnote">Variation en places. Survolez une barre pour voir le nombre d’arrêts comparés.</p></Panel>
      <Panel title="Résultats détaillés · Q1" wide>{q1.length ? <PaceTable rows={q1}/> : <Empty/>}</Panel>
    </div>
    {gold.synthese && <Summary synthese={gold.synthese}/>}
  </>;
}
