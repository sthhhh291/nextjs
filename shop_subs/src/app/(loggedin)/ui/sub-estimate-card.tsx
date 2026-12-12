"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LaborForm from "@/app/(loggedin)/ui/labor-form";
import PartForm from "@/app/(loggedin)/ui/part-form";
import { Sub_estimate } from "@/types";
import { deletePart } from "@/actions/parts";
import { deleteLabor } from "@/actions/labor";
import { deleteOil } from "@/actions/oil";
import OilForm from "./oil-form";
import { cn, formatCurrency } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { setSubEstimateActive } from "@/actions/sub-estimate";
import { useOptimistic, useState, useTransition } from "react";

// "Print this job" checkbox. Saved on the sub estimate (is_active); the print
// page leaves unchecked jobs out, and the API leaves them out of the totals.
function PrintToggle({ sub }: { sub: Sub_estimate }) {
  const saved = sub.is_active ?? true;
  const [printed, setPrinted] = useOptimistic(saved);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(checked: boolean) {
    setError(null);
    startTransition(async () => {
      setPrinted(checked);
      const res = await setSubEstimateActive(sub.id, checked);
      if (!res.success) setError(res.error);
    });
  }

  return (
    <div className='flex flex-wrap items-center gap-2 text-sm'>
      {/* Wrapping the checkbox in its label names it and makes the text
          clickable; Base UI's checkbox is a button, not a native input. */}
      <label className='flex cursor-pointer items-center gap-2 select-none'>
        <Checkbox
          checked={printed}
          disabled={isPending}
          onCheckedChange={handleChange}
        />
        Print this job
      </label>
      {!printed && (
        <span className='text-xs text-muted-foreground'>
          Hidden from the printed estimate
        </span>
      )}
      {error && (
        <span role='alert' className='text-xs text-destructive'>
          {error}
        </span>
      )}
    </div>
  );
}

export default function SubEstimateCard(params: { sub: Sub_estimate }) {
  const sub = params.sub;
  const printed = sub.is_active ?? true;
  return (
    <Card className={cn("min-w-0", !printed && "border-dashed")}>
      <CardHeader className='gap-3 border-b'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <CardTitle className={cn(!printed && "text-muted-foreground")}>
            {sub.description}
          </CardTitle>
          <div className='flex flex-wrap gap-2'>
            <LaborForm labor={null} sub_id={sub.id} />
            <PartForm part={null} sub_id={sub.id} />
            <OilForm oil={null} sub_id={sub.id} />
          </div>
        </div>
        <PrintToggle sub={sub} />
      </CardHeader>
      <CardContent className='space-y-5 pt-5'>
        <section className='space-y-2'>
          <h3 className='text-sm font-semibold'>Labor</h3>
          <div className='divide-y rounded-lg border'>
            {sub.labor?.map((labor) => (
              <div
                key={labor.id}
                className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5'>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-medium'>{labor.description}</p>
                  <p className='text-xs text-muted-foreground'>
                    {labor.hours} hours at {labor.rate}
                  </p>
                </div>
                <div className='flex items-center gap-1'>
                  <span className='mr-1 text-sm font-medium'>
                    {formatCurrency(labor.price)}
                  </span>
                  <LaborForm labor={labor} sub_id={sub.id} />
                  <ConfirmDeleteButton
                    size='sm'
                    aria-label='Delete labor item'
                    title='Delete this labor item?'
                    onConfirm={() => deleteLabor(labor.id, sub.id)}
                  />
                </div>
              </div>
            ))}
            {!sub.labor?.length && (
              <p className='px-3 py-3 text-sm text-muted-foreground'>
                No labor items.
              </p>
            )}
          </div>
          <p className='text-right text-sm text-muted-foreground'>
            Labor total: {formatCurrency(sub.totals?.labor_total)}
          </p>
        </section>
        <section className='space-y-2'>
          <h3 className='text-sm font-semibold'>Parts</h3>
          <div className='divide-y rounded-lg border'>
            {sub.parts?.map((part) => (
              <div
                key={part.id}
                className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5'>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-medium'>{part.description}</p>
                  <p className='text-xs text-muted-foreground'>
                    Qty {part.quantity} at {part.price} | Extended{" "}
                    {formatCurrency(part.quantity * part.price)}
                  </p>
                </div>
                <div className='flex items-center gap-1'>
                  <PartForm part={part} sub_id={sub.id} />
                  <ConfirmDeleteButton
                    size='sm'
                    aria-label='Delete part'
                    title='Delete this part?'
                    onConfirm={() => deletePart(part.id, sub.id)}
                  />
                </div>
              </div>
            ))}
            {!sub.parts?.length && (
              <p className='px-3 py-3 text-sm text-muted-foreground'>
                No parts.
              </p>
            )}
          </div>
          <p className='text-right text-sm text-muted-foreground'>
            Parts total: {formatCurrency(sub.totals?.parts_total)}
          </p>
        </section>
        <section className='space-y-2'>
          <h3 className='text-sm font-semibold'>Oil and fluids</h3>
          <div className='divide-y rounded-lg border'>
            {sub.oil?.map((oil) => (
              <div
                key={oil.id}
                className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5'>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm font-medium'>{oil.description}</p>
                  <p className='text-xs text-muted-foreground'>
                    Qty {oil.quantity} at {formatCurrency(oil.price)} | Extended{" "}
                    {formatCurrency(oil.quantity * oil.price)}
                  </p>
                </div>
                <div className='flex items-center gap-1'>
                  <OilForm oil={oil} sub_id={sub.id} />
                  <ConfirmDeleteButton
                    size='sm'
                    aria-label='Delete oil item'
                    title='Delete this oil item?'
                    onConfirm={() => deleteOil(oil.id, sub.id)}
                  />
                </div>
              </div>
            ))}
            {!sub.oil?.length && (
              <p className='px-3 py-3 text-sm text-muted-foreground'>
                No oil items.
              </p>
            )}
          </div>
          <p className='text-right text-sm text-muted-foreground'>
            Oil total: {formatCurrency(sub.totals?.oil_total)}
          </p>
        </section>
        <dl className='grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-muted-foreground'>Subtotal</dt>
            <dd className='mt-1 font-medium'>{formatCurrency(sub.totals?.sub_total)}</dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Tax</dt>
            <dd className='mt-1 font-medium'>{formatCurrency(sub.totals?.tax)}</dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Shop fees</dt>
            <dd className='mt-1 font-medium'>{formatCurrency(sub.totals?.shop_fees)}</dd>
          </div>
          <div>
            <dt className='text-muted-foreground'>Total</dt>
            <dd className='mt-1 text-base font-semibold'>
              {formatCurrency(sub.totals?.grand_total)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
