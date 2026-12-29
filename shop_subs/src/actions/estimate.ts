"use server";

import { summarizeJob, type JobSummary } from "@/lib/estimate";
import {
  deleteFromApi,
  sendToApi,
  typedNumber,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";
import type { Estimate, EstimateListItem, Sub_estimate } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// The estimate form's fields, or what to fix in them.
const readEstimate = (formData: FormData) => {
  const fields = {
    car_id: Number(formData.get("car_id")),
    employee_id: Number(formData.get("employee_id")),
    date: String(formData.get("date") ?? ""),
    hours: typedNumber(formData.get("hours")),
    mileage: typedNumber(formData.get("mileage")),
    estimate_type: String(formData.get("estimate_type") ?? ""),
    public_notes: String(formData.get("public_notes") ?? "").trim(),
    private_notes: String(formData.get("private_notes") ?? "").trim(),
  };
  const error =
    !fields.date ? "Pick a date."
    : !fields.employee_id ? "Choose an employee."
    : fields.hours === null ? "Enter the hours as a number, such as 1.5."
    : !Number.isInteger(fields.mileage) ?
      "Enter the mileage as a whole number, such as 85000."
    : null;
  return { error, fields };
};

// estimates area
export type EstimateSearchTerms = {
  customer: string;
  car: string;
  job: string;
  labor: string;
  parts: string;
  oil: string;
};

export type EstimateSearchPage = {
  items: EstimateListItem[];
  page: number;
  pages: number;
  total: number;
};

// One page of estimates matching the search terms; blank terms are ignored.
export const searchEstimates = async (
  terms: EstimateSearchTerms,
  page: number = 1,
  size: number = 20,
): Promise<EstimateSearchPage> => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  // The API takes the page size as both `size` and `page_size`, so send both.
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    page_size: String(size),
  });
  const filters = {
    customerTerm: terms.customer,
    carTerm: terms.car,
    subEstimateTerm: terms.job,
    laborTerm: terms.labor,
    partsTerm: terms.parts,
    oilTerm: terms.oil,
  };
  for (const [name, value] of Object.entries(filters)) {
    if (value.trim()) params.set(name, value.trim());
  }

  const res = await fetch(`${baseUrl}/estimates/?${params}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Failed to search estimates:", res.status, res.statusText);
    throw new Error(`Failed to search estimates (${res.status})`);
  }
  const data = await res.json();
  return {
    items: data.items,
    page: Number(data.page) || page,
    pages: Number(data.pages) || 1,
    total: Number(data.total) || 0,
  };
};

// get estimates whose date falls between start and end (YYYY-MM-DD, inclusive)
export const getEstimatesByDateRange = async (
  startDate: string,
  endDate: string,
): Promise<Estimate[]> => {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  if (!isoDate.test(startDate) || !isoDate.test(endDate)) {
    throw new Error("Dates must be in YYYY-MM-DD format");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
    page_size: "200",
  });
  const res = await fetch(`${baseUrl}/estimates/date-range/?${params}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Failed to fetch estimates by date:", res.statusText);
    throw new Error(`Failed to fetch estimates (${res.status})`);
  }
  return res.json();
};

