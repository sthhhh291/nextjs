import { cookies } from "next/headers";
import { quickSearch } from "@/lib/quick-search";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";

// The menu's search box. A route rather than a server action, because actions
// run one at a time and a search is dropped as soon as more is typed.
export async function GET(request: Request) {
  if (!(await cookies()).get("access_token")?.value) {
    return Response.json({ error: SIGN_IN_AGAIN }, { status: 401 });
  }
  const term = (new URL(request.url).searchParams.get("term") ?? "")
    .trim()
    .slice(0, 100);
  if (term.length < 2) return Response.json({ groups: [] });
  try {
    return Response.json(
      { groups: await quickSearch(term) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Couldn't search. Try again." },
      { status: 502 },
    );
  }
}
