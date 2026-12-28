"use client";

import { PageError, type PageErrorProps } from "@/components/page-error";

// Any signed-in page that fails to load; the menu stays on screen.
export default function LoggedInError(props: PageErrorProps) {
  return <PageError {...props} />;
}
