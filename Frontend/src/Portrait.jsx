import React,{createContext,useContext,useState} from 'react';
import {driverName} from './analysis';
import sources from './photos.json';

export const Drivers=createContext(new Map());
export const DriverClick=createContext(null);
const aliases={'andrea-kimi-antonelli':'kimi-antonelli','alex-albon':'alexander-albon','zhou-guanyu':'guanyu-zhou','sergio-perez-mendoza':'sergio-perez'};
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

export function Portrait({id,large=false}){
 const driver=useContext(Drivers).get(id);
 const key=normalize(id);
 const local=sources[aliases[key]||key];
 const api=driver?.pictureUrl;
 const remote=typeof api==='string'&&/^https:\/\//i.test(api)?api:null;
 const initial=String(driver?.acronym||driverName(id).split(' ').map(w=>w[0]).join('')).slice(0,3).toUpperCase();
 const [failed,mark]=useState([]);
 const src=[local,remote].find(url=>url&&!failed.includes(url));
 return <span className={'portrait'+(large?' portrait-large':'')} aria-hidden="true">
 {src?<img key={src} alt="" src={src} referrerPolicy="no-referrer" className={src===local&&src.endsWith('.webp')?'studio':''} onError={()=>mark(old=>[...old,src])}/>:initial}
 </span>
}
export function FaceName({id,children}){
 const open=useContext(DriverClick);
 return open?<button className="face-name driver-link" onClick={()=>open(id)}><Portrait id={id}/>{children}</button>:<span className="face-name"><Portrait id={id}/>{children}</span>
}
