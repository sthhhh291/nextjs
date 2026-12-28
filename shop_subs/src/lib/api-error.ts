import { SIGN_IN_AGAIN } from "@/lib/sign-in";

// "zip_code" -> "Zip code"
function fieldLabel(name: unknown) {
  const text = String(name ?? "field").replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// The API's own reason for a failed request: `detail` is a message, or a list
// of invalid fields.
export async function failureMessage(res: Response, fallback: string) {
  if (res.status === 401) return SIGN_IN_AGAIN;
  const detail = await res
    .json()
    .then((body) => body?.detail)
    .catch(() => null);
  const reason =
    typeof detail === "string" ? detail
    : Array.isArray(detail) ?
      detail
        .map((item) => `${fieldLabel(item?.loc?.at?.(-1))}: ${item?.msg}`)
        .join("; ")
    : res.statusText;
  return `${fallback} (${res.status})${reason ? `: ${reason}` : ""}`;
}
