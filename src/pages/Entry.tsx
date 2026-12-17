import { useState } from 'react';
import type { Task, PointType, TaskStatus } from '../types';
import { useDB, saveTask, deleteTask, nextTaskId, submitLocation, locationWeek, isLocked, deadlines } from '../data/store';
import { currentWeekId, fmtDate, fmtDateTime, todayIST } from '../lib/dates';
import { tasksForWeek, updateFor, ageing, isOverdue, POINT_TYPES, STATUSES } from '../lib/tasks';
import { StatusPill } from '../components/Status';
import { useAuth } from '../auth';
import { useIsMobile } from '../lib/mobile';
import { addDays } from '../lib/dates';

export default function Entry() {
  const db = useDB();
  const { user } = useAuth();
  const wk = currentWeekId();
  const isAll = user?.role === 'admin';
  const [code, setCode] = useState(user?.locationCode ?? db.locations[0].code);
  const [editing, setEditing] = useState<Task | null>(null);
  const lw = locationWeek(wk, code);
  const locked = isLocked(wk);
  const mobile = useIsMobile();
  const [range, setRange] = useState<'month' | 'all'>(mobile ? 'month' : 'all');
  const monthEnd = addDays(todayIST(), 30);
  const weekTasks = tasksForWeek(db.tasks, code, wk);
  // "Next 30 days": points due within the coming month, plus anything overdue, on hold or without a target.
  const tasks = range === 'all' ? weekTasks : weekTasks.filter((t) => !t.targetDate || t.targetDate <= monthEnd || t.status === 'On hold');
  const loc = db.locations.find((l) => l.code === code)!;
  const pendingCopies = tasks.filter((t) => updateFor(t, wk).copied).length;

  const newTask = (): Task => ({
    id: nextTaskId(), locationCode: code, pointType: 'Highlight', title: '', status: 'Not started',
    startDate: todayIST(), targetDate: '', holds: [], updates: { [wk]: '' }, createdBy: user!.username, createdWeek: wk,
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Weekly points: {loc.location}</h2>
          <p className="muted">For the {fmtDate(wk)} call. Submit by {fmtDateTime(new Date(deadlines(wk).submit).toISOString())}.</p>
        </div>
        <div className="right">
          <StatusPill status={lw.status} sentBack={lw.sentBack} />
          {lw.submittedAt && <div className="muted small">Submitted {fmtDateTime(lw.submittedAt)}</div>}
        </div>
      </div>
      {isAll && (
        <label className="inline">Location
          <select value={code} onChange={(e) => setCode(e.target.value)}>
            {db.locations.map((l) => <option key={l.code} value={l.code}>{l.location}</option>)}
          </select>
        </label>
      )}
      <div className="seg">
        <button className={range === 'month' ? 'on' : ''} onClick={() => setRange('month')}>Next 30 days</button>
        <button className={range === 'all' ? 'on' : ''} onClick={() => setRange('all')}>All points ({weekTasks.length})</button>
      </div>
      {lw.sentBack && <p className="comment warn">Sent back by manager: {lw.managerComment}</p>}
      {locked && <p className="comment">Updates closed at Wednesday 2 PM IST for the meeting. Editing reopens on Thursday.</p>}
      {pendingCopies > 0 && !locked && <p className="muted">{pendingCopies} point(s) still show last week's update. Edit them to give this week's status.</p>}

      <div className="cards">
        {tasks.map((t) => {
          const u = updateFor(t, wk);
          return (
            <div key={t.id} className="card task-card">
              <div className="row-between">
                <span className="tag">{t.pointType}</span>
                <span className={`st st-${t.status.replace(' ', '-').toLowerCase()}`}>{t.status}</span>
              </div>
              <h4>{t.title}</h4>
              {t.buildings && <div className="muted small">{t.buildings}</div>}
              <p className={u.copied ? 'muted italic' : ''}>{u.text || <i className="muted">No update yet</i>}{u.copied && ' (last week)'}</p>
              <div className="muted small">Start {fmtDate(t.startDate)} · Target {fmtDate(t.targetDate)} · Ageing {ageing(t)}d {isOverdue(t) && <b className="overdue">Overdue</b>}</div>
              {!locked && <button onClick={() => setEditing({ ...t, updates: { ...t.updates, [wk]: u.text } })}>Edit</button>}
            </div>
          );
        })}
      </div>
      {!locked && (
        <div className="actions">
          <button onClick={() => setEditing(newTask())}>Add point</button>
          <button className="primary" onClick={() => submitLocation(wk, code, user!.username)}>
            {lw.status === 'red' ? 'Submit for review' : 'Resubmit for review'}
          </button>
        </div>
      )}
      {editing && <TaskEditor task={editing} weekId={wk} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TaskEditor({ task, weekId, onClose }: { task: Task; weekId: string; onClose: () => void }) {
  const [t, setT] = useState<Task>(task);
  const [dep, setDep] = useState('');
  const set = (p: Partial<Task>) => setT((x) => ({ ...x, ...p }));
  const openHold = t.holds.find((h) => !h.to);
  const today = todayIST();

  const changeStatus = (s: TaskStatus) => {
    let holds = t.holds;
    if (s !== 'On hold' && openHold) holds = holds.map((h) => (h === openHold ? { ...h, to: today } : h));
    set({ status: s, holds, completionDate: s === 'Completed' ? t.completionDate || today : undefined });
  };
  const valid = t.title.trim() && t.startDate && t.targetDate && (t.status !== 'On hold' || openHold || dep.trim());

  const save = () => {
    let holds = t.holds;
    if (t.status === 'On hold' && !openHold) holds = [...holds, { id: `H-${Date.now()}`, from: today, dependency: dep.trim() }];
    saveTask({ ...t, holds });
    onClose();
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <h3>{task.title ? 'Edit point' : 'New point'}</h3>
        <label>Point type
          <select value={t.pointType} onChange={(e) => set({ pointType: e.target.value as PointType })}>
            {POINT_TYPES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label>Point<input value={t.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label>Building(s)<input value={t.buildings ?? ''} placeholder="e.g. Chennai One / Featherlite" onChange={(e) => set({ buildings: e.target.value })} /></label>
        <label>This week's update
          <textarea rows={3} value={t.updates[weekId] ?? ''} onChange={(e) => set({ updates: { ...t.updates, [weekId]: e.target.value } })} />
        </label>
        <label>Remarks<input value={t.remarks ?? ''} onChange={(e) => set({ remarks: e.target.value })} /></label>
        <label>Status
          <select value={t.status} onChange={(e) => changeStatus(e.target.value as TaskStatus)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        {t.status === 'On hold' && (openHold
          ? <p className="muted small">On hold since {fmtDate(openHold.from)}: {openHold.dependency}</p>
          : <label>External dependency (required)<input value={dep} onChange={(e) => setDep(e.target.value)} placeholder="e.g. Vendor quote, landlord approval" /></label>)}
        <div className="grid3">
          <label>Start date<input type="date" value={t.startDate} onChange={(e) => set({ startDate: e.target.value })} /></label>
          <label>Target date<input type="date" value={t.targetDate} onChange={(e) => set({ targetDate: e.target.value })} /></label>
          <label>Actual closure date<input type="date" value={t.completionDate ?? ''} disabled={t.status !== 'Completed'} onChange={(e) => set({ completionDate: e.target.value || undefined })} /></label>
        </div>
        {t.holds.length > 0 && (
          <div className="muted small">Hold history: {t.holds.map((h) => `${fmtDate(h.from)} to ${h.to ? fmtDate(h.to) : 'now'} (${h.dependency})`).join('; ')}</div>
        )}
        <div className="actions">
          {task.title && <button className="danger" onClick={() => { if (confirm('Delete this point?')) { deleteTask(t.id); onClose(); } }}>Delete</button>}
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!valid} onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}
