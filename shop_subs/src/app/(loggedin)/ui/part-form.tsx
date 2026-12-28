"use client";
import { savePart } from "@/actions/parts";
import { getMarkup } from "@/actions/markup";
import { useId, startTransition, useActionState } from "react";
import type { Markup, Part } from "@/types";
import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDialogOpen } from "@/lib/use-dialog-open";
import type { DialogControl } from "@/components/dialog-menu";
import { SubmitButton } from "@/components/submit-button";
import { FieldGroup, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Save } from "lucide-react";

const DEFAULT_MARKUP = 1.86;

function roundCents(value: number) {
  return Math.round(value * 100) / 100;
}

// Markup factor for a part cost, interpolated between the rows of the shop's
// markup table and rounded to 2 decimals.
function markupFor(num: number, markups: Markup[]): number {
  return roundCents(interpolateMarkup(num, markups));
}

function interpolateMarkup(num: number, markups: Markup[]): number {
  const sortedMarkups = [...markups]
    .filter(
      (markup) =>
        Number.isFinite(Number(markup.amount)) &&
        Number.isFinite(Number(markup.markup_factor)),
    )
    .sort((a, b) => Number(a.amount) - Number(b.amount));

  if (sortedMarkups.length === 0) {
    return 1;
  }

  const first = sortedMarkups[0];
  const last = sortedMarkups[sortedMarkups.length - 1];

  if (num <= Number(first.amount)) {
    return Number(first.markup_factor);
  }

  if (num >= Number(last.amount)) {
    return Number(last.markup_factor);
  }

  for (let index = 1; index < sortedMarkups.length; index++) {
    const lower = sortedMarkups[index - 1];
    const upper = sortedMarkups[index];

    const lowAmount = Number(lower.amount);
    const highAmount = Number(upper.amount);
    if (num <= highAmount) {
      const position = (num - lowAmount) / (highAmount - lowAmount);
      const lowFactor = Number(lower.markup_factor);
      const highFactor = Number(upper.markup_factor);
      return lowFactor + position * (highFactor - lowFactor);
    }
  }

  return Number(last.markup_factor);
}

export default function SubForm(params: {
  part: Part | null;
  sub_id: number;
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
}) {
  const fieldId = useId();
  const data = params.part;
  const sub_id = params.sub_id;
  const [open, setOpen] = useDialogOpen(params.control);
  const buttonAction = data ? "Save" : "Add part";
  const [state, formAction, isPending] = useActionState(savePart, {
    error: null,
    success: false,
    parts: null,
  });
  // A result from before the dialog was last opened; its error is not shown.
  const [oldState, setOldState] = useState<typeof state>();
  const error = state === oldState ? null : state.error;
  const [description, setDescription] = useState(data?.description || "");
  const [manufacturer, setManufacturer] = useState(data?.manufacturer || "");
  const [part_number, setPartNumber] = useState(data?.part_number || "");
  const [quantity, setQuantity] = useState(data?.quantity ?? 1);
  const [cost, setCost] = useState(data?.cost || 0);
  const [list, setList] = useState(data?.list || 0);
  const [price, setPrice] = useState(data?.price || 0);
  const [markups, setMarkups] = useState<Markup[]>([]);
  // For a saved part, the markup its price works out to.
  const [markup, setMarkup] = useState(
    data && data.cost > 0 ? roundCents(data.price / data.cost) : DEFAULT_MARKUP,
  );
  const savedCost = data?.cost || 0;
  const latestCost = useRef(savedCost);

  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => setOpen(false));
    }
  }, [isPending, state.success, setOpen]);

  // load markup tables
  useEffect(() => {
    let active = true;

    const loadMarkup = async () => {
      try {
        const table: Markup[] = await getMarkup();
        if (!active) return;
        setMarkups(table);
        // The cost may have been typed before the table arrived.
        if (latestCost.current !== savedCost) {
          applyMarkup(markupFor(latestCost.current, table), latestCost.current);
        }
      } catch (error) {
        console.error("Failed to load markup:", error);
      }
    };

    loadMarkup();

    return () => {
      active = false;
    };
  }, [savedCost]);

  function applyMarkup(nextMarkup: number, nextCost: number) {
    const nextPrice = roundCents(nextMarkup * nextCost);
    setMarkup(nextMarkup);
    setPrice(nextPrice);
    setList(nextPrice);
  }

  // Prices are recalculated only when the cost or markup is edited, so opening
  // a saved part never changes a price that was set by hand.
  function changeCost(next: number) {
    latestCost.current = next;
    setCost(next);
    applyMarkup(markupFor(next, markups), next);
  }

  // "Add part" starts blank every time, not with the last item added.
  function changeOpen(next: boolean) {
    if (next) {
      setOldState(state);
      if (!data) {
        latestCost.current = 0;
        setDescription("");
        setManufacturer("");
        setPartNumber("");
        setQuantity(1);
        setCost(0);
        setList(0);
        setPrice(0);
        setMarkup(DEFAULT_MARKUP);
      }
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {!params.control && (
        <DialogTrigger
          render={
            <Button variant='outline' size='sm'>
              Add part
              <Plus data-icon='inline-end' aria-hidden='true' />
            </Button>
          }
        />
      )}
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{data ? "Edit part" : "New part"}</DialogTitle>
        </DialogHeader>
        <form
          action={formAction}
          className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {data && <input type='hidden' name='id' value={data.id} />}
          <input type='hidden' name='sub_estimate_id' value={sub_id} />
          <FieldGroup>
            <Field>
              <Label htmlFor={`${fieldId}-description`}>Description</Label>
              <Input
                id={`${fieldId}-description`}
                type='text'
                name='description'
                placeholder='Description...'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-manufacturer`}>Manufacturer Number</Label>
              <Input
                id={`${fieldId}-manufacturer`}
                type='text'
                name='manufacturer'
                placeholder='Manufacturer Number...'
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-part_number`}>Part Number</Label>
              <Input
                id={`${fieldId}-part_number`}
                type='text'
                name='part_number'
                placeholder='Part Number...'
                value={part_number}
                onChange={(e) => setPartNumber(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-quantity`}>Quantity</Label>
              <Input
                id={`${fieldId}-quantity`}
                type='number'
                step={1}
                name='quantity'
                placeholder='Quantity...'
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-markup`}>Part Markup</Label>
              <Input
                id={`${fieldId}-markup`}
                type='number'
                step={0.01}
                name='markup'
                placeholder='Part Markup...'
                value={markup}
                onChange={(e) => applyMarkup(Number(e.target.value), cost)}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-cost`}>Part Cost</Label>
              <Input
                id={`${fieldId}-cost`}
                type='number'
                step={0.01}
                name='cost'
                placeholder='Part Cost...'
                value={cost}
                onChange={(e) => changeCost(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-list`}>List Price</Label>
              <Input
                id={`${fieldId}-list`}
                type='number'
                name='list'
                step={0.01}
                placeholder='Price...'
                value={list}
                onChange={(e) => setList(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-price`}>Price</Label>
              <Input
                id={`${fieldId}-price`}
                type='number'
                name='price'
                step={0.01}
                placeholder='Price...'
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </Field>
          </FieldGroup>
          {error && (
            <p role='alert' className='text-sm text-destructive sm:col-span-2'>
              {error}
            </p>
          )}
          <SubmitButton className='sm:col-span-2' icon={data ? <Save /> : <Plus />}>
            {buttonAction}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
