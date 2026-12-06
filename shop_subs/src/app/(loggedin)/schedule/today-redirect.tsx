"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The server runs in UTC, so "today" is worked out in the browser, in the
// user's own time zone.
export default function TodayRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/schedule?date=${format(new Date(), "yyyy-MM-dd")}`);
  }, [router]);

  return <p className='text-sm text-muted-foreground'>Loading today...</p>;
}
