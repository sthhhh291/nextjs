"use client";

import { PageError, type PageErrorProps } from "@/components/page-error";

// Pages without the menu, such as sign-in and print.
export default function RootError(props: PageErrorProps) {
  return (
    <main className='flex flex-1 items-center px-4 py-6'>
      <PageError {...props} />
    </main>
  );
}
