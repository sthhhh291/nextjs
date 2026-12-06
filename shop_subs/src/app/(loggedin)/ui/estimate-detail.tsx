"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Estimate, Totals } from "@/types";
import EstimateForm from "./estimate-form";
import SubForm from "./sub-form";
import { formatDate, formatCurrency, parseDay } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Eye, LoaderCircle, Printer, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteEstimate } from "@/actions/estimate";

export default function EstimateDetail(params: {
  estimate: Estimate;
  totals: Totals;
}) {
  const estimate = params.estimate;
  const totals = params.totals;
  const estimateDate = parseDay(estimate.date);
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete estimate #${estimate.id} and its services, labor, parts and oil? This can't be undone.`,
    );
    if (!confirmed) return;

    setIsDeleting(true);
    setDeleteError(null);
    const result = await deleteEstimate(estimate.id, estimate.car_id);
    if (result.success) {
      // This page no longer exists, so go back to the vehicle.
      router.push(`/cars/${estimate.car_id}`);
    } else {
      setDeleteError(result.error);
      setIsDeleting(false);
    }
  }

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <CardTitle>Estimate #{estimate.id}</CardTitle>
      </CardHeader>
      <CardContent className='space-y-5 pt-5'>
        <dl className='grid gap-4 sm:grid-cols-2'>
          <div>
            <dt className='text-xs text-muted-foreground'>Date</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatDate(estimateDate)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Type</dt>
            <dd className='mt-1 text-sm font-medium'>
              {estimate.estimate_type}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Mileage</dt>
            <dd className='mt-1 text-sm font-medium'>{estimate.mileage}</dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Hours</dt>
            <dd className='mt-1 text-sm font-medium'>{estimate.hours}</dd>
          </div>
        </dl>
        <dl className='grid gap-4 sm:grid-cols-2'>
          <div>
            <dt className='text-xs text-muted-foreground'>Labor</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.labor_total)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Parts</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.parts_total)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Oil</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.oil_total)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Sub Total</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.sub_total)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Tax</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.tax)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Shop Fees</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.shop_fees)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Total</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.grand_total)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Margin</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.margin)}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Margin per Hour</dt>
            <dd className='mt-1 text-sm font-medium'>
              {formatCurrency(totals?.margin / estimate.hours)}
            </dd>
          </div>
        </dl>
        <div className='flex flex-wrap gap-2 border-t pt-4'>
          <SubForm sub={null} estimate_id={estimate.id} />
          <EstimateForm estimate={estimate} car_id={estimate.car_id} />
          <Button
            variant='outline'
            nativeButton={false}
            render={<Link href={`/print/${estimate.id}`} target='_blank' />}>
            Print estimate
            <Printer data-icon='inline-end' aria-hidden='true' />
          </Button>
          <Button
            variant='outline'
            nativeButton={false}
            render={<Link href={`/estimates/${estimate.id}`} />}>
            View estimate
            <Eye data-icon='inline-end' aria-hidden='true' />
          </Button>
          <Button
            type='button'
            variant='destructive'
            disabled={isDeleting}
            onClick={handleDelete}>
            {isDeleting ? "Deleting..." : "Delete estimate"}
            {isDeleting ?
              <LoaderCircle
                data-icon='inline-end'
                className='animate-spin'
                aria-hidden='true'
              />
            : <Trash2 data-icon='inline-end' aria-hidden='true' />}
          </Button>
        </div>
        {deleteError && (
          <p role='alert' className='text-sm text-destructive'>
            {deleteError}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
