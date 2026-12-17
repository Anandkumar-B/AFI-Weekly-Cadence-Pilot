// All scheduling is in IST (UTC+05:30), for every location.
const IST_OFFSET_MIN = 330;

export function nowIST(now = new Date()): Date {
  // A Date whose UTC fields read as IST wall-clock time.
  return new Date(now.getTime() + IST_OFFSET_MIN * 60000);
}

export function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function todayIST(): string {
  return ymd(nowIST());
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

/** IST wall-clock date + "HH:MM" -> real instant (ms). */
export function istInstant(dateStr: string, time: string): number {
  return Date.parse(`${dateStr}T${time}:00Z`) - IST_OFFSET_MIN * 60000;
}

/** The meeting Wednesday the app is working towards. Rolls over at Thursday 00:00 IST. */
export function currentWeekId(now = new Date()): string {
  const ist = nowIST(now);
  const dow = ist.getUTCDay(); // 0 Sun .. 3 Wed
  const diff = (3 - dow + 7) % 7; // days until Wednesday (0 on Wed)
  return addDays(ymd(ist), diff);
}

export function previousWeekId(weekId: string): string {
  return addDays(weekId, -7);
}

export function fmtDate(d?: string): string {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}-${m}-${y}`;
}

export function fmtDateTime(iso?: string): string {
  if (!iso) return '';
  const d = nowIST(new Date(iso));
  return `${fmtDate(ymd(d))} ${d.toISOString().slice(11, 16)} IST`;
}

export function countdown(targetMs: number, now = Date.now()): string {
  let s = Math.max(0, Math.floor((targetMs - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}
