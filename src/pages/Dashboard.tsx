import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDB, deadlines, isLocked, locationWeek } from '../data/store';
import { currentWeekId, countdown, fmtDate } from '../lib/dates';
import { Filters, applyFilters, type FilterState } from '../components/Filters';
import { StatusPill } from '../components/Status';
import { useAuth, canPresent } from '../auth';
import { useIsMobile } from '../lib/mobile';
import { tasksForWeek, isOverdue } from '../lib/tasks';

export default function Dashboard() {
  const db = useDB();
  const { user } = useAuth();
  const wk = currentWeekId();
  const [f, setF] = useState<FilterState>({});
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const mobile = useIsMobile();
  const dl = deadlines(wk);
  const locked = isLocked(wk, now);
  const locs = applyFilters(db.locations.filter((l) => l.active), f);
  const counts = { green: 0, amber: 0, red: 0 };
  locs.forEach((l) => counts[locationWeek(wk, l.code).status]++);
  const lockMsg = locked ? 'Updates are closed for this week (Wednesday 2 PM IST). They reopen on Thursday.' : null;
  const next = now < dl.submit ? { label: 'Team submissions due', at: dl.submit }
    : now < dl.review ? { label: 'Manager reviews due', at: dl.review }
    : now < dl.lock ? { label: 'Meeting starts', at: dl.lock } : null;

  if (mobile && user?.locationCode) {
    // Mobile: a location user sees only their own location.
    const loc = db.locations.find((l) => l.code === user.locationCode)!;
    const lw = locationWeek(wk, loc.code);
    const tasks = tasksForWeek(db.tasks, loc.code, wk);
    return (
      <div>
        <h2>{loc.location}</h2>
        <p className="muted">{fmtDate(wk)} cadence call</p>
        <div className={`tile tile-${lw.status} tile-big`}>
          <StatusPill status={lw.status} sentBack={lw.sentBack} />
          <div>{lockMsg ?? (next ? `${next.label} in ${countdown(next.at, now)}` : '')}</div>
          {lw.sentBack && <div className="comment warn">Sent back: {lw.managerComment}</div>}
        </div>
        <div className="counts">
          <div className="count plain"><b>{tasks.filter((t) => t.status !== 'Completed').length}</b> Open points</div>
          <div className="count plain"><b>{tasks.filter((t) => t.status === 'On hold').length}</b> On hold</div>
          <div className="count plain"><b>{tasks.filter((t) => isOverdue(t)).length}</b> Overdue</div>
        </div>
        <Link className="button primary block" to="/entry">{locked ? 'View my points' : 'Update my points'}</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Readiness for {fmtDate(wk)} cadence call</h2>
          <p className="muted">{locked ? 'Updates are closed; statuses are locked for the meeting.' : next ? `${next.label} in ${countdown(next.at, now)}` : ''}</p>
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
