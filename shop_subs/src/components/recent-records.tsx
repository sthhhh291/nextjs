"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { savedRecent, saveRecent, type RecentKind } from "@/lib/recent";

// On a record's page: remembers that it was opened.
export function RememberOpened({ kind, id }: { kind: RecentKind; id: number }) {
  useEffect(() => saveRecent(kind, id), [kind, id]);
  return null;
}

// On a search page: pressing Back can show an earlier copy of the page, so
// load it again when more records have been opened since. `ids` are the ones
// the page was drawn with.
export function RecentUpdater({
  kind,
  ids,
}: {
  kind: RecentKind;
  ids: number[];
}) {
  const router = useRouter();
  const drawn = ids.join(".");
  useEffect(() => {
    if (savedRecent(kind).join(".") !== drawn) router.refresh();
  }, [router, kind, drawn]);
  return null;
}
