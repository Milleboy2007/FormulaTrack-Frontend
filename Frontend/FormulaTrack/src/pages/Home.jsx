import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const FEATURES = [
  { title: 'Simulateur d’arrêt aux stands', text: 'Estimer la position d’un pilote à la sortie des stands, le trafic et le risque d’undercut.' },
  { title: 'Pilotes, circuits et courses', text: 'Consulter les performances et le résumé des courses passées, à partir des données OpenF1.' },
  { title: 'Favoris et temps personnels', text: 'Suivre ses pilotes et circuits préférés et se comparer aux pilotes professionnels.' },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <section className="page">
      <div className="hero">
        <h1>Analyse les courses de <span>Formule 1</span></h1>
        <p>Les données des courses passées, nettoyées et analysées, pour comprendre ce qui fait la performance.</p>
        <div className="hero-actions">
          {user ? (
            <Link to="/dashboard" className="btn">Ouvrir le dashboard</Link>
          ) : (
            <Link to="/connexion" className="btn">Créer un compte</Link>
          )}
        </div>
      </div>

      <div className="grid">
        {FEATURES.map((f) => (
          <article key={f.title} className="card">
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
