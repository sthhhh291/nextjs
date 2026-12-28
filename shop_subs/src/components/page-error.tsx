"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PageErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

// Shown by the error.tsx files when a page can't load, usually because the API
// didn't answer. Next.js hides the real message in production, so this gives
// the reference that finds it in the server log.
export function PageError({ error, retry }: PageErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role='alert'
      className='mx-auto grid w-full max-w-lg justify-items-center gap-4 rounded-xl border border-dashed px-4 py-10 text-center'>
      <h1 className='text-lg font-semibold'>This page couldn&apos;t load</h1>
      <p className='text-sm text-muted-foreground'>
        The server may be down or slow to answer. Wait a moment, then try again.
      </p>
      <Button type='button' onClick={() => retry()}>
        Try again
        <RotateCw data-icon='inline-end' aria-hidden='true' />
      </Button>
      {error.digest && (
        <p className='text-xs text-muted-foreground'>
          Error reference: {error.digest}
        </p>
      )}
    </div>
  );
}
