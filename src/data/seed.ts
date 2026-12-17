import type { DB, Location, User, Task, LocationWeek, AfiUpdate } from '../types';
import { addDays, currentWeekId, previousWeekId, todayIST } from '../lib/dates';

// DEMO DATA ONLY. Site names, cities and people are placeholders, not real Hexaware data.
const L = (code: string, country: string, state: string, city: string, location: string, building: string, floor?: string): Location =>
  ({ code, country, state, city, location, building, floor, active: true });

export const seedLocations: Location[] = [
  L('IN-CHN-01', 'India', 'Tamil Nadu', 'Chennai', 'Chennai Site 1', 'Chennai One', 'Floor 3'),
  L('IN-CHN-02', 'India', 'Tamil Nadu', 'Chennai', 'Chennai Site 2', 'Tower B'),
  L('IN-CHN-03', 'India', 'Tamil Nadu', 'Chennai', 'Chennai Site 3', 'Block C', 'Floor 1'),
  L('IN-CBE-01', 'India', 'Tamil Nadu', 'Coimbatore', 'Coimbatore Site 1', 'Building 1'),
  L('IN-BLR-01', 'India', 'Karnataka', 'Bengaluru', 'Bengaluru Site 1', 'Building 1', 'Floor 5'),
  L('IN-BLR-02', 'India', 'Karnataka', 'Bengaluru', 'Bengaluru Site 2', 'Building 2'),
  L('IN-MYS-01', 'India', 'Karnataka', 'Mysuru', 'Mysuru Site 1', 'Building 1'),
  L('IN-MUM-01', 'India', 'Maharashtra', 'Mumbai', 'Mumbai Site 1', 'Building 1', 'Floor 8'),
  L('IN-MUM-02', 'India', 'Maharashtra', 'Navi Mumbai', 'Navi Mumbai Site 1', 'Building 1'),
  L('IN-PUN-01', 'India', 'Maharashtra', 'Pune', 'Pune Site 1', 'Building 1'),
  L('IN-HYD-01', 'India', 'Telangana', 'Hyderabad', 'Hyderabad Site 1', 'Building 1', 'Floor 2'),
  L('IN-NOI-01', 'India', 'Uttar Pradesh', 'Noida', 'Noida Site 1', 'Building 1'),
  L('IN-GGN-01', 'India', 'Haryana', 'Gurugram', 'Gurugram Site 1', 'Building 1'),
  L('IN-KOL-01', 'India', 'West Bengal', 'Kolkata', 'Kolkata Site 1', 'Building 1'),
  L('IN-KOC-01', 'India', 'Kerala', 'Kochi', 'Kochi Site 1', 'Building 1'),
  L('EG-CAI-01', 'Egypt', 'Cairo Governorate', 'Cairo', 'Egypt Site 1', 'Building 1'),
  L('PH-MNL-01', 'Philippines', 'Metro Manila', 'Manila', 'Philippines Site 1', 'Building 1'),
  L('MX-MEX-01', 'Mexico', 'Mexico City', 'Mexico City', 'Mexico Site 1', 'Building 1'),
];

const slug = (code: string) => code.toLowerCase();

export const seedUsers: User[] = [
  { username: 'anand', name: 'Anand (Admin)', email: 'admin@example.com', role: 'admin' },
  { username: 'presenter', name: 'Demo Presenter', email: 'presenter@example.com', role: 'presenter' },
  ...seedLocations.flatMap((l): User[] => [
    { username: `mgr.${slug(l.code)}`, name: `Manager ${l.code}`, email: `mgr.${slug(l.code)}@example.com`, role: 'manager', locationCode: l.code },
    { username: `tm.${slug(l.code)}`, name: `Team member ${l.code}`, email: `tm.${slug(l.code)}@example.com`, role: 'member', locationCode: l.code },
  ]),
];

export const DEMO_PASSWORD = 'demo123';

