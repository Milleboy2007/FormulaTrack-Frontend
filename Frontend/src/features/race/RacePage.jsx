import { useMemo, useState } from 'react';
import { array, raceApi } from '../../api/index.js';
import { sortResults } from '../../lib/analysis.js';
import { circuitLabel, formatRaceDate } from '../../lib/race.js';
import { useRaceCatalog } from '../../hooks/useRaceCatalog.js';
import { useResource } from '../../hooks/useResource.js';
import { DriversContext } from '../../components/drivers-context.js';
import { Footer, Header } from '../../components/layout/Header.jsx';
import { Panel, Section } from '../../components/ui/index.jsx';
import { AdminPage } from '../admin/AdminPage.jsx';
import { AnalyticsPage } from '../analytics/AnalyticsPage.jsx';
import { AtlasPage } from '../atlas/AtlasPage.jsx';
import { Hero, OverviewPage } from '../overview/OverviewPage.jsx';
import { PacePage } from '../pace/PacePage.jsx';
import { Classification } from '../results/Classification.jsx';
import { Positions } from '../results/Positions.jsx';
import { RaceControls } from './RaceControls.jsx';

const MENU = [['overview', 'Accueil'], ['results', 'Classement'], ['analytics', 'Analyses Gold'], ['pace', 'Comparaison'], ['atlas', 'Atlas']];
const ADMIN_TAB = ['admin', 'Admin'];

/** Application connectée : navigation par onglets autour de la course sélectionnée. */
export function RacePage({ profile, logout }) {
  const isAdmin = profile.role === 'admin';
  const [tab, setTab] = useState(isAdmin ? 'admin' : 'overview');
  const [mobile, setMobile] = useState(false);
  const [revision, setRevision] = useState(0);
  const [atlasSync, setAtlasSync] = useState(false);
  const [seasonMode, setSeasonMode] = useState(false);
  const [history, record] = useState([]); // exécutions d'ingestion observées pendant la visite

  const catalog = useRaceCatalog(revision);
  const { active, activeYear, races, titleOf, roster } = catalog;
  const key = active?.sessionKey;

  const gold = useResource(key ? 'gold:' + key : null, signal => raceApi.gold(key, signal), revision);
  const results = useResource(key ? 'results:' + key : null, signal => raceApi.results(key, signal), revision);
  // Les tours (plusieurs pages) ne sont chargés que pour l'onglet Comparaison.
  const laps = useResource(tab === 'pace' && key ? 'laps:' + key : null, signal => raceApi.laps(key, signal), revision);
  const ranking = useMemo(() => sortResults(array(results.data)), [results.data]);

  const title = titleOf(active);
  const circuit = gold.data?.circuit || circuitLabel(title) || 'FormulaTrack';
  const menu = isAdmin ? [...MENU, ADMIN_TAB] : MENU;
  const showControls = tab !== 'admin' && (tab !== 'atlas' || atlasSync);

  function navigate(next) {
    setTab(next);
    setMobile(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return <DriversContext.Provider value={roster}><div className="app">
    <Header menu={menu} tab={tab} onNavigate={navigate} profile={profile} onLogout={logout} mobileOpen={mobile} onToggleMobile={() => setMobile(!mobile)}/>
    <main>
      {tab === 'overview' && <Hero active={active} activeYear={activeYear} circuit={circuit} date={formatRaceDate(active)} onAnalyse={() => navigate('analytics')}/>}
      <div className="content">
        {tab === 'admin' && isAdmin && <AdminPage history={history} record={record}/>}
        {showControls && <RaceControls catalog={catalog} onRefresh={() => setRevision(v => v + 1)}/>}
        {tab === 'atlas' && <AtlasPage current={active} title={title} sync={atlasSync} onSync={setAtlasSync}/>}
        {tab === 'overview' && <OverviewPage active={active} gold={gold} results={results} ranking={ranking} navigate={navigate}/>}
        {tab === 'results' && <><Section title="Classement final" desc={title}/><Panel title="Résultats de course"><Classification key={key} results={ranking} resource={results}/></Panel><Positions key={key} gold={gold.data}/></>}
        {tab === 'analytics' && <AnalyticsPage gold={gold} races={races} activeKey={key} activeYear={activeYear} revision={revision} titleOf={titleOf} onSelectRace={catalog.selectRace} season={seasonMode} setSeason={setSeasonMode}/>}
        {tab === 'pace' && <PacePage title={title} resource={laps} sessionKey={key}/>}
        <Footer/>
      </div>
    </main>
  </div></DriversContext.Provider>;
}
