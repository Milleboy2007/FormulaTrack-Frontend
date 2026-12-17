import React,{useEffect,useMemo,useState} from 'react';
import {ArrowRight,GitCompareArrows,Timer,UserRound} from 'lucide-react';
import {getUserLapHistory,saveUserLap,compareUserLaps,deleteUserLap} from './api.js';
import {Portrait} from './Portrait.jsx';
import {driverName} from './analysis.js';
import './personal.css';

export const validTime=v=>v!==null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>0;
export function displayTime(v){
  if(!validTime(v))return '—';
  const ms=Math.round(Number(v)*1000);
  return Math.floor(ms/60000)+':'+(ms%60000/1000).toFixed(3).padStart(6,'0');
}
const signed=(v,digits=3)=>typeof v==='number'&&Number.isFinite(v)?(v>0?'+':'')+v.toFixed(digits):'—';
const errorText=e=>e?.message||'Une erreur est survenue.';

function Duel({me,opponent,driver,account}){
  const myTime=me?.lapTime,otherTime=opponent?.lapTime;
  const delta=opponent?.deltaSeconds;
  const max=Math.max(Number(myTime)||0,Number(otherTime)||0,1);
  const name=driver?.fullName||driverName(opponent?.driverKey);
  const entries=[{name:account?.name||'Moi',time:myTime,color:'mine'},{name,time:otherTime,color:'f1'}];
  return <div className="personal-duel">
    <div className="duel-people">
      <div className="duel-person"><span className="duel-avatar"><UserRound size={32}/></span><small>Mon meilleur tour</small><strong>{account?.name||'Moi'}</strong><b>{displayTime(myTime)}</b></div>
      <span className="duel-vs">VS</span>
      <div className="duel-person"><Portrait id={opponent?.driverKey} large/><small>Meilleur tour F1</small><strong>{name}</strong><b>{displayTime(otherTime)}</b></div>
    </div>
    <div className="duel-delta"><span>Écart</span><strong className={delta<0?'positive':delta>0?'slower':''}>{signed(delta)} s</strong><small>{typeof delta!=='number'?'Écart indisponible':delta>0?'Tu es plus lent(e)':delta<0?'Tu es plus rapide':'Temps identiques'}{typeof opponent?.deltaPercent==='number'?' · '+signed(opponent.deltaPercent,2)+' %':''}</small></div>
    <div className="duel-bars" aria-label="Comparaison des temps en secondes">
     {entries.map(e=><div className="duel-bar-row" key={e.color}><div><span>{e.name}</span><b>{validTime(e.time)?Number(e.time).toFixed(3)+' s':'—'}</b></div><div className="duel-bar-track"><i className={e.color} style={{width:(validTime(e.time)?Number(e.time)/max*100:0)+'%'}}/></div></div>)}
     <small>Temps en secondes · départ à zéro</small>
    </div>
    <p className="personal-hint">Tour F1 : {[opponent?.sessionName,opponent?.year,opponent?.tyreCompound].filter(Boolean).join(' · ')||'session non précisée'}. Le chrono personnel peut provenir d'un simulateur et les conditions ne sont pas nécessairement identiques.</p>
    {Array.isArray(me?.sectors)&&me.sectors.length===3&&Array.isArray(opponent?.sectors)&&opponent.sectors.length===3&&
    <div className="personal-table-wrap"><table><thead><tr><th>Secteur</th><th>Moi (s)</th><th>Pilote (s)</th><th>Écart (s)</th></tr></thead><tbody>{me.sectors.map((t,i)=><tr key={i}><td>S{i+1}</td><td>{Number(t).toFixed(3)}</td><td>{Number(opponent.sectors[i]).toFixed(3)}</td><td>{signed(opponent.sectorDeltas?.[i])}</td></tr>)}</tbody></table></div>}
  </div>
}
export function Personal({sessions=[],grandPrix=[],circuits:trackList=[],drivers=[],initialDriver='',account,onComparePilots}){
  const circuits=useMemo(()=>{
    const map=new Map(trackList.map(c=>[Number(c.circuitKey),{key:Number(c.circuitKey),name:c.shortName}]));
    const gpMap=new Map(grandPrix.map(g=>[g.meetingKey,g]));
    for(const s of sessions){
      const key=Number(s.circuitKey);
      if(!Number.isInteger(key)||key<1)continue;
      if(!map.has(key))map.set(key,{key,name:gpMap.get(s.meetingKey)?.name||s.circuitShortName||s.circuitName||`Circuit #${key}`});
    }
    return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name));
  },[sessions,grandPrix,trackList]);
  const roster=useMemo(()=>[...drivers].filter(d=>d.driverKey).sort((a,b)=>(a.fullName||a.driverKey).localeCompare(b.fullName||b.driverKey)),[drivers]);
  const [circuit,setCircuit]=useState('');
  const selected=circuits.some(c=>String(c.key)===circuit)?circuit:String(circuits[0]?.key||'');
  const [driver,setDriver]=useState(initialDriver);
  const choice=driver==='all'?'all':roster.some(d=>d.driverKey===driver)?driver:roster[0]?.driverKey||'all';
  const selectedDriver=roster.find(d=>d.driverKey===choice);
  const [time,setTime]=useState(''),[notes,setNotes]=useState(''),[year,setYear]=useState('');
  const [snapshot,setSnapshot]=useState(null),[revision,refresh]=useState(0);
  const [loadError,setLoadError]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
  const years=[...new Set(sessions.filter(s=>String(s.circuitKey)===selected).map(s=>Number(s.year)).filter(y=>y>=2023))].sort((a,b)=>b-a);
  const filterKey=JSON.stringify([selected,year,choice,revision]);
  const data=snapshot?.key===filterKey?snapshot:null;
  const loading=!!selected&&!data&&!loadError;
  const history=data?.history||[],total=data?.total||0,result=data?.result;
  const comparison=result?.comparison||[];
  const opponent=choice==='all'?null:comparison.find(d=>d.driverKey===choice);
  useEffect(()=>{
    setLoadError('');
    if(!selected)return;
    const c=new AbortController();
    Promise.all([
      getUserLapHistory(Number(selected),c.signal),
      compareUserLaps(Number(selected),year?Number(year):undefined,choice==='all'?undefined:choice,c.signal).catch(e=>{if(e.status===404)return null;throw e})
    ]).then(([h,r])=>{
      if(!c.signal.aborted)setSnapshot({key:filterKey,history:h.data||[],total:h.total||0,result:r});
    }).catch(e=>{if(!c.signal.aborted)setLoadError(errorText(e))});
    return ()=>c.abort();
  },[filterKey]);
  async function submit(e){
    e.preventDefault();if(saving||!selected||!validTime(time))return;
    setSaving(true);setError('');setNotice('');
    try{
      await saveUserLap({circuitKey:Number(selected),lapTime:Number(time),...(notes.trim()?{notes:notes.trim()}: {})});
      setTime('');setNotes('');setNotice('Chrono enregistré.');refresh(x=>x+1);
    }catch(e){setError(errorText(e))}finally{setSaving(false)}
  }
  async function remove(id){
    if(!window.confirm('Supprimer ce chrono ?'))return;
    setSaving(true);setError('');setNotice('');
    try{await deleteUserLap(id);refresh(x=>x+1);setNotice('Chrono supprimé.')}
    catch(e){setError(errorText(e))}finally{setSaving(false)}
  }
  return <section className="personal-page">
    <div className="section-title-row"><div><h1>Mes chronos</h1><p className="section-subtitle">Ton meilleur tour comparé à celui d'un pilote F1.</p></div><button className="btn btn-secondary" onClick={onComparePilots}><GitCompareArrows size={16}/> Pilote vs pilote</button></div>
    <div className="personal-grid">
      <form className="personal-card" onSubmit={submit}>
        <h2><Timer size={20}/> Ajouter un tour</h2>
        <label htmlFor="personal-circuit">Circuit</label>
        <select id="personal-circuit" value={selected} onChange={e=>{setCircuit(e.target.value);setYear('');setNotice('')}} disabled={!circuits.length||saving}>{circuits.length?circuits.map(c=><option key={c.key} value={c.key}>{c.name}</option>):<option value="">Aucun circuit disponible</option>}</select>
        <label htmlFor="personal-time">Ton temps au tour (secondes)</label>
        <input id="personal-time" type="number" step="0.001" min="0.001" placeholder="90.500" value={time} onChange={e=>setTime(e.target.value)} required/>
        <label htmlFor="personal-notes">Notes (facultatif)</label>
        <input id="personal-notes" maxLength={255} placeholder="Simulateur, voiture, conditions…" value={notes} onChange={e=>setNotes(e.target.value)}/>
        <button className="btn btn-primary" type="submit" disabled={saving||!selected||!validTime(time)}>{saving?'Enregistrement…':'Enregistrer mon chrono'} <ArrowRight size={16}/></button>
        <p className="personal-hint">Utilise le même circuit pour que la comparaison ait un sens.</p>
        {error&&<p className="personal-error" role="alert">{error}</p>}{notice&&<p className="personal-notice" role="status">{notice}</p>}
      </form>
      <div className="personal-card personal-compare">
        <h2><GitCompareArrows size={20}/> Moi vs pilote</h2>
        <div className="compare-selects">
         <div><label htmlFor="personal-driver">Pilote</label><select id="personal-driver" value={choice} onChange={e=>setDriver(e.target.value)} disabled={saving}><option value="all">Tous les pilotes</option>{roster.map(d=><option value={d.driverKey} key={d.driverKey}>{d.fullName||driverName(d.driverKey)}</option>)}</select></div>
         <div><label htmlFor="personal-year">Saison de référence</label><select id="personal-year" value={year} onChange={e=>setYear(e.target.value)} disabled={saving}><option value="">Toutes les saisons</option>{years.map(y=><option key={y} value={y}>{y}</option>)}</select></div>
        </div>
        {loadError?<p className="personal-error" role="alert">{loadError} <button className="text-link" onClick={()=>refresh(x=>x+1)}>Réessayer</button></p>:loading?<p className="personal-hint">Chargement des chronos…</p>:!selected?<p>Choisis un circuit disponible.</p>:!result?<p className="personal-hint">Enregistre un chrono sur ce circuit pour afficher la comparaison.</p>:choice==='all'?<>
          <div className="personal-stats"><div><small>Mon meilleur tour</small><strong>{displayTime(result.userBestLap?.lapTime)}</strong></div><div><small>Classement virtuel</small><strong>{result.totalComparedDrivers?result.virtualRank+' / '+(result.totalComparedDrivers+1):'—'}</strong></div><div><small>Meilleur chrono F1</small><strong>{displayTime(result.referenceFastestF1?.lapTime)}</strong></div></div>
          <p className="personal-hint">Classement indicatif parmi {result.totalComparedDrivers||0} pilote(s).</p>
        </>:opponent?<Duel me={result.userBestLap} opponent={opponent} driver={selectedDriver} account={account}/>:<div className="personal-empty"><p>Mon meilleur tour : <strong>{displayTime(result.userBestLap?.lapTime)}</strong></p><p>Aucun tour disponible pour {selectedDriver?.fullName||driverName(choice)} avec ces filtres.</p></div>}
      </div>
    </div>
    {result&&choice==='all'&&<div className="personal-card"><h2>Comparaison avec tous les pilotes</h2>{comparison.length?<div className="personal-table-wrap"><table><thead><tr><th>Pilote</th><th>Meilleur tour</th><th>Écart avec moi</th></tr></thead><tbody>{comparison.map((d,i)=><tr key={`${d.driverKey}-${i}`}><td><button className="driver-link face-name" onClick={()=>setDriver(d.driverKey)}><Portrait id={d.driverKey}/> {roster.find(p=>p.driverKey===d.driverKey)?.fullName||driverName(d.driverKey)}</button></td><td>{displayTime(d.lapTime)}</td><td>{signed(d.deltaSeconds)} s</td></tr>)}</tbody></table></div>:<p>Aucun tour F1 disponible pour ce circuit et cette saison.</p>}<p className="personal-hint">Écart positif : ton tour est plus lent. Comparaison indicative, sans correction des conditions.</p></div>}
    <div className="personal-card"><h2>Historique de mes chronos {total?`(${total})`:''}</h2>{loading?<p>Chargement…</p>:loadError?<p>Historique indisponible.</p>:history.length?<div className="personal-table-wrap"><table><thead><tr><th>Date</th><th>Temps</th><th>Notes</th><th>Action</th></tr></thead><tbody>{history.map((h,i)=><tr key={h._id||i}><td>{h.createdAt?new Date(h.createdAt).toLocaleDateString('fr-CA'):'—'}</td><td>{displayTime(h.lapTime)} {h.isPersonalBest?'★':''}</td><td>{h.notes||'—'}</td><td><button className="personal-delete" disabled={saving} onClick={()=>remove(h._id)}>Supprimer</button></td></tr>)}</tbody></table></div>:<p className="personal-hint">Aucun chrono enregistré pour ce circuit.</p>}{total>history.length&&<p className="personal-hint">Affichage des {history.length} chronos les plus récents.</p>}</div>
  </section>
}
