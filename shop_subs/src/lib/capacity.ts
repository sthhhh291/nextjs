import { addDays, format, parseISO, startOfWeek } from "date-fns";

// Shop capacity (productive hours per day) for the schedule. The API keeps the
// hours for a normal day, and different hours for any day that needs them,
// e.g. when a tech is off. Only admins can change them.

/** The most hours the API accepts. */
export const MAX_CAPACITY = 999.99;
/** The most days the API changes at once. */
export const MAX_CAPACITY_DAYS = 366;

export type DayHours = {
  /** Hours available; null when none are set. */
  hours: number | null;
  /** Whether the day has its own hours instead of the normal ones. */
  isOwn: boolean;
  /** Why the day differs, e.g. "Vacation". */
  note: string | null;
};

export type DayRange = { start: string; end: string };

const toDay = (date: Date) => format(date, "yyyy-MM-dd");

/** The week a day is in, Sunday to Saturday. */
export function weekOf(day: string): DayRange {
  const start = startOfWeek(parseISO(day));
  return { start: toDay(start), end: toDay(addDays(start, 6)) };
}

/** Monday to Friday of the week a day is in. */
export function workWeekOf(day: string): DayRange {
  const start = startOfWeek(parseISO(day));
  return { start: toDay(addDays(start, 1)), end: toDay(addDays(start, 5)) };
}
