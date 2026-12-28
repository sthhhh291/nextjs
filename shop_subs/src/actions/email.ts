"use server";

import { Email } from "@/types";
import { sendToApi } from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readEmail = (formData: FormData) => ({
  customer_id: formData.get("customer_id"),
  type: String(formData.get("type") ?? ""),
  address: String(formData.get("address") ?? "").trim(),
});

// emails section

// create email for a customer
export const createEmail = async (formData: FormData) => {
  const fields = readEmail(formData);
  if (!/^\S+@\S+$/.test(fields.address)) {
    return {
      success: false,
      error: "Enter an email address, such as name@example.com.",
      email: null,
    };
  }
  const { data, ...result } = await sendToApi<Email>("POST", "/emails", fields);
  return { ...result, email: data };
};

// update email for a customer
export const updateEmail = async (formData: FormData) => {
  const fields = readEmail(formData);
  if (!/^\S+@\S+$/.test(fields.address)) {
    return {
      success: false,
      error: "Enter an email address, such as name@example.com.",
      email: null,
    };
  }
  const { data, ...result } = await sendToApi<Email>("PUT", `/emails/${formData.get("id")}`, fields);
  return { ...result, email: data };
};

// save email form data (create or update)
export const saveEmail = async (
  prevState: { error: string | null; success: boolean; email: Email | null },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateEmail(formData);
    if (res.success && res.email) {
      revalidatePath(`/customers/${res.email.customer_id}`);
    }
    return res;
  } else {
    const res = await createEmail(formData);
    if (res.success && res.email) {
      revalidatePath(`/customers/${res.email.customer_id}`);
    }
    return res;
  }
};

// delete email by id
export const deleteEmail = async (id: number, customerId: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/emails/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete email:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete email (${res.status})`);
  }
  revalidatePath(`/customers/${customerId}`);
};