export function buildSeed(): DB {
  const wk = currentWeekId();
  const prev = previousWeekId(wk);
  const today = todayIST();
  const d = (n: number) => addDays(today, n); // sample dates relative to today
  let n = 0;
  const id = () => `T-${String(++n).padStart(4, '0')}`;

  const samples: Array<Omit<Task, 'id' | 'locationCode' | 'createdBy' | 'holds' | 'updates' | 'createdWeek'> & { hold?: { from: number; dep: string }; upd: string }> = [
    { pointType: 'Highlight', title: 'DG set annual maintenance', status: 'Completed', startDate: d(-20), targetDate: d(-3), completionDate: d(-4), upd: 'AMC visit completed, load test passed' },
    { pointType: 'Lowlight', title: 'Chiller compressor fault', status: 'On hold', startDate: d(-30), targetDate: d(-6), hold: { from: -16, dep: 'Vendor: compressor quote' }, upd: 'Vendor quote awaited; escalated to procurement' },
    { pointType: 'Key discussion point', title: 'Fire NOC renewal', status: 'In progress', startDate: d(-12), targetDate: d(25), upd: 'Documents submitted to department' },
    { pointType: 'Highlight', title: 'Cafeteria refurbishment phase 1', status: 'In progress', startDate: d(-45), targetDate: d(10), upd: 'Civil work 80% done' },
    { pointType: 'Lowlight', title: 'Washroom water leakage, 2nd floor', status: 'Not started', startDate: d(-2), targetDate: d(5), upd: 'Plumber visit scheduled' },
  ];

  const tasks: Task[] = [];
  seedLocations.forEach((l, i) => {
    const picks = samples.filter((_, j) => (i + j) % 2 === 0 || j === 2);
    for (const s of picks) {
      const { hold, upd, ...rest } = s;
      tasks.push({
        ...rest,
        id: id(),
        locationCode: l.code,
        createdBy: `tm.${slug(l.code)}`,
        createdWeek: prev,
        holds: hold ? [{ id: `H-${n}`, from: d(hold.from), dependency: hold.dep }] : [],
        updates: { [prev]: upd },
      });
    }
  });

  // Current week: a demo mix of statuses.
  const locationWeeks: LocationWeek[] = seedLocations.map((l, i) => {
    const kind = i % 6 === 0 ? 'red' : i % 4 === 1 ? 'amber' : 'green';
    const base: LocationWeek = { weekId: wk, locationCode: l.code, status: kind };
    if (kind !== 'red') Object.assign(base, { submittedBy: `tm.${slug(l.code)}`, submittedAt: new Date(Date.now() - 86400000).toISOString() });
    if (kind === 'green') Object.assign(base, { reviewedBy: `mgr.${slug(l.code)}`, reviewedAt: new Date(Date.now() - 3600000).toISOString() });
    return base;
  });
  // Last week: all green, as history.
  seedLocations.forEach((l) => locationWeeks.push({ weekId: prev, locationCode: l.code, status: 'green' }));
  // Copy last week's text forward for locations that already submitted this week.
  for (const t of tasks) {
    const lw = locationWeeks.find((x) => x.weekId === wk && x.locationCode === t.locationCode);
    if (lw && lw.status !== 'red') t.updates[wk] = t.updates[prev] + ' (updated)';
  }

  const afiUpdates: AfiUpdate[] = [
    { id: 'A-1', weekId: wk, title: 'Sample: quarterly facilities audit', body: 'Audit calendar for all sites will be shared next week.' },
    { id: 'A-2', weekId: wk, title: 'Sample: energy saving drive', body: 'Target 5% reduction in HVAC run hours this quarter.' },
  ];

  return {
    version: 2,
    locations: seedLocations,
    users: seedUsers,
    tasks,
    locationWeeks,
    afiUpdates,
    settings: {
      submitDue: { day: -1, time: '18:00' },
      reviewDue: { day: 0, time: '12:00' },
      lockTime: '14:00', // edits close Wed 2 PM IST; meeting at 3 PM
      meetingEnd: '16:00',
    },
  };
}
