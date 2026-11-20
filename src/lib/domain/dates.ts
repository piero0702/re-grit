// Date helpers working on "YYYY-MM-DD" keys (local calendar days, no time zone drift).

export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function makeKey(y: number, m: number, d: number): DateKey {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function parseKey(key: DateKey): { y: number; m: number; d: number } {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

function toUTC(key: DateKey): number {
  const { y, m, d } = parseKey(key);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): DateKey {
  const dt = new Date(ms);
  return makeKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** Today's key in the given IANA time zone (defaults to the device's zone). */
export function todayKey(timeZone?: string, now: Date = new Date()): DateKey {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Current "HH:MM" (24h) in the given time zone. */
export function nowHHMM(timeZone?: string, now: Date = new Date()): string {
  const s = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  return s;
}

export function addDays(key: DateKey, n: number): DateKey {
  return fromUTC(toUTC(key) + n * 86_400_000);
}

/** b - a in days. */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonths(key: DateKey, n: number): DateKey {
  const { y, m, d } = parseKey(key);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return makeKey(ny, nm, Math.min(d, daysInMonth(ny, nm)));
}

/** b - a in whole calendar months. */
export function diffMonths(a: DateKey, b: DateKey): number {
  const pa = parseKey(a);
  const pb = parseKey(b);
  return (pb.y - pa.y) * 12 + (pb.m - pa.m);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(key: DateKey): number {
  return new Date(toUTC(key)).getUTCDay();
}

/** Monday-based start of week. */
export function startOfWeek(key: DateKey): DateKey {
  const wd = weekday(key);
  return addDays(key, -((wd + 6) % 7));
}

export function startOfMonth(key: DateKey): DateKey {
  const { y, m } = parseKey(key);
  return makeKey(y, m, 1);
}

export function endOfMonth(key: DateKey): DateKey {
  const { y, m } = parseKey(key);
  return makeKey(y, m, daysInMonth(y, m));
}

export function minKey(a: DateKey, b: DateKey): DateKey {
  return a < b ? a : b;
}

export function maxKey(a: DateKey, b: DateKey): DateKey {
  return a > b ? a : b;
}

/** Inclusive range of keys. */
export function eachDay(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}
