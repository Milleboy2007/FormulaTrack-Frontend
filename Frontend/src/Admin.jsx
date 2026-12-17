import React,{useState,useEffect} from 'react';
import {get,routes,startIngestion} from './api.js';
import {Board} from './Board.jsx';
import {Play,RefreshCw,Activity,Clock3,Timer,Flag,Shield,Users,Search} from 'lucide-react';

const date=v=>v?new Date(v).toLocaleString('fr-CA'):'—';
const duration=r=>r?.startedAt&&r?.endedAt?Math.max(0,Math.round((new Date(r.endedAt)-new Date(r.startedAt))/1000)):null;
const timeLabel=r=>duration(r)===null?'—':Math.floor(duration(r)/60)+' min '+String(duration(r)%60).padStart(2,'0')+' s';
const runStatus=r=>r?.exitCode===0?'Terminé':r?.exitCode==null?'Interrompu':'Échec';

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
function AccountDirectory(){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,refresh]=useState(0),[q,setQ]=useState(''),[role,setRole]=useState('');
 useEffect(()=>{
   const c=new AbortController();setLoading(true);setError('');
   get(routes.users,c.signal).then(users=>{if(!c.signal.aborted)setRows(users)}).catch(e=>{if(!c.signal.aborted){setRows([]);setError(e.message)}}).finally(()=>{if(!c.signal.aborted)setLoading(false)});
   return()=>c.abort()
 },[revision]);
 const filtered=rows.filter(u=>(!role||u.role===role)&&((u.name||'')+' '+(u.email||'')).toLowerCase().includes(q.trim().toLowerCase()));
 return <section className="panel admin-directory">
   <div className="section-title-row"><h2>Utilisateurs</h2><button className="btn btn-secondary" onClick={()=>refresh(x=>x+1)} disabled={loading}><RefreshCw size={15}/> Actualiser</button></div>
   {error?<p className="notice" role="alert">{error}</p>:loading?<p>Chargement…</p>:<>
     <div className="admin-user-stats"><Metric icon={Users} label="Comptes" value={rows.length}/><Metric icon={Shield} label="Administrateurs" value={rows.filter(u=>u.role==='admin').length}/></div>
     <div className="admin-filter"><div className="search-field"><Search size={17}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nom ou courriel" aria-label="Rechercher un utilisateur"/></div><select aria-label="Filtrer par rôle" value={role} onChange={e=>setRole(e.target.value)}><option value="">Tous les rôles</option><option value="user">Utilisateurs</option><option value="admin">Administrateurs</option></select></div>
     <div className="table-scroll"><table><thead><tr><th>Nom</th><th>Courriel</th><th>Rôle</th><th>Création</th></tr></thead><tbody>{filtered.map((u,i)=><tr key={u._id||u.id||i}><td>{u.name||'—'}</td><td>{u.email||'—'}</td><td><span className={'role-tag '+(u.role==='admin'?'admin-role':'')}>{u.role==='admin'?'Administrateur':u.role==='user'?'Utilisateur':u.role||'—'}</span></td><td>{date(u.createdAt)}</td></tr>)}</tbody></table>{!filtered.length&&<p className="empty-state">Aucun compte trouvé.</p>}</div>
   </>}
 </section>
}
export function Admin({history,record,account}){
 const [state,set]=useState(null),[busy,wait]=useState(false),[error,warn]=useState(''),[actionError,setActionError]=useState(''),[revision,refresh]=useState(0),[tab,setTab]=useState('ingestion');
 useEffect(()=>{
   if(account?.role!=='admin')return;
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
 },[revision,record,account?.role]);
 async function launch(){
   if(account?.role!=='admin'||busy||!state||state.running)return;
   if(!confirm('Lancer la collecte OpenF1 et la mise à jour de la base ?'))return;
   wait(true);setActionError('');
   try{await startIngestion();set(s=>({...s,running:true}));refresh(n=>n+1)}
   catch(e){setActionError(e.message)}
   finally{wait(false)}
 }
 if(account?.role!=='admin')return <p className="notice">Accès réservé aux administrateurs.</p>
 const last=state?.lastRun;
 return <section className="operations">
   <div className="section-title-row"><div><h1>Administration</h1><p className="section-subtitle">Collecte des données et utilisateurs de FormulaTrack.</p></div><div className="admin-identity"><Shield size={18}/><span>{account.name||account.email}<small>Administrateur</small></span></div></div>
   <div className="explore-tabs admin-tabs"><button className={tab==='ingestion'?'active':''} onClick={()=>setTab('ingestion')}><Activity size={16}/> Ingestions</button><button className={tab==='users'?'active':''} onClick={()=>setTab('users')}><Users size={16}/> Utilisateurs</button></div>
   {tab==='users'?<AccountDirectory/>:<>
     <section className="panel admin-control">
       <div className="section-title-row"><div><h2>Collecte OpenF1</h2><p className="section-subtitle">État du service · actualisé toutes les 12 secondes</p></div><div className="job-actions">
       <button className="btn btn-secondary" title="Actualiser l’état du service" aria-label="Actualiser l'état du service" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/></button>
       <button className="btn btn-primary" disabled={busy||!state||state.running} onClick={launch}><Play size={15} fill="currentColor"/> {state?.running?'Ingestion en cours':busy?'Lancement…':'Lancer une ingestion'}</button></div></div>
       {(error||actionError)&&<p className="notice" role="alert">{actionError||error}</p>}
       <div className="instruments" aria-live="polite">
         <Metric icon={Activity} label="Service" value={!state?error?'Indisponible':'Connexion…':state.running?'En cours':'Disponible'} detail="API NestJS" tone={state?'online':''}/>
         <Metric icon={Clock3} label="Dernier départ" value={last?.startedAt?new Date(last.startedAt).toLocaleTimeString('fr-CA',{hour:'2-digit',minute:'2-digit'}):'—'} detail={last?.startedAt?new Date(last.startedAt).toLocaleDateString('fr-CA'):'Aucun départ enregistré'}/>
         <Metric icon={Timer} label="Dernière durée" value={timeLabel(last)} detail={last?last.trigger==='cron'?'Lancement planifié':'Lancement manuel':'En attente'}/>
         <Metric icon={Flag} label="Dernier processus" value={last?runStatus(last):'—'} detail={last?.exitCode!=null?'Code de sortie '+last.exitCode:'Aucun code de sortie'} tone={last&&last.exitCode!==0?'bad':''}/>
       </div>
     </section>
     <section className="panel admin-runs"><h2>Dernières exécutions observées</h2>{history.length?<div className="table-scroll"><table><thead><tr><th>Démarrage</th><th>Déclenchement</th><th>Durée</th><th>Résultat</th></tr></thead><tbody>{history.map(r=><tr key={r.startedAt}><td>{date(r.startedAt)}</td><td>{r.trigger==='cron'?'Planifié':'Manuel'}</td><td>{timeLabel(r)}</td><td>{runStatus(r)} {r.exitCode!=null?'('+r.exitCode+')':''}</td></tr>)}</tbody></table></div>:<p>Aucune exécution enregistrée pendant cette visite.</p>}<p className="footnote">Le backend conserve uniquement sa dernière exécution en mémoire. Un code de sortie 0 ne garantit pas que toutes les sessions ont été ingérées.</p></section>
     {state&&<Archive/>}
   </>}
 </section>
}
