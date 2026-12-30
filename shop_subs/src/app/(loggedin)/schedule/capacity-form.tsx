"use client";

import { clearCapacity, saveCapacity } from "@/actions/capacity";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  weekOf,
  workWeekOf,
  type DayHours,
  type DayRange,
} from "@/lib/capacity";
import { keepTypedValues } from "@/lib/dialog-form";
import { format, parseISO } from "date-fns";
import { LoaderCircle, Save, SquarePen, Undo2 } from "lucide-react";
import { useId, useState, useTransition } from "react";

type Scope = "day" | "workweek" | "week" | "dates" | "normal";

const short = (day: string) => format(parseISO(day), "MMM d");
const span = ({ start, end }: DayRange) => `${short(start)} – ${short(end)}`;

// Changes the shop's hours for a day, a week, any dates, or every normal day.
// Only for admins; the API refuses anyone else.
export default function CapacityForm({
  day,
  current,
  normalHours,
}: {
  day: string;
  current: DayHours;
  normalHours: number | null;
}) {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("day");
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");
  const [dates, setDates] = useState<DayRange>({ start: day, end: day });
  const [error, setError] = useState<string | null>(null);
  const [isClearing, startClearing] = useTransition();

  const scopes: { value: Scope; label: string }[] = [
    { value: "day", label: `This day (${short(day)})` },
    { value: "workweek", label: `Monday to Friday (${span(workWeekOf(day))})` },
    { value: "week", label: `Whole week (${span(weekOf(day))})` },
    { value: "dates", label: "Other dates" },
    { value: "normal", label: "Every normal day" },
  ];
  const days: DayRange | null =
    scope === "day" ? { start: day, end: day }
    : scope === "workweek" ? workWeekOf(day)
    : scope === "week" ? weekOf(day)
    : scope === "dates" ? dates
    : null;

  // What the box starts with: the hours being changed.
  const startingHours = (value: Scope) =>
    String((value === "normal" ? normalHours : current.hours) ?? "");

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    setScope("day");
    setHours(startingHours("day"));
    setNote(current.note ?? "");
    setDates({ start: day, end: day });
    setError(null);
  }

  function changeScope(next: Scope) {
    if (hours === startingHours(scope)) setHours(startingHours(next));
    setScope(next);
  }

  async function save() {
    if (hours.trim() === "") {
      setError("Enter a number of hours.");
      return;
    }
    const result = await saveCapacity({ hours: Number(hours), days, note });
    setError(result.error);
    if (!result.error) setOpen(false);
  }

  function clear() {
    if (!days) return;
    startClearing(async () => {
      const result = await clearCapacity(days);
      setError(result.error);
      if (!result.error) setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-xs'
            aria-label='Edit capacity'
          />
        }>
        <SquarePen aria-hidden='true' />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shop capacity</DialogTitle>
          <DialogDescription>
            {normalHours === null ?
              "No hours are set for a normal day yet."
            : `A normal day is ${normalHours} h.`}
          </DialogDescription>
        </DialogHeader>
        <form ref={keepTypedValues} action={save} className='grid gap-4'>
          <Field>
            <Label htmlFor={`${fieldId}-scope`}>Change</Label>
            <Select
              items={scopes}
              value={scope}
              onValueChange={(value) => value && changeScope(value)}>
              <SelectTrigger id={`${fieldId}-scope`} className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {scopes.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {scope === "dates" && (
            <div className='grid grid-cols-2 gap-4'>
              <Field>
                <Label htmlFor={`${fieldId}-start`}>First day</Label>
                <Input
                  id={`${fieldId}-start`}
                  type='date'
                  required
                  value={dates.start}
                  onChange={(e) =>
                    setDates({ ...dates, start: e.target.value })
                  }
                />
              </Field>
              <Field>
                <Label htmlFor={`${fieldId}-end`}>Last day</Label>
                <Input
                  id={`${fieldId}-end`}
                  type='date'
                  required
                  min={dates.start}
                  value={dates.end}
                  onChange={(e) => setDates({ ...dates, end: e.target.value })}
                />
              </Field>
            </div>
          )}
          <Field>
            <Label htmlFor={`${fieldId}-hours`}>Hours per day</Label>
            <Input
              id={`${fieldId}-hours`}
              type='number'
              min='0'
              step='any'
              inputMode='decimal'
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </Field>
          {scope !== "normal" && (
            <Field>
              <Label htmlFor={`${fieldId}-note`}>Note (optional)</Label>
              <Input
                id={`${fieldId}-note`}
                type='text'
                autoComplete='off'
                placeholder='Vacation, extra help...'
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
          )}
          <p className='text-xs text-muted-foreground'>
            {scope === "normal" ?
              "Days with their own hours keep them."
            : scope === "day" ?
              "Everyone sees this change. Use 0 for a day the shop is closed."
            : "Everyone sees this change. It replaces any hours already set for these days."
            }
          </p>
          <FormError error={error} />
          <div className='flex flex-wrap justify-end gap-2'>
            {days && (scope !== "day" || current.isOwn) && (
              <Button
                type='button'
                variant='outline'
                disabled={isClearing}
                onClick={clear}>
                Use normal hours
                {isClearing ?
                  <LoaderCircle
                    data-icon='inline-end'
                    aria-hidden='true'
                    className='animate-spin'
                  />
                : <Undo2 data-icon='inline-end' aria-hidden='true' />}
              </Button>
            )}
            <SubmitButton icon={<Save />} disabled={isClearing}>
              Save
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
