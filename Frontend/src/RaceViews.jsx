import React,{useEffect,useMemo,useState} from 'react';
import {Activity,AlertCircle} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,LineChart,Line,Legend,Cell} from 'recharts';
import {get,array} from './api.js';
import {number,fmt,seconds,driverName,sortResults,resultGap,lapStats,lapTrace} from './analysis.js';
import {Pager} from './Dashboard.jsx';
import {Portrait,FaceName} from './Portrait.jsx';
const colors = ['#ff3028','#f2f2f2','#f8ca52','#a6d9a2','#c49af3'];
const tyreColors = { SOFT: '#ff322b', MEDIUM: '#f8ca52', HARD: '#e3e8ef', INTERMEDIATE: '#43b981', WET: '#4e8ce8' };
const factors = { stSpeed:'Vitesse au radar', lapNumber:'Numéro du tour', tyreAge:'Âge des pneus', trackTemperature:'Température de piste' };
const axis = {fill:'#c3c7ce',fontSize:11};
const tooltip = { itemStyle:{color:"#fff"}, contentStyle:{background:'#181b21',border:'1px solid #25477b',color:'#fff'}, labelStyle:{color:'#fff'} };

export function Empty({text='Aucune donnée disponible pour cette session.'}) {
  return <div className="empty"><Activity size={23}/><span>{text}</span></div>;
}
export function Section({title,desc}) {
  return <div className="section-head"><h2>{title}</h2>{desc&&<p>{desc}</p>}</div>;
}
export function Panel({title,children,wide=false}) {
  return <section className={'panel '+(wide?'wide':'')}><div className="panel-heading"><h3>{title}</h3></div>{children}</section>;
}
export function Stat({label,value,detail}) {
  return <div className="stat"><span>{label}</span><strong className={String(value).length>17?'stat-word':''}>{value}</strong><small>{detail}</small></div>;
}
export function ErrorNote({error}) {
  return error?<div className="notice"><AlertCircle size={17}/><span>{error}</span></div>:null;
}
export function useResource(path, revision=0) {
  const [state,setState]=useState({path:null,revision:null,data:null,error:'',loading:false});
  useEffect(()=>{
    if(!path)return;
    const controller = new AbortController();
    setState({path,revision,data:null,error:'',loading:true});
    get(path,controller.signal).then(data=>{
      if(!controller.signal.aborted)setState({path,revision,data,error:'',loading:false});
    }).catch(error=>{
      if(!controller.signal.aborted)setState({path,revision,data:null,error:error.message,loading:false});
    });
    return ()=>controller.abort();
  },[path,revision]);
  if(!path)return {data:null,error:'',loading:false};
  return state.path===path && state.revision===revision?state:{data:null,error:'',loading:true};
}
export function ResourceNotice({resource,missing}) {
  if(resource.loading)return <Empty text="Chargement…"/>;
  if(resource.error)return <ErrorNote error={resource.error}/>;
  return <Empty text={missing}/>;
}
export function Bars({data,x,y,unit='s',correlation=false,vertical=false}) {
  const valid=array(data).filter(d=>number(d[y]));
  const [zoom,setZoom]=useState(true);
  const adjustable=y==='mediane'||y==='tempsMedianSec';
  const domain=correlation?[-1,1]:[Math.min(0,...valid.map(d=>d[y])),Math.max(0,...valid.map(d=>d[y])) || (valid.every(d=>d[y]===0)?1:0)];
  if(!valid.length)return <Empty/>;
  if(adjustable&&zoom)domain[0]=Math.max(0,Math.floor(Math.min(...valid.map(d=>d[y])))-1);
  if(!correlation)domain[1]=Math.ceil(domain[1]);
  domain[0]=Math.floor(domain[0]);
  return <>{adjustable&&<div className="zoom"><span>Axe à partir de {domain[0]} s</span><button aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?'Voir depuis zéro':'Zoomer'}</button></div>}
  <ResponsiveContainer width="100%" height={vertical?Math.max(220,valid.length*27+40):250}>
    <BarChart data={valid} layout={vertical?'vertical':'horizontal'} margin={{top:22,bottom:8,right:adjustable&&vertical?60:20,left:8}}>
      <CartesianGrid stroke="#343941" strokeDasharray="3 5"/>
      {vertical?<XAxis type="number" domain={domain} tick={axis}/>:<XAxis dataKey={x} tick={axis} interval={0} height={52} angle={-18} textAnchor="end"/>}
      {vertical?<YAxis type="category" dataKey={x} width={112} interval={0} tick={axis} tickFormatter={label=>x==='pilote'?String(label).split(' ').slice(1).join(' ')||label:label}/>:<YAxis domain={domain} tick={axis} width={42}/>}
      <Tooltip {...tooltip} cursor={{fill:"#ffffff0c"}} formatter={(v,n,item)=>[fmt(v,unit==='positions'?2:3)+(unit?' '+unit:''),correlation?'Corrélation r':unit==='positions'?(item.payload.compares??'—')+' arrêts comparés':'Valeur']}/>
      <Bar isAnimationActive={false} dataKey={y} radius={vertical?[0,3,3,0]:[3,3,0,0]} maxBarSize={52} label={adjustable?{position:vertical?'right':'top',fill:'#f4f4f4',fontSize:11,formatter:v=>fmt(v,3)}:false}>
        {valid.map((d,i)=><Cell key={i} fill={d.color || (correlation&&d[y]<0?'#adb4bf':colors[0])}/>)}
      </Bar>
    </BarChart>
  </ResponsiveContainer></>;
}
export function Lines({data,series,x='tour',reversed=false}) {
  if(!array(data).length || !series.length)return <Empty/>;
  return <ResponsiveContainer width="100%" height={300}>
    <LineChart data={data} margin={{top:10,right:20,bottom:8,left:0}}>
      <CartesianGrid stroke="#343941" strokeDasharray="3 5"/>
      <XAxis dataKey={x} type="number" domain={['dataMin','dataMax']} tick={axis}/>
      <YAxis domain={reversed?[1,'dataMax']:['auto','auto']} reversed={reversed} allowDecimals={!reversed} tick={axis}/>
      <Tooltip {...tooltip} formatter={(v,n)=>[reversed?v:seconds(v),n]}/><Legend/>
      {series.map((s,i)=><Line isAnimationActive={false} key={s.key} dataKey={s.key} name={s.name} stroke={s.color||(reversed?'hsl('+Math.round(i*137.5)%360+',85%,70%)':colors[i%colors.length])} strokeWidth={2} dot={false} connectNulls={false}/>)}
    </LineChart>
  </ResponsiveContainer>;
}
function teamColor(name=''){
 return [['mclaren','#ff8700'],['ferrari','#ff3046'],['mercedes','#29dec0'],['red bull','#558aff'],['williams','#48baff'],['aston','#1fc799'],['alpine','#fc97de'],['haas','#e9f4ff'],['racing bulls','#889bff'],['audi','#ff564e']].find(([k])=>String(name).toLowerCase().includes(k))?.[1]||'#8faffa';
}
export function Classification({results,resource,compact=false}) {
  const [search,change]=useState('');
  const [team,choose]=useState('');
  const teams=[...new Set(results.map(r=>r.teamName).filter(Boolean))].sort();
  const filtered=results.filter(r=>(!team||team===r.teamName)&&driverName(r.driverKey).toLowerCase().includes(search.trim().toLowerCase()));
  const allRows=compact?results.filter(r=>number(r.position)&&r.position>0).slice(0,5):filtered;
  if(!results.length || (compact&&!allRows.length))return <ResourceNotice resource={resource} missing="Aucun résultat pour cette course."/>;
  if(compact)return <div className="toplist">{allRows.map(r=><div className="toprow" key={r.driverKey} style={{'--team':teamColor(r.teamName)}}>
    <span className={'position p'+r.position}>{String(r.position).padStart(2,'0')}</span><div className="driver-info"><FaceName id={r.driverKey}>{driverName(r.driverKey)}</FaceName><small>{r.teamName||'—'}</small></div><span className="gap">{resultGap(r)}</span>
  </div>)}</div>;
  return <><div className="tools filter-tools">
   <input aria-label="Rechercher un pilote" type="search" placeholder="Rechercher un pilote" value={search} onChange={e=>change(e.target.value)}/>
   <select aria-label="Écurie" value={team} onChange={e=>choose(e.target.value)}><option value="">Toutes les écuries</option>{teams.map(t=><option key={t}>{t}</option>)}</select>
   <button onClick={()=>{change('');choose('')}}>Réinitialiser</button></div>
   {!allRows.length?<Empty text="Aucun pilote ne correspond à ces filtres."/>:<Pager key={team+':'+search} rows={allRows}>{rows=><div className="table-scroll"><table><thead><tr><th>POS</th><th>PILOTE</th><th>ÉCURIE</th><th>DÉPART</th><th>TOURS</th><th>ÉCART</th><th>MEILLEUR TOUR</th></tr></thead><tbody>
    {rows.map(r=><tr key={r.driverKey}><td><span className={'position p'+r.position}>{r.position??(r.dsq?'DSQ':r.dns?'DNS':r.dnf?'DNF':'NC')}</span></td><td className="driver-cell"><FaceName id={r.driverKey}>{driverName(r.driverKey)}</FaceName></td><td>{r.teamName||'—'}</td><td>{r.startPosition??'—'}</td><td>{r.numberOfLaps??'—'}</td><td>{r.dsq?'DSQ':r.dns?'DNS':r.dnf?'DNF':resultGap(r)}</td><td>{seconds(r.fastestLapTime)}</td></tr>)}
  </tbody></table></div>}</Pager>}</>;
}
export function GoldPage({gold,resource}) {
  if(!gold)return <ResourceNotice resource={resource} missing="Aucune analyse Gold pour cette course."/>;
  const q1=array(gold.q1).filter(r=>number(r.mediane)).sort((a,b)=>a.mediane-b.mediane);
  const q4=array(gold.q4);
  const ages=new Map();
  q4.forEach((t,i)=>array(t.parAge).forEach(p=>{
    const row=ages.get(p.tyreAge)||{age:p.tyreAge};
    if(number(p.median))row['t'+i]=p.median;
    ages.set(p.tyreAge,row);
  }));
  const ageData=[...ages.values()].sort((a,b)=>a.age-b.age);
  const q7=gold.q7;
  return <>
    <div className="data-update">Dernière mise à jour : {gold.updatedAt?new Date(gold.updatedAt).toLocaleString('fr-CA'):'non fournie'}</div>
    <div className="analysis-grid">
      <Panel title="Q1 · Temps médian au tour par pilote"><Bars data={q1} x="pilote" y="mediane" vertical/><p className="footnote">Un temps médian plus faible signifie un rythme typique plus rapide sur les tours retenus.</p></Panel>
      <Panel title="Q2 · Vitesse et temps au tour"><strong className="big-value">{fmt(gold.q2?.r)}</strong>
      <div className="meter">{number(gold.q2?.r)&&<i style={{left:((gold.q2.r+1)*50)+'%'}}/>}</div>
      <div className="limits"><span>−1</span><span>0</span><span>+1</span></div><p className="footnote">{gold.q2?.n??'—'} observations. Coefficient de Pearson de −1 à +1. Une corrélation ne garantit pas un lien causal.</p></Panel>
      <Panel title="Q3 · Évolution du temps médian" wide><Lines data={array(gold.q3?.tours).map(r=>({tour:r.lapNumber,mediane:r.mediane}))} series={[{key:'mediane',name:'Médiane (s)',color:'#ff3028'}]}/></Panel>
      <Panel title="Q4.1 · Corrélation âge des pneus / chrono"><Bars data={q4.map(t=>({...t,color:tyreColors[t.pneu]}))} x="pneu" y="r" unit="" correlation/></Panel>
      <Panel title="Q4.2 · Rythme selon l’âge des pneus"><Lines data={ageData} x="age" series={q4.map((t,i)=>({key:'t'+i,name:t.pneu,color:tyreColors[t.pneu]}))}/></Panel>
      <Panel title="Q5 · Température de piste et performance"><p className="footnote">Température médiane : {fmt(gold.q5?.medianeC,1)} °C · r = {fmt(gold.q5?.r)}</p><Bars data={array(gold.q5?.groupes).map(g=>({...g,color:/chaud/i.test(g.condition)?'#ff3028':/froid/i.test(g.condition)?'#f2f2f2':'#a2aec7'}))} x="condition" y="tempsMedianSec"/></Panel>
      <Panel title="Q6 · Facteurs associés au temps au tour"><Bars data={array(gold.q6).map(r=>({...r,label:factors[r.facteur]||r.facteur}))} x="label" y="r" unit="" correlation vertical/><p className="footnote">Associations statistiques, et non effets causaux.</p></Panel>
      <Panel title="Q7.1 · Variation du classement après un arrêt">{q7?<><Bars data={[{label:'Gains',value:q7.gains,color:'#43b981'},{label:'Pertes',value:q7.pertes,color:'#ff322b'},{label:'Identiques',value:q7.sansChangement,color:'#8795a6'}]} x="label" y="value" unit="arrêts"/><p className="footnote">{q7.compares??'—'} arrêts comparés sur {q7.arrets??'—'}. Variation mesurée jusqu’à la fin du tour suivant.</p></>:<Empty/>}</Panel>
      <Panel title="Q7.2 · Variation moyenne par pilote"><Bars data={array(q7?.pilotes).filter(r=>number(r.gainMoyen)).slice().sort((a,b)=>b.gainMoyen-a.gainMoyen).map(r=>({...r,color:r.gainMoyen>=0?'#43b981':'#ff322b'}))} x="pilote" y="gainMoyen" unit="positions" vertical/><p className="footnote">Variation en places. Survolez une barre pour voir le nombre d’arrêts comparés.</p></Panel>
      <Panel title="Résultats détaillés · Q1" wide>{q1.length?<Pager rows={q1}>{page=><div className="table-scroll"><table><thead><tr><th>PILOTE</th><th>TOURS</th><th>MÉDIANE</th><th>MOYENNE</th><th>ÉCART-TYPE</th><th>MEILLEUR TOUR</th></tr></thead><tbody>
        {page.map(r=><tr key={r.driverKey}><td><FaceName id={r.driverKey||r.pilote}>{r.pilote}</FaceName></td><td>{r.tours??'—'}</td><td>{seconds(r.mediane)}</td><td>{seconds(r.moyenne)}</td><td>{seconds(r.ecartType)}</td><td>{seconds(r.meilleurTemps)}</td></tr>)}
      </tbody></table></div>}</Pager>:<Empty/>}</Panel>
    </div>
    {gold.synthese&&<Panel title="Synthèse des résultats mesurés"><div className="summary-list"><div>Le meilleur rythme médian <b>{gold.synthese.plusRapide??'—'}</b></div><div>Le plus faible écart-type <b>{gold.synthese.plusRegulier??'—'}</b></div><div>Facteur le plus corrélé <b>{factors[gold.synthese.facteurPrincipal]||gold.synthese.facteurPrincipal||'—'}</b></div></div><p className="footnote">Interprétation : pneus, trafic, météo, carburant et déroulement de la course peuvent influencer les chronos.</p></Panel>}
  </>;
}
export function PacePage({resource,initialDriver=''}) {
  const laps=array(resource.data);
  const drivers=[...new Set(laps.map(l=>l.driverKey).filter(Boolean))].sort();
  const maximum=Math.max(1,...laps.map(l=>number(l.lapNumber)?l.lapNumber:0));
  const [first,setFirst]=useState(initialDriver);
  const [second,setSecond]=useState('');
  const [start,setStart]=useState(1);
  const [end,setEnd]=useState(null);
  const [threshold,setThreshold]=useState(0.5);
  const [clean,setClean]=useState(false);
  const aKey=drivers.includes(first)?first:drivers[0];
  const bKey=drivers.includes(second)&&second!==aKey?second:drivers.find(k=>k!==aKey);
  const hi=Math.min(end??maximum,maximum);
  const a=lapStats(laps,aKey,start,hi,threshold,clean);
  const b=lapStats(laps,bKey,start,hi,threshold,clean);
  if(!laps.length)return <ResourceNotice resource={resource} missing="Aucun tour disponible."/>;
  const label=key=>driverName(key);
  return <>
    <Panel title="Comparer deux pilotes">
      <div className="matchup">{[aKey,bKey].filter(Boolean).map((id,i)=><div key={id} className="match-driver">
        <Portrait id={id} large/><div><small>PILOTE {i?'B':'A'}</small><strong>{label(id)}</strong></div>
      </div>)}</div>
      <div className="pace-controls">
        <label>Pilote A<select value={aKey||''} onChange={e=>setFirst(e.target.value)}>{drivers.map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
        <label>Pilote B<select value={bKey||''} onChange={e=>setSecond(e.target.value)}>{!bKey&&<option value="">Aucun autre pilote</option>}{drivers.filter(k=>k!==aKey).map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>
        <label>Tour de début<input type="number" min="1" max={hi} value={Math.min(start,hi)} onChange={e=>setStart(Math.max(1,Math.min(hi,Number(e.target.value)||1)))}/></label>
        <label>Tour de fin<input type="number" min={start} max={maximum} value={hi} onChange={e=>setEnd(Math.min(maximum,Math.max(start,Number(e.target.value)||start)))}/></label>
        <label>Seuil de régularité (s)<input type="number" min="0" max="5" step=".05" value={threshold} onChange={e=>setThreshold(Math.min(5,Math.max(0,Number(e.target.value)||0)))}/></label>
        <label className="check-label"><input type="checkbox" checked={clean} onChange={e=>setClean(e.target.checked)}/> Tours propres seulement</label>
      </div>
      <Lines data={lapTrace(a,b)} series={[{key:'a',name:label(aKey)},...(bKey?[{key:'b',name:label(bKey)}]:[])]}/>
      <div className="table-scroll"><table><thead><tr><th>PILOTE</th><th>MEILLEUR TOUR</th><th>TOURS DANS LE SEUIL</th><th>PROPORTION</th><th>PLUS LONGUE SÉRIE</th></tr></thead><tbody>
        {[[aKey,a],[bKey,b]].filter(([k])=>k).map(([k,s])=><tr key={k}><td><FaceName id={k}>{label(k)}</FaceName></td><td>{seconds(s.best)}</td><td>{s.count} / {s.valid.length}</td><td>{number(s.pct)?fmt(s.pct,1)+' %':'—'}</td><td>{s.valid.length?s.streak+' tours':'—'}</td></tr>)}
      </tbody></table></div>
      <p className="footnote">Chaque pilote est comparé à son meilleur tour dans la plage sélectionnée. Un tour absent ou hors seuil interrompt la série. Ce calcul descriptif est distinct des analyses Gold.</p>
    </Panel>
  </>;
}
export function Positions({gold}) {
  const [choice,setChoice]=useState([]);
  const pilots=array(gold?.classement?.pilotes);
  const tours=array(gold?.classement?.tours);
  const selected=choice.length?pilots.filter(p=>choice.includes(p.driverKey)):pilots;
  const data=tours.map((t,i)=>{
    const row={tour:t};
    selected.forEach(p=>{row[p.driverKey]=number(p.positions?.[i])?p.positions[i]:null});
    return row;
  });
  if(!pilots.length||!tours.length)return null;
  return <Panel title="Évolution du classement par tour">
    <div className="driver-toggles">{pilots.map(p=><button key={p.driverKey} className={choice.includes(p.driverKey)?'chosen':''} onClick={()=>setChoice(old=>old.includes(p.driverKey)?old.filter(k=>k!==p.driverKey):[...old,p.driverKey]) }><span className="face-name"><Portrait id={p.driverKey}/> {p.pilote}</span></button>)}<button onClick={()=>setChoice([])}>Tous</button></div>
    <Lines data={data} series={selected.map(p=>({key:p.driverKey,name:p.pilote}))} reversed/>
    <p className="footnote">Positions observées en fin de tour. Les valeurs manquantes restent absentes.</p>
  </Panel>;
}
