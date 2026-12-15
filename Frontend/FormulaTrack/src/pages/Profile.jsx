import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { userApi } from '../services/api';
import Favorites from '../components/Favorites';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', email: '' });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    userApi
      .getOne(user.sub)
      .then((data) => {
        setProfile(data);
        setForm({ name: data.name, email: data.email });
      })
      .catch((e) => setMessage({ type: 'error', text: e.message }));
  }, [user.sub]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const updated = await userApi.update(user.sub, form);
      setProfile(updated);
      setMessage({ type: 'success', text: 'Profil mis à jour.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Supprimer définitivement ton compte ?')) return;
    try {
      await userApi.remove(user.sub);
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  if (!profile && !message) return <p className="state">Chargement…</p>;

  return (
    <section className="page narrow">
      <h1>Mon profil</h1>

      {profile && (
        <div className="card info">
          <p><span>Rôle</span> {profile.role}</p>
          <p><span>Membre depuis</span> {new Date(profile.createdAt).toLocaleDateString('fr-CA')}</p>
        </div>
      )}

      <Favorites />

      <form className="card form" onSubmit={handleSave}>
        <h2>Modifier mes informations</h2>
        <label>
          Nom
          <input name="name" value={form.name} onChange={update} required />
        </label>
        <label>
          Courriel
          <input name="email" type="email" value={form.email} onChange={update} required />
        </label>

        {message && <p className={`alert alert-${message.type}`}>{message.text}</p>}

        <button className="btn" type="submit" disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>

      <div className="card danger">
        <h2>Zone dangereuse</h2>
        <p>La suppression du compte efface aussi tes favoris.</p>
        <button className="btn btn-danger" onClick={handleDelete}>Supprimer mon compte</button>
      </div>
    </section>
  );
}
