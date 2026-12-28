// Searches live in the page's address (e.g. /cars?customer=smith&page=2), so
// Back, refresh and bookmarks return to the same results.

export type PageSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

// Reads a search from the address. `searched` is false when the page was
// opened without one.
export function readSearch<Name extends string>(
  params: Awaited<PageSearchParams>,
  names: readonly Name[],
) {
  const text = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const page = /^[1-9]\d{0,5}$/.test(text("page")) ? Number(text("page")) : 1;
  return {
    terms: Object.fromEntries(names.map((name) => [name, text(name)])) as Record<
      Name,
      string
    >,
    page,
    searched: [...names, "page"].some((name) => params[name] !== undefined),
  };
}

// The address for a search. Blank terms are left out; a search with nothing
// typed keeps `page`, so it still counts as a search and lists everything.
export function searchHref(
  path: string,
  terms: Record<string, string>,
  page: number,
) {
  const params = new URLSearchParams(
    Object.entries(terms).filter(([, value]) => value),
  );
  if (page > 1 || params.size === 0) params.set("page", String(page));
  return `${path}?${params}`;
}
