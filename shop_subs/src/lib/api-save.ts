import { cookies } from "next/headers";
import { failureMessage } from "@/lib/api-error";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

type SaveResult<T> = {
  success: boolean;
  error: string | null;
  data: T | null;
};

// Sends a record to the API from a server action. Returns a message the form
// can show instead of throwing, because Next.js hides thrown errors. Logs the
// status only, never what was typed.
export async function sendToApi<T>(
  method: "POST" | "PUT",
  path: string,
  body: Record<string, unknown>,
): Promise<SaveResult<T>> {
  const accessToken = (await cookies()).get("access_token")?.value;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    console.error(`${method} ${path}: no answer from the API`);
    return {
      success: false,
      error: "Couldn't reach the server. Try again in a minute.",
      data: null,
    };
  }
  if (!res.ok) {
    console.error(`${method} ${path} failed:`, res.status, res.statusText);
    return {
      success: false,
      error: await failureMessage(res, "Could not save"),
      data: null,
    };
  }
  return { success: true, error: null, data: await res.json() };
}

// A typed number, allowing "$1,200.50", "8.25%" and spaces. Null when it is
// blank or not a number.
export function typedNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").replace(/[$,%\s]/g, "");
  const number = Number(text);
  return text && Number.isFinite(number) ? number : null;
}
