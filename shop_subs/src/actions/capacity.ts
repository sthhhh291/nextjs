"use server";

import { getadmin } from "@/actions/admin";
import { sendToApi } from "@/lib/api-save";
import {
  CAPACITY_COOKIE,
  MAX_CAPACITY,
  parseDayCapacities,
} from "@/lib/capacity";
import type { Admin } from "@/types";
import { format, subDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

type Result = { error: string | null };

// Sets the shop's hours for every day. Sends the other shop settings along
// unchanged, so they can't be lost.
async function saveDefault(hours: number): Promise<Result> {
  let admin: Admin | null;
  try {
    admin = await getadmin();
  } catch {
    return { error: "Couldn't load the shop settings. Try again." };
  }
  if (!admin) return { error: "Fill in the shop settings first." };
  const { tax_rate, labor_rate, shop_fees_percent, shop_fees_limit } = admin;
  const { error } = await sendToApi<Admin>("PUT", "/admin/", {
    tax_rate,
    labor_rate,
    shop_fees_percent,
    shop_fees_limit,
    daily_capacity_hours: hours,
  });
  if (error) return { error };
  revalidatePath("/admin");
  return { error: null };
}

// Set the schedule's capacity. `scope: "default"` sets hours for every day, for
// everyone; `scope: "day"` sets hours for one day in this browser, and
// `hours: null` removes them so the day falls back to the default.
export const saveCapacity = async (
  input:
    | { scope: "default"; hours: number }
    | { scope: "day"; day: string; hours: number | null },
): Promise<Result> => {
  const { scope, hours } = input;
  if (
    hours !== null &&
    (!Number.isFinite(hours) || hours < 0 || hours > MAX_CAPACITY)
  ) {
    return { error: `Enter a number of hours from 0 to ${MAX_CAPACITY}.` };
  }

  if (scope === "default") {
    if (hours === null) return { error: "Enter a number of hours." };
    const result = await saveDefault(hours);
    if (!result.error) revalidatePath("/schedule");
    return result;
  }

  const { day } = input;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Invalid day." };
  const cookieStore = await cookies();
  const days = parseDayCapacities(cookieStore.get(CAPACITY_COOKIE)?.value);
  if (hours === null) delete days[day];
  else days[day] = hours;

  // Drop days long past so the cookie stays small.
  const cutoff = format(subDays(new Date(), 60), "yyyy-MM-dd");
  for (const key of Object.keys(days)) {
    if (key < cutoff) delete days[key];
  }

  cookieStore.set(CAPACITY_COOKIE, JSON.stringify({ days }), {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365 * 5,
  });
  revalidatePath("/schedule");
  return { error: null };
};
