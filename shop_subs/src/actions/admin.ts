"use server";

import { Admin } from "@/types";
import { sendToApi, typedNumber } from "@/lib/api-save";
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
  const fields: Record<string, number> = {};
  for (const [name, label] of Object.entries(labels)) {
    const value = typedNumber(formData.get(name));
    if (value === null || value < 0) {
      return { error: `Enter the ${label} as a number, 0 or more.`, fields };
    }
    fields[name] = value;
  }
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

// get a single admin by id
export const getAdminById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid customer ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/admin/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch admin:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch admin (${res.status})`);
  }

  return res.json();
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
    }
    return res;
  } else {
    const res = await createAdmin(formData);
    if (res.success && res.admin) {
      revalidatePath("/admin");
    }
    return res;
  }
};

// delete a admin by id
export const deleteAdmin = async (id: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/admin/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete admin:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete admin (${res.status})`);
  }
  revalidatePath(`/`);
};
