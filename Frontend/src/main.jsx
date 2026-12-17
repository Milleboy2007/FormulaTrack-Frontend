import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, Flag, RefreshCw, Activity, Menu, X, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend, Cell } from 'recharts';
import { get, getGrandPrix, routes, array } from './api.js';
import { number, fmt, seconds, driverName, sortResults, resultGap, lapStats, lapTrace } from './analysis.js';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import {Atlas, Pager, Season} from './Dashboard';
import './style.css';
import './theme.css';
import './race.css';
import {Login, Brand} from './Account';
import {Drivers,Portrait,FaceName} from './Portrait';
import {Admin} from './Admin';
import {setToken} from './api';
import {LogOut} from 'lucide-react';
import './paddock.css';

const colors = ['#ff3028','#f2f2f2','#f8ca52','#a6d9a2','#c49af3'];
const tyreColors = { SOFT: '#ff322b', MEDIUM: '#f8ca52', HARD: '#e3e8ef', INTERMEDIATE: '#43b981', WET: '#4e8ce8' };
const factors = { stSpeed:'Vitesse au radar', lapNumber:'Numéro du tour', tyreAge:'Âge des pneus', trackTemperature:'Température de piste' };
const axis = {fill:'#aecbff',fontSize:11};
const tooltip = { itemStyle:{color:"#fff"}, contentStyle:{background:'#0a214b',border:'1px solid #25477b',color:'#fff'}, labelStyle:{color:'#fff'} };

