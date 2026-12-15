import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const EMPTY = { name: '', email: '', password: '', confirm: '' };

export default function Auth() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = location.state?.from ?? '/profil';

  if (user) return <Navigate to={destination} replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setForm(EMPTY);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && form.password !== form.confirm) {
      setError('Les mots de passe ne sont pas identiques.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await register({ name: form.name, email: form.email, password: form.password });
      } else {
        await login({ email: form.email, password: form.password });
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page narrow">
      <div className="card">
        <div className="tabs">
          <button className={mode === 'signin' ? 'tab active' : 'tab'} onClick={() => switchMode('signin')}>Connexion</button>
          <button className={mode === 'signup' ? 'tab active' : 'tab'} onClick={() => switchMode('signup')}>Inscription</button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label>
              Nom
              <input name="name" value={form.name} onChange={update} required />
            </label>
          )}
          <label>
            Courriel
            <input name="email" type="email" value={form.email} onChange={update} required />
          </label>
          <label>
            Mot de passe
            <input name="password" type="password" value={form.password} onChange={update} required />
          </label>
          {mode === 'signup' && (
            <label>
              Confirmer le mot de passe
              <input name="confirm" type="password" value={form.confirm} onChange={update} required />
            </label>
          )}

          {error && <p className="alert alert-error">{error}</p>}

          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? 'Envoi…' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}
          </button>
        </form>
      </div>
    </section>
  );
}
