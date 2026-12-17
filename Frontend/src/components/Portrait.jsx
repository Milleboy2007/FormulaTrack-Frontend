import { useContext, useState } from 'react';
import { driverName } from '../lib/analysis.js';
import { localPortrait } from '../lib/drivers.js';
import { DriversContext } from './drivers-context.js';

const safeRemote = url => typeof url === 'string' && /^https:\/\//i.test(url) ? url : null;

/**
 * Photo d'un pilote : portrait local, puis pictureUrl de /api/v1/pilotes, puis initiales.
 */
export function Portrait({ id, large = false }) {
  const driver = useContext(DriversContext).get(id);
  const local = localPortrait(id);
  const remote = safeRemote(driver?.pictureUrl);
  const initial = String(driver?.acronym || driverName(id).split(' ').map(w => w[0]).join('')).slice(0, 3).toUpperCase();
  const [failed, mark] = useState([]);
  const src = [local, remote].find(url => url && !failed.includes(url));
  return <span className={'portrait' + (large ? ' portrait-large' : '')} aria-hidden="true">
    {src ? <img key={src} alt="" src={src} referrerPolicy="no-referrer" className={src === local && src.endsWith('.webp') ? 'studio' : ''} onError={() => mark(old => [...old, src])}/> : initial}
  </span>;
}

export function FaceName({ id, children }) {
  return <span className="face-name"><Portrait id={id}/>{children}</span>;
}
