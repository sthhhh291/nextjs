"use client";

import { saveCapacity } from "@/actions/capacity";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { LoaderCircle, Save, SquarePen } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";

function formatHours(hours: number) {
  return hours.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

// Booked hours for a day against the shop's capacity, with a bar and how
// much room is left. Capacity is editable for this day or as the default.
export default function DayCapacity({
  day,
  booked,
  capacity,
  isOverride,
  defaultCapacity,
  canSetDefault,
}: {
  day: string;
  booked: number;
  /** Hours available this day; null when no capacity has been set. */
  capacity: number | null;
  /** Whether `capacity` is set for this day rather than the default. */
  isOverride: boolean;
  defaultCapacity: number | null;
  /** The hours for every day are a shop setting, which only admins change. */
  canSetDefault: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputId = useId();

  const remaining = capacity === null ? null : capacity - booked;
  const percent =
    capacity ? Math.min(100, (booked / capacity) * 100)
    : booked > 0 ? 100
    : 0;
  const isOver = remaining !== null && remaining < 0;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setHours(capacity === null ? "" : String(capacity));
      setError(null);
    }
  }

  function save(input: Parameters<typeof saveCapacity>[0]) {
    setError(null);
    startTransition(async () => {
      const result = await saveCapacity(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
    });
  }

  function saveTyped(scope: "default" | "day") {
    const value = Number(hours);
    if (hours.trim() === "" || !Number.isFinite(value) || value < 0) {
      setError("Enter a number of hours.");
      return;
    }
    save(
      scope === "day" ?
        { scope, day, hours: value }
      : { scope, hours: value },
    );
  }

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
          : `${formatHours(remaining)} h open`}
        </span>
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label='Edit capacity'
              />
            }>
            <SquarePen aria-hidden='true' />
          </PopoverTrigger>
          <PopoverContent align='end' className='grid w-72 gap-3'>
            <Field>
              <Label htmlFor={inputId}>Productive hours</Label>
              <Input
                id={inputId}
                type='number'
                min='0'
                step='0.5'
                inputMode='decimal'
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveTyped("day");
                  }
                }}
              />
            </Field>
            <p className='text-xs text-muted-foreground'>
              {isOverride ?
                `Set for this day, in this browser only. Every day: ${defaultCapacity === null ? "not set" : `${formatHours(defaultCapacity)} h`}.`
              : canSetDefault ?
                "“Every day” is shared with everyone. “This day” only shows in this browser."
              : "Changes this day, in this browser only."}
            </p>
            <FormError error={error} className='text-xs' />
            <div className='flex flex-wrap justify-end gap-2'>
              {isOverride && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  disabled={isPending}
                  onClick={() => save({ scope: "day", day, hours: null })}>
                  Undo
                </Button>
              )}
              {canSetDefault && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={isPending}
                  onClick={() => saveTyped("default")}>
                  Every day
                </Button>
              )}
              <Button
                type='button'
                size='sm'
                disabled={isPending}
                onClick={() => saveTyped("day")}>
                This day
                {isPending ?
                  <LoaderCircle
                    data-icon='inline-end'
                    aria-hidden='true'
                    className='animate-spin'
                  />
                : <Save data-icon='inline-end' aria-hidden='true' />}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
