// The API's own reason for a failed request: `detail` is a message, or a list
// of invalid fields.
export async function failureMessage(res: Response, fallback: string) {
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
