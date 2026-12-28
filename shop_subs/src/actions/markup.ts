"use server";

import { Markup } from "@/types";
import { sendToApi, typedNumber } from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// The markup form's fields, or what to fix in them.
const readMarkup = (formData: FormData) => {
  const fields = {
    amount: typedNumber(formData.get("amount")),
    markup_factor: typedNumber(formData.get("markup_factor")),
  };
  const error =
    fields.amount === null || fields.amount < 0 ?
      "Enter the amount as a number, 0 or more."
    : fields.markup_factor === null || fields.markup_factor <= 0 ?
      "Enter a markup factor greater than 0, such as 1.5."
    : null;
  return { error, fields };
};

// markup section
// get all markup with pagination and optional search term
export const getMarkup = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/markups`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch markup:", res.statusText);
    throw new Error("Failed to fetch markup");
  }
  const data = await res.json();
  return data;
};

// get a single markup by id
export const getMarkupById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid customer ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

 const res = await fetch(`${baseUrl}/markups/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch markup:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch markup (${res.status})`);
  }

  return res.json();
};

// create a new markup
export const createMarkup = async (formData: FormData) => {
  const { error, fields } = readMarkup(formData);
  if (error) return { success: false, error, markup: null };
  const { data, ...result } = await sendToApi<Markup>("POST", "/markups", fields);
  return { ...result, markup: data };
};

// update markup for a customer
export const updateMarkup = async (formData: FormData) => {
  const { error, fields } = readMarkup(formData);
  if (error) return { success: false, error, markup: null };
  const { data, ...result } = await sendToApi<Markup>("PUT", `/markups/${formData.get("id")}`, fields);
  return { ...result, markup: data };
};

// save markup form data (create or update)
export const saveMarkup = async (
  prevState: {
    error: string | null;
    success: boolean;
    markup: Markup | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateMarkup(formData);
    if (res.success && res.markup) {
      revalidatePath("/markups");
    }
    return res;
  } else {
    const res = await createMarkup(formData);
    if (res.success && res.markup) {
      revalidatePath("/markups");
    }
    return res;
  }
};

// delete a markup by id
export const deleteMarkup = async (id: number) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/markups/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete markup:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to delete markup (${res.status})`);
  }
  revalidatePath(`/`);
};
