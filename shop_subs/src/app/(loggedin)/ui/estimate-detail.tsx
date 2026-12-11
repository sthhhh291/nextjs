"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Estimate, Totals } from "@/types";
import EstimateForm from "./estimate-form";
import ChangeVehicleDialog from "./change-vehicle-dialog";
import SubForm from "./sub-form";
import { formatDate, formatCurrency, parseDay } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Eye, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { deleteEstimate } from "@/actions/estimate";

export default function EstimateDetail(params: {
  estimate: Estimate;
  totals: Totals;
}) {
  const estimate = params.estimate;
  const totals = params.totals;
  const estimateDate = parseDay(estimate.date);
  const router = useRouter();

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <CardTitle>Estimate #{estimate.id}</CardTitle>
          <div className='flex items-center gap-1'>
            <EstimateForm estimate={estimate} car_id={estimate.car_id} />
            <ChangeVehicleDialog estimate={estimate} />
            <ConfirmDeleteButton
              size='sm'
              aria-label='Delete estimate'
              title={`Delete estimate #${estimate.id}?`}
              description="This also deletes its services, labor, parts and oil. It can't be undone."
              confirmLabel='Delete estimate'
              onConfirm={() => deleteEstimate(estimate.id, estimate.car_id)}
              // This page no longer exists, so go back to the vehicle.
              onDeleted={() => router.push(`/cars/${estimate.car_id}`)}
            />
          </div>
        </div>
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
        {(estimate.public_notes || estimate.private_notes) && (
          <dl className='grid gap-4 sm:grid-cols-2'>
            {estimate.public_notes && (
              <div>
                <dt className='text-xs text-muted-foreground'>
                  Customer notes (printed)
                </dt>
                <dd className='mt-1 text-sm whitespace-pre-wrap'>
                  {estimate.public_notes}
                </dd>
              </div>
            )}
            {estimate.private_notes && (
              <div>
                <dt className='text-xs text-muted-foreground'>Shop notes</dt>
                <dd className='mt-1 text-sm whitespace-pre-wrap'>
                  {estimate.private_notes}
                </dd>
              </div>
            )}
          </dl>
        )}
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
        </div>
      </CardContent>
    </Card>
  );
}
