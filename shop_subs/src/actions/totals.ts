"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { Totals } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// totals area
export const getTotals = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/totals`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch totals:", res.statusText);
    throw new Error("Failed to fetch totals");
  }
  return res.json();
};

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

// create a new totals
export const createTotals = async (formData: FormData) => {
  const sub_estimate_id = Number(formData.get("sub_estimate_id"));
  const description = String(formData.get("description"));
  const hours = Number(formData.get("hours") ?? "");
  const rate = Number(formData.get("rate") ?? "");
  const price = Number(formData.get("price") ?? "");
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  const res = await fetch(`${baseUrl}/totals`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sub_estimate_id,
      description,
      hours,
      rate,
      price,
    }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    return {
      error: errorBody || res.statusText || "Failed to create totals",
      success: false,
      totals: null,
    };
  }
  return { success: true, error: null, totals: await res.json() };
};

// update Totals for a car
export const updateTotals = async (formData: FormData) => {
  const id = formData.get("id");
  const sub_estimate_id = Number(formData.get("sub_estimate_id"));
  const description = String(formData.get("description"));
  const hours = Number(formData.get("hours") ?? "");
  const rate = Number(formData.get("rate") ?? "");
  const price = Number(formData.get("price") ?? "");

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/totals/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id,
      sub_estimate_id,
      description,
      hours,
      rate,
      price,
    }),
  });
  if (!res.ok) {
    const errorBody = await res.text();
    return {
      error: errorBody || res.statusText || "Failed to update totals",
      success: false,
      totals: null,
    };
  }

  return { success: true, error: null, totals: await res.json() };
};

// save car form data (create or update)
export const saveTotals = async (
  prevState: {
    error: string | null;
    success: boolean;
    totals: Totals | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateTotals(formData);
    if (res.success && res.totals) {
      revalidatePath(`/cars/${res.totals.sub_estimate_id}`);
    }
    return res;
  } else {
    const res = await createTotals(formData);
    if (res.success && res.totals) {
      revalidatePath(`/cars/${res.totals.sub_estimate_id}`);
    }
    return res;
  }
};

// delete a car by id
export const deleteTotals = async (id: number, carId: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/totals/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete totals:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete totals (${res.status})`);
  }
  revalidatePath(`/cars/${carId}`);
};
