import { cookies } from "next/headers";
import { failureMessage } from "@/lib/api-error";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

type SaveResult<T> = {
  success: boolean;
  error: string | null;
  data: T | null;
};

// Calls the API from a server action. Returns a message the page can show
// instead of throwing, because Next.js hides thrown errors. Logs the status
// only, never what was typed.
async function callApi(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  fallback: string,
  body?: Record<string, unknown>,
): Promise<{ res: Response; error: null } | { res: null; error: string }> {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) return { res: null, error: SIGN_IN_AGAIN };
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    console.error(`${method} ${path}: no answer from the API`);
    return {
      res: null,
      error: "Couldn't reach the server. Try again in a minute.",
    };
  }
  if (!res.ok) {
    console.error(`${method} ${path} failed:`, res.status, res.statusText);
    return { res: null, error: await failureMessage(res, fallback) };
  }
  return { res, error: null };
}

// Creates or updates a record.
export async function sendToApi<T>(
  method: "POST" | "PUT",
  path: string,
  body: Record<string, unknown>,
): Promise<SaveResult<T>> {
  const { res, error } = await callApi(method, path, "Could not save", body);
  if (!res) return { success: false, error, data: null };
  return { success: true, error: null, data: await res.json() };
}

export type DeleteResult = { success: boolean; error: string | null };

// Deletes the record at `path`, such as "/phones/12".
export async function deleteFromApi(path: string): Promise<DeleteResult> {
  const { error } = await callApi("DELETE", path, "Could not delete");
  return { success: error === null, error };
}

// A typed number, allowing "$1,200.50", "8.25%" and spaces. Null when it is
// blank or not a number.
export function typedNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").replace(/[$,%\s]/g, "");
  const number = Number(text);
  return text && Number.isFinite(number) ? number : null;
}