function Empty({text='Aucune donnée disponible pour cette session.'}) {
  return <div className="empty"><Activity size={23}/><span>{text}</span></div>;
}
function Section({title,desc}) {
  return <div className="section-head"><h2>{title}</h2>{desc&&<p>{desc}</p>}</div>;
}
function Panel({title,children,wide=false}) {
  return <section className={'panel '+(wide?'wide':'')}><div className="panel-heading"><h3>{title}</h3></div>{children}</section>;
}
function Stat({label,value,detail}) {
  return <div className="stat"><span>{label}</span><strong className={String(value).length>17?'stat-word':''}>{value}</strong><small>{detail}</small></div>;
}
function ErrorNote({error}) {
  return error?<div className="notice"><AlertCircle size={17}/><span>{error}</span></div>:null;
}
function useResource(path, revision=0) {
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
function ResourceNotice({resource,missing}) {
  if(resource.loading)return <Empty text="Chargement…"/>;
  if(resource.error)return <ErrorNote error={resource.error}/>;
  return <Empty text={missing}/>;
}
function Bars({data,x,y,unit='s',correlation=false,vertical=false}) {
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
      <CartesianGrid stroke="#254574" strokeDasharray="3 5"/>
      {vertical?<XAxis type="number" domain={domain} tick={axis}/>:<XAxis dataKey={x} tick={axis} interval={0} height={52} angle={-18} textAnchor="end"/>}
      {vertical?<YAxis type="category" dataKey={x} width={112} interval={0} tick={axis} tickFormatter={label=>x==='pilote'?String(label).split(' ').slice(1).join(' ')||label:label}/>:<YAxis domain={domain} tick={axis} width={42}/>}
      <Tooltip {...tooltip} cursor={{fill:"#ffffff0c"}} formatter={(v,n,item)=>[fmt(v,unit==='positions'?2:3)+(unit?' '+unit:''),correlation?'Corrélation r':unit==='positions'?(item.payload.compares??'—')+' arrêts comparés':'Valeur']}/>
      <Bar isAnimationActive={false} dataKey={y} radius={vertical?[0,3,3,0]:[3,3,0,0]} maxBarSize={52} label={adjustable?{position:vertical?'right':'top',fill:'#f4f4f4',fontSize:11,formatter:v=>fmt(v,3)}:false}>
        {valid.map((d,i)=><Cell key={i} fill={d.color || (correlation&&d[y]<0?'#adb4bf':colors[0])}/>)}
      </Bar>
    </BarChart>
  </ResponsiveContainer></>;
}
function Lines({data,series,x='tour',reversed=false}) {
  if(!array(data).length || !series.length)return <Empty/>;
  return <ResponsiveContainer width="100%" height={300}>
    <LineChart data={data} margin={{top:10,right:20,bottom:8,left:0}}>
      <CartesianGrid stroke="#254574" strokeDasharray="3 5"/>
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
function Classification({results,resource,compact=false}) {
  const [search,change]=useState('');
  const [team,choose]=useState('');
  const teams=[...new Set(results.map(r=>r.teamName).filter(Boolean))].sort();
  const filtered=results.filter(r=>(!team||team===r.teamName)&&driverName(r.driverKey).toLowerCase().includes(search.trim().toLowerCase()));
  const allRows=compact?results.filter(r=>number(r.position)&&r.position>0).slice(0,5):filtered;
  if(!results.length || (compact&&!allRows.length))return <ResourceNotice resource={resource} missing="Aucun résultat pour cette course."/>;
  if(compact)return <div className="toplist">{allRows.map(r=><div className="toprow" key={r.driverKey} style={{'--team':teamColor(r.teamName)}}>
    <span className={'position p'+r.position}>{String(r.position).padStart(2,'0')}</span><Portrait id={r.driverKey}/><div className="driver-info"><b>{driverName(r.driverKey)}</b><small>{r.teamName||'—'}</small></div><span className="gap">{resultGap(r)}</span>
  </div>)}</div>;
  return <><div className="tools filter-tools">
   <input aria-label="Rechercher un pilote" type="search" placeholder="Rechercher un pilote" value={search} onChange={e=>change(e.target.value)}/>
   <select aria-label="Écurie" value={team} onChange={e=>choose(e.target.value)}><option value="">Toutes les écuries</option>{teams.map(t=><option key={t}>{t}</option>)}</select>
   <button onClick={()=>{change('');choose('')}}>Réinitialiser</button></div>
   {!allRows.length?<Empty text="Aucun pilote ne correspond à ces filtres."/>:<Pager key={team+':'+search} rows={allRows}>{rows=><div className="table-scroll"><table><thead><tr><th>POS</th><th>PILOTE</th><th>ÉCURIE</th><th>DÉPART</th><th>TOURS</th><th>ÉCART</th><th>MEILLEUR TOUR</th></tr></thead><tbody>
    {rows.map(r=><tr key={r.driverKey}><td><span className={'position p'+r.position}>{r.position??(r.dsq?'DSQ':r.dns?'DNS':r.dnf?'DNF':'NC')}</span></td><td className="driver-cell"><FaceName id={r.driverKey}>{driverName(r.driverKey)}</FaceName></td><td>{r.teamName||'—'}</td><td>{r.startPosition??'—'}</td><td>{r.numberOfLaps??'—'}</td><td>{r.dsq?'DSQ':r.dns?'DNS':r.dnf?'DNF':resultGap(r)}</td><td>{seconds(r.fastestLapTime)}</td></tr>)}
  </tbody></table></div>}</Pager>}</>;
}
function GoldPage({gold,resource}) {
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
function PacePage({resource}) {
  const laps=array(resource.data);
  const drivers=[...new Set(laps.map(l=>l.driverKey).filter(Boolean))].sort();
  const maximum=Math.max(1,...laps.map(l=>number(l.lapNumber)?l.lapNumber:0));
  const [first,setFirst]=useState('');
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
        <label>Tour de début<input type="number" min="1" max={hi} value={start} onChange={e=>setStart(Math.max(1,Math.min(hi,Number(e.target.value)||1)))}/></label>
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
function Positions({gold}) {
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
    <div className="driver-toggles">{pilots.map(p=><button key={p.driverKey} className={choice.includes(p.driverKey)?'chosen':''} onClick={()=>setChoice(old=>old.includes(p.driverKey)?old.filter(k=>k!==p.driverKey):[...old,p.driverKey]) }><FaceName id={p.driverKey}>{p.pilote}</FaceName></button>)}<button onClick={()=>setChoice([])}>Tous</button></div>
    <Lines data={data} series={selected.map(p=>({key:p.driverKey,name:p.pilote}))} reversed/>
    <p className="footnote">Positions observées en fin de tour. Les valeurs manquantes restent absentes.</p>
  </Panel>;
}
function App(){
  const [profile,change]=useState(null);
  const [expired,expire]=useState(false);
  function login(p){setToken(p?.token);change(p);expire(false)}
  useEffect(()=>{
    const end=()=>{login(null);expire(true)};
    window.addEventListener('ft-expired',end);
    return ()=>window.removeEventListener('ft-expired',end);
  },[]);
  if(!profile)return <Login onLogin={login} expired={expired}/>;
  return <Race profile={profile} logout={()=>login(null)}/>
}
function Race({profile,logout}){
  const [history,record]=useState([]);
  const [tab,setTab]=useState(profile.role==='admin'?'admin':'overview');
  const [sync,setSync]=useState(false);
  const [season,setSeason]=useState(false);
  const [mobile,setMobile]=useState(false);
  const [revision,setRevision]=useState(0);
  const [year,setYear]=useState('');
  const [race,setRace]=useState('');
  const [gps,setGps]=useState([]);
  const pilots=useResource(routes.drivers,revision);
  const roster=useMemo(()=>new Map(array(pilots.data).map(d=>[d.driverKey,d])),[pilots.data]);
  const sessions=useResource(routes.sessions,revision);
  useEffect(()=>{
    const c=new AbortController();
    getGrandPrix(c.signal).then(rows=>{if(!c.signal.aborted)setGps(rows)}).catch(()=>{});
    return ()=>c.abort();
  },[revision]);
  const all=array(sessions.data).filter(s=>s.sessionType==='Race'&&!s.isCanceled&&number(s.sessionKey)&&(!s.startDateTime||Date.parse(s.startDateTime)<=Date.now()));
  const years=[...new Set(all.map(s=>s.year))].sort((a,b)=>b-a);
  const activeYear=years.some(y=>String(y)===year)?year:String(years[0]??'');
  const races=useMemo(()=>all.filter(s=>String(s.year)===activeYear).sort((a,b)=>new Date(b.startDateTime)-new Date(a.startDateTime)),[sessions.data,activeYear]);
  const active=races.find(s=>String(s.sessionKey)===race)||races[0];
  const key=active?.sessionKey;
  const gpByKey=new Map(gps.map(g=>[g.meetingKey,g]));
  const title=s=>gpByKey.get(s?.meetingKey)?.name || (s?'Circuit #'+s.circuitKey+' · '+s.year:'Grand Prix');
  const gold=useResource(key?routes.gold(key):null,revision);
  const results=useResource(key?routes.results(key):null,revision);
  const laps=useResource(tab==='pace'&&key?routes.laps(key):null,revision);
  const ranking=useMemo(()=>sortResults(array(results.data)),[results.data]);
  const data=gold.data;
  const bestTimes=array(data?.q1).map(q=>q.meilleurTemps).filter(number);
  const circuit=data?.circuit||title(active).replace(/^Grand Prix[ •]+| Grand Prix$/i,'')||'FormulaTrack';
  const date=active?.startDateTime?new Date(active.startDateTime).toLocaleDateString('fr-CA',{day:'numeric',month:'long',year:'numeric'}):'';
  const menu=[['overview','Accueil'],['results','Classement'],['analytics','Analyses Gold'],['pace','Comparaison'],['atlas','Atlas']];
  if(profile?.role==='admin')menu.push(['admin','Admin']);
  function navigate(next){setTab(next);setMobile(false);window.scrollTo({top:0,behavior:'smooth'})}
  return <Drivers.Provider value={roster}><div className="app">
    <header className="header"><Brand/><nav className={mobile?'nav open':'nav'}>{menu.map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>navigate(id)}>{label}</button>)}</nav><div className="header-right"><button className="signin" aria-label="Se déconnecter" onClick={logout}><span>{profile.name||profile.email}</span><LogOut size={16}/></button> <button className="mobile-btn" aria-label="Menu" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button></div></header>
    <main>
      <>
      {tab==='overview'&&<section className="hero">
        <div className="hero-overlay"/><div className="hero-inner">
          <div className="kicker"><i className="checker"/> {active?'SAISON '+activeYear+'  /  COURSE':'FORMULATRACK'}</div>
          <h1><span>GRAND PRIX</span><em className={circuit.length>13?'long':''}>{active?circuit:'FORMULA 1'}</em></h1>
          <div className="event-date">{date||'Résultats et chronos de course'}</div>
          <button className="race-btn" onClick={()=>navigate('analytics')}>Analyse de course <ArrowRight size={18}/></button>
        </div>
      </section>}
      <div className="content">
        {tab==='admin'&&profile?.role==='admin'&&<Admin history={history} record={record}/>}
        {tab!=='admin'&&(tab!=='atlas'||sync)&&<><div className="control-bar"><div className="control-label"><Flag size={20}/><div><strong>Calendrier</strong></div></div>
          <div className="select-wrap season-select"><select aria-label="Saison" value={activeYear} disabled={!years.length} onChange={e=>{setYear(e.target.value);setRace('')}}>{years.length?years.map(y=><option key={y}>{y}</option>):<option value="">Saison</option>}</select></div>
          <div className="select-wrap"><select aria-label="Course" value={key??''} disabled={!races.length} onChange={e=>setRace(e.target.value)}>{races.length?races.map(s=><option key={s.sessionKey} value={s.sessionKey}>{title(s)}</option>):<option value="">{sessions.loading?'Chargement…':'Aucune course disponible'}</option>}</select></div>
          <div className="control-meta"><span className={'status-dot '+(sessions.error?'offline':'')}/>{sessions.loading?'Connexion…':sessions.error?'API inaccessible':'API connectée'}<button className="refresh" title="Actualiser" onClick={()=>setRevision(v=>v+1)}><RefreshCw size={17}/></button></div>
        </div>
        <ErrorNote error={sessions.error?('Sessions : '+sessions.error+' — vérifie que le backend develop tourne sur le port 3001.'):''}/>
        {!sessions.loading&&!sessions.error&&!key&&<Empty text="Aucune session de type Race dans la base."/>}
        </>}
        {tab==='atlas'&&<Atlas current={active} title={title(active)} sync={sync} onSync={setSync}/>}
        {tab==='overview'&&<>
          
          {data?.updatedAt&&<div className="fresh">Mise à jour Gold · {new Date(data.updatedAt).toLocaleString('fr-CA')}</div>}
          <div className="stats">
            <Stat label="PILOTES CLASSÉS" value={results.data?ranking.filter(r=>number(r.position)&&r.position>0).length:'—'} detail="À l’arrivée"/>
            <Stat label="TOURS RETENUS" value={data?.qualite?.retenus??'—'} detail="Après filtrage"/>
            <Stat label="MEILLEUR TOUR" value={bestTimes.length?seconds(Math.min(...bestTimes)):'—'} detail="Tours retenus"/>
            <Stat label="TEMPÉRATURE" value={number(active?.weather?.trackTempAvg)?fmt(active.weather.trackTempAvg,1)+' °C':'—'} detail="Piste · moyenne"/>
          </div>
          <div className="two-col"><Panel title="Rythme médian · secondes">{data?<Bars data={array(data.q1).filter(r=>number(r.mediane)).sort((a,b)=>a.mediane-b.mediane).slice(0,8)} x="pilote" y="mediane" vertical/>:<ResourceNotice resource={gold}/>}<button className="text-link" onClick={()=>navigate('analytics')}>Toutes les analyses <ArrowRight size={15}/></button></Panel><Panel title="Top 5 à l’arrivée"><Classification compact results={ranking} resource={results}/><button className="text-link" onClick={()=>navigate('results')}>Classement complet <ArrowRight size={15}/></button></Panel></div>
        </>}
        {tab==='results'&&<><Section title="Classement final" desc={title(active)}/><Panel title="Résultats de course"><Classification key={key} results={ranking} resource={results}/></Panel><Positions key={key} gold={data}/></>}
        {tab==='analytics'&&<><Section title="Analyses Gold" desc="Les sept questions de l’analyse Python, pour la course sélectionnée."/><div className="modes"><button className={!season?'on':''} onClick={()=>setSeason(false)}>Course</button><button className={season?'on':''} onClick={()=>setSeason(true)}>Circuits de la saison</button></div>
        {season?<Season key={activeYear+':'+revision} races={races} active={key} title={title} select={id=>{setRace(String(id));setSeason(false)}}/>:<GoldPage key={key} gold={data} resource={gold}/>}</>}
        {tab==='pace'&&<><Section title="Rythme et régularité" desc={title(active)}/><PacePage key={key} resource={laps}/></>}
        <footer><b>FT<span>.</span></b><span>FORMULATRACK</span><span>DONNÉES / OPENF1</span></footer>
      </div>
    </>
    </main>
  </div></Drivers.Provider>;
}
createRoot(document.getElementById('root')).render(<App/>);
