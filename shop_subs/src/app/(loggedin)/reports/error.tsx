"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReportError({ retry }: { retry: () => void }) {
  return (
    <div
      role='alert'
      className='mt-6 grid justify-items-center gap-4 rounded-xl border border-dashed px-4 py-8 text-center'>
      <p className='text-muted-foreground'>
        This report couldn&apos;t be loaded.
      </p>
      <Button type='button' variant='outline' onClick={() => retry()}>
        Try again
        <RotateCw data-icon='inline-end' aria-hidden='true' />
      </Button>
    </div>
  );
}
