import type { Task } from '../types';
import { ageing, isOverdue, updateFor } from '../lib/tasks';
import { fmtDate } from '../lib/dates';

export function TaskTable({ tasks, weekId, big }: { tasks: Task[]; weekId: string; big?: boolean }) {
  if (!tasks.length) return <p className="muted">No points.</p>;
  return (
    <div className="table-wrap">
      <table className={big ? 'tasks big' : 'tasks'}>
        <thead>
          <tr><th>Point</th><th>This week's update</th><th>Status</th><th>Start</th><th>Target</th><th>Completed</th><th>Ageing</th></tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const open = t.holds.find((h) => !h.to);
            return (
              <tr key={t.id}>
                <td><strong>{t.title}</strong><div className="muted small">{t.id}</div></td>
                <td>{updateFor(t, weekId).text}</td>
                <td>
                  <span className={`st st-${t.status.replace(' ', '-').toLowerCase()}`}>{t.status}</span>
                  {open && <div className="muted small">Waiting on: {open.dependency}</div>}
                </td>
                <td>{fmtDate(t.startDate)}</td>
                <td>{fmtDate(t.targetDate)}</td>
                <td>{fmtDate(t.completionDate)}</td>
                <td className="num">
                  {ageing(t)}d{isOverdue(t) && <div className="overdue">Overdue</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
