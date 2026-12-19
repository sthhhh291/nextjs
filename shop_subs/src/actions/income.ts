"use server";

import type { Income } from "@/types";
import { isValid, parseISO } from "date-fns";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

type IncomeResult = { success: boolean; error: string | null };

const authHeader = async () => ({
  Authorization: `Bearer ${(await cookies()).get("access_token")?.value}`,
});

// every cash entry, in and out (the API has no paging or date filter)
export const getIncome = async (): Promise<Income[]> => {
  const res = await fetch(`${baseUrl}/income`, {
    headers: await authHeader(),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Failed to fetch income:", res.status, res.statusText);
    throw new Error(`Failed to fetch income (${res.status})`);
  }
  return res.json();
};

// The API's own reason for a failed request: `detail` is a message, or a list
// of invalid fields.
async function failureMessage(res: Response, fallback: string) {
  const detail = await res
    .json()
    .then((body) => body?.detail)
    .catch(() => null);
  const reason =
    typeof detail === "string" ? detail
    : Array.isArray(detail) ?
      detail
        .map((item) => `${item?.loc?.at?.(-1) ?? "field"}: ${item?.msg}`)
        .join("; ")
    : res.statusText;
  return `${fallback} (${res.status})${reason ? `: ${reason}` : ""}`;
}

// create or update an entry. The form sends a positive amount and a
// direction; money out is stored as a negative amount.
export const saveIncome = async (
  prevState: IncomeResult,
  formData: FormData,
): Promise<IncomeResult> => {
  const fail = (error: string) => ({ success: false, error });
  const text = (name: string) => String(formData.get(name) ?? "").trim();

  const id = text("id");
  if (id && !/^[1-9]\d*$/.test(id)) return fail("Invalid entry.");

  const date = text("date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValid(parseISO(date))) {
    return fail("Pick a date.");
  }
  const direction = text("direction");
  if (direction !== "in" && direction !== "out") {
    return fail("Choose money in or money out.");
  }
  // Allow "$1,200.50" as well as "1200.50".
  const cents = Math.round(Number(text("amount").replace(/[$,\s]/g, "")) * 100);
  if (!Number.isFinite(cents) || cents <= 0) {
    return fail("Enter an amount greater than 0.");
  }
  const payee = text("payee");
  if (!payee) {
    return fail(
      direction === "in" ?
        "Enter who the money came from."
      : "Enter who was paid.",
    );
  }

  const res = await fetch(`${baseUrl}/income${id ? `/${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    headers: { ...(await authHeader()), "Content-Type": "application/json" },
    body: JSON.stringify({
      date,
      payee,
      description: text("description"),
      payment_type: text("payment_type") || "other",
      amount: (direction === "out" ? -cents : cents) / 100,
    }),
  });
  if (!res.ok) return fail(await failureMessage(res, "Could not save"));
  revalidatePath("/income");
  return { success: true, error: null };
};

export const deleteIncome = async (id: number): Promise<IncomeResult> => {
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid entry." };
  }
  const res = await fetch(`${baseUrl}/income/${id}`, {
    method: "DELETE",
    headers: await authHeader(),
  });
  if (!res.ok) {
    return {
      success: false,
      error: await failureMessage(res, "Could not delete"),
    };
  }
  revalidatePath("/income");
  return { success: true, error: null };
};
