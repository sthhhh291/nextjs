import { cache } from "react";
import { getCapacity } from "@/actions/capacity";
import { weekOf, type DayHours } from "@/lib/capacity";

// Read once per page, though the week and the day both need it. The schedule
// still works when it can't be loaded, just with no capacity to compare to.
const loadWeek = cache(async (start: string, end: string) => {
  const days = await getCapacity(start, end).catch(() => []);
  return new Map<string, DayHours>(
    days.map(({ date, hours, is_default, note }) => [
      date,
      { hours: hours ?? null, isOwn: !is_default, note: note ?? null },
    ]),
  );
});

/** Looks up the hours for any day in the same week as `day`. */
export async function getWeekCapacity(day: string) {
  const { start, end } = weekOf(day);
  const week = await loadWeek(start, end);
  return (wanted: string): DayHours =>
    week.get(wanted) ?? { hours: null, isOwn: false, note: null };
}
