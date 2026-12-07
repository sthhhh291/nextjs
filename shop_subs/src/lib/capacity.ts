// Shop capacity (productive hours per day) for the schedule. Kept in a cookie
// because the API has nowhere to store it: a default for every day, plus
// overrides for individual days (YYYY-MM-DD), e.g. when a tech is off.

export const CAPACITY_COOKIE = "schedule_capacity";

export type CapacitySettings = {
  /** Hours available on a normal day; null until someone sets it. */
  default: number | null;
  /** Hours for specific days, overriding the default. */
  days: Record<string, number>;
};

function isHours(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function parseCapacity(raw: string | undefined): CapacitySettings {
  const empty: CapacitySettings = { default: null, days: {} };
  if (!raw) return empty;
  try {
    const data = JSON.parse(raw);
    const days: Record<string, number> = {};
    if (data && typeof data.days === "object") {
      for (const [day, hours] of Object.entries(data.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isHours(hours)) days[day] = hours;
      }
    }
    return { default: isHours(data?.default) ? data.default : null, days };
  } catch {
    return empty;
  }
}

/** Capacity for a day, and whether it comes from a day override. */
export function capacityFor(settings: CapacitySettings, day: string) {
  if (day in settings.days) {
    return { hours: settings.days[day], isOverride: true };
  }
  return { hours: settings.default, isOverride: false };
}
