import { useState } from 'react';
import { useDB, locationWeek, approveLocation, sendBackLocation, isLocked } from '../data/store';
import { currentWeekId, fmtDate, fmtDateTime, previousWeekId } from '../lib/dates';
import { tasksForWeek, updateFor, POINT_TYPES } from '../lib/tasks';
import { StatusPill } from '../components/Status';
import { TaskTable } from '../components/TaskTable';
import { useAuth } from '../auth';

export default function Review() {
  const db = useDB();
  const { user } = useAuth();
  const wk = currentWeekId();
  const prev = previousWeekId(wk);
  const mine = user?.role === 'manager' ? db.locations.filter((l) => l.code === user.locationCode) : db.locations;
  const [code, setCode] = useState(mine[0].code);
  const [comment, setComment] = useState('');
  const lw = locationWeek(wk, code);
  const tasks = tasksForWeek(db.tasks, code, wk);
  const changed = tasks.filter((t) => updateFor(t, wk).text !== updateFor(t, prev).text || t.createdWeek === wk).length;
  const locked = isLocked(wk);
  const loc = db.locations.find((l) => l.code === code)!;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Review: {loc.location}</h2>
          <p className="muted">{fmtDate(wk)} call · {changed} of {tasks.length} points changed since last week</p>
        </div>
        <div className="right">
          <StatusPill status={lw.status} sentBack={lw.sentBack} />
          {lw.submittedAt && <div className="muted small">Submitted {fmtDateTime(lw.submittedAt)} by {lw.submittedBy}</div>}
        </div>
      </div>
      {mine.length > 1 && (
        <label className="inline">Location
          <select value={code} onChange={(e) => setCode(e.target.value)}>
            {mine.map((l) => <option key={l.code} value={l.code}>{l.location} ({locationWeek(wk, l.code).status})</option>)}
          </select>
        </label>
      )}
      {POINT_TYPES.map((pt) => (
        <section key={pt}>
          <h3>{pt}</h3>
          <TaskTable tasks={tasks.filter((t) => t.pointType === pt)} weekId={wk} />
        </section>
      ))}
      {lw.status === 'red' && <p className="comment">The team has not submitted this week's points yet.</p>}
      {lw.status !== 'red' && !locked && (
        <div className="card review-box">
          <label>Comment (required to send back)<textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
          <div className="actions">
            <button disabled={!comment.trim()} onClick={() => { sendBackLocation(wk, code, user!.username, comment.trim()); setComment(''); }}>Send back</button>
            <button className="primary" onClick={() => { approveLocation(wk, code, user!.username, comment.trim()); setComment(''); }}>Approve</button>
          </div>
        </div>
      )}
    </div>
  );
}
