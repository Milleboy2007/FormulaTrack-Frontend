// Exécute le backend develop sans déplacer ni modifier ses sources.
import {existsSync,readFileSync,mkdtempSync,symlinkSync,unlinkSync,rmdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {parseEnv} from 'node:util';
import {spawn,spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('.',import.meta.url));
const backend=resolve(root,'../backend');
const scripts=join(backend,'src/module/data-update/ingestion');
if(!existsSync(join(scripts,'ingestion.py')))throw Error('Placer frontend à côté du dossier backend de FormulaTrack develop.');
const config=join(backend,'.env');
if(!existsSync(config))throw Error('Ajouter backend/.env avec MONGO_URI et JWT_SECRET.');
const env={...process.env,...parseEnv(readFileSync(config,'utf8'))};
if(!env.JWT_SECRET||!env.MONGO_URI)throw Error('Vérifier MONGO_URI et JWT_SECRET dans backend/.env.');
if(!/^mongodb(?:\+srv)?:\/\/[^/]+\/f1app(?:\?|$)/i.test(env.MONGO_URI))throw Error('Le calcul Gold utilise f1app. Indiquer /f1app avant le ? dans MONGO_URI.');
const port=Number(env.PORT||3001);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT invalide');
function npm(...args){
 const r=spawnSync(process.execPath,[process.env.npm_execpath,...args],{cwd:backend,stdio:'inherit'});
 if(r.status!==0)process.exit(r.status||1);
}
if(!existsSync(join(backend,'node_modules/@nestjs/core')))npm('ci');
npm('run','build');
const cwd=mkdtempSync(join(tmpdir(),'formulatrack-'));
const link=join(cwd,'ingestion');
symlinkSync(scripts,link,process.platform==='win32'?'junction':'dir');
if(env.PYTHON_BIN&&env.PYTHON_BIN.match(/[\\/]/))env.PYTHON_BIN=resolve(backend,env.PYTHON_BIN);
// Le frontend (http://localhost:5173) appelle l'API directement : on l'ajoute aux origines CORS du backend.
const origin='http://localhost:5173';
env.CORS_ORIGIN=[...new Set([...(env.CORS_ORIGIN||'').split(',').map(o=>o.trim()).filter(Boolean),origin])].join(',');
const api=spawn(process.execPath,[join(backend,'dist/main.js')],{cwd,env,stdio:'inherit'});
const front=spawn(process.execPath,[join(root,'node_modules/vite/bin/vite.js'),'--strictPort'],{cwd:root,env:{...process.env,VITE_API_URL:'http://localhost:'+port},stdio:'inherit'});
function stop(code=0){
 for(const child of [front,api])if(child.exitCode===null&&!child.killed)child.kill();
 process.exitCode=code||process.exitCode||0;
}
for(const child of [api,front]){child.on('exit',stop);child.on('error',()=>stop(1))}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>stop());
process.on('exit',()=>{try{unlinkSync(link);rmdirSync(cwd)}catch{/* déjà supprimé */}});