// get single estimate by id
// Null when it doesn't exist.
export const getEstimateById = async (id: number): Promise<Estimate | null> => {
  if (!Number.isInteger(id) || id < 1) return null;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/estimates/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch estimate:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch estimate (${res.status})`);
  }

  return res.json();
};

// create a new estimate
export const createEstimate = async (formData: FormData) => {
  const car_id = Number(formData.get("car_id"));
  if (!Number.isInteger(car_id) || car_id < 1) {
    return { success: false, error: "Choose a vehicle.", estimate: null };
  }
  const { error, fields } = readEstimate(formData);
  if (error) return { success: false, error, estimate: null };
  const { data, ...result } = await sendToApi<Estimate>("POST", "/estimates", fields);
  return { ...result, estimate: data };
};

// update Estimate for a car
export const updateEstimate = async (formData: FormData) => {
  const id = formData.get("id");
  const { error, fields } = readEstimate(formData);
  if (error) return { success: false, error, estimate: null };
  const { data, ...result } = await sendToApi<Estimate>("PUT", `/estimates/${id}`, {
    id,
    ...fields,
  });
  return { ...result, estimate: data };
};

// save car form data (create or update)
export const saveEstimate = async (
  prevState: {
    error: string | null;
    success: boolean;
    estimate: Estimate | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateEstimate(formData);
    if (res.success && res.estimate) {
      revalidatePath(`/cars/${res.estimate.car_id}`);
      revalidatePath("/schedule");
    }
    return res;
  } else {
    const res = await createEstimate(formData);
    if (res.success && res.estimate) {
      revalidatePath(`/cars/${res.estimate.car_id}`);
      revalidatePath("/schedule");
    }
    return res;
  }
};

// Turns an estimate into a repair order, or back. Reads the saved record first
// and sends all of it, so nothing else about the estimate changes, even when
// the page showing it is out of date.
export const setEstimateType = async (
  id: number,
  type: "estimate" | "repair_order",
): Promise<{ error: string | null }> => {
  if (type !== "estimate" && type !== "repair_order") {
    return { error: "Invalid estimate type." };
  }
  if (!(await cookies()).get("access_token")?.value) {
    return { error: SIGN_IN_AGAIN };
  }
  let estimate: Estimate | null;
  try {
    estimate = await getEstimateById(id);
  } catch {
    return { error: "Couldn't load the estimate. Try again." };
  }
  if (!estimate) return { error: "This estimate no longer exists." };

  const { error } = await sendToApi<Estimate>("PUT", `/estimates/${id}`, {
    car_id: estimate.car_id,
    employee_id: estimate.employee_id,
    // The calendar day, as the edit form sends it.
    date: estimate.date.slice(0, 10),
    hours: estimate.hours,
    mileage: estimate.mileage,
    public_notes: estimate.public_notes,
    private_notes: estimate.private_notes,
    estimate_type: type,
  });
  if (error) return { error };
  revalidatePath(`/estimates/${id}`);
  revalidatePath(`/cars/${estimate.car_id}`);
  revalidatePath("/schedule");
  return { error: null };
};

// delete an estimate by id.
export const deleteEstimate = async (
  id: number,
  carId: number,
): Promise<DeleteResult> => {
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid estimate ID." };
  }
  const result = await deleteFromApi(`/estimates/${id}`);
  if (!result.success) return result;
  revalidatePath(`/cars/${carId}`);
  revalidatePath("/schedule");
  return result;
};

// get subs by estimate id
export const getSubsByEstimateId = async (estimateId: number) => {
  if (!Number.isInteger(estimateId) || estimateId < 1) {
    throw new Error("Invalid estimate ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/estimates/${estimateId}/sub-estimates`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch subs:", res.statusText);
    throw new Error("Failed to fetch subs");
  }
  return res.json();
};

export const getTotalsById = async (estimateId: number) => {
  if (!Number.isInteger(estimateId) || estimateId < 1) {
    throw new Error("Invalid estimate ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/estimates/${estimateId}/totals`, {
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

// The total and a short description of each job, for lists of estimates.
export const getEstimateWork = async (
  estimateId: number,
): Promise<{ total: number | null; jobs: JobSummary[] }> => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const items = async (subId: number, kind: "labor" | "parts" | "oil") => {
    const res = await fetch(`${baseUrl}/sub-estimates/${subId}/${kind}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${kind} (${res.status})`);
    }
    return res.json();
  };
  const loadJobs = async () => {
    const subs: Sub_estimate[] = await getSubsByEstimateId(estimateId);
    return Promise.all(
      subs.map(async (sub) => {
        const [labor, parts, oil] = await Promise.all([
          items(sub.id, "labor"),
          items(sub.id, "parts"),
          items(sub.id, "oil"),
        ]);
        return summarizeJob(sub, labor, parts, oil);
      }),
    );
  };
  const [totals, jobs] = await Promise.all([
    getTotalsById(estimateId),
    loadJobs(),
  ]);
  return { total: totals?.grand_total ?? null, jobs };
};

// move an estimate to a different vehicle. Returns an error message instead
// of throwing, because Next.js hides thrown server action errors.
export const changeEstimateCar = async (
  estimateId: number,
  fromCarId: number,
  toCarId: number,
): Promise<{ success: boolean; error: string | null }> => {
  if (!Number.isInteger(estimateId) || estimateId < 1) {
    return { success: false, error: "Invalid estimate ID" };
  }
  if (!Number.isInteger(toCarId) || toCarId < 1) {
    return { success: false, error: "Choose the vehicle." };
  }
  if (toCarId === fromCarId) {
    return { success: false, error: "The estimate is already on this vehicle." };
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    return { success: false, error: SIGN_IN_AGAIN };
  }

  const res = await fetch(`${baseUrl}/estimates/${estimateId}/update_car`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ car_id: toCarId }),
  });
  if (res.status === 401) return { success: false, error: SIGN_IN_AGAIN };
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to change estimate vehicle:", {
      status: res.status,
      body: errorBody,
    });
    return {
      success: false,
      error: `Could not change the vehicle (${res.status}).`,
    };
  }
  revalidatePath(`/estimates/${estimateId}`);
  revalidatePath(`/cars/${fromCarId}`);
  revalidatePath(`/cars/${toCarId}`);
  revalidatePath("/schedule");
  return { success: true, error: null };
};
