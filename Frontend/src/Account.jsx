import React,{useState} from 'react';
import {Eye,EyeOff,ArrowRight} from 'lucide-react';
import {authRequest} from './api.js';

export function Brand(){
  return <div className="brand"><i className="speedmark" aria-hidden="true"/><span>FORMULA<span className="brand-red">TRACK</span></span></div>
}
export function Login({onLogin,expired}){
  const [admin,chooseAdmin]=useState(false);
  const [signup,tab]=useState(false),[visible,show]=useState(false);
  const [error,setError]=useState(expired?'Session expirée. Reconnecte-toi.':''),[busy,wait]=useState(false);
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    values.email=values.email.trim().toLowerCase();
    if(signup && !(values.name=values.name.trim()))return setError('Indique ton nom.');
    wait(true);setError('');
    try{
      const {token}=await authRequest(signup?'signup':'signin',{values});
      if(!token)throw Error('Jeton absent.');
      const profile=await authRequest('whoami',{token});
      if(!profile.email)throw Error('Profil indisponible.');
      if(admin && profile.role!=='admin')throw Error('Ce compte n’a pas accès à l’administration. Choisis Utilisateur pour consulter les courses.');
      onLogin({...profile,token});
    }catch(err){setError(err.message)}
    finally{wait(false)}
  }
  return <main className="gate">
    <section className="poster">
      <Brand/>
      <div><div className="kicker"><i className="checker"/>CHRONOMÉTRAGE &amp; ANALYSE</div>
      <h1>La course,<br/><em>tour par tour.</em></h1></div>
    </section>
    <section className="entry">
      <div className="pass">
        <div className="pass-id"><i/> ACCÈS PADDOCK</div>
        <div role="group" className="login-modes" aria-label="Espace de connexion">
          {[false,true].map(mode=><button type="button" key={String(mode)} disabled={busy} aria-pressed={mode===admin}
            onClick={()=>{chooseAdmin(mode);tab(false);show(false);setError('')}}>{mode?'Administration':'Utilisateur'}</button>)}
        </div>
        <h2>{admin?'Connexion admin':signup?'Créer un compte':'Connexion'}</h2>
        <form onSubmit={submit} key={admin?"admin":String(signup)}>
          {signup&&<label>Nom<input name="name" autoComplete="name" required/></label>}
          <label>Courriel<input type="email" name="email" autoComplete="email" placeholder="nom@exemple.ca" required/></label>
          <label>Mot de passe<span className="password"><input type={visible?'text':'password'} name="password" autoComplete={signup?'new-password':'current-password'} minLength={signup?8:1} maxLength={20} placeholder={signup?'8 à 20 caractères':'••••••••'} required/>
          <button type="button" aria-label={visible?'Masquer le mot de passe':'Afficher le mot de passe'} onClick={()=>show(!visible)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
          {error&&<p className="failed" role="alert">{error}</p>}
          <button className="race-btn" disabled={busy}>{busy?'En cours…':admin?'Accéder au tableau de bord':signup?'Créer mon compte':'Se connecter'}<ArrowRight size={18}/></button>
          {!admin&&<button className="alternate" type="button" disabled={busy} onClick={()=>{show(false);setError('');tab(!signup)}}>{signup?'Déjà un compte ? Se connecter':'Créer un compte'}</button>}
        </form>
        {admin&&<p className="admin-hint">Accès réservé aux comptes administrateurs de FormulaTrack.</p>}
      </div>
    </section>
  </main>
}
