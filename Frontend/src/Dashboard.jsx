import React, {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {get,routes,array} from './api';
import {fmt,number} from './analysis';

const base='https://charts.mongodb.com/charts-project-0-lnoddry';
const id='a0f878fe-3526-410c-8e46-da3510246d5a';
const atlas=import.meta.env.VITE_ATLAS_EMBED_URL||base+'/embed/dashboards?id='+id+'&theme=light&autoRefresh=true&maxDataAge=14400&showTitleAndDesc=false&scalingWidth=scale&scalingHeight=fixed';
import {Board} from './Board';
import {raceUrl} from './filter';
export function Atlas({current,title,sync,onSync}){
 const key=sync?current?.sessionKey:null;
 let url;
 try{url=raceUrl(new URL(atlas).href,key)}catch{url=null}
 const message=!url?'Lien Atlas invalide.':sync&&!key?'Sélectionnez une course ou revenez à la vue globale.':'';
 return <div className="atlas-page">
  <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / ATLAS</div>
  <h2>Tableau de bord</h2></div>
  <div className="view-switch"><button aria-pressed={!sync} onClick={()=>onSync(false)}>Vue globale</button>
  <button aria-pressed={sync} onClick={()=>onSync(true)}>Suivre la course</button></div></div>
  <Board name={sync&&key?title:'Analyses de course'} url={url} message={message}
   title="FormulaTrackPI — Tableau de bord MongoDB Charts" link={base+'/public/dashboards/'+id}>
   {sync&&key?<span className="session-no">Session {key}</span>:null}
  </Board>
 </div>;
}
export function Pager({rows,children}){
 const [page,set]=useState(0);
 const max=Math.max(0,Math.ceil(rows.length/10)-1), p=Math.min(page,max);
 return <>{children(rows.slice(p*10,p*10+10))}
 <div className="pages"><span>{rows.length} pilotes</span>
 <button disabled={!p} aria-label="Page précédente" onClick={()=>set(p-1)}><ChevronLeft size={16}/></button>
 {p+1} / {max+1}
 <button disabled={p===max} aria-label="Page suivante" onClick={()=>set(p+1)}><ChevronRight size={16}/></button></div></>;
}
const factors={tyreAge:'Âge des pneus',trackTemperature:'Temp. piste',stSpeed:'Vitesse radar',lapNumber:'N° du tour'};
function heat(r){
 if(!number(r))return {};
 const color=r<0?'255,50,40':'47,220,181';
 return {background:'rgba('+color+','+(.08+.69*Math.abs(r))+')'};
}
export function Season({races,active,select,title}){
 const [items,set]=useState([]),[count,progress]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  let cursor=0;
  async function load(){
   while(cursor<races.length && !controller.signal.aborted){
    const session=races[cursor++];
    try{
     const data=await get(routes.gold(session.sessionKey),controller.signal);
     if(!controller.signal.aborted && data)set(prev=>[...prev,{data,session}]);
    }catch{/* Une session manquante ne bloque pas les autres. */}
    if(!controller.signal.aborted)progress(n=>n+1);
   }
  }
  load();load();
  return ()=>controller.abort();
 },[races]);
 const rows=[...items].sort((a,b)=>(b.data.q2?.r??-2)-(a.data.q2?.r??-2));
 return <div className="panel season"><h3>Comparaison des circuits</h3>
 <p>Q2 · Vitesse au radar et temps au tour &nbsp; / &nbsp; Q6 · Corrélations par facteur &nbsp; / &nbsp; Q7.1 · Arrêts comparés</p>
 <p>{count<races.length?'Chargement… '+count+' / '+races.length:rows.length+' courses disponibles sur '+races.length}. Sélectionnez un circuit pour ouvrir son analyse.</p>
 <div className="table-scroll"><table><thead><tr><th>Circuit</th><th>Q2 · r</th>{Object.values(factors).map(f=><th key={f}>{f}</th>)}<th>Gains</th><th>Pertes</th><th>Stables</th></tr></thead>
 <tbody>{rows.map(({session:s,data:d})=><tr key={s.sessionKey} className={s.sessionKey===active?'picked':''}>
 <td><button onClick={()=>select(s.sessionKey)}>{d.circuit||title(s)}</button></td>
 <td><div className="rbar">{number(d.q2?.r)&&<i style={{left:(50+Math.min(0,d.q2.r)*50)+'%',width:Math.abs(d.q2.r)*50+'%'}}/>}</div>{fmt(d.q2?.r,2)}</td>
 {Object.keys(factors).map(f=>{const r=array(d.q6).find(v=>v.facteur===f)?.r;return <td key={f} style={heat(r)}>{fmt(r,2)}</td>})}
 {['gains','pertes','sansChangement'].map((key,i)=><td key={key} style={{color:['#4ce6ba','#ff665f','#d6deef'][i]}}>{d.q7?.[key]??'—'}</td>)}
 </tr>)}</tbody></table></div>
 <p>Rouge · corrélation négative &nbsp; / &nbsp; Vert · corrélation positive &nbsp; / &nbsp; — donnée manquante. Les coefficients vont de −1 à 1.</p></div>;
}
