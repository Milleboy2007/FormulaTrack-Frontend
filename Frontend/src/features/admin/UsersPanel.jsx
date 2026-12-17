import { useState } from 'react';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { adminApi, array } from '../../api/index.js';
import { useAction } from '../../hooks/useAction.js';
import { useResource } from '../../hooks/useResource.js';
import { Empty, ErrorNote, Pager, Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { readIdentity } from '../space/identity.js';
import { IdentityFields } from '../space/IdentityFields.jsx';
import { filterUsers, plural } from './users.js';

/** Modification du nom et du courriel d'un compte (PATCH /user/:id). */
function EditUser({ user, onDone, onCancel }) {
  const { run, busy, error, setError } = useAction();
  async function submit(event) {
    event.preventDefault();
    const { values, error: invalid } = readIdentity(event.currentTarget);
    if (invalid) return setError(invalid);
    const updated = await run(() => adminApi.updateUser(user._id, values));
    if (updated) onDone(updated);
  }
  return <Panel title={'Modifier · ' + user.name}>
    <form onSubmit={submit} key={user._id}>
      <IdentityFields user={user}/>
      {error && <ErrorNote error={error}/>}
      <div className="form-actions">
        <button className="race-btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}<ArrowRight size={18}/></button>
        <button type="button" className="alternate" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  </Panel>;
}

/** Liste des comptes (GET /user), modification et suppression. */
export function UsersPanel({ currentUserId }) {
  const [revision, setRevision] = useState(0);
  const users = useResource('users', adminApi.users, revision);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const removal = useAction();
  const rows = filterUsers(array(users.data), search);
  const refresh = () => setRevision(n => n + 1);

  async function remove(user) {
    if (!window.confirm('Supprimer définitivement le compte de ' + user.name + ' (' + user.email + ') ?')) return;
    setNotice('');
    const done = await removal.run(async () => { await adminApi.removeUser(user._id); return true; });
    if (done) { setNotice('Compte de ' + user.name + ' supprimé.'); refresh(); }
  }

  return <>
    {editing && <EditUser user={editing} onCancel={() => setEditing(null)} onDone={user => { setEditing(null); setNotice('Compte de ' + user.name + ' mis à jour.'); refresh(); }}/>}
    <Panel title={'Utilisateurs (' + array(users.data).length + ')'}>
      <div className="tools filter-tools">
        <input aria-label="Rechercher un utilisateur" type="search" placeholder="Nom ou courriel" value={search} onChange={e => setSearch(e.target.value)}/>
        <button onClick={refresh}>Actualiser</button>
      </div>
      <ErrorNote error={removal.error}/>
      {notice && <p className="notice ok" role="status">{notice}</p>}
      {!array(users.data).length ? <ResourceNotice resource={users} missing="Aucun utilisateur."/>
        : !rows.length ? <Empty text="Aucun compte ne correspond à cette recherche."/>
        : <Pager key={search} rows={rows} label="compte">{page => <div className="table-scroll"><table><thead><tr><th>NOM</th><th>COURRIEL</th><th>RÔLE</th><th>FAVORIS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {page.map(u => {
            const self = u._id === currentUserId;
            return <tr key={u._id}><td className="driver-cell">{u.name}{self && ' (moi)'}</td><td>{u.email}</td><td>{u.role === 'admin' ? <span className="record">Admin</span> : 'Utilisateur'}</td>
              <td>{[plural(u.favoriteDriverKeys?.length, 'pilote'), plural(u.favoriteCircuitKeys?.length, 'circuit'), plural(u.favoriteSessionKeys?.length, 'course')].join(' · ')}</td>
              <td className="row-actions"><button className="row-action" aria-label={'Modifier ' + u.name} title="Modifier" onClick={() => setEditing(u)}><Pencil size={15}/></button>
                <button className="row-action" disabled={self || removal.busy} aria-label={'Supprimer ' + u.name} title={self ? 'Utilise Mon espace pour supprimer ton propre compte' : 'Supprimer'} onClick={() => remove(u)}><Trash2 size={15}/></button></td></tr>;
          })}
        </tbody></table></div>}</Pager>}
      <p className="footnote">Le backend ne permet pas encore de changer le rôle d’un compte : l’attribution du rôle admin se fait directement dans la base.</p>
    </Panel>
  </>;
}
