"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The server runs in UTC, so "today" is worked out in the browser, in the
// user's own time zone.
export default function TodayRedirect({ basePath }: { basePath: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`${basePath}?date=${format(new Date(), "yyyy-MM-dd")}`, {
      scroll: false,
    });
  }, [router, basePath]);

  return <p className='text-sm text-muted-foreground'>Loading today...</p>;
}
