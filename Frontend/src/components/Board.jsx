import { useEffect, useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, Sun, Moon, ArrowLeftRight, RefreshCw, Clock3 } from 'lucide-react';

const THEME_KEY = 'ft-theme';

function readNightMode() {
  try { return localStorage.getItem(THEME_KEY) !== 'light'; } catch { return true; }
}

function Action({ label, children, ...props }) {
  return <button type="button" title={label} aria-label={label} {...props}>{children}</button>;
}

/** Applique thème et mise à l'échelle à une URL d'intégration MongoDB Charts. */
function embedSource(url, night, fit) {
  if (!url) return '';
  const target = new URL(url);
  target.searchParams.set('theme', night ? 'dark' : 'light');
  target.searchParams.set('scalingWidth', fit ? 'scale' : 'fixed');
  return target.href;
}

/** Cadre d'un tableau MongoDB Charts avec thème, largeur, rechargement et plein écran. */
export function Board({ url, title, link, name, children, message }) {
  const [night, setNight] = useState(readNightMode);
  const [fit, setFit] = useState(() => window.innerWidth >= 850);
  const [full, expand] = useState(false);
  const [revision, reload] = useState(0);
  const [loaded, ready] = useState('');
  const src = embedSource(url, night, fit);
  const key = src + '#' + revision;

  useEffect(() => {
    if (!full) return undefined;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const exit = e => { if (e.key === 'Escape') expand(false); };
    window.addEventListener('keydown', exit);
    return () => { document.body.style.overflow = old; window.removeEventListener('keydown', exit); };
  }, [full]);

  function toggleTheme() {
    try { localStorage.setItem(THEME_KEY, night ? 'light' : 'dark'); } catch { /* stockage indisponible */ }
    setNight(!night);
  }

  return <section className={'board' + (full ? ' cinema' : '')} aria-label={name}>
    <div className="board-head">
      <h3>{name}</h3>
      {children}
      <div className="board-actions">
        <Action label={night ? 'Mode clair' : 'Mode sombre'} onClick={toggleTheme}>{night ? <Sun/> : <Moon/>}</Action>
        <Action label={fit ? 'Largeur originale' : 'Adapter à la largeur'} aria-pressed={fit} onClick={() => setFit(!fit)}><ArrowLeftRight/></Action>
        <Action label="Recharger le tableau" onClick={() => reload(r => r + 1)}><RefreshCw/></Action>
        <Action label={full ? 'Réduire' : 'Agrandir'} onClick={() => expand(!full)}>{full ? <Minimize2/> : <Maximize2/>}<span>{full ? 'Réduire' : 'Agrandir'}</span></Action>
        <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans Atlas" title="Ouvrir dans Atlas"><ExternalLink/></a>
      </div>
    </div>
    <div className="board-frame">
      {message ? <p role="status">{message}</p> : <>
        {loaded !== key && <div role="status" className="loading-board">Chargement du tableau…</div>}
        <iframe key={key} title={title} src={src} onLoad={() => ready(key)} allowFullScreen referrerPolicy="no-referrer"/>
      </>}
    </div>
    <div className="board-foot"><span>MongoDB Charts</span><span><Clock3 size={14}/> Cache jusqu’à 4 h</span></div>
  </section>;
}
