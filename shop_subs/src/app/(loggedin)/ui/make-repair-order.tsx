"use client";

import { setEstimateType } from "@/actions/estimate";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { formatDate, parseDay } from "@/lib/utils";
import type { Estimate } from "@/types";
import { ClipboardCheck, LoaderCircle, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";

// Turns an estimate into a repair order in one tap, for when the customer says
// yes. Offers to undo it until the page is left. Shows nothing on an estimate
// that already was a repair order.
export default function MakeRepairOrder({ estimate }: { estimate: Estimate }) {
  const [justMade, setJustMade] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isRepairOrder = estimate.estimate_type === "repair_order";

  if (isRepairOrder && !justMade) return null;

  function change(type: "estimate" | "repair_order") {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setEstimateType(estimate.id, type);
        if (result.error) setError(result.error);
        else setJustMade(type === "repair_order");
      } catch {
        setError("Couldn't save. Check your connection and try again.");
      }
    });
  }

  return (
    <div className='flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:w-full'>
      {isRepairOrder ?
        <>
          <p role='status' className='text-sm text-muted-foreground'>
            Now a repair order for {formatDate(parseDay(estimate.date))}.
          </p>
          <Button
            type='button'
            variant='outline'
            disabled={isPending}
            onClick={() => change("estimate")}>
            Undo
            {isPending ?
              <LoaderCircle
                data-icon='inline-end'
                aria-hidden='true'
                className='animate-spin'
              />
            : <Undo2 data-icon='inline-end' aria-hidden='true' />}
          </Button>
        </>
      : <Button
          type='button'
          disabled={isPending}
          onClick={() => change("repair_order")}>
          {isPending ? "Saving..." : "Make repair order"}
          {isPending ?
            <LoaderCircle
              data-icon='inline-end'
              aria-hidden='true'
              className='animate-spin'
            />
          : <ClipboardCheck data-icon='inline-end' aria-hidden='true' />}
        </Button>
      }
      <FormError error={error} />
    </div>
  );
}
