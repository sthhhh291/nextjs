"use server";

import { sendToApi } from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { Part } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readOil = (formData: FormData) => ({
  sub_estimate_id: Number(formData.get("sub_estimate_id")),
  description: String(formData.get("description") ?? ""),
  manufacturer: String(formData.get("manufacturer") ?? ""),
  part_number: String(formData.get("part_number") ?? ""),
  quantity: Number(formData.get("quantity") ?? ""),
  cost: Number(formData.get("cost") ?? ""),
  list: Number(formData.get("list") ?? ""),
  price: Number(formData.get("price") ?? ""),
});

// oil area
export const getOils = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access token")?.value;
  const res = await fetch(`${baseUrl}/oil`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch oil:", res.statusText);
    throw new Error("Failed to fetch oil");
  }
  return res.json();
};

// get single oil by id
export const getOilById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid oil ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/oil/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch oil:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch oil (${res.status})`);
  }

  return res.json();
};

// create a new oil
export const createOil = async (formData: FormData) => {
  const { data, ...result } = await sendToApi<Part>(
    "POST",
    "/oil/",
    readOil(formData),
  );
  return { ...result, oil: data };
};

// update Oil for a car
export const updateOil = async (formData: FormData) => {
  const { data, ...result } = await sendToApi<Part>(
    "PUT",
    `/oil/${formData.get("id")}`,
    readOil(formData),
  );
  return { ...result, oil: data };
};

// save car form data (create or update)
export const saveOil = async (
  prevState: {
    error: string | null;
    success: boolean;
    oil: Part | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateOil(formData);
    if (res.success && res.oil) {
      revalidatePath("/");
    }
    return res;
  } else {
    const res = await createOil(formData);
    if (res.success && res.oil) {
      revalidatePath("/");
    }
    return res;
  }
};

// delete a car by id
export const deleteOil = async (id: number, carId: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/oil/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete oil:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete oil (${res.status})`);
  }
  revalidatePath(`/cars/${carId}`);
};
