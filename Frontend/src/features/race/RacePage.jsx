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
import { DriversPage } from '../drivers/DriversPage.jsx';
import { FavoritesProvider } from '../favorites/FavoritesProvider.jsx';
import { Hero, OverviewPage } from '../overview/OverviewPage.jsx';
import { PacePage } from '../pace/PacePage.jsx';
import { Classification } from '../results/Classification.jsx';
import { Positions } from '../results/Positions.jsx';
import { RaceTimeline } from '../results/RaceTimeline.jsx';
import { SpacePage } from '../space/SpacePage.jsx';
import { RaceControls } from './RaceControls.jsx';

const MENU = [['overview', 'Accueil'], ['results', 'Classement'], ['analytics', 'Analyses Gold'], ['pace', 'Comparaison'], ['drivers', 'Pilotes'], ['atlas', 'Atlas'], ['space', 'Mon espace']];
const ADMIN_TAB = ['admin', 'Admin'];
/** Onglets qui n'affichent pas la barre de sélection de course. */
const WITHOUT_CONTROLS = new Set(['admin', 'space', 'drivers']);

/** Application connectée : navigation par onglets autour de la course sélectionnée. */
export function RacePage({ profile, logout }) {
  const isAdmin = profile.role === 'admin';
  const [tab, setTab] = useState(isAdmin ? 'admin' : 'overview');
  const [mobile, setMobile] = useState(false);
  const [revision, setRevision] = useState(0);
  const [atlasSync, setAtlasSync] = useState(false);
  const [seasonMode, setSeasonMode] = useState(false);
  const [spaceView, setSpaceView] = useState('favorites');
  const [adminView, setAdminView] = useState('ingestion');
  const [driverKey, setDriverKey] = useState(null); // fiche ouverte dans l'onglet Pilotes
  const [history, record] = useState([]); // exécutions d'ingestion observées pendant la visite

  const catalog = useRaceCatalog(revision);
  const { active, activeYear, races, titleOf, roster, circuits } = catalog;
  const key = active?.sessionKey;

  // Ressources de la course sélectionnée, chargées seulement pour les onglets qui les affichent.
  const gold = useResource(key ? 'gold:' + key : null, signal => raceApi.gold(key, signal), revision);
  const results = useResource(key ? 'results:' + key : null, signal => raceApi.results(key, signal), revision);
  const summary = useResource(tab === 'overview' && key ? 'summary:' + key : null, signal => raceApi.summary(key, signal), revision);
  const events = useResource(tab === 'results' && key ? 'events:' + key : null, signal => raceApi.events(key, signal), revision);
  const ranking = useMemo(() => sortResults(array(results.data)), [results.data]);
  const paceDrivers = useMemo(() => [...new Set(ranking.map(r => r.driverKey).filter(Boolean))].sort(), [ranking]);

  const title = titleOf(active);
  const circuit = gold.data?.circuit || circuitLabel(title) || 'FormulaTrack';
  const menu = isAdmin ? [...MENU, ADMIN_TAB] : MENU;
  const showControls = !WITHOUT_CONTROLS.has(tab) && (tab !== 'atlas' || atlasSync);

  function navigate(next) {
    if (next === 'drivers' && tab === 'drivers') setDriverKey(null); // second clic : retour à la liste
    setTab(next);
    setMobile(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDriver(key) {
    setDriverKey(key);
    navigate('drivers');
  }

  function openRace(session) {
    catalog.openRace(session);
    navigate('overview');
  }

  return <DriversContext.Provider value={roster}><FavoritesProvider><div className="app">
    <Header menu={menu} tab={tab} onNavigate={navigate} profile={profile} onLogout={logout} mobileOpen={mobile} onToggleMobile={() => setMobile(!mobile)}/>
    <main>
      {tab === 'overview' && <Hero active={active} activeYear={activeYear} circuit={circuit} date={formatRaceDate(active)} onAnalyse={() => navigate('analytics')}/>}
      <div className="content">
        {tab === 'admin' && isAdmin && <AdminPage history={history} record={record} view={adminView} onViewChange={setAdminView} currentUserId={profile.sub}/>}
        {tab === 'space' && <SpacePage view={spaceView} onViewChange={setSpaceView} catalog={catalog} onOpenRace={openRace} onOpenDriver={openDriver}/>}
        {tab === 'drivers' && <DriversPage resource={catalog.drivers} selected={driverKey} onSelect={setDriverKey}/>}
        {showControls && <RaceControls catalog={catalog} onRefresh={() => setRevision(v => v + 1)}/>}
        {tab === 'atlas' && <AtlasPage current={active} title={title} sync={atlasSync} onSync={setAtlasSync}/>}
        {tab === 'overview' && <OverviewPage active={active} gold={gold} results={results} ranking={ranking} summary={summary} circuit={circuits.get(active?.circuitKey)} circuitsLoading={catalog.circuitsLoading} navigate={navigate}/>}
        {tab === 'results' && <><Section title="Classement final" desc={title}/><Panel title="Résultats de course"><Classification key={key} results={ranking} resource={results}/></Panel><Positions key={key} gold={gold.data}/><RaceTimeline key={'events:' + key} resource={events}/></>}
        {tab === 'analytics' && <AnalyticsPage gold={gold} races={races} activeKey={key} activeYear={activeYear} revision={revision} titleOf={titleOf} onSelectRace={catalog.selectRace} season={seasonMode} setSeason={setSeasonMode}/>}
        {tab === 'pace' && <PacePage title={title} sessionKey={key} drivers={paceDrivers} loading={results.loading}/>}
        <Footer/>
      </div>
    </main>
  </div></FavoritesProvider></DriversContext.Provider>;
}
