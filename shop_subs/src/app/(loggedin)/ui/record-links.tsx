"use client";

import { JobTypeBadge } from "@/components/job-type-badge";
import { Button } from "@/components/ui/button";
import { formatDate, parseDay } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

// Boxes that open a record, for search results and recently opened records.

function RecordLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button
      variant='outline'
      className='h-auto justify-between gap-3 py-2 text-left'
      nativeButton={false}
      render={<Link href={href} />}>
      {children}
      <ChevronRight data-icon='inline-end' aria-hidden='true' />
    </Button>
  );
}

export function CustomerLink({ id, name }: { id: number; name: string }) {
  return (
    <RecordLink href={`/customers/${id}`}>
      <span className='truncate'>{name || "No name"}</span>
    </RecordLink>
  );
}

export function VehicleLink({
  id,
  title,
  facts,
}: {
  id: number;
  title: string;
  /** The owner, plate and so on. Missing ones are left out. */
  facts: (string | null | undefined)[];
}) {
  return (
    <RecordLink href={`/cars/${id}`}>
      <span className='grid min-w-0 gap-0.5'>
        <span className='truncate font-medium'>{title}</span>
        <span className='truncate text-xs font-normal text-muted-foreground'>
          {facts.filter(Boolean).join(" · ")}
        </span>
      </span>
    </RecordLink>
  );
}

export function EstimateLink({
  estimate,
  car,
  customer,
}: {
  estimate: {
    id: number;
    date: string;
    hours: number;
    estimate_type: string;
    private_notes?: string | null;
  };
  car: string | null | undefined;
  customer: string | null | undefined;
}) {
  return (
    <RecordLink href={`/estimates/${estimate.id}`}>
      <span className='grid min-w-0 gap-0.5'>
        <span className='truncate font-medium'>
          {car?.trim() || "No vehicle"}
        </span>
        <span className='truncate text-xs font-normal text-muted-foreground'>
          {[
            customer?.trim() || "Unknown customer",
            formatDate(parseDay(estimate.date)),
          ].join(" · ")}
        </span>
        <span className='flex min-w-0 items-center gap-2 pt-0.5 text-xs font-normal text-muted-foreground'>
          <JobTypeBadge type={estimate.estimate_type} />
          <span className='truncate'>
            {`${estimate.hours} h · #${estimate.id}`}
          </span>
        </span>
        {estimate.private_notes?.trim() && (
          <span className='line-clamp-2 text-xs font-normal whitespace-pre-wrap'>
            {estimate.private_notes}
          </span>
        )}
      </span>
    </RecordLink>
  );
}
