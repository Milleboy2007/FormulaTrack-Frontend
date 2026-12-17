import test from 'node:test';
import assert from 'node:assert/strict';
import {api,authRequest,get,routes,setToken,updateFavorite} from '../src/api.js';

test('Connexion réelle, jeton puis lecture du profil', async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,opt)=>{
    calls.push({url,opt});
    return {ok:true,json:async()=>url.endsWith('signin')?{token:'jwt-test'}:{name:'Test',email:'test@example.com'}};
  });
  const auth=await authRequest('signin',{values:{email:'test@example.com',password:'password'}});
  const user=await authRequest('whoami',{token:auth.token});
  assert.equal(user.name,'Test');
  assert.equal(calls[0].opt.method,'POST');
  assert.equal(calls[1].opt.headers.Authorization,'Bearer jwt-test');
});
test('Favoris persistés par POST et DELETE, sans stockage local',async t=>{
  setToken('jwt-test');
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,opt)=>{
    calls.push([url,opt.method,opt.headers.Authorization]);
    return {ok:true,json:async()=>({pilotes:[],circuits:[],courses:[]})};
  });
  await updateFavorite('pilotes','charles-leclerc',false);
  await updateFavorite('courses',123,true);
  assert.deepEqual(calls,[['/api/v1/user/me/favoris/pilotes/charles-leclerc','POST','Bearer jwt-test'],['/api/v1/user/me/favoris/courses/123','DELETE','Bearer jwt-test']]);
  setToken('');
});
test('Les circuits et les pilotes utilisent toutes les pages',async t=>{
  setToken('jwt-test');
  t.mock.method(globalThis,'fetch',async(url,opt)=>{
    assert.equal(opt.headers.Authorization,'Bearer jwt-test');
    const page=Number(new URL(url,'http://localhost').searchParams.get('page'));
    return {ok:true,json:async()=>({data:Array(page===1?100:1).fill(page),total:101,page})};
  });
  for(const route of [routes.drivers,routes.circuits])assert.equal((await get(route)).length,101);
  setToken('');
});
test('Erreur de validation et réponse vide',async t=>{
  setToken('jwt-test');
  const mocked=t.mock.method(globalThis,'fetch',async()=>({ok:false,status:400,json:async()=>({detail:'Les données envoyées sont invalides',errors:['Nom invalide']})}));
  await assert.rejects(api(routes.profile,{method:'PATCH',body:{name:''}}),/Nom invalide/);
  mocked.mock.mockImplementation(async()=>({ok:true,status:204}));
  assert.equal(await api('/api/v1/user-laps/123',{method:'DELETE'}),null);
  setToken('');
});

import {compareUserLaps} from '../src/api.js';
test('Comparaison de mon chrono avec le pilote choisi et la saison',async t=>{
  setToken('jwt-test');
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,opt)=>{
    calls.push([url,opt.headers.Authorization]);
    return {ok:true,json:async()=>({comparison:[]})};
  });
  await compareUserLaps(9,2025,'charles-leclerc');
  await compareUserLaps(9,undefined,'lando-norris');
  await compareUserLaps(9);
  assert.deepEqual(calls,[
    ['/api/v1/user-laps/me/circuits/9/comparaison?year=2025&driverKey=charles-leclerc','Bearer jwt-test'],
    ['/api/v1/user-laps/me/circuits/9/comparaison?driverKey=lando-norris','Bearer jwt-test'],
    ['/api/v1/user-laps/me/circuits/9/comparaison','Bearer jwt-test']
  ]);
  setToken('');
});
test('La liste admin utilise le jeton et respecte la pagination',async t=>{
  setToken('jwt-admin-test');
  t.mock.method(globalThis,'fetch',async(url,opt)=>{
    assert.equal(opt.headers.Authorization,'Bearer jwt-admin-test');
    const page=Number(new URL(url,'http://localhost').searchParams.get('page'));
    assert.match(url,/^\/api\/v1\/user\?/);
    return {ok:true,json:async()=>({data:Array(page===1?100:1).fill({role:'user'}),page,total:101})};
  });
  assert.equal((await get(routes.users)).length,101);
  setToken('');
});
