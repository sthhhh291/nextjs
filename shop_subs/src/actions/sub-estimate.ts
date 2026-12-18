"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { Sub_estimate } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// sub estimates area

export const getSubs = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/sub-estimates`, {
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

// get single estimate by id
export const getSubById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid sub ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/sub-estimates/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch sub:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch sub (${res.status})`);
  }

  return res.json();
};

// create a new estimate
export const createSubEstimate = async (formData: FormData) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const estimate_id = formData.get("estimate_id");
  const description = formData.get("description");

  const res = await fetch(`${baseUrl}/sub-estimates`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ estimate_id, description }),
  });

  if (!res.ok) {
    return {
      error: res.statusText || "Failed to create sub",
      success: false,
      sub: null,
    };
  }
  return { success: true, error: null, sub: await res.json() };
};

// update Estimate for a car
export const updateSubEstimate = async (formData: FormData) => {
  const id = formData.get("id");
  const estimate_id = formData.get("estimate_id");
  const description = formData.get("description");
  // Sent back unchanged so editing the description never resets whether the
  // job prints. Left out when the form didn't include it.
  const isActive = formData.get("is_active");

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/sub-estimates/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id,
      estimate_id,
      description,
      ...(isActive !== null ? { is_active: isActive === "true" } : {}),
    }),
  });
  if (!res.ok) {
    return {
      error: res.statusText || "Failed to update sub",
      success: false,
      sub: null,
    };
  }

  return { success: true, error: null, sub: await res.json() };
};

// save car form data (create or update)
export const saveSubEstimate = async (
  prevState: {
    error: string | null;
    success: boolean;
    sub: Sub_estimate | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateSubEstimate(formData);
    if (res.success && res.sub) {
      revalidatePath(`/estimates/${res.sub.estimate_id}`);
    }
    return res;
  } else {
    const res = await createSubEstimate(formData);
    if (res.success && res.sub) {
      revalidatePath(`/estimates/${res.sub.estimate_id}`);
    }
    return res;
  }
};

// delete a job by id. Returns an error message instead of throwing, because
// Next.js hides the message of errors thrown from server actions.
export const deleteSubEstimate = async (
  id: number,
  estimateId: number,
): Promise<{ success: boolean; error: string | null }> => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    return { success: false, error: "Please sign in again." };
  }
  const res = await fetch(`${baseUrl}/sub-estimates/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete sub:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    return {
      success: false,
      error: `Could not delete the service (${res.status}).`,
    };
  }
  revalidatePath(`/estimates/${estimateId}`);
  revalidatePath(`/print/${estimateId}`);
  return { success: true, error: null };
};

// get labor, parts, oils by sub id
export const getLaborPartsOilBySubId = async (subId: number) => {
  if (!Number.isInteger(subId) || subId < 1) {
    throw new Error("Invalid estimate ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const labor = await fetch(`${baseUrl}/sub-estimates/${subId}/labor`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const parts = await fetch(`${baseUrl}/sub-estimates/${subId}/parts`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const oil = await fetch(`${baseUrl}/sub-estimates/${subId}/oil`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const totals = await fetch(`${baseUrl}/sub-estimates/${subId}/totals`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return {
    labor: await labor.json(),
    parts: await parts.json(),
    oil: await oil.json(),
    totals: await totals.json(),
  };
};

// Show or hide a job (sub estimate) on the printed estimate. The description
// is sent along with is_active so nothing else about the job changes.
export const setSubEstimateActive = async (
  id: number,
  isActive: boolean,
): Promise<{ success: boolean; error: string | null }> => {
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid job." };
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    return { success: false, error: "Please sign in again." };
  }

  let sub: Sub_estimate;
  try {
    sub = await getSubById(id);
  } catch {
    return { success: false, error: "Could not load the job." };
  }

  const res = await fetch(`${baseUrl}/sub-estimates/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ description: sub.description, is_active: isActive }),
  });
  if (!res.ok) {
    return {
      success: false,
      error: `Could not save the print setting (${res.status}).`,
    };
  }
  revalidatePath(`/estimates/${sub.estimate_id}`);
  revalidatePath(`/print/${sub.estimate_id}`);
  return { success: true, error: null };
};
