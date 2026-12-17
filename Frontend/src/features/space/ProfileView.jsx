import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { profileApi } from '../../api/index.js';
import { useAuth } from '../../auth/auth-context.js';
import { useAction } from '../../hooks/useAction.js';
import { useResource } from '../../hooks/useResource.js';
import { ErrorNote, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { readIdentity } from './identity.js';
import { IdentityFields } from './IdentityFields.jsx';

/** Profil de l'utilisateur connecté (GET, PATCH et DELETE /user/me). */
export function ProfileView() {
  const { updateProfile, logout } = useAuth();
  const [revision, setRevision] = useState(0);
  const me = useResource('me', profileApi.get, revision);
  const save = useAction();
  const removal = useAction();
  const [saved, setSaved] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaved('');
    const { values, error } = readIdentity(event.currentTarget);
    if (error) return save.setError(error);
    const user = await save.run(() => profileApi.update(values));
    if (!user) return;
    updateProfile(user);
    setSaved('Profil mis à jour.');
    setRevision(n => n + 1);
  }

  async function deleteAccount() {
    if (!window.confirm('Supprimer définitivement ton compte, tes favoris et tes chronos ? Cette action est irréversible.')) return;
    const done = await removal.run(async () => { await profileApi.remove(); return true; });
    if (done) logout();
  }

  const user = me.data;
  if (!user) return <ResourceNotice resource={me} missing="Profil indisponible."/>;
  return <div className="analysis-grid">
    <Panel title="Mes informations">
      <form onSubmit={submit} key={user.email + user.name}>
        <IdentityFields user={user}/>
        {save.error && <ErrorNote error={save.error}/>}
        {saved && <p className="notice ok" role="status">{saved}</p>}
        <button className="race-btn" disabled={save.busy}>{save.busy ? 'Enregistrement…' : 'Enregistrer'}<ArrowRight size={18}/></button>
      </form>
      <p className="footnote">La modification du mot de passe n’est pas encore offerte par l’API.</p>
    </Panel>
    <Panel title="Mon compte">
      <div className="summary-list">
        <div>Rôle <b>{user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}</b></div>
        <div>Pilotes favoris <b>{user.favoriteDriverKeys?.length ?? 0}</b></div>
        <div>Circuits favoris <b>{user.favoriteCircuitKeys?.length ?? 0}</b></div>
      </div>
      <div className="danger-zone">
        <p>La suppression du compte est définitive.</p>
        <ErrorNote error={removal.error}/>
        <button type="button" className="danger" disabled={removal.busy} onClick={deleteAccount}>{removal.busy ? 'Suppression…' : 'Supprimer mon compte'}</button>
      </div>
    </Panel>
  </div>;
}
