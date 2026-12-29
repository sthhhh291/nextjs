// Shop capacity (productive hours per day) for the schedule. The hours for a
// normal day are a shop setting, shared by everyone. Hours for single days
// (YYYY-MM-DD), e.g. when a tech is off, are kept in a cookie because the API
// has nowhere to store them, so they only show in the browser they were set in.

export const CAPACITY_COOKIE = "schedule_capacity";

/** The most hours the API accepts. */
export const MAX_CAPACITY = 999.99;

export type CapacitySettings = {
  /** Hours available on a normal day; null until someone sets it. */
  default: number | null;
  /** Hours for specific days, overriding the default. */
  days: Record<string, number>;
};

function isHours(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function parseDayCapacities(
  raw: string | undefined,
): Record<string, number> {
  const days: Record<string, number> = {};
  if (!raw) return days;
  try {
    for (const [day, hours] of Object.entries(JSON.parse(raw)?.days ?? {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isHours(hours)) days[day] = hours;
    }
  } catch {
    // An unreadable cookie counts as no days set.
  }
  return days;
}

/** Capacity for a day, and whether it comes from a day override. */
export function capacityFor(settings: CapacitySettings, day: string) {
  if (day in settings.days) {
    return { hours: settings.days[day], isOverride: true };
  }
  return { hours: settings.default, isOverride: false };
}
