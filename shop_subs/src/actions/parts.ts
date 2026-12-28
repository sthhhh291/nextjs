"use server";

import {
  deleteFromApi,
  sendToApi,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import type { Part } from "@/types";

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
      revalidatePath("/schedule");
    }
    return res;
  } else {
    const res = await createPart(formData);
    if (res.success && res.parts) {
      revalidatePath("/schedule");
    }
    return res;
  }
};

// delete a car by id
export const deletePart = async (
  id: number,
  carId: number,
): Promise<DeleteResult> => {
  const result = await deleteFromApi(`/parts/${id}`);
  if (!result.success) return result;
  revalidatePath(`/cars/${carId}`);
  return result;
};
