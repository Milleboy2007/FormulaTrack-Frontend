import { ATLAS_BASE_URL, ATLAS_RACE_DASHBOARD_ID, ATLAS_RACE_EMBED_URL } from '../../config.js';
import { Board } from '../../components/Board.jsx';
import { raceUrl } from '../../lib/atlas.js';

const EMBED_URL = ATLAS_RACE_EMBED_URL || ATLAS_BASE_URL + '/embed/dashboards?id=' + ATLAS_RACE_DASHBOARD_ID
  + '&theme=light&autoRefresh=true&maxDataAge=14400&showTitleAndDesc=false&scalingWidth=scale&scalingHeight=fixed';
const PUBLIC_URL = ATLAS_BASE_URL + '/public/dashboards/' + ATLAS_RACE_DASHBOARD_ID;

function embedFor(sessionKey) {
  try { return raceUrl(new URL(EMBED_URL).href, sessionKey); } catch { return null; }
}

/** Tableau MongoDB Charts, global ou filtré sur la course sélectionnée (`sync`). */
export function AtlasPage({ current, title, sync, onSync }) {
  const key = sync ? current?.sessionKey : null;
  const url = embedFor(key);
  const message = !url ? 'Lien Atlas invalide.' : sync && !key ? 'Sélectionnez une course ou revenez à la vue globale.' : '';
  return <div className="atlas-page">
    <div className="track-head"><div><div className="overline"><i className="checker"/> FORMULATRACK / ATLAS</div>
      <h2>Tableau de bord</h2></div>
      <div className="view-switch"><button aria-pressed={!sync} onClick={() => onSync(false)}>Vue globale</button>
        <button aria-pressed={sync} onClick={() => onSync(true)}>Suivre la course</button></div></div>
    <Board name={sync && key ? title : 'Analyses de course'} url={url} message={message}
      title="FormulaTrackPI — Tableau de bord MongoDB Charts" link={PUBLIC_URL}>
      {sync && key ? <span className="session-no">Session {key}</span> : null}
    </Board>
  </div>;
}
