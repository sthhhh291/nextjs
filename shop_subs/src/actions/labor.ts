"use server";

import { sendToApi } from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { Labor } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readLabor = (formData: FormData) => ({
  sub_estimate_id: Number(formData.get("sub_estimate_id")),
  description: String(formData.get("description") ?? ""),
  hours: Number(formData.get("hours") ?? ""),
  rate: Number(formData.get("rate") ?? ""),
  price: Number(formData.get("price") ?? ""),
});

// labor area
export const getLabors = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access token")?.value;
  const res = await fetch(`${baseUrl}/labor`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch labor:", res.statusText);
    throw new Error("Failed to fetch labor");
  }
  return res.json();
};

// get single labor by id
export const getLaborById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid labor ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/labor/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch labor:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch labor (${res.status})`);
  }

  return res.json();
};

// create a new labor
export const createLabor = async (formData: FormData) => {
  const { data, ...result } = await sendToApi<Labor>(
    "POST",
    "/labor",
    readLabor(formData),
  );
  return { ...result, labor: data };
};

// update Labor for a car
export const updateLabor = async (formData: FormData) => {
  const id = formData.get("id");
  const { data, ...result } = await sendToApi<Labor>("PUT", `/labor/${id}`, {
    id,
    ...readLabor(formData),
  });
  return { ...result, labor: data };
};

// save car form data (create or update)
export const saveLabor = async (
  prevState: {
    error: string | null;
    success: boolean;
    labor: Labor | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateLabor(formData);
    if (res.success && res.labor) {
      revalidatePath(`/cars/${res.labor.sub_estimate_id}`);
    }
    return res;
  } else {
    const res = await createLabor(formData);
    if (res.success && res.labor) {
      revalidatePath(`/cars/${res.labor.sub_estimate_id}`);
    }
    return res;
  }
};

// delete a car by id
export const deleteLabor = async (id: number, carId: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/labor/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete labor:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete labor (${res.status})`);
  }
  revalidatePath(`/cars/${carId}`);
};
