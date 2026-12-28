"use server";

import { Address } from "@/types";
import {
  deleteFromApi,
  sendToApi,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";

const readAddress = (formData: FormData) => {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  return {
    customer_id: formData.get("customer_id"),
    street: text("street"),
    city: text("city"),
    state: text("state"),
    zip_code: text("zip_code"),
  };
};

// create address for a customer
export const createAddress = async (formData: FormData) => {
  const fields = readAddress(formData);
  if (!fields.street && !fields.city && !fields.state && !fields.zip_code) {
    return { success: false, error: "Enter an address.", address: null };
  }
  const { data, ...result } = await sendToApi<Address>("POST", "/addresses", fields);
  return { ...result, address: data };
};

// update address for a customer
export const updateAddress = async (formData: FormData) => {
  const fields = readAddress(formData);
  if (!fields.street && !fields.city && !fields.state && !fields.zip_code) {
    return { success: false, error: "Enter an address.", address: null };
  }
  const { data, ...result } = await sendToApi<Address>("PUT", `/addresses/${formData.get("id")}`, fields);
  return { ...result, address: data };
};

// save address form data (create or update)
export const saveAddress = async (
  prevState: { error: string | null; success: boolean; address: Address | null },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateAddress(formData);
    if (res.success && res.address) {
      revalidatePath(`/customers/${res.address.customer_id}`);
    }
    return res;
  } else {
    const res = await createAddress(formData);
    if (res.success && res.address) {
      revalidatePath(`/customers/${res.address.customer_id}`);
    }
    return res;
  }
};

// delete address by id
export const deleteAddress = async (
  id: number,
  customerId: number,
): Promise<DeleteResult> => {
  const result = await deleteFromApi(`/addresses/${id}`);
  if (!result.success) return result;
  revalidatePath(`/customers/${customerId}`);
  return result;
};
