"use client";

import { addDays, format, isSameDay, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

function toParam(day: Date) {
  return format(day, "yyyy-MM-dd");
}

// Calendar plus previous / today / next buttons. Changing the day updates the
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
  const selected = parseISO(date);
  const today = new Date();

  function goTo(day: Date) {
    startTransition(() => router.push(`${basePath}?date=${toParam(day)}`, { scroll: false }));
  }

  return (
    <div className='space-y-3' aria-busy={isPending}>
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          variant='outline'
          size='sm'
          onClick={() => goTo(addDays(selected, -1))}>
          <ChevronLeft data-icon='inline-start' aria-hidden='true' />
          Previous
        </Button>
        <Button
          variant='outline'
          size='sm'
          disabled={isSameDay(selected, today)}
          onClick={() => goTo(today)}>
          Today
          <CalendarDays data-icon='inline-end' aria-hidden='true' />
        </Button>
        <Button
          variant='outline'
          size='sm'
          onClick={() => goTo(addDays(selected, 1))}>
          Next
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
        className='rounded-lg border'
      />
    </div>
  );
}
