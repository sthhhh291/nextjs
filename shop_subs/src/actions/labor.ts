"use server";

import {
  deleteFromApi,
  sendToApi,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import type { Labor } from "@/types";

const readLabor = (formData: FormData) => ({
  sub_estimate_id: Number(formData.get("sub_estimate_id")),
  description: String(formData.get("description") ?? ""),
  hours: Number(formData.get("hours") ?? ""),
  rate: Number(formData.get("rate") ?? ""),
  price: Number(formData.get("price") ?? ""),
});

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
export const deleteLabor = async (
  id: number,
  carId: number,
): Promise<DeleteResult> => {
  const result = await deleteFromApi(`/labor/${id}`);
  if (!result.success) return result;
  revalidatePath(`/cars/${carId}`);
  return result;
};
