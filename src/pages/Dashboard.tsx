import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDB, deadlines, isLocked, locationWeek } from '../data/store';
import { currentWeekId, countdown, fmtDate } from '../lib/dates';
import { Filters, applyFilters, type FilterState } from '../components/Filters';
import { StatusPill } from '../components/Status';
import { useAuth, canPresent } from '../auth';

export default function Dashboard() {
  const db = useDB();
  const { user } = useAuth();
  const wk = currentWeekId();
  const [f, setF] = useState<FilterState>({});
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const dl = deadlines(wk);
  const locked = isLocked(wk, now);
  const locs = applyFilters(db.locations.filter((l) => l.active), f);
  const counts = { green: 0, amber: 0, red: 0 };
  locs.forEach((l) => counts[locationWeek(wk, l.code).status]++);
  const next = now < dl.submit ? { label: 'Team submissions due', at: dl.submit }
    : now < dl.review ? { label: 'Manager reviews due', at: dl.review }
    : now < dl.lock ? { label: 'Meeting starts', at: dl.lock } : null;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Readiness for {fmtDate(wk)} cadence call</h2>
          <p className="muted">{locked ? 'Statuses are locked for the meeting.' : next ? `${next.label} in ${countdown(next.at, now)}` : ''}</p>
        </div>
        {canPresent(user) && <Link className="button primary" to="/present">Start presenting</Link>}
      </div>
      <div className="counts">
        <div className="count green"><b>{counts.green}</b> Reviewed</div>
        <div className="count amber"><b>{counts.amber}</b> Not reviewed</div>
        <div className="count red"><b>{counts.red}</b> Not updated</div>
      </div>
      <Filters locations={db.locations} value={f} onChange={setF} />
      <div className="tiles">
        {locs.map((l) => {
          const lw = locationWeek(wk, l.code);
          return (
            <Link key={l.code} to={canPresent(user) ? `/present?loc=${l.code}` : '#'} className={`tile tile-${lw.status}`}>
              <div className="tile-name">{l.location}</div>
              <div className="muted small">{l.city}, {l.country}</div>
              <StatusPill status={lw.status} sentBack={lw.sentBack} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
