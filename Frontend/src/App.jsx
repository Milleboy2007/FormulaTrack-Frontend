import React,{useEffect,useMemo,useState} from 'react';
import {Home,Users,Heart,UserRound,Flag,BarChart3,LogOut,Menu,X,ArrowRight,Search,GitCompareArrows,RefreshCw,Timer,Settings,CalendarDays,Shield} from 'lucide-react';
import {api,get,routes,array,authRequest,setToken,getFavorites,updateFavorite} from './api.js';
import {Drivers,Portrait,DriverClick} from './Portrait.jsx';
import {Panel,Stat,ErrorNote,useResource,ResourceNotice,Classification,GoldPage,PacePage,Positions,Lines} from './RaceViews.jsx';
import {driverName,seconds,fmt,sortResults} from './analysis.js';
import {Personal} from './Personal.jsx';
import {Admin} from './Admin.jsx';
import {Atlas} from './Dashboard.jsx';
import './style.css';
import './app.css';

const emptyFav={pilotes:[],circuits:[],courses:[]};
const same=(a,b)=>String(a)===String(b);
const date=v=>v?new Date(v).toLocaleDateString('fr-CA'):'—';
const groups=[
 ['COURSES',[['accueil','Accueil',Home],['explorer','Explorer',Search],['resultats','Classement',Flag],['evenements','Événements',CalendarDays]]],
 ['ANALYSE',[['gold','Analyses Gold',BarChart3],['comparaison','Comparaison',GitCompareArrows],['atlas','MongoDB Charts',BarChart3]]],
 ['MON ESPACE',[['favoris','Favoris',Heart],['chronos','Mes chronos',Timer],['compte','Mon compte',UserRound]]]
];
function Login({onLogin,message}){
 const [register,setRegister]=useState(false),[adminMode,setAdminMode]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');
  const values=Object.fromEntries(new FormData(e.currentTarget));values.email=values.email.trim().toLowerCase();if(register)values.name=values.name.trim();
  try{const {token}=await authRequest(register?'signup':'signin',{values});if(!token)throw Error('Le serveur n’a pas retourné de jeton.');await onLogin(token,adminMode)}
  catch(e){setError(e.status===400&&!register?'Courriel ou mot de passe incorrect.':e.message)}finally{setBusy(false)}
 }
 return <div className="auth-shell"><div className="auth-layout"><div className="auth-hero"><div className="auth-brand"><img src="/ft-logo.png" alt="FormulaTrack"/><div>FORMULA<span>TRACK</span></div></div><h1>Les données<br/>de la <em>F1.</em></h1><p>Retrouve les courses, les pilotes et les analyses de ton projet.</p></div>
 <div className="auth-card"><div className="auth-modes" role="group" aria-label="Type de connexion"><button type="button" disabled={busy} aria-pressed={!adminMode} onClick={()=>{setAdminMode(false);setError('')}}><UserRound size={15}/> Utilisateur</button><button type="button" disabled={busy} aria-pressed={adminMode} onClick={()=>{setAdminMode(true);setRegister(false);setError('')}}><Shield size={15}/> Administration</button></div><h2>{register?'Créer un compte':adminMode?'Connexion admin':'Connexion'}</h2><form key={String(register)} onSubmit={submit} className="auth-form">
 {register&&<label>Nom<input name="name" required maxLength={20} autoComplete="name"/></label>}
 <label>Courriel<input name="email" type="email" required autoComplete="email"/></label><label>Mot de passe<input name="password" type="password" minLength={register?8:1} maxLength={20} required autoComplete={register?'new-password':'current-password'}/></label>
 {(error||message)&&<p className="form-error" role="alert">{error||message}</p>}<button className="btn btn-primary auth-submit" disabled={busy}>{busy?'Connexion…':register?'S’inscrire':'Se connecter'} <ArrowRight size={16}/></button></form>
 {!adminMode&&<button className="auth-switch" disabled={busy} onClick={()=>{setRegister(!register);setError('')}}>{register?'Déjà un compte ? Se connecter':'Créer un compte'}</button>}{adminMode&&<p className="auth-admin-hint">Réservé aux comptes administrateurs.</p>}</div></div></div>
}
function App(){
 const [account,setAccount]=useState(null),[message,setMessage]=useState('');
 function logout(expired=false){setToken('');setAccount(null);setMessage(expired?'Ta session a expiré.':'')}
 useEffect(()=>{const expired=()=>logout(true);window.addEventListener('ft-expired',expired);return()=>window.removeEventListener('ft-expired',expired)},[]);
 async function login(token,adminMode){const user=await authRequest('whoami',{token});if(!user?.email)throw Error('Profil introuvable.');if(adminMode&&user.role!=='admin')throw Error('Ce compte ne possède pas le rôle administrateur.');setToken(token);setAccount(user);setMessage('')}
 return account?<Dashboard account={account} changeAccount={setAccount} logout={()=>logout()}/>:<Login onLogin={login} message={message}/>
}
const rowsName={pilotes:'Pilotes',circuits:'Circuits',courses:'Courses'};
const itemKey=(kind,v)=>kind==='pilotes'?v.driverKey:kind==='circuits'?v.circuitKey:v.sessionKey;
function Dashboard({account,changeAccount,logout}){
 const [page,setPage]=useState(account.role==='admin'?'admin':'accueil'),[mobile,setMobile]=useState(false),[revision,refresh]=useState(0),[year,setYear]=useState(''),[race,setRace]=useState(''),[modal,setModal]=useState(null),[fav,favorites]=useState(emptyFav),[favError,setFavError]=useState(''),[favBusy,setFavBusy]=useState(false),[favReady,setFavReady]=useState(false),[history,record]=useState([]),[sync,setSync]=useState(false),[compareDriver,setCompareDriver]=useState(''),[personalDriver,setPersonalDriver]=useState('');
 const pilotes=useResource(routes.drivers,revision),circuits=useResource(routes.circuits,revision),sessions=useResource(routes.sessions,revision),gps=useResource(routes.grandPrix,revision);
 const drivers=array(pilotes.data),tracks=array(circuits.data),races=array(sessions.data).filter(s=>s.sessionType==='Race'&&!s.isCanceled);
 const roster=useMemo(()=>new Map(drivers.map(d=>[d.driverKey,d])),[pilotes.data]);
 const trackMap=new Map(tracks.map(c=>[c.circuitKey,c])),meetingMap=new Map(array(gps.data).map(g=>[g.meetingKey,g]));
 const raceTitle=s=>s?(meetingMap.get(s.meetingKey)?.name||trackMap.get(s.circuitKey)?.shortName||s.name||'Course')+' · '+s.year:'Course';
 const title=(kind,v)=>kind==='pilotes'?(v.fullName||driverName(v.driverKey)):kind==='circuits'?(v.shortName||'Circuit '+v.circuitKey):raceTitle(v);
 const years=[...new Set(races.map(s=>s.year))].sort((a,b)=>b-a);
 const activeYear=years.some(y=>same(y,year))?year:String(years[0]??'');
 const yearRaces=races.filter(s=>same(s.year,activeYear)).sort((a,b)=>new Date(b.startDateTime)-new Date(a.startDateTime));
 const current=yearRaces.find(s=>same(s.sessionKey,race))||yearRaces[0];
 const key=current?.sessionKey;
 const racePages=['accueil','resultats','evenements','gold','comparaison'];
 const results=useResource(key&&['accueil','resultats','comparaison'].includes(page)?routes.results(key):null,revision);
 const gold=useResource(key&&['accueil','resultats','gold'].includes(page)?routes.gold(key):null,revision);
 const laps=useResource(key&&page==='comparaison'?routes.laps(key):null,revision);
 const summary=useResource(key&&page==='accueil'?routes.summary(key):null,revision);
 const events=useResource(key&&page==='evenements'?routes.events(key):null,revision);
 const ranking=sortResults(array(results.data));
 useEffect(()=>{const c=new AbortController();setFavReady(false);setFavError('');getFavorites(c.signal).then(f=>{if(!c.signal.aborted){favorites({...emptyFav,...f});setFavReady(true)}}).catch(e=>{if(!c.signal.aborted)setFavError(e.message)});return()=>c.abort()},[revision]);
 async function toggle(kind,id){
  if(favBusy||!favReady||id==null)return;
  setFavBusy(true);setFavError('');
  try{favorites({...emptyFav,...await updateFavorite(kind,id,(fav[kind]||[]).some(x=>same(x,id)))})}catch(e){setFavError(e.message)}finally{setFavBusy(false)}
 }
 const saved=(kind,id)=>(fav[kind]||[]).some(x=>same(x,id));
 function navigate(next){setPage(next);setMobile(false);window.scrollTo(0,0)}
 function selectRace(s){setYear(String(s.year));setRace(String(s.sessionKey));setModal(null);navigate('resultats')}
 function openDriver(id){const v=roster.get(id)||{driverKey:id,fullName:driverName(id)};setModal({kind:'pilotes',v})}
 const catalog={pilotes:drivers,circuits:tracks,courses:races};const resources={pilotes,circuits,courses:sessions};
 const cards=(kind,entries)=><DirectoryCards kind={kind} entries={entries} title={title} saved={saved} toggle={toggle} disabled={favBusy||!favReady} open={v=>setModal({kind,v})}/>;
 const currentTitle=raceTitle(current);
 const raceAvailable=!!key;
 return <Drivers.Provider value={roster}><DriverClick.Provider value={openDriver}><div className="site-shell">
 {mobile&&<button className="mobile-scrim" onClick={()=>setMobile(false)} aria-label="Fermer le menu"/>}
 <aside className={'sidebar '+(mobile?'is-open':'')}><button className="sidebar-mobile-close" onClick={()=>setMobile(false)} aria-label="Fermer"><X/></button><button className="brand" onClick={()=>navigate('accueil')}><img src="/ft-logo.png" alt=""/><span>FORMULA<strong>TRACK</strong></span></button>
 <nav className="sidebar-nav">{[...groups,...(account.role==='admin'?[['ADMINISTRATION',[['admin','Tableau de bord admin',Settings]]]]:[])].map(([name,links])=><div className="nav-group" key={name}><div className="nav-label">{name}</div>{links.map(([id,label,Icon])=><button key={id} className={'nav-link '+(page===id?'active':'')} onClick={()=>navigate(id)}><Icon size={18}/>{label}</button>)}</div>)}</nav>
 <div className="sidebar-footer"><button className="nav-link sidebar-account" onClick={()=>navigate('compte')}><UserRound size={17}/><span>{account.name||account.email}<small>{account.role==='admin'?'Administrateur':'Utilisateur'}</small></span></button><button className="nav-link logout-link" onClick={logout}><LogOut size={17}/> Déconnexion</button></div></aside>
 <main className="main-area"><header className="topbar"><div className="topbar-left"><button className="mobile-nav-toggle" aria-label="Menu" onClick={()=>setMobile(true)}><Menu/></button><strong>{[...groups.flatMap(g=>g[1]),['admin','Tableau de bord admin']].find(x=>x[0]===page)?.[1]}</strong></div><div className="topbar-right"><button className="btn btn-secondary" onClick={()=>refresh(x=>x+1)}><RefreshCw size={16}/> Actualiser</button><button className="header-account" aria-label="Mon compte" onClick={()=>navigate('compte')}><UserRound size={18}/></button></div></header>
 <div className="page-stack main-content">
 {favError&&<ErrorNote error={'Favoris : '+favError}/>}
 {(racePages.includes(page)||(page==='atlas'&&sync))&&<div className="race-picker"><label>Saison<select value={activeYear} onChange={e=>{setYear(e.target.value);setRace('')}}><option value="" disabled>Choisir</option>{years.map(y=><option key={y} value={y}>{y}</option>)}</select></label><label>Course<select value={key??''} onChange={e=>setRace(e.target.value)}><option value="" disabled>{sessions.loading?'Chargement…':'Aucune course'}</option>{yearRaces.map(s=><option value={s.sessionKey} key={s.sessionKey}>{raceTitle(s)}</option>)}</select></label></div>}
 {racePages.includes(page)&&sessions.error&&<ErrorNote error={'Courses : '+sessions.error}/>}
 {page==='accueil'&&<>
 <section className="race-banner"><div><p className="race-banner-label">FORMULA 1 · {activeYear||'Courses'}</p><h1>{raceAvailable?currentTitle:'Bienvenue, '+(account.name||'')}</h1>{current&&<p>{date(current.startDateTime)} · {trackMap.get(current.circuitKey)?.location||''}</p>}<div className="hero-buttons"><button className="btn btn-primary" onClick={()=>navigate('explorer')}>Explorer les pilotes <ArrowRight size={16}/></button>{raceAvailable&&<button className="btn btn-secondary" onClick={()=>navigate('gold')}>Voir les analyses</button>}</div></div></section>
 {raceAvailable&&<><div className="stat-grid"><Stat label="Pilotes" value={summary.data?.totalDrivers??(results.data?ranking.length:'—')} detail="Résultats de course"/><Stat label="Meilleur tour" value={seconds(summary.data?.fastestLap?.lapTime)} detail="Chrono observé"/><Stat label="Arrêts aux stands" value={summary.data?.pitStopsCount??'—'} detail="Événements disponibles"/><Stat label="Température piste" value={current.weather?.trackTempAvg!=null?fmt(current.weather.trackTempAvg,1)+' °C':'—'} detail="Moyenne"/></div>
 <ErrorNote error={summary.error}/><Panel title="Top 5"><Classification compact results={ranking} resource={results}/><button className="text-link" onClick={()=>navigate('resultats')}>Classement complet <ArrowRight size={15}/></button></Panel></>}
 <h2>Pilotes</h2>{drivers.length?cards('pilotes',drivers.slice(0,4)):<ResourceNotice resource={pilotes} missing="Aucun pilote dans la base."/>}</>}
 {page==='explorer'&&<Explorer catalog={catalog} resources={resources} title={title} cards={cards}/>}
 {page==='favoris'&&<><h1>Mes favoris</h1>{!favReady?<p>Chargement des favoris…</p>:Object.entries(catalog).map(([kind,list])=><section key={kind}><h2>{rowsName[kind]}</h2>{cards(kind,list.filter(v=>saved(kind,itemKey(kind,v))))}{(fav[kind]||[]).filter(id=>!list.some(v=>same(itemKey(kind,v),id))).map(id=><p key={id}>{id} — données indisponibles <button className="text-link" disabled={favBusy} onClick={()=>toggle(kind,id)}>Retirer</button></p>)}</section>)}</>}
 {page==='compte'&&<Profile account={account} changeAccount={changeAccount} logout={logout}/>}
 {page==='resultats'&&raceAvailable&&<><h1>Classement</h1><Panel title={currentTitle}><Classification results={ranking} resource={results}/></Panel><Positions key={key} gold={gold.data}/><PositionData key={'pos'+key} session={key}/></>}
 {page==='gold'&&raceAvailable&&<><h1>Analyses Gold</h1><GoldPage gold={gold.data} resource={gold}/></>}
 {page==='comparaison'&&raceAvailable&&<><div className="section-title-row"><h1>Comparaison des pilotes</h1><button className="btn btn-secondary" onClick={()=>navigate('chronos')}><UserRound size={16}/> Moi vs pilote</button></div><PacePage key={key+compareDriver} resource={laps} initialDriver={compareDriver}/><ApiComparison key={'comp'+key} session={key} drivers={[...new Set(array(laps.data).map(l=>l.driverKey))]}/></>}
 {page==='evenements'&&raceAvailable&&<Events resource={events}/>}
 {page==='atlas'&&<Atlas current={current} title={currentTitle} sync={sync} onSync={setSync}/>}
 {page==='chronos'&&<Personal sessions={races} grandPrix={array(gps.data)} circuits={tracks} drivers={drivers} initialDriver={personalDriver} account={account} onComparePilots={()=>navigate('comparaison')}/>}
 {page==='admin'&&account.role==='admin'&&<Admin history={history} record={record} account={account}/>}
 {racePages.includes(page)&&!raceAvailable&&page!=='accueil'&&<ResourceNotice resource={sessions} missing="Aucune course disponible dans la base."/>}
 </div><footer className="site-footer">FormulaTrack · Projet étudiant</footer></main>
 {modal&&<Detail key={modal.kind+itemKey(modal.kind,modal.v)} kind={modal.kind} item={modal.v} title={title} close={()=>setModal(null)} saved={saved} toggle={toggle} disabled={favBusy||!favReady} selectRace={selectRace} compare={()=>{setCompareDriver(itemKey(modal.kind,modal.v));setModal(null);navigate('comparaison')}} compareMe={()=>{setPersonalDriver(itemKey(modal.kind,modal.v));setModal(null);navigate('chronos')}}/>}
 </div></DriverClick.Provider></Drivers.Provider>
}
function DirectoryCards({kind,entries,title,saved,toggle,disabled,open}){
 return entries.length?<div className="directory-grid">{entries.map(v=>{const id=itemKey(kind,v),active=saved(kind,id);const season=[...(v.seasons||[])].sort((a,b)=>b.year-a.year)[0];return <article className="person-card" key={id}><div className="person-card-top"><span className="person-number">{kind==='pilotes'?(v.acronym||'') : kind==='circuits'?v.countryName:v.year}</span><button className={'icon-favorite '+(active?'selected':'')} disabled={disabled} aria-label={active?'Retirer des favoris':'Ajouter aux favoris'} aria-pressed={active} onClick={()=>toggle(kind,id)}><Heart size={18} fill={active?'currentColor':'none'}/></button></div>
 <button className="card-main" onClick={()=>open(v)}>{kind==='pilotes'&&<Portrait id={id} large/>}<h3>{title(kind,v)}</h3><p>{kind==='pilotes'?(season?.teamName||''):kind==='circuits'?v.location:date(v.startDateTime)}</p><span>Voir les détails <ArrowRight size={14}/></span></button></article>})}</div>:<p className="empty-state">Aucun résultat.</p>
}
function Explorer({catalog,resources,title,cards}){
 const [kind,setKind]=useState('pilotes'),[q,setQ]=useState('');
 const filtered=catalog[kind].filter(v=>(title(kind,v)+' '+(v.acronym||'')+' '+(v.countryName||'')).toLowerCase().includes(q.toLowerCase()));
 return <><h1>Explorer</h1><div className="explore-tabs">{Object.entries(rowsName).map(([k,label])=><button key={k} className={kind===k?'active':''} onClick={()=>{setKind(k);setQ('')}}>{label}</button>)}</div><div className="search-field"><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher…" aria-label="Rechercher"/></div>{resources[kind].loading||resources[kind].error?<ResourceNotice resource={resources[kind]}/>:cards(kind,filtered)}</>
}
function Detail({kind,item,title,close,saved,toggle,disabled,selectRace,compare,compareMe}){
 const id=itemKey(kind,item),path='/api/v1/'+(kind==='courses'?'sessions':kind)+'/'+encodeURIComponent(id);
 const resource=useResource(path),v=resource.data||item;
 useEffect(()=>{const listener=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',listener);return()=>document.removeEventListener('keydown',listener)},[close]);
 const active=saved(kind,id);
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section className="driver-modal" role="dialog" aria-modal="true" aria-label={title(kind,v)}><button className="modal-close" onClick={close} aria-label="Fermer"><X size={20}/></button><div className="modal-hero"><div className="modal-hero-main">{kind==='pilotes'&&<Portrait id={id} large/>}<div><h2>{title(kind,v)}</h2><p>{kind==='pilotes'?v.acronym:kind==='circuits'?v.countryName:date(v.startDateTime)}</p></div></div></div><div className="modal-content"><ErrorNote error={resource.error}/>{resource.loading&&<p>Chargement des détails…</p>}
 {kind==='pilotes'&&<><h3>Saisons</h3>{v.seasons?.length?<div className="table-scroll"><table><thead><tr><th>Année</th><th>Écurie</th><th>N°</th></tr></thead><tbody>{[...v.seasons].sort((a,b)=>b.year-a.year).map((s,i)=><tr key={i}><td>{s.year}</td><td>{s.teamName}</td><td>{s.number}</td></tr>)}</tbody></table></div>:<p>Aucune saison disponible.</p>}</>}
 {kind==='circuits'&&<><p>Lieu : {v.location||'—'}</p><p>Type : {v.circuitType==='Permanent'?'Permanent':v.circuitType==='Temporary - Street'?'Urbain':v.circuitType==='Temporary - Road'?'Temporaire':'—'}</p>{v.pictureUrl&&<img className="track-photo" src={v.pictureUrl} alt={v.shortName}/>}</>}
 {kind==='courses'&&<><p>Saison : {v.year}</p><p>Début : {date(v.startDateTime)}</p><p>Fin : {date(v.endDateTime)}</p></>}
 <div className="modal-actions"><button className="btn btn-secondary" disabled={disabled} onClick={()=>toggle(kind,id)}><Heart size={16} fill={active?'currentColor':'none'}/>{active?'Retirer des favoris':'Ajouter aux favoris'}</button>{kind==='courses'&&<button className="btn btn-primary" onClick={()=>selectRace(v)}>Voir la course</button>}{kind==='pilotes'&&<><button className="btn btn-secondary" onClick={compare}>Comparer les pilotes</button><button className="btn btn-primary" onClick={compareMe}>Me comparer à ce pilote</button></>}</div></div></section></div>
}
function Profile({account,changeAccount,logout}){
 const resource=useResource(routes.profile);
 const [name,setName]=useState(account.name||''),[error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(resource.data)setName(resource.data.name||'')},[resource.data]);
 async function submit(e){e.preventDefault();setBusy(true);setError('');setSuccess('');try{const u=await api(routes.profile,{method:'PATCH',body:{name:name.trim()}});changeAccount(p=>({...p,name:u.name}));setSuccess('Profil enregistré.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <><h1>Mon compte</h1><Panel title="Informations personnelles"><ErrorNote error={error||resource.error}/><form className="profile-form" onSubmit={submit}><label>Nom<input value={name} onChange={e=>setName(e.target.value)} required maxLength={20}/></label><label>Courriel<input readOnly value={resource.data?.email||account.email}/></label><p>Rôle : {account.role==='admin'?'Administrateur':'Utilisateur'}</p><button className="btn btn-primary" disabled={busy}>Enregistrer</button>{success&&<p role="status">{success}</p>}</form></Panel><button className="btn btn-secondary account-logout" onClick={logout}><LogOut size={17}/> Se déconnecter</button></>
}
function Events({resource}){
 const [filter,setFilter]=useState('');const values=array(resource.data).filter(e=>!filter||e.type===filter).sort((a,b)=>new Date(a.date)-new Date(b.date));
 return <><h1>Événements de course</h1><Panel title="Chronologie"><div className="race-picker"><label>Type<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tous</option><option value="Pit">Arrêts aux stands</option><option value="RaceControl">Direction de course</option></select></label></div>{resource.error||resource.loading?<ResourceNotice resource={resource}/>:values.length?<div className="table-scroll"><table><thead><tr><th>Tour</th><th>Pilote</th><th>Événement</th><th>Temps aux stands</th></tr></thead><tbody>{values.map((e,i)=><tr key={e.eventKey||i}><td>{e.lapNumber??'—'}</td><td>{e.driverKey?driverName(e.driverKey):'—'}</td><td>{e.type==='Pit'?'Arrêt aux stands':e.message||e.category||'Direction de course'}</td><td>{seconds(e.laneDuration)}</td></tr>)}</tbody></table></div>:<p>Aucun événement disponible.</p>}</Panel></>
}
function PositionData({session}){
 const [show,setShow]=useState(false);
 const resource=useResource(show?routes.positions(session):null);
 const [driver,setDriver]=useState('');
 const rows=array(resource.data),ids=[...new Set(rows.map(r=>r.driverKey))];
 const selected=ids.includes(driver)?driver:ids[0];
 const data=rows.filter(r=>r.driverKey===selected&&Number.isFinite(r.position)).sort((a,b)=>new Date(a.date)-new Date(b.date)).map((r,i)=>({tour:i+1,position:r.position}));
 return <Panel title="Positions enregistrées"><button className="btn btn-secondary" onClick={()=>setShow(!show)}>{show?'Masquer':'Afficher les relevés de positions'}</button>{show&&<>{resource.loading||resource.error?<ResourceNotice resource={resource}/>:rows.length?<><div className="race-picker"><label>Pilote<select value={selected||''} onChange={e=>setDriver(e.target.value)}>{ids.map(id=><option key={id} value={id}>{driverName(id)}</option>)}</select></label></div><Lines data={data} series={[{key:'position',name:'Position'}]} reversed/><p className="footnote">Axe horizontal : ordre des relevés, pas numéro de tour.</p></>:<p>Aucun relevé disponible.</p>}</>}</Panel>
}
function ApiComparison({session,drivers}){
 const [a,setA]=useState(''),[b,setB]=useState(''),[path,setPath]=useState(null);
 const aa=drivers.includes(a)?a:drivers[0],bb=drivers.includes(b)&&b!==aa?b:drivers.find(d=>d!==aa);
 const res=useResource(path);
 return <Panel title="Comparaison calculée par le backend"><div className="race-picker"><label>Pilote 1<select value={aa||''} onChange={e=>setA(e.target.value)}>{drivers.map(d=><option key={d} value={d}>{driverName(d)}</option>)}</select></label><label>Pilote 2<select value={bb||''} onChange={e=>setB(e.target.value)}>{drivers.filter(d=>d!==aa).map(d=><option key={d} value={d}>{driverName(d)}</option>)}</select></label><button className="btn btn-primary" disabled={!aa||!bb} onClick={()=>setPath(routes.comparison(session,aa,bb))}>Comparer</button></div>{path&&(res.error||res.loading?<ResourceNotice resource={res}/>:res.data?.driver1&&<div className="table-scroll"><table><thead><tr><th>Pilote</th><th>Meilleur tour</th><th>Moyenne</th><th>Vitesse max.</th></tr></thead><tbody>{[res.data.driver1,res.data.driver2].filter(Boolean).map(d=><tr key={d.driverKey}><td>{driverName(d.driverKey)}</td><td>{seconds(d.bestLapTime)}</td><td>{seconds(d.avgLapTime)}</td><td>{d.maxSpeed!=null?d.maxSpeed+' km/h':'—'}</td></tr>)}</tbody></table></div>)}</Panel>
}
export default App;
