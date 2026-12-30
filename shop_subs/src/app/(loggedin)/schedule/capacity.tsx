import type { ReactNode } from "react";
import type { DayHours } from "@/lib/capacity";
import { cn } from "@/lib/utils";

function formatHours(hours: number) {
  return hours.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

// Booked hours for a day against the shop's capacity, with a bar, how much
// room is left, and why the day differs from a normal one.
export default function DayCapacity({
  booked,
  capacity: { hours: capacity, note },
  edit,
}: {
  booked: number;
  capacity: DayHours;
  /** The button that changes the capacity, for those who may. */
  edit?: ReactNode;
}) {
  const remaining = capacity === null ? null : capacity - booked;
  const percent =
    capacity ? Math.min(100, (booked / capacity) * 100)
    : booked > 0 ? 100
    : 0;
  const isOver = remaining !== null && remaining < 0;

  return (
    <div className='grid w-32 gap-1.5 text-right sm:w-44'>
      <p className='text-2xl leading-none font-semibold tabular-nums'>
        {formatHours(booked)}
        {capacity !== null && (
          <span className='text-base font-normal text-muted-foreground'>
            {" "}
            / {formatHours(capacity)}
          </span>
        )}{" "}
        h
      </p>
      {capacity !== null && (
        <div
          className='h-1.5 overflow-hidden rounded-full bg-muted'
          role='meter'
          aria-label='Hours booked'
          aria-valuemin={0}
          aria-valuemax={capacity}
          aria-valuenow={booked}>
          <div
            className={cn(
              "h-full rounded-full",
              isOver ? "bg-destructive" : "bg-primary",
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
      <div className='flex items-center justify-end gap-1 text-xs text-muted-foreground'>
        <span className={cn(isOver && "font-medium text-destructive")}>
          {remaining === null ?
            "booked"
          : isOver ?
            `${formatHours(-remaining)} h over`
          : capacity === 0 ?
            "closed"
          : `${formatHours(remaining)} h open`}
        </span>
        {edit}
      </div>
      {note && (
        <p className='text-xs wrap-break-word text-muted-foreground'>{note}</p>
      )}
    </div>
  );
}
