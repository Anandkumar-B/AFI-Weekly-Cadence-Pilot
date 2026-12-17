import { useSyncExternalStore } from 'react';
import type { DB, Task, LocationWeek, AfiUpdate, RAG, Location } from '../types';
import { buildSeed } from './seed';
import { addDays, istInstant, previousWeekId } from '../lib/dates';

// Demo mode keeps all data in this browser (localStorage). The Supabase version replaces this file's
// load/save with database calls; the screens stay the same.
const KEY = 'afi-cadence-demo-v1';
let db: DB = load();
const listeners = new Set<() => void>();

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as DB;
      // Location list changed in v4: start the demo data fresh.
      if (saved.version >= 4) return saved;
    }
  } catch { /* ignore */ }
  const fresh = buildSeed();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

function commit(next: DB) {
  db = next;
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}

export function useDB(): DB {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => db);
}

export function getDB(): DB { return db; }

export function resetDemo() { localStorage.removeItem(KEY); commit(buildSeed()); }

// ---- week timing ----
export function deadlines(weekId: string, s = db.settings) {
  return {
    submit: istInstant(addDays(weekId, s.submitDue.day), s.submitDue.time),
    review: istInstant(addDays(weekId, s.reviewDue.day), s.reviewDue.time),
    lock: istInstant(weekId, s.lockTime),
    meetingEnd: istInstant(weekId, s.meetingEnd),
  };
}

export function isLocked(weekId: string, now = Date.now()): boolean {
  return now >= deadlines(weekId).lock;
}

export function locationWeek(weekId: string, code: string): LocationWeek {
  return db.locationWeeks.find((x) => x.weekId === weekId && x.locationCode === code) ?? { weekId, locationCode: code, status: 'red' };
}

export function statusOf(weekId: string, code: string): RAG {
  return locationWeek(weekId, code).status;
}

function upsertLW(lw: LocationWeek) {
  const rest = db.locationWeeks.filter((x) => !(x.weekId === lw.weekId && x.locationCode === lw.locationCode));
  commit({ ...db, locationWeeks: [...rest, lw] });
}

// ---- mutations ----
export function saveTask(t: Task) {
  const exists = db.tasks.some((x) => x.id === t.id);
  commit({ ...db, tasks: exists ? db.tasks.map((x) => (x.id === t.id ? t : x)) : [...db.tasks, t] });
}

export function deleteTask(id: string) {
  commit({ ...db, tasks: db.tasks.filter((x) => x.id !== id) });
}

export function nextTaskId(): string {
  const max = db.tasks.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, '')) || 0), 0);
  return `T-${String(max + 1).padStart(4, '0')}`;
}

export function submitLocation(weekId: string, code: string, username: string) {
  const lw = locationWeek(weekId, code);
  upsertLW({ ...lw, status: 'amber', submittedBy: username, submittedAt: new Date().toISOString(), sentBack: false, reviewedBy: undefined, reviewedAt: undefined });
}

export function approveLocation(weekId: string, code: string, username: string, comment = '') {
  const lw = locationWeek(weekId, code);
  upsertLW({ ...lw, status: 'green', reviewedBy: username, reviewedAt: new Date().toISOString(), sentBack: false, managerComment: comment });
}

export function sendBackLocation(weekId: string, code: string, username: string, comment: string) {
  const lw = locationWeek(weekId, code);
  upsertLW({ ...lw, status: 'amber', reviewedBy: username, reviewedAt: new Date().toISOString(), sentBack: true, managerComment: comment });
}

export function saveAfi(u: AfiUpdate) {
  const exists = db.afiUpdates.some((x) => x.id === u.id);
  commit({ ...db, afiUpdates: exists ? db.afiUpdates.map((x) => (x.id === u.id ? u : x)) : [...db.afiUpdates, u] });
}

export function deleteAfi(id: string) {
  commit({ ...db, afiUpdates: db.afiUpdates.filter((x) => x.id !== id) });
}

/** AFI updates for a week; if none yet, last week's are offered as a copy. */
export function afiFor(weekId: string): { items: AfiUpdate[]; copiedFrom?: string } {
  const own = db.afiUpdates.filter((x) => x.weekId === weekId);
  if (own.length) return { items: own };
  const prev = previousWeekId(weekId);
  return { items: db.afiUpdates.filter((x) => x.weekId === prev), copiedFrom: prev };
}

export function copyAfiForward(weekId: string) {
  const { items, copiedFrom } = afiFor(weekId);
  if (!copiedFrom) return;
  const stamp = Date.now();
  commit({ ...db, afiUpdates: [...db.afiUpdates, ...items.map((x, i) => ({ ...x, id: `A-${stamp}-${i}`, weekId }))] });
}

export function saveSettings(s: DB['settings']) { commit({ ...db, settings: s }); }

export function saveLocations(locations: Location[]) { commit({ ...db, locations }); }
