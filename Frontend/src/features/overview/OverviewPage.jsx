import { ArrowRight } from 'lucide-react';
import { array } from '../../api/index.js';
import { number, fmt, seconds } from '../../lib/analysis.js';
import { Bars } from '../../components/charts/Bars.jsx';
import { Panel, ResourceNotice, Stat } from '../../components/ui/index.jsx';
import { Classification } from '../results/Classification.jsx';
import { paceRanking } from '../analytics/gold.js';
import { CircuitCard } from './CircuitCard.jsx';
import { RaceSummary } from './RaceSummary.jsx';

/** Bandeau d'accueil de la course sélectionnée. */
export function Hero({ active, activeYear, circuit, date, onAnalyse }) {
  return <section className="hero">
    <div className="hero-overlay"/><div className="hero-inner">
      <div className="kicker"><i className="checker"/> {active ? 'SAISON ' + activeYear + '  /  COURSE' : 'FORMULATRACK'}</div>
      <h1><span>GRAND PRIX</span><em className={circuit.length > 13 ? 'long' : ''}>{active ? circuit : 'FORMULA 1'}</em></h1>
      <div className="event-date">{date || 'Résultats et chronos de course'}</div>
      <button className="race-btn" onClick={onAnalyse}>Analyse de course <ArrowRight size={18}/></button>
    </div>
  </section>;
}

/** Onglet « Accueil » : indicateurs clés, rythme médian, top 5, résumé et circuit. */
export function OverviewPage({ active, gold, results, ranking, summary, circuit, circuitsLoading, navigate }) {
  const data = gold.data;
  const bestTimes = array(data?.q1).map(q => q.meilleurTemps).filter(number);
  const classified = ranking.filter(r => number(r.position) && r.position > 0).length;
  const trackTemp = active?.weather?.trackTempAvg;
  return <>
    {data?.updatedAt && <div className="fresh">Mise à jour Gold · {new Date(data.updatedAt).toLocaleString('fr-CA')}</div>}
    <div className="stats">
      <Stat label="PILOTES CLASSÉS" value={results.data ? classified : '—'} detail="À l’arrivée"/>
      <Stat label="TOURS RETENUS" value={data?.qualite?.retenus ?? '—'} detail="Après filtrage"/>
      <Stat label="MEILLEUR TOUR" value={bestTimes.length ? seconds(Math.min(...bestTimes)) : '—'} detail="Tours retenus"/>
      <Stat label="TEMPÉRATURE" value={number(trackTemp) ? fmt(trackTemp, 1) + ' °C' : '—'} detail="Piste · moyenne"/>
    </div>
    <div className="two-col">
      <Panel title="Rythme médian · secondes">{data ? <Bars data={paceRanking(data).slice(0, 8)} x="pilote" y="mediane" vertical/> : <ResourceNotice resource={gold}/>}<button className="text-link" onClick={() => navigate('analytics')}>Toutes les analyses <ArrowRight size={15}/></button></Panel>
      <Panel title="Top 5 à l’arrivée"><Classification compact results={ranking} resource={results}/><button className="text-link" onClick={() => navigate('results')}>Classement complet <ArrowRight size={15}/></button></Panel>
    </div>
    <div className="two-col">
      <RaceSummary summary={summary} ranking={ranking}/>
      <CircuitCard circuit={circuit} circuitKey={active?.circuitKey} loading={circuitsLoading}/>
    </div>
  </>;
}
