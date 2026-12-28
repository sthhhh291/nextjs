"use server";

import type { PartsOrder } from "@/types";
import { failureMessage } from "@/lib/api-error";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

type PartsOrderResult = { success: boolean; error: string | null };

const authHeader = async () => ({
  Authorization: `Bearer ${(await cookies()).get("access_token")?.value}`,
});

// every parts order (the API has no paging or search)
export const getPartsOrder = async (): Promise<PartsOrder[]> => {
  const res = await fetch(`${baseUrl}/parts_order`, {
    headers: await authHeader(),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Failed to fetch parts orders:", res.status, res.statusText);
    throw new Error(`Failed to fetch parts orders (${res.status})`);
  }
  return res.json();
};

// create or update a parts order
export const savePartsOrder = async (
  prevState: PartsOrderResult,
  formData: FormData,
): Promise<PartsOrderResult> => {
  const fail = (error: string) => ({ success: false, error });
  const text = (name: string) => String(formData.get(name) ?? "").trim();

  const id = text("id");
  if (id && !/^[1-9]\d*$/.test(id)) return fail("Invalid parts order.");

  const description = text("description");
  const part_no = text("part_no");
  if (!description && !part_no) {
    return fail("Enter a description or a part number.");
  }
  // Allow "$1,200.50" as well as "1200.50".
  const typedPrice = text("price").replace(/[$,\s]/g, "");
  const price = Math.round(Number(typedPrice) * 100) / 100;
  if (!typedPrice || !Number.isFinite(price) || price < 0) {
    return fail("Enter a price, such as 24.99.");
  }

  const res = await fetch(`${baseUrl}/parts_order${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    headers: { ...(await authHeader()), "Content-Type": "application/json" },
    body: JSON.stringify({ mfr_no: text("mfr_no"), part_no, description, price }),
  });
  if (!res.ok) return fail(await failureMessage(res, "Could not save"));
  revalidatePath("/parts-order");
  return { success: true, error: null };
};

export const deletePartsOrder = async (
  id: number,
): Promise<PartsOrderResult> => {
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid parts order." };
  }
  const res = await fetch(`${baseUrl}/parts_order/${id}`, {
    method: "DELETE",
    headers: await authHeader(),
  });
  if (!res.ok) {
    return {
      success: false,
      error: await failureMessage(res, "Could not delete"),
    };
  }
  revalidatePath("/parts-order");
  return { success: true, error: null };
};
