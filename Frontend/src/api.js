const host = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');
export const routes = {
  sessions: '/api/v1/sessions?type=Race',
  drivers: '/api/v1/pilotes',
  grandPrix: '/api/v1/grand-prix',
  results: key => '/api/v1/sessions/'+encodeURIComponent(key)+'/resultats',
  gold: key => '/api/v1/sessions/'+encodeURIComponent(key)+'/gold',
  laps: key => '/api/v1/sessions/'+encodeURIComponent(key)+'/tours',
  status: '/api/v1/data-update/status',
  start: '/api/v1/data-update/start'
};

let jwt='';
export function setToken(value){jwt=value||''}
export function array(value){
  return Array.isArray(value)?value:Array.isArray(value?.data)?value.data:[];
}

async function request(path,signal,method='GET'){
  const token=jwt;
  if(!token)throw Error('Connectez-vous pour accéder aux courses.');
  const r=await fetch(host+path,{signal,method,cache:'no-store',redirect:'error',
    headers:{Accept:'application/json',Authorization:'Bearer '+token}});
  if(!r.ok){
    if(r.status===401 && jwt===token)window.dispatchEvent(new Event('ft-expired'));
    const messages={401:'Session expirée.',403:'Accès refusé.',404:'Données indisponibles pour cette course.',409:'Ingestion déjà en cours.',429:'Limite de requêtes atteinte. Réessayez dans une minute.'};
    throw Error(messages[r.status]||'Erreur du serveur ('+r.status+')');
  }
  return r.json();
}
export async function get(path,signal){
  if(path!==routes.sessions && path!==routes.grandPrix && path!==routes.drivers && !path.endsWith('/tours'))return request(path,signal);
  const url=path+(path.includes('?')?'&':'?')+'limit=100&page=';
  const rows=[];
  for(let page=1;;page++){
    const res=await request(url+page,signal);
    if(Array.isArray(res))return res;
    if(!Array.isArray(res?.data)||!Number.isInteger(res.total))throw Error('Réponse paginée invalide.');
    rows.push(...res.data);
    if(rows.length>=res.total)return rows;
    if(!res.data.length||res.page!==page)throw Error('Résultats incomplets. Actualisez la page.');
  }
}
export const getGrandPrix=signal=>get(routes.grandPrix,signal);
export const startIngestion=()=>request(routes.start,undefined,'POST');
export async function authRequest(action,{values,token,signal}){
  const profile=action==='whoami';
  let response;
  try{
    response=await fetch(host+'/api/v1/auth/'+action,{
      method:profile?'GET':'POST',
      headers:profile?{Authorization:'Bearer '+token}:{'Content-Type':'application/json'},
      body:profile?undefined:JSON.stringify(values),
      signal,cache:'no-store',redirect:'error'
    });
  }catch{throw Error('Le serveur est inaccessible. Réessaie plus tard.')}
  if(!response.ok){
    const message=response.status===429?'Trop de tentatives. Attends une minute.':
      response.status>=500?'Service indisponible. Réessaie plus tard.':
      profile?'Session expirée. Reconnecte-toi.':
      action==='signup'?'Inscription impossible. Vérifie les champs ou connecte-toi avec ton compte.':
      'Courriel ou mot de passe incorrect.';
    throw Object.assign(Error(message),{status:response.status});
  }
  return response.json();
}
