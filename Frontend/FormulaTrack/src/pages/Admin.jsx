import { useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { userApi } from '../services/api';

const PAGE_SIZE = 10;

export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userApi
      .list()
      .then(setUsers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (target) => {
    if (!window.confirm(`Supprimer le compte de ${target.name} ?`)) return;
    try {
      await userApi.remove(target._id);
      setUsers((list) => list.filter((u) => u._id !== target._id));
    } catch (e) {
      setError(e.message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const visible = users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const admins = users.filter((u) => u.role === 'admin').length;

  if (loading) return <p className="state">Chargement…</p>;

  return (
    <section className="page">
      <h1>Administration</h1>

      <div className="grid kpis">
        <article className="card kpi"><span>Comptes</span><strong>{users.length}</strong></article>
        <article className="card kpi"><span>Administrateurs</span><strong>{admins}</strong></article>
        <article className="card kpi"><span>Utilisateurs</span><strong>{users.length - admins}</strong></article>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Courriel</th>
              <th>Rôle</th>
              <th>Créé le</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td><span className="badge">{u.role}</span></td>
                <td>{new Date(u.createdAt).toLocaleDateString('fr-CA')}</td>
                <td>
                  {u._id !== user.sub && (
                    <button className="btn btn-danger btn-small" onClick={() => handleDelete(u)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination">
          <button className="btn btn-ghost btn-small" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span>Page {page} / {totalPages}</span>
          <button className="btn btn-ghost btn-small" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Suivant</button>
        </div>
      </div>
    </section>
  );
}
