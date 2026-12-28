"use server";

import { sendToApi } from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { Part } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readPart = (formData: FormData) => ({
  sub_estimate_id: Number(formData.get("sub_estimate_id")),
  description: String(formData.get("description") ?? ""),
  manufacturer: String(formData.get("manufacturer") ?? ""),
  part_number: String(formData.get("part_number") ?? ""),
  quantity: Number(formData.get("quantity") ?? ""),
  cost: Number(formData.get("cost") ?? ""),
  list: Number(formData.get("list") ?? ""),
  price: Number(formData.get("price") ?? ""),
});

// parts area
export const getParts = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access token")?.value;
  const res = await fetch(`${baseUrl}/parts`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch parts:", res.statusText);
    throw new Error("Failed to fetch parts");
  }
  return res.json();
};

// get single parts by id
export const getPartById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid parts ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/parts/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch parts:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch parts (${res.status})`);
  }

  return res.json();
};

// create a new parts
export const createPart = async (formData: FormData) => {
  const { data, ...result } = await sendToApi<Part>(
    "POST",
    "/parts/",
    readPart(formData),
  );
  return { ...result, parts: data };
};

// update Part for a car
export const updatePart = async (formData: FormData) => {
  const { data, ...result } = await sendToApi<Part>(
    "PUT",
    `/parts/${formData.get("id")}`,
    readPart(formData),
  );
  return { ...result, parts: data };
};

// save car form data (create or update)
export const savePart = async (
  prevState: {
    error: string | null;
    success: boolean;
    parts: Part | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updatePart(formData);
    if (res.success && res.parts) {
      revalidatePath("/");
    }
    return res;
  } else {
    const res = await createPart(formData);
    if (res.success && res.parts) {
      revalidatePath("/");
    }
    return res;
  }
};

// delete a car by id
export const deletePart = async (id: number, carId: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/parts/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete parts:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete parts (${res.status})`);
  }
  revalidatePath(`/cars/${carId}`);
};
