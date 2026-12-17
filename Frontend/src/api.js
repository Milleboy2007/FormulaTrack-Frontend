const host = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');
const sessionPath = key => '/api/v1/sessions/' + encodeURIComponent(key);
export const routes = {
  sessions: '/api/v1/sessions?type=Race',
  drivers: '/api/v1/pilotes',
  circuits: '/api/v1/circuits',
  grandPrix: '/api/v1/grand-prix',
  favorites: '/api/v1/user/me/favoris',
  profile: '/api/v1/user/me',
  users: '/api/v1/user',
  results: key => sessionPath(key)+'/resultats',
  gold: key => sessionPath(key)+'/gold',
  laps: key => sessionPath(key)+'/tours',
  events: key => sessionPath(key)+'/evenements',
  summary: key => sessionPath(key)+'/resume',
  comparison: (key,a,b) => sessionPath(key)+'/comparaison?'+new URLSearchParams({pilote1:a,pilote2:b}),
  positions: key => '/api/v1/positions?sessionKey='+encodeURIComponent(key),
  status: '/api/v1/data-update/status',
  start: '/api/v1/data-update/start'
};
let jwt = '';
export function setToken(value){jwt=value||''}
export function array(value){return Array.isArray(value)?value:Array.isArray(value?.data)?value.data:[]}
export async function api(path,{method='GET',body,signal,token=jwt,publicRoute=false}={}){
  if(!token&&!publicRoute)throw Error('Connectez-vous pour accéder aux données.');
  let response;
  try{
    response=await fetch(host+path,{method,signal,cache:'no-store',headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  }catch(error){
    if(error.name==='AbortError')throw error;
    throw Error('Impossible de joindre le backend. Vérifie que le serveur NestJS est démarré.');
  }
  if(!response.ok){
    const messages={401:'Session expirée. Reconnecte-toi.',403:'Accès refusé.',404:'Données introuvables.',409:'Une opération est déjà en cours ou cet élément existe déjà.',429:'Trop de requêtes. Réessaie dans une minute.',502:'Le backend ne répond pas.',503:'Le backend est indisponible.'};
    let detail='';
    try{const data=await response.json();detail=Array.isArray(data.errors)?data.errors.join(', '):Array.isArray(data.message)?data.message.join(', '):data.detail||data.message||''}catch{}
    if(response.status===401&&token&&token===jwt&&typeof window!=='undefined')window.dispatchEvent(new Event('ft-expired'));
    throw Object.assign(Error((response.status===409&&detail?detail:messages[response.status])||detail||'Erreur du serveur ('+response.status+')'),{status:response.status});
  }
  if(response.status===204)return null;
  try{return await response.json()}catch{throw Error('Réponse API invalide. Vérifie le port du backend (3001 par défaut).')}
}
export async function allPages(path,signal){
  let result=[];
  for(let page=1; ;page++){
    const url=path+(path.includes('?')?'&':'?')+'page='+page+'&limit=100';
    const res=await api(url,{signal});
    if(Array.isArray(res))return res;
    if(!Array.isArray(res?.data)||!Number.isInteger(res.total))throw Error('Réponse paginée invalide.');
    result.push(...res.data);
    if(result.length>=res.total)return result;
    if(!res.data.length||res.page!==page)throw Error('Résultats incomplets. Actualise la page.');
  }
}
export function get(path,signal){
  const paged=[routes.sessions,routes.drivers,routes.circuits,routes.grandPrix,routes.users].includes(path)||/\/tours$|\/evenements$|\/positions\?/.test(path);
  return paged?allPages(path,signal):api(path,{signal});
}
export const getGrandPrix=signal=>get(routes.grandPrix,signal);
export const startIngestion=()=>api(routes.start,{method:'POST'});
export const authRequest=(action,{values,token,signal}={})=>api('/api/v1/auth/'+action,{method:action==='whoami'?'GET':'POST',body:values,token:token||'',signal,publicRoute:action!=='whoami'});
export const getUserLapHistory=(circuitKey,signal)=>api('/api/v1/user-laps/me?circuitKey='+encodeURIComponent(circuitKey)+'&limit=20',{signal});
export const saveUserLap=body=>api('/api/v1/user-laps',{method:'POST',body});
export function compareUserLaps(circuitKey,year,driverKey,signal){
  const query=new URLSearchParams();
  if(year)query.set('year',String(year));
  if(driverKey)query.set('driverKey',driverKey);
  const path='/api/v1/user-laps/me/circuits/'+encodeURIComponent(circuitKey)+'/comparaison';
  return api(path+(query.size?'?'+query:''),{signal});
}
export const deleteUserLap=id=>api('/api/v1/user-laps/'+encodeURIComponent(id),{method:'DELETE'});
export const getFavorites=signal=>get(routes.favorites,signal);
export const updateFavorite=(kind,id,active)=>api(routes.favorites+'/'+kind+'/'+encodeURIComponent(id),{method:active?'DELETE':'POST'});
