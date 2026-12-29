// The records opened last on this browser, newest first. Only their ids are
// kept, in one cookie per kind, so the server can load what they say now.
export const recentKinds = ["customers", "cars", "estimates"] as const;
export type RecentKind = (typeof recentKinds)[number];

export const MAX_RECENT = 6;

export const recentCookie = (kind: RecentKind) => `recent_${kind}`;

// "12.7.30" as [12, 7, 30]. Anything that isn't an id is skipped.
export function parseRecent(value: string | undefined): number[] {
  const ids = (value ?? "").split(".").map(Number);
  return [...new Set(ids)]
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .slice(0, MAX_RECENT);
}

// In the browser: the ids saved right now.
export function savedRecent(kind: RecentKind): number[] {
  const start = `${recentCookie(kind)}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(start));
  return parseRecent(cookie?.slice(start.length));
}

// In the browser: puts a record at the front of its list.
export function saveRecent(kind: RecentKind, id: number) {
  const ids = [id, ...savedRecent(kind).filter((other) => other !== id)];
  document.cookie = `${recentCookie(kind)}=${ids.slice(0, MAX_RECENT).join(".")}; path=/; max-age=31536000; samesite=lax`;
}
