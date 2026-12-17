import { useState } from 'react';
import { useDB } from '../data/store';
import { currentWeekId, fmtDate, previousWeekId } from '../lib/dates';
import { Filters, applyFilters, type FilterState } from '../components/Filters';
import { exportWeek } from '../lib/export';

export default function Reports() {
  const db = useDB();
  const [f, setF] = useState<FilterState>({});
  const wk0 = currentWeekId();
  const weeks = Array.from({ length: 8 }, (_, i) => { let w = wk0; for (let j = 0; j < i; j++) w = previousWeekId(w); return w; });
  const [wk, setWk] = useState(wk0);
  const locs = applyFilters(db.locations, f);
  return (
    <div>
      <h2>Reports</h2>
      <div className="card">
        <h3>Location-wise Excel export</h3>
        <Filters locations={db.locations} value={f} onChange={setF} />
        <label className="inline">Week
          <select value={wk} onChange={(e) => setWk(e.target.value)}>{weeks.map((w) => <option key={w} value={w}>{fmtDate(w)}</option>)}</select>
        </label>
        <p className="muted">{locs.length} location(s) selected. Each location gets its own sheet.</p>
        <button className="primary" onClick={() => exportWeek(db, locs, wk, locs.length === 1 ? locs[0].code : 'Locations')}>Download Excel</button>
      </div>
      <div className="card">
        <h3>Power BI</h3>
        <p className="muted">Coming in phase 4: a read-only reporting feed Power BI can refresh on a schedule. Until then, the Excel export above can be loaded into Power BI.</p>
      </div>
    </div>
  );
}
