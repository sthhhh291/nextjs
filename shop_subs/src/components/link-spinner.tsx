"use client";

import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";

// Goes inside a <Link>: shows `children` (an icon or short text), or a spinner
// while the link's page is loading. For links that change what a page shows,
// such as its month, where the old content stays until the new is ready.
export function LinkSpinner({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  if (!pending) return children;
  return (
    <LoaderCircle
      role='status'
      aria-label='Loading'
      className='mx-auto size-4 animate-spin'
    />
  );
}
