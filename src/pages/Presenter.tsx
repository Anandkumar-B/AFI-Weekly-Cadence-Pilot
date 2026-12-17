import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDB, locationWeek, afiFor } from '../data/store';
import { currentWeekId, fmtDate, fmtDateTime, previousWeekId } from '../lib/dates';
import { tasksForWeek, POINT_TYPES } from '../lib/tasks';
import { Filters, applyFilters, type FilterState } from '../components/Filters';
import { StatusPill } from '../components/Status';
import { TaskTable } from '../components/TaskTable';

const AFI = '__afi__';

export default function Presenter() {
  const db = useDB();
  const [params, setParams] = useSearchParams();
  const [wk, setWk] = useState(currentWeekId());
  const [f, setF] = useState<FilterState>({});
  const locs = useMemo(() => applyFilters(db.locations.filter((l) => l.active), f), [db.locations, f]);
  const slides = [...locs.map((l) => l.code), AFI];
  const current = params.get('loc') && slides.includes(params.get('loc')!) ? params.get('loc')! : slides[0];
  const idx = slides.indexOf(current);
  const go = (i: number) => setParams({ loc: slides[Math.max(0, Math.min(slides.length - 1, i))] });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'SELECT') return;
      if (e.key === 'ArrowRight') go(idx + 1);
      if (e.key === 'ArrowLeft') go(idx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const loc = db.locations.find((l) => l.code === current);
  const weeks = [wk, previousWeekId(wk), previousWeekId(previousWeekId(wk))].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div className="presenter">
      <div className="presenter-bar">
        <Filters locations={db.locations} value={f} onChange={(v) => { setF(v); setParams({}); }} />
        <label className="inline">Week
          <select value={wk} onChange={(e) => setWk(e.target.value)}>
            {[currentWeekId(), ...weeks.filter((w) => w !== currentWeekId())].map((w) => <option key={w} value={w}>{fmtDate(w)}</option>)}
          </select>
        </label>
        <label className="inline">Go to
          <select value={current} onChange={(e) => setParams({ loc: e.target.value })}>
            {locs.map((l) => <option key={l.code} value={l.code}>{l.location}</option>)}
            <option value={AFI}>AFI organization updates</option>
          </select>
        </label>
        <div className="nav-btns">
          <button onClick={() => go(idx - 1)} disabled={idx <= 0}>Previous</button>
          <span className="muted">{idx + 1} / {slides.length}</span>
          <button onClick={() => go(idx + 1)} disabled={idx >= slides.length - 1}>Next</button>
        </div>
      </div>

      {current === AFI ? <AfiSlide weekId={wk} /> : loc && (() => {
        const lw = locationWeek(wk, loc.code);
        const tasks = tasksForWeek(db.tasks, loc.code, wk);
        return (
          <div className="slide">
            <div className="slide-head">
              <div>
                <h2>{loc.location}</h2>
                <p className="muted">{[loc.building, loc.floor, loc.city, loc.state, loc.country].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="right">
                <StatusPill status={lw.status} sentBack={lw.sentBack} />
                {lw.reviewedAt && <div className="muted small">Reviewed {fmtDateTime(lw.reviewedAt)}</div>}
              </div>
            </div>
            {lw.managerComment && <p className="comment">Manager: {lw.managerComment}</p>}
            {POINT_TYPES.map((pt) => (
              <section key={pt}>
                <h3>{pt === 'Key discussion point' ? 'Key discussion points' : pt + 's'}</h3>
                <TaskTable tasks={tasks.filter((t) => t.pointType === pt)} weekId={wk} big />
              </section>
            ))}
          </div>
        );
      })()}
      <p className="muted small">Tip: use the left and right arrow keys to move between locations.</p>
    </div>
  );
}

function AfiSlide({ weekId }: { weekId: string }) {
  const { items, copiedFrom } = afiFor(weekId);
  return (
    <div className="slide">
      <h2>AFI organization updates</h2>
      {copiedFrom && <p className="muted">No updates entered for this week yet; showing {fmtDate(copiedFrom)}.</p>}
      <ol className="afi-list">
        {items.map((a) => <li key={a.id}><strong>{a.title}</strong><p>{a.body}</p></li>)}
      </ol>
    </div>
  );
}
