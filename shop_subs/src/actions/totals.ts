"use server";

import { cookies } from "next/headers";
import type { Totals } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// Both days of a range are included. The API reads a plain end date as its
// midnight, which would leave out estimates stored with a time on that day, so
// ask for the end of the day.
const fetchRange = async (path: string, begin: string, end: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(end)) end += "T23:59:59";
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(
    `${baseUrl}${path}?${new URLSearchParams({ begin, end })}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (!res.ok) {
    console.error("Failed to fetch totals by range:", res.statusText);
    throw new Error("Failed to fetch totals by range");
  }
  return res.json();
};

// The sums of all estimates in a range, or null when there are none.
export const getTotalsByRange = async (begin: string, end: string) =>
  fetchRange("/totals/range", begin, end);

// The sums in a range for each employee who has estimates in it. Estimates
// without an employee have a null employee_id.
export const getTotalsByEmployee = async (
  begin: string,
  end: string,
): Promise<(Omit<Totals, "employee_id"> & { employee_id: number | null })[]> =>
  fetchRange("/totals/range/employee", begin, end);

export const getTotalsById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid totals ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/totals/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch totals:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch totals (${res.status})`);
  }

  return res.json();
};
