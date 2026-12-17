import { Section } from '../../components/ui/index.jsx';
import { GoldPage } from './GoldPage.jsx';
import { SeasonTable } from './SeasonTable.jsx';

/**
 * Onglet « Analyses Gold » : course sélectionnée ou comparaison de la saison.
 * Le mode (`season`) est conservé par le parent pour survivre aux changements d'onglet.
 */
export function AnalyticsPage({ gold, races, activeKey, activeYear, revision, titleOf, onSelectRace, season, setSeason }) {
  return <><Section title="Analyses Gold" desc="Les sept questions de l’analyse Python, pour la course sélectionnée."/><div className="modes"><button className={!season ? 'on' : ''} onClick={() => setSeason(false)}>Course</button><button className={season ? 'on' : ''} onClick={() => setSeason(true)}>Circuits de la saison</button></div>
    {season
      ? <SeasonTable key={activeYear + ':' + revision} races={races} active={activeKey} title={titleOf} select={id => { onSelectRace(id); setSeason(false); }}/>
      : <GoldPage key={activeKey} gold={gold.data} resource={gold}/>}</>;
}
