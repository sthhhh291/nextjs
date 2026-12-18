"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// Previous / next controls for a paged list, with "Page 2 of 7 · 134 results".
// Renders nothing until there are results.
export default function Pager({
  page,
  pages,
  total,
  noun = "result",
  disabled = false,
  onPageChange,
}: {
  page: number;
  pages: number;
  total: number;
  /** Singular name for an item, e.g. "customer"; an "s" is added for more. */
  noun?: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const count = `${total.toLocaleString()} ${total === 1 ? noun : `${noun}s`}`;

  return (
    <nav
      aria-label='Pages'
      className='flex flex-wrap items-center justify-between gap-2'>
      <p className='text-sm text-muted-foreground' aria-live='polite'>
        {pages > 1 ? `Page ${page} of ${pages} · ${count}` : count}
      </p>
      {pages > 1 && (
        <div className='flex gap-2'>
          <Button
            variant='outline'
            size='sm'
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}>
            <ChevronLeft data-icon='inline-start' aria-hidden='true' />
            Previous
          </Button>
          <Button
            variant='outline'
            size='sm'
            disabled={disabled || page >= pages}
            onClick={() => onPageChange(page + 1)}>
            Next
            <ChevronRight data-icon='inline-end' aria-hidden='true' />
          </Button>
        </div>
      )}
    </nav>
  );
}
