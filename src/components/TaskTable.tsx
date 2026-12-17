import type { Task } from '../types';
import { ageing, isOverdue, updateFor } from '../lib/tasks';
import { fmtDate } from '../lib/dates';

export function TaskTable({ tasks, weekId, big }: { tasks: Task[]; weekId: string; big?: boolean }) {
  if (!tasks.length) return <p className="muted">No points.</p>;
  return (
    <div className="table-wrap">
      <table className={big ? 'tasks big' : 'tasks'}>
        <thead>
          <tr><th>#</th><th>Building(s)</th><th>Point</th><th>Status / update</th><th>Start</th><th>Actual closure</th><th>Ageing</th><th>Target</th><th>Remarks</th></tr>
        </thead>
        <tbody>
          {tasks.map((t, i) => {
            const open = t.holds.find((h) => !h.to);
            return (
              <tr key={t.id}>
                <td className="num">{i + 1}</td>
                <td>{t.buildings}</td>
                <td><strong>{t.title}</strong></td>
                <td>
                  {updateFor(t, weekId).text}
                  <div><span className={`st st-${t.status.replace(' ', '-').toLowerCase()}`}>{t.status}</span></div>
                  {open && <div className="muted small">Waiting on: {open.dependency}</div>}
                </td>
                <td>{fmtDate(t.startDate)}</td>
                <td>{fmtDate(t.completionDate)}</td>
                <td className="num">
                  {ageing(t)}d{isOverdue(t) && <div className="overdue">Overdue</div>}
                </td>
                <td>{fmtDate(t.targetDate)}</td>
                <td>{t.remarks}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
