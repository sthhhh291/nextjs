"use server";

import { Admin } from "@/types";
import { sendToApi, typedNumber } from "@/lib/api-save";
import { MAX_CAPACITY } from "@/lib/capacity";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// The settings form's fields, or what to fix in them.
const readAdmin = (formData: FormData) => {
  const labels = {
    tax_rate: "tax rate",
    labor_rate: "labor rate",
    shop_fees_percent: "shop fees percent",
    shop_fees_limit: "shop fees limit",
  };
  const fields: Record<string, number | null> = {};
  for (const [name, label] of Object.entries(labels)) {
    const value = typedNumber(formData.get(name));
    if (value === null || value < 0) {
      return { error: `Enter the ${label} as a number, 0 or more.`, fields };
    }
    fields[name] = value;
  }
  // Blank means no capacity is set.
  const typedHours = String(formData.get("daily_capacity_hours") ?? "").trim();
  const hours = typedNumber(typedHours);
  if (typedHours && (hours === null || hours < 0 || hours > MAX_CAPACITY)) {
    return {
      error: `Enter the daily capacity as hours from 0 to ${MAX_CAPACITY}, or leave it blank.`,
      fields,
    };
  }
  fields.daily_capacity_hours = hours;
  return { error: null, fields };
};

// admin section
// get all admin with pagination and optional search term
export const getadmin = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/admin`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch admin:", res.statusText);
    throw new Error("Failed to fetch admin");
  }
  const data = await res.json();
  return data;
};

// create a new admin
export const createAdmin = async (formData: FormData) => {
  const { error, fields } = readAdmin(formData);
  if (error) return { success: false, error, admin: null };
  const { data, ...result } = await sendToApi<Admin>("POST", "/admin", fields);
  return { ...result, admin: data };
};

// update admin for a customer
export const updateAdmin = async (formData: FormData) => {
  const { error, fields } = readAdmin(formData);
  if (error) return { success: false, error, admin: null };
  const { data, ...result } = await sendToApi<Admin>("PUT", "/admin/", fields);
  return { ...result, admin: data };
};

// save admin form data (create or update)
export const saveAdmin = async (
  prevState: {
    error: string | null;
    success: boolean;
    admin: Admin | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateAdmin(formData);
    if (res.success && res.admin) {
      revalidatePath("/admin");
      revalidatePath("/schedule");
    }
    return res;
  } else {
    const res = await createAdmin(formData);
    if (res.success && res.admin) {
      revalidatePath("/admin");
      revalidatePath("/schedule");
    }
    return res;
  }
};
