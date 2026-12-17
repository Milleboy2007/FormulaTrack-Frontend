// Éléments d'interface partagés par toutes les pages.
import { useState } from 'react';
import { Activity, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

export function Empty({ text = 'Aucune donnée disponible pour cette session.' }) {
  return <div className="empty"><Activity size={23}/><span>{text}</span></div>;
}

export function Section({ title, desc }) {
  return <div className="section-head"><h2>{title}</h2>{desc && <p>{desc}</p>}</div>;
}

export function Panel({ title, children, wide = false }) {
  return <section className={'panel ' + (wide ? 'wide' : '')}><div className="panel-heading"><h3>{title}</h3></div>{children}</section>;
}

export function Stat({ label, value, detail }) {
  return <div className="stat"><span>{label}</span><strong className={String(value).length > 17 ? 'stat-word' : ''}>{value}</strong><small>{detail}</small></div>;
}

export function ErrorNote({ error }) {
  return error ? <div className="notice"><AlertCircle size={17}/><span>{error}</span></div> : null;
}

/** Message d'attente, d'erreur ou d'absence de données pour une ressource chargée par useResource. */
export function ResourceNotice({ resource, missing }) {
  if (resource.loading) return <Empty text="Chargement…"/>;
  if (resource.error) return <ErrorNote error={resource.error}/>;
  return <Empty text={missing}/>;
}

const PAGE_SIZE = 10;

/** Pagination locale d'un tableau ; children reçoit les lignes de la page courante. */
export function Pager({ rows, children, label = 'pilote' }) {
  const [page, set] = useState(0);
  const max = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1), p = Math.min(page, max);
  return <>{children(rows.slice(p * PAGE_SIZE, p * PAGE_SIZE + PAGE_SIZE))}
    <div className="pages"><span>{rows.length} {label}{rows.length >= 2 ? 's' : ''}</span>
      <button disabled={!p} aria-label="Page précédente" onClick={() => set(p - 1)}><ChevronLeft size={16}/></button>
      {p + 1} / {max + 1}
      <button disabled={p === max} aria-label="Page suivante" onClick={() => set(p + 1)}><ChevronRight size={16}/></button></div></>;
}
