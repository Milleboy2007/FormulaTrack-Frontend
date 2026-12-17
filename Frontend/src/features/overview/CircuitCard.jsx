import { circuitName } from '../../lib/race.js';
import { Panel, ResourceNotice } from '../../components/ui/index.jsx';
import { FavoriteButton } from '../favorites/FavoriteButton.jsx';

const CIRCUIT_TYPES = { Permanent: 'Circuit permanent', 'Temporary - Street': 'Circuit urbain', 'Temporary - Road': 'Circuit routier temporaire' };
const safeImage = url => typeof url === 'string' && /^https:\/\//i.test(url) ? url : null;

/** Fiche du circuit de la course sélectionnée (GET /circuits). */
export function CircuitCard({ circuit, circuitKey, loading }) {
  const image = safeImage(circuit?.pictureUrl);
  return <Panel title="Le circuit">
    {circuit ? <div className="circuit-card">
      {image && <img src={image} alt={'Tracé du circuit ' + circuitName(circuit, circuitKey)} referrerPolicy="no-referrer" loading="lazy"/>}
      <div className="circuit-head"><strong>{circuitName(circuit, circuitKey)}</strong><FavoriteButton kind="circuits" value={circuitKey}/></div>
      <div className="summary-list">
        <div>Ville <b>{circuit.location || '—'}</b></div>
        <div>Pays <b>{circuit.countryName || '—'}</b></div>
        <div>Type <b>{CIRCUIT_TYPES[circuit.circuitType] || circuit.circuitType || '—'}</b></div>
      </div>
    </div> : <ResourceNotice resource={{ loading, error: '', data: null }} missing="Fiche du circuit indisponible."/>}
  </Panel>;
}
