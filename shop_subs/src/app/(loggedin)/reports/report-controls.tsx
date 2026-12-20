"use client";

import { format, parseISO } from "date-fns";
import { CalendarDays, LoaderCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Opens the same report with some of its choices changed. The old report stays
// on screen until the new one has loaded.
function useReportNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const open = (changes: Record<string, string>) => {
    const query = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(changes)) query.set(name, value);
    startTransition(() =>
      router.push(`${pathname}?${query}`, { scroll: false }),
    );
  };
  return [isPending, open] as const;
}

function Pending({ show }: { show: boolean }) {
  return (
    <span role='status' className='flex size-4 items-center'>
      {show && (
        <>
          <LoaderCircle aria-hidden='true' className='size-4 animate-spin' />
          <span className='sr-only'>Loading report</span>
        </>
      )}
    </span>
  );
}

export function YearPicker({ year, years }: { year: number; years: number[] }) {
  const [isPending, open] = useReportNavigation();
  return (
    <div className='flex items-center gap-2'>
      <Pending show={isPending} />
      <Select
        value={String(year)}
        onValueChange={(value) => value && open({ year: value })}>
        <SelectTrigger aria-label='Year' className='w-28'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {years.map((item) => (
              <SelectItem key={item} value={String(item)}>
                {item}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Picks one employee's report, or "all" for the comparison. */
export function EmployeePicker({
  value,
  employees,
}: {
  value: string;
  employees: { value: string; label: string }[];
}) {
  const [isPending, open] = useReportNavigation();
  const items = [{ value: "all", label: "All employees" }, ...employees];
  return (
    <div className='flex items-center gap-2'>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => next && open({ employee: next })}>
        <SelectTrigger aria-label='Employee' className='w-48'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Pending show={isPending} />
    </div>
  );
}

type Range = { from: string; to: string };

export function RangePicker({
  from,
  to,
  presets,
}: Range & { presets: (Range & { label: string })[] }) {
  const [isPending, navigate] = useReportNavigation();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<DateRange>();

  function show(range: Range) {
    setOpen(false);
    navigate({ from: range.from, to: range.to });
  }

  return (
    <div className='flex flex-wrap items-center gap-2'>
      {presets.map((preset) => {
        const isCurrent = preset.from === from && preset.to === to;
        return (
          <Button
            key={preset.label}
            size='sm'
            variant={isCurrent ? "default" : "ghost"}
            aria-pressed={isCurrent}
            onClick={() => show(preset)}>
            {preset.label}
          </Button>
        );
      })}
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) setPicked({ from: parseISO(from), to: parseISO(to) });
          setOpen(next);
        }}>
        <PopoverTrigger
          render={
            <Button variant='outline' size='sm'>
              {format(parseISO(from), "MMM d, yyyy")} –{" "}
              {format(parseISO(to), "MMM d, yyyy")}
              <CalendarDays data-icon='inline-end' aria-hidden='true' />
            </Button>
          }
        />
        <PopoverContent className='w-auto p-2' align='end'>
          <Calendar
            mode='range'
            selected={picked}
            onSelect={setPicked}
            defaultMonth={parseISO(to)}
            captionLayout='dropdown'
            startMonth={new Date(2004, 0)}
            resetOnSelect
          />
          <Button
            disabled={!picked?.from}
            onClick={() => {
              if (!picked?.from) return;
              show({
                from: format(picked.from, "yyyy-MM-dd"),
                to: format(picked.to ?? picked.from, "yyyy-MM-dd"),
              });
            }}>
            Show report
          </Button>
        </PopoverContent>
      </Popover>
      <Pending show={isPending} />
    </div>
  );
}
