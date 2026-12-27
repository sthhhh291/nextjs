"use client";

import { addDays, format, isSameDay, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

function toParam(day: Date) {
  return format(day, "yyyy-MM-dd");
}

// Calendar plus previous / today / next buttons. On smaller screens the
// calendar stays folded away behind the date, so the jobs come first. Changing the day updates the
// ?date= search param on `basePath`, which that page reads on the server.
export default function DayPicker({
  date,
  basePath,
}: {
  date: string;
  basePath: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCalendar, setShowCalendar] = useState(false);
  const selected = parseISO(date);
  const today = new Date();

  function goTo(day: Date) {
    setShowCalendar(false);
    startTransition(() => router.push(`${basePath}?date=${toParam(day)}`, { scroll: false }));
  }

  return (
    <div className='grid gap-3' aria-busy={isPending}>
      <div className='flex items-center gap-2'>
        <Button
          variant='outline'
          size='sm'
          className='max-lg:size-10'
          onClick={() => goTo(addDays(selected, -1))}>
          <ChevronLeft data-icon='inline-start' aria-hidden='true' />
          <span className='max-lg:sr-only'>Previous</span>
        </Button>
        <Button
          variant='outline'
          className='h-10 min-w-0 flex-1 lg:hidden'
          aria-expanded={showCalendar}
          onClick={() => setShowCalendar(!showCalendar)}>
          {format(selected, "EEE, MMM d")}
          <CalendarDays data-icon='inline-end' aria-hidden='true' />
        </Button>
        <Button
          variant='outline'
          size='sm'
          className='max-lg:order-last max-lg:h-10 max-lg:px-3'
          disabled={isSameDay(selected, today)}
          onClick={() => goTo(today)}>
          Today
          <CalendarDays
            data-icon='inline-end'
            aria-hidden='true'
            className='max-lg:hidden'
          />
        </Button>
        <Button
          variant='outline'
          size='sm'
          className='max-lg:size-10'
          onClick={() => goTo(addDays(selected, 1))}>
          <span className='max-lg:sr-only'>Next</span>
          <ChevronRight data-icon='inline-end' aria-hidden='true' />
        </Button>
      </div>
      {/* Keyed by month so the calendar follows the selected day when the
          buttons above move it into another month. */}
      <Calendar
        key={format(selected, "yyyy-MM")}
        mode='single'
        selected={selected}
        defaultMonth={selected}
        onSelect={(day) => day && goTo(day)}
        required
        className={cn(
          "rounded-lg border max-lg:mx-auto",
          !showCalendar && "max-lg:hidden",
        )}
      />
    </div>
  );
}
