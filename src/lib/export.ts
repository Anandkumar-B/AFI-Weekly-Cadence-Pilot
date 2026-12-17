import * as XLSX from 'xlsx';
import type { DB, Location } from '../types';
import { ageing, holdDays, isOverdue, tasksForWeek, updateFor } from './tasks';
import { fmtDate } from './dates';
import { statusOf } from '../data/store';
import { ragLabel } from '../components/Status';

function rowsFor(db: DB, locs: Location[], weekId: string) {
  return locs.flatMap((l) =>
    tasksForWeek(db.tasks, l.code, weekId).map((t, i) => ({
      'S.No': i + 1,
      'Location Code': l.code,
      'Building(s)': t.buildings ?? '',
      'Point Type': t.pointType,
      Point: t.title,
      "Status / This Week's Update": updateFor(t, weekId).text,
      'Task Status': t.status,
      'Start Date': fmtDate(t.startDate),
      'Actual Closure Date': fmtDate(t.completionDate),
      'Ageing (days)': ageing(t),
      'Target Date': fmtDate(t.targetDate),
      Remarks: t.remarks ?? '',
      'On-hold Days': holdDays(t),
      Overdue: isOverdue(t) ? 'Yes' : 'No',
      'Meeting Date': fmtDate(weekId),
      'Task ID': t.id,
    })),
  );
}

export function exportWeek(db: DB, locs: Location[], weekId: string, fileLabel: string) {
  const wb = XLSX.utils.book_new();
  const summary = locs.map((l) => ({
    'Location Code': l.code, Country: l.country, State: l.state, City: l.city, Location: l.location,
    Building: l.building, Floor: l.floor ?? '', 'Readiness': ragLabel(statusOf(weekId, l.code)),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'Readiness');
  if (locs.length === 1) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rowsFor(db, locs, weekId)), 'Points');
  } else {
    // One sheet per location, as asked: location-wise report.
    for (const l of locs) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rowsFor(db, [l], weekId)), l.code.slice(0, 31));
    }
  }
  const holds = locs.flatMap((l) => db.tasks.filter((t) => t.locationCode === l.code).flatMap((t) =>
    t.holds.map((h) => ({ 'Task ID': t.id, 'Location Code': l.code, 'Hold From': fmtDate(h.from), 'Hold To': fmtDate(h.to), 'External Dependency': h.dependency }))));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(holds), 'On_Hold');
  XLSX.writeFile(wb, `AFI_Cadence_${fileLabel}_${weekId}.xlsx`);
}
