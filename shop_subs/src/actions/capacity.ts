"use server";

import { deleteFromApi, sendToApi } from "@/lib/api-save";
import {
  MAX_CAPACITY,
  MAX_CAPACITY_DAYS,
  type DayRange,
} from "@/lib/capacity";
import { differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

type Result = { error: string | null };

async function readCapacity(path: string) {
  const accessToken = (await cookies()).get("access_token")?.value;
  const res = await fetch(`${baseUrl}/capacity/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  // The default is a 404 until someone sets it.
  if (res.status === 404) return null;
  if (!res.ok) {
    console.error("Failed to fetch capacity:", res.status, res.statusText);
    throw new Error("Failed to fetch capacity");
  }
  return res.json();
}

// The hours for every day in a range, both ends included.
export const getCapacity = async (
  start: string,
  end: string,
): Promise<
  {
    date: string;
    hours?: number | null;
    is_default: boolean;
    note?: string | null;
  }[]
> =>
  (await readCapacity(
    `?${new URLSearchParams({ start_date: start, end_date: end })}`,
  )) ?? [];

// The hours for a normal day, or null when they aren't set.
export const getNormalCapacity = async (): Promise<number | null> =>
  (await readCapacity("default"))?.hours ?? null;

const isDay = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  isValid(parseISO(value));

function rangeProblem({ start, end }: DayRange) {
  if (!isDay(start) || !isDay(end)) return "Choose the first and last day.";
  const days = differenceInCalendarDays(parseISO(end), parseISO(start)) + 1;
  if (days < 1) return "The last day can't be before the first.";
  if (days > MAX_CAPACITY_DAYS) return "Choose a year or less.";
  return null;
}

// Sets the hours for a normal day, or for each day in `days`, replacing any
// those days already had.
export const saveCapacity = async (input: {
  hours: number;
  days: DayRange | null;
  note?: string;
}): Promise<Result> => {
  const { hours, days, note } = input;
  if (!Number.isFinite(hours) || hours < 0 || hours > MAX_CAPACITY) {
    return { error: `Enter a number of hours from 0 to ${MAX_CAPACITY}.` };
  }
  const problem = days && rangeProblem(days);
  if (problem) return { error: problem };

  const { error } =
    days ?
      await sendToApi("PUT", "/capacity/overrides", {
        start_date: days.start,
        end_date: days.end,
        hours,
        note: note?.trim() || null,
      })
    : await sendToApi("PUT", "/capacity/default", { hours });
  if (error) return { error };
  revalidatePath("/schedule");
  if (!days) revalidatePath("/admin");
  return { error: null };
};

// Puts each day in the range back to the normal hours.
export const clearCapacity = async (days: DayRange): Promise<Result> => {
  const problem = rangeProblem(days);
  if (problem) return { error: problem };
  const { error } = await deleteFromApi(
    `/capacity/overrides?${new URLSearchParams({ start_date: days.start, end_date: days.end })}`,
  );
  if (error) return { error };
  revalidatePath("/schedule");
  return { error: null };
};
