import { useEffect, useState } from 'react';
import { favoritesApi } from '../services/api';

const SECTIONS = [
  {
    key: 'pilotes',
    title: 'Pilotes',
    placeholder: 'ex : max-verstappen',
    inputType: 'text',
    add: favoritesApi.addDriver,
    remove: favoritesApi.removeDriver,
  },
  {
    key: 'circuits',
    title: 'Circuits',
    placeholder: 'ex : 7',
    inputType: 'number',
    add: favoritesApi.addCircuit,
    remove: favoritesApi.removeCircuit,
  },
  {
    key: 'courses',
    title: 'Courses',
    placeholder: 'ex : 9158 (sessionKey)',
    inputType: 'number',
    add: favoritesApi.addRace,
    remove: favoritesApi.removeRace,
  },
];

export default function Favorites() {
  const [favorites, setFavorites] = useState(null);
  const [inputs, setInputs] = useState({ pilotes: '', circuits: '', courses: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    favoritesApi
      .list()
      .then(setFavorites)
      .catch((e) => setError(e.message));
  }, []);

  const run = async (action) => {
    setError('');
    try {
      setFavorites(await action());
    } catch (e) {
      setError(e.message);
    }
  };

  const handleAdd = async (e, section) => {
    e.preventDefault();
    const value = inputs[section.key].trim().toLowerCase();
    if (!value) return;
    await run(() => section.add(value));
    setInputs({ ...inputs, [section.key]: '' });
  };

  return (
    <div className="card">
      <h2>Mes favoris</h2>

      {error && <p className="alert alert-error">{error}</p>}
      {!favorites && !error && <p>Chargement…</p>}

      {favorites &&
        SECTIONS.map((section) => (
          <div key={section.key} className="favorites-section">
            <h3>{section.title}</h3>

            {(favorites[section.key] ?? []).length === 0 ? (
              <p className="empty">Aucun favori pour l’instant.</p>
            ) : (
              <ul className="chips">
                {favorites[section.key].map((item) => (
                  <li key={item} className="chip">
                    {item}
                    <button
                      aria-label={`Retirer ${item}`}
                      onClick={() => run(() => section.remove(item))}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form className="inline-form" onSubmit={(e) => handleAdd(e, section)}>
              <input
                type={section.inputType}
                placeholder={section.placeholder}
                value={inputs[section.key]}
                onChange={(e) => setInputs({ ...inputs, [section.key]: e.target.value })}
              />
              <button className="btn btn-small" type="submit">Ajouter</button>
            </form>
          </div>
        ))}
    </div>
  );
}
