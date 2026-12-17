import React,{useState,useEffect} from 'react';
import {get,routes,startIngestion} from './api';
import {Board} from './Board';
import {Play,RefreshCw,Activity,Clock3,Timer,Flag} from 'lucide-react';
const date=v=>v?new Date(v).toLocaleString('fr-CA'):'—';
const duration=r=>Math.round((new Date(r.endedAt)-new Date(r.startedAt))/1000);
function Plot({title,items}){
 const max=Math.max(1,...items.map(x=>x[1]));
 return <section className="panel"><h3>{title}</h3>{items.length?items.map(([label,n],i)=><div className="meterline" key={i}><span>{label}</span><div><i style={{width:n/max*100+'%'}}/></div><b>{n}</b></div>):<p>Aucune exécution observée.</p>}</section>
}
const atlasBase='https://charts.mongodb.com/charts-project-0-lnoddry';
const dashboardId='5caf0643-73b1-4a51-b0c3-baa59b20eea6';
function Archive(){
 const url=atlasBase+'/embed/dashboards?id='+dashboardId+'&autoRefresh=true&maxDataAge=14400&showTitleAndDesc=false&scalingHeight=fixed';
 return <Board name="Historique des ingestions" title="Administration · historique des ingestions Atlas" url={url} link={atlasBase+'/dashboards/'+dashboardId}/>;
}
function Metric({icon:Icon,label,value,detail,tone}){
 return <div className="instrument"><span><Icon size={16}/>{label}</span>
 <strong className={tone}>{value}</strong><small>{detail}</small></div>
}
export function Admin({history,record}){
 const [state,set]=useState(null),[busy,wait]=useState(false),[error,warn]=useState(''),[revision,refresh]=useState(0);
 useEffect(()=>{
   const c=new AbortController();let timer;
   async function read(){
     try{
       const data=await get(routes.status,c.signal);
       if(c.signal.aborted)return;
       set(data);warn('');
       if(data.lastRun)record(prev=>prev.some(r=>r.startedAt===data.lastRun.startedAt)?prev:[data.lastRun,...prev].slice(0,50));
     }catch(e){if(!c.signal.aborted){set(null);warn(e.message)}}
     if(!c.signal.aborted)timer=setTimeout(read,12000);
   }
   read();
   return ()=>{c.abort();clearTimeout(timer)};
 },[revision,record]);
 async function launch(){
   if(!confirm('Lancer la collecte OpenF1 et la mise à jour de la base ?'))return;
   wait(true);
   try{await startIngestion();set(s=>({...s,running:true}));refresh(n=>n+1)}
   catch(e){warn(e.message)}
   finally{wait(false)}
 }
 const last=state?.lastRun;
 const count=fn=>history.filter(fn).length;
 const time=last?Math.max(0,duration(last)):0;
 const dt=last&&new Date(last.startedAt);
 return <section className="operations">
 <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / OPENF1</div><h2>Administration</h2></div>
 <div className="job-actions">
 <button className="manual-refresh" title="Actualiser l’état du service" aria-label="Actualiser" onClick={()=>refresh(n=>n+1)}><RefreshCw size={17}/></button>
 <button className="race-btn launch" disabled={busy||!state||state.running} onClick={launch}><Play size={15} fill="currentColor"/> {state?.running?'Ingestion en cours':busy?'Lancement…':'Lancer une ingestion'}</button></div></div>
 {error&&<p className="notice" role="alert">{error}</p>}
 <div className="instruments" aria-live="polite">
  <Metric icon={Activity} label="Service" value={!state?error?'Indisponible':'Connexion…':state.running?'En cours':'Disponible'} detail="Actualisation toutes les 12 s" tone={state?'online':''}/>
  <Metric icon={Clock3} label="Dernier départ" value={dt?dt.toLocaleTimeString('fr-CA',{hour:'2-digit',minute:'2-digit'}):'—'} detail={dt?dt.toLocaleDateString('fr-CA',{day:'numeric',month:'long',year:'numeric'}):'Aucun départ enregistré'}/>
  <Metric icon={Timer} label="Dernière durée" value={!last?'—':Math.floor(time/60)+' min '+String(time%60).padStart(2,'0')+' s'} detail={last?last.trigger==='cron'?'Lancement planifié':'Lancement manuel':'En attente'}/>
  <Metric icon={Flag} label="Dernier processus" value={!last?'—':last.exitCode===0?'Terminé':last.exitCode==null?'Interrompu':'Échec'} detail={last?.exitCode!=null?'Code de sortie '+last.exitCode:'Aucun code de sortie'} tone={last&&last.exitCode!==0?'bad':''}/>
 </div>
 {state&&<Archive/>}
 <details className="history"><summary>Activité de cette visite ({history.length})</summary>
 <p>Le serveur conserve la dernière exécution depuis son redémarrage. Un code 0 peut inclure des sessions échouées.</p>
  <div className="two-col"><Plot title="Déclenchement" items={[['Manuel',count(r=>r.trigger==='manuel')],['Planifié',count(r=>r.trigger==='cron')]]}/>
 <Plot title="Fin du processus" items={[['Code 0',count(r=>r.exitCode===0)],['Autre issue',count(r=>r.exitCode!==0)]]}/></div>
 <Plot title="Durée par exécution (s)" items={history.slice(0,10).map(r=>[date(r.startedAt),duration(r)])}/>
 </details></section>
}
