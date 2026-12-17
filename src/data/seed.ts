import type { DB, Location, User, Task, LocationWeek, AfiUpdate } from '../types';
import { addDays, currentWeekId, previousWeekId, todayIST } from '../lib/dates';

// DEMO DATA ONLY. Site names, cities and people are placeholders, not real Hexaware data.
const L = (code: string, country: string, state: string, city: string, location: string, building: string, floor?: string): Location =>
  ({ code, country, state, city, location, building, floor, active: true });

export const seedLocations: Location[] = [
  // The 14 locations. International sites use the country name for every level.
  L('CHN-ONE', 'India', 'Tamil Nadu', 'Chennai', 'Chennai One', 'Chennai One'),
  L('CHN-FTL', 'India', 'Tamil Nadu', 'Chennai', 'Featherlite', 'Featherlite'),
  L('CBE', 'India', 'Tamil Nadu', 'Coimbatore', 'Coimbatore', 'Coimbatore'),
  L('MLR', 'India', 'Karnataka', 'Mangalore', 'Mangalore', 'Mangalore'),
  L('HYD', 'India', 'Telangana', 'Hyderabad', 'Hyderabad', 'Hyderabad'),
  L('LOMA', 'India', 'Maharashtra', 'Mumbai', 'Loma', 'Loma'),
  L('MBP152', 'India', 'Maharashtra', 'Navi Mumbai', 'MBP 152', 'MBP 152'),
  L('MBP157', 'India', 'Maharashtra', 'Navi Mumbai', 'MBP 157', 'MBP 157'),
  L('PUN', 'India', 'Maharashtra', 'Pune', 'Pune', 'Pune'),
  L('NAG', 'India', 'Maharashtra', 'Nagpur', 'Nagpur', 'Nagpur'),
  L('BHO', 'India', 'Madhya Pradesh', 'Bhopal', 'Bhopal', 'Bhopal'),
  L('PH', 'Philippines', 'Philippines', 'Philippines', 'Philippines', 'Philippines'),
  L('EG', 'Egypt', 'Egypt', 'Egypt', 'Egypt', 'Egypt'),
  L('MX', 'Mexico', 'Mexico', 'Mexico', 'Mexico', 'Mexico'),
];

// Dummy names: location name without spaces + _mgr / _tm, e.g. Chennaione_mgr. Login is not case-sensitive.
const base = (l: Location) => l.location.replace(/\s+/g, '');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const userKey = (l: Location) => base(l).toLowerCase();
const mgrName = (l: Location) => `${/^MBP/i.test(base(l)) ? base(l).toUpperCase() : cap(base(l))}_mgr`;
const tmName = (l: Location) => mgrName(l).replace(/_mgr$/, '_tm');

export const seedUsers: User[] = [
  { username: 'anand', name: 'Anand (Admin)', email: 'admin@example.com', role: 'admin' },
  { username: 'presenter', name: 'Demo Presenter', email: 'presenter@example.com', role: 'presenter' },
  ...seedLocations.flatMap((l): User[] => [
    { username: `${userKey(l)}_mgr`, name: mgrName(l), email: `${userKey(l)}_mgr@example.com`, role: 'manager', locationCode: l.code },
    { username: `${userKey(l)}_tm`, name: tmName(l), email: `${userKey(l)}_tm@example.com`, role: 'member', locationCode: l.code },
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
        createdBy: `${userKey(l)}_tm`,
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
    if (kind !== 'red') Object.assign(base, { submittedBy: `${userKey(l)}_tm`, submittedAt: new Date(Date.now() - 86400000).toISOString() });
    if (kind === 'green') Object.assign(base, { reviewedBy: `${userKey(l)}_mgr`, reviewedAt: new Date(Date.now() - 3600000).toISOString() });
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
    version: 5,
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
