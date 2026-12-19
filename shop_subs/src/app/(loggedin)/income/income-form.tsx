"use client";

import { saveIncome } from "@/actions/income";
import type { DialogControl } from "@/components/dialog-menu";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { paymentKey, paymentLabel } from "@/lib/income";
import { useDialogOpen } from "@/lib/use-dialog-open";
import type { Income } from "@/types";
import { Plus, Save } from "lucide-react";
import { startTransition, useActionState, useId, useState } from "react";

type Direction = "in" | "out";

// The dialog's contents. Mounted each time the dialog opens, so a new entry
// starts blank and an edit starts from the saved values.
function IncomeFields({
  entry,
  initialDirection,
  defaultDate,
  paymentTypes,
  onSaved,
}: {
  entry: Income | null;
  initialDirection: Direction;
  defaultDate: string;
  paymentTypes: string[];
  onSaved: () => void;
}) {
  const id = useId();
  const [state, formAction] = useActionState(
    async (prev: { success: boolean; error: string | null }, data: FormData) => {
      try {
        const result = await saveIncome(prev, data);
        if (result.success) startTransition(onSaved);
        return result;
      } catch {
        return {
          success: false,
          error: "Couldn't save. Check your connection and try again.",
        };
      }
    },
    { success: false, error: null },
  );
  // Controlled, so a failed save keeps what was typed.
  const [direction, setDirection] = useState(initialDirection);
  const [date, setDate] = useState(entry?.date.slice(0, 10) ?? defaultDate);
  const [amount, setAmount] = useState(
    entry ? Math.abs(entry.amount).toFixed(2) : "",
  );
  const [payee, setPayee] = useState(entry?.payee ?? "");
  const [description, setDescription] = useState(entry?.description ?? "");
  const [paymentType, setPaymentType] = useState(
    entry ? paymentKey(entry.payment_type) : "cash",
  );

  return (
    <form action={formAction} className='grid gap-5 sm:grid-cols-2'>
      {entry && <input type='hidden' name='id' value={entry.id} />}
      <input type='hidden' name='direction' value={direction} />
      <div
        role='group'
        aria-label='Direction'
        className='grid grid-cols-2 gap-2 sm:col-span-2'>
        {(["in", "out"] as const).map((value) => (
          <Button
            key={value}
            type='button'
            variant={direction === value ? "default" : "outline"}
            aria-pressed={direction === value}
            onClick={() => setDirection(value)}>
            {value === "in" ? "Money in" : "Money out"}
          </Button>
        ))}
      </div>
      <Field>
        <Label htmlFor={`${id}-amount`}>Amount</Label>
        <Input
          id={`${id}-amount`}
          name='amount'
          inputMode='decimal'
          placeholder='0.00'
          required
          autoFocus
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-date`}>Date</Label>
        <Input
          id={`${id}-date`}
          type='date'
          name='date'
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-payee`}>
          {direction === "in" ? "Received from" : "Paid to"}
        </Label>
        <Input
          id={`${id}-payee`}
          name='payee'
          required
          value={payee}
          onChange={(e) => setPayee(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-type`}>Payment type</Label>
        <Select
          name='payment_type'
          items={paymentTypes.map((type) => ({
            value: type,
            label: paymentLabel(type),
          }))}
          value={paymentType}
          onValueChange={(value) => setPaymentType(value ?? "other")}>
          <SelectTrigger id={`${id}-type`} className='w-full'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {paymentTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {paymentLabel(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field className='sm:col-span-2'>
        <Label htmlFor={`${id}-description`}>Description</Label>
        <Input
          id={`${id}-description`}
          name='description'
          placeholder='Optional'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      {state.error && (
        <p role='alert' className='text-sm text-destructive sm:col-span-2'>
          {state.error}
        </p>
      )}
      <SubmitButton
        className='sm:col-span-2'
        icon={entry ? <Save /> : <Plus />}>
        {entry ? "Save" : "Add entry"}
      </SubmitButton>
    </form>
  );
}

// Dialog for a cash entry. With no `entry` it adds one, from its own "Money
// in" or "Money out" button.
export default function IncomeForm({
  entry = null,
  direction = "in",
  defaultDate,
  paymentTypes,
  control,
}: {
  entry?: Income | null;
  /** Which way a new entry starts out; can be switched in the dialog. */
  direction?: Direction;
  defaultDate: string;
  paymentTypes: string[];
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
}) {
  const [open, setOpen] = useDialogOpen(control);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!control && (
        <DialogTrigger
          render={<Button variant={direction === "in" ? "default" : "outline"} />}>
          {direction === "in" ? "Money in" : "Money out"}
          <Plus data-icon='inline-end' aria-hidden='true' />
        </DialogTrigger>
      )}
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{entry ? "Edit entry" : "New entry"}</DialogTitle>
        </DialogHeader>
        <IncomeFields
          entry={entry}
          initialDirection={
            entry ?
              entry.amount < 0 ? "out"
              : "in"
            : direction
          }
          defaultDate={defaultDate}
          paymentTypes={paymentTypes}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
