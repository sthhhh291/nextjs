"use server";

import { Phone } from "@/types";
import {
  deleteFromApi,
  sendToApi,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";

const readPhone = (formData: FormData) => ({
  customer_id: formData.get("customer_id"),
  type: String(formData.get("type") ?? ""),
  number: String(formData.get("number") ?? "").trim(),
});

// phones section

// create phone for a customer
export const createPhone = async (formData: FormData) => {
  const fields = readPhone(formData);
  if (!fields.number) {
    return { success: false, error: "Enter a phone number.", phone: null };
  }
  const { data, ...result } = await sendToApi<Phone>("POST", "/phones", fields);
  return { ...result, phone: data };
};

// update phone for a customer
export const updatePhone = async (formData: FormData) => {
  const fields = readPhone(formData);
  if (!fields.number) {
    return { success: false, error: "Enter a phone number.", phone: null };
  }
  const { data, ...result } = await sendToApi<Phone>("PUT", `/phones/${formData.get("id")}`, fields);
  return { ...result, phone: data };
};

// save phone form data (create or update)
export const savePhone = async (
  prevState: { error: string | null; success: boolean; phone: Phone | null },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updatePhone(formData);
    if (res.success && res.phone) {
      revalidatePath(`/customers/${res.phone.customer_id}`);
    }
    return res;
  } else {
    const res = await createPhone(formData);
    if (res.success && res.phone) {
      revalidatePath(`/customers/${res.phone.customer_id}`);
    }
    return res;
  }
};

// delete phone by id
export const deletePhone = async (
  id: number,
  customerId: number,
): Promise<DeleteResult> => {
  const result = await deleteFromApi(`/phones/${id}`);
  if (!result.success) return result;
  revalidatePath(`/customers/${customerId}`);
  return result;
};
