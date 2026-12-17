import { DriverList } from './DriverList.jsx';
import { DriverProfile } from './DriverProfile.jsx';

/**
 * Onglet « Pilotes » : recherche puis fiche.
 * Le pilote ouvert (`selected`) est tenu par le parent, pour pouvoir ouvrir une fiche depuis un autre onglet.
 */
export function DriversPage({ resource, selected, onSelect }) {
  return <section className="drivers">
    <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / PILOTES</div><h2>{selected ? 'Fiche pilote' : 'Pilotes'}</h2></div></div>
    {selected
      ? <DriverProfile key={selected} driverKey={selected} onBack={() => onSelect(null)}/>
      : <DriverList resource={resource} onOpen={onSelect}/>}
  </section>;
}
