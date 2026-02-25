const DAY_NAMES_SHORT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const DAY_NAMES_MIN = ["L", "M", "M", "J", "V", "S", "D"];
const MONTH_NAMES = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function startOfWeek(d: Date): Date {
  const r = startOfDay(d);
  const day = r.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  r.setDate(r.getDate() + diff);
  return r;
}

export function endOfWeek(d: Date): Date {
  const s = startOfWeek(d);
  s.setDate(s.getDate() + 7);
  s.setMilliseconds(-1);
  return s;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function addWeeks(d: Date, n: number): Date {
  return addDays(d, n * 7);
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + n);
  return r;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function formatDateRange(start: Date, view: "day" | "week" | "month"): string {
  if (view === "day") {
    return `${start.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
  }
  if (view === "week") {
    const end = addDays(start, 6);
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()} – ${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
    }
    return `${start.getDate()} ${MONTH_NAMES[start.getMonth()].slice(0, 3)}. – ${end.getDate()} ${MONTH_NAMES[end.getMonth()].slice(0, 3)}. ${end.getFullYear()}`;
  }
  return `${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
}

export function getDayNameShort(d: Date): string {
  const i = d.getDay();
  return DAY_NAMES_SHORT[i === 0 ? 6 : i - 1];
}

export function getDayNameMin(index: number): string {
  return DAY_NAMES_MIN[index];
}

export function getMonthName(d: Date): string {
  return MONTH_NAMES[d.getMonth()];
}

export function getCalendarGridDays(month: Date): Date[] {
  const first = startOfMonth(month);
  const gridStart = startOfWeek(first);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(gridStart, i));
  }
  return days;
}

export function toISODateString(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toDatetimeLocalValue(d: Date): string {
  const iso = toISODateString(d);
  const h = d.getHours().toString().padStart(2, "0");
  const min = d.getMinutes().toString().padStart(2, "0");
  return `${iso}T${h}:${min}`;
}

/** Retourne la valeur min pour datetime-local (date/heure actuelle arrondie à la minute) */
export function getDatetimeLocalMin(): string {
  const now = new Date();
  now.setSeconds(0, 0);
  return toDatetimeLocalValue(now);
}
