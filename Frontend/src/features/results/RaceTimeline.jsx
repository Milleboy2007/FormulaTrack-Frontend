import { useMemo, useState } from 'react';
import { array } from '../../api/index.js';
import { driverName } from '../../lib/analysis.js';
import { countByType, eventDetail, EVENT_FILTERS, EVENT_TYPES, sortEvents } from '../../lib/events.js';
import { FaceName } from '../../components/Portrait.jsx';
import { Empty, Pager, Panel, ResourceNotice } from '../../components/ui/index.jsx';

/** Chronologie : arrêts, dépassements et messages de la direction de course (GET /sessions/:key/evenements). */
export function RaceTimeline({ resource }) {
  const [type, setType] = useState('');
  const events = useMemo(() => sortEvents(array(resource.data)), [resource.data]);
  const counts = useMemo(() => countByType(events), [events]);
  const rows = type ? events.filter(e => e.type === type) : events;

  return <Panel title="Chronologie de la course">
    {!events.length ? <ResourceNotice resource={resource} missing="Aucun événement enregistré pour cette course."/> : <>
      <div className="modes">{EVENT_FILTERS.map(([id, label]) => <button key={id} className={type === id ? 'on' : ''} aria-pressed={type === id} onClick={() => setType(id)}>{label} ({counts[id] ?? 0})</button>)}</div>
      {!rows.length ? <Empty text="Aucun événement de ce type."/> : <Pager key={type} rows={rows} label="événement">{page => <div className="table-scroll"><table><thead><tr><th>TOUR</th><th>TYPE</th><th>PILOTE</th><th>DÉTAIL</th></tr></thead><tbody>
        {page.map((e, i) => <tr key={e.eventKey || i}><td>{e.lapNumber ?? '—'}</td><td>{EVENT_TYPES[e.type] || e.type}</td><td className="driver-cell">{e.driverKey ? <FaceName id={e.driverKey}>{driverName(e.driverKey)}</FaceName> : '—'}</td><td className="event-detail">{eventDetail(e)}</td></tr>)}
      </tbody></table></div>}</Pager>}
    </>}
  </Panel>;
}
