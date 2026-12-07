"use server";

import { CAPACITY_COOKIE, parseCapacity } from "@/lib/capacity";
import { format, subDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

// Set the schedule's capacity. `scope: "default"` sets hours for every day;
// `scope: "day"` sets hours for one day only, and `hours: null` removes that
// day's override so it falls back to the default.
export const saveCapacity = async (input: {
  scope: "default" | "day";
  day?: string;
  hours: number | null;
}): Promise<{ error: string | null }> => {
  const { scope, day, hours } = input;
  if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 1000)) {
    return { error: "Enter a number of hours from 0 to 1000." };
  }
  if (scope === "day" && !(day && /^\d{4}-\d{2}-\d{2}$/.test(day))) {
    return { error: "Invalid day." };
  }

  const cookieStore = await cookies();
  const settings = parseCapacity(cookieStore.get(CAPACITY_COOKIE)?.value);

  if (scope === "default") {
    settings.default = hours;
  } else if (hours === null) {
    delete settings.days[day!];
  } else {
    settings.days[day!] = hours;
  }

  // Drop overrides for days long past so the cookie stays small.
  const cutoff = format(subDays(new Date(), 60), "yyyy-MM-dd");
  for (const key of Object.keys(settings.days)) {
    if (key < cutoff) delete settings.days[key];
  }

  cookieStore.set(CAPACITY_COOKIE, JSON.stringify(settings), {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365 * 5,
  });
  // The schedule shows on its own page and on the home page.
  revalidatePath("/schedule");
  revalidatePath("/");
  return { error: null };
};
