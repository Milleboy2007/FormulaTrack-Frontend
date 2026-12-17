import React,{useEffect,useState} from 'react';
import {ExternalLink,Maximize2,Minimize2,Sun,Moon,ArrowLeftRight,RefreshCw,Clock3} from 'lucide-react';

function Action({label,children,...props}){
 return <button type="button" title={label} aria-label={label} {...props}>{children}</button>
}

export function Board({url,title,link,name,children,message}){
 const [night,setNight]=useState(()=>{try{return localStorage.getItem('ft-theme')!=='light'}catch{return true}});
 const [fit,setFit]=useState(()=>window.innerWidth>=850);
 const [full,expand]=useState(false),[revision,reload]=useState(0);
 const [loaded,ready]=useState('');
 let src='';
 if(url){
   const target=new URL(url);
   target.searchParams.set('theme',night?'dark':'light');
   target.searchParams.set('scalingWidth',fit?'scale':'fixed');
   src=target.href;
 }
 const key=src+'#'+revision;
 useEffect(()=>{
   if(!full)return;
   const old=document.body.style.overflow;
   document.body.style.overflow='hidden';
   const exit=e=>{if(e.key==='Escape')expand(false)};
   window.addEventListener('keydown',exit);
   return ()=>{document.body.style.overflow=old;window.removeEventListener('keydown',exit)};
 },[full]);
 function theme(){
   try{localStorage.setItem('ft-theme',night?'light':'dark')}catch{}
   setNight(!night);
 }
 return <section className={'board'+(full?' cinema':'')} aria-label={name}>
   <div className="board-head">
     <h3>{name}</h3>
     {children}
     <div className="board-actions">
      <Action label={night?'Mode clair':'Mode sombre'} onClick={theme}>{night?<Sun/>:<Moon/>}</Action>
      <Action label={fit?'Largeur originale':'Adapter à la largeur'} aria-pressed={fit} onClick={()=>setFit(!fit)}><ArrowLeftRight/></Action>
      <Action label="Recharger le tableau" onClick={()=>reload(r=>r+1)}><RefreshCw/></Action>
      <Action label={full?'Réduire':'Agrandir'} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Maximize2/>}<span>{full?'Réduire':'Agrandir'}</span></Action>
      <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans Atlas" title="Ouvrir dans Atlas"><ExternalLink/></a>
     </div>
   </div>
   <div className="board-frame">
    {message?<p role="status">{message}</p>:<>
     {loaded!==key&&<div role="status" className="loading-board">Chargement du tableau…</div>}
     <iframe key={key} title={title} src={src} onLoad={()=>ready(key)} allowFullScreen referrerPolicy="no-referrer"/>
    </>}
   </div>
   <div className="board-foot"><span>MongoDB Charts</span><span><Clock3 size={14}/> Cache jusqu’à 4 h</span></div>
 </section>
}
