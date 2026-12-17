import type { Task } from '../types';
import { daysBetween, todayIST, previousWeekId } from './dates';

export function holdDays(t: Task, today = todayIST()): number {
  const end = t.completionDate && t.completionDate < today ? t.completionDate : today;
  return t.holds.reduce((sum, h) => {
    const to = h.to && h.to < end ? h.to : end;
    return sum + Math.max(0, daysBetween(h.from, to));
  }, 0);
}

/** Ageing = (completion date, or today if open) - start date - on-hold days. Calendar days. */
export function ageing(t: Task, today = todayIST()): number {
  if (!t.startDate) return 0;
  const end = t.completionDate || today;
  return Math.max(0, daysBetween(t.startDate, end) - holdDays(t, today));
}

export function isOverdue(t: Task, today = todayIST()): boolean {
  return t.status !== 'Completed' && !!t.targetDate && today > t.targetDate;
}

export function ageingBand(days: number): string {
  if (days <= 15) return '0-15';
  if (days <= 30) return '16-30';
  if (days <= 60) return '31-60';
  return '60+';
}

/** Tasks that belong in a given meeting week: open ones, plus ones completed since the previous meeting. */
export function tasksForWeek(tasks: Task[], locationCode: string, weekId: string): Task[] {
  const prev = previousWeekId(weekId);
  return tasks.filter(
    (t) =>
      t.locationCode === locationCode &&
      t.createdWeek <= weekId &&
      (t.status !== 'Completed' || (t.completionDate && t.completionDate > prev && t.completionDate <= weekId)),
  );
}

/** This week's update text, falling back to the latest earlier week's text (copy forward). */
export function updateFor(t: Task, weekId: string): { text: string; copied: boolean } {
  if (t.updates[weekId] !== undefined) return { text: t.updates[weekId], copied: false };
  const earlier = Object.keys(t.updates).filter((w) => w < weekId).sort();
  const last = earlier.at(-1);
  return { text: last ? t.updates[last] : '', copied: !!last };
}

export const POINT_TYPES = ['Highlight', 'Lowlight', 'Key discussion point'] as const;
export const STATUSES = ['Not started', 'In progress', 'On hold', 'Completed'] as const;
