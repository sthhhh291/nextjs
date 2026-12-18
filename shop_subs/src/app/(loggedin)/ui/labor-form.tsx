"use client";
import { saveLabor } from "@/actions/labor";
import { getadmin } from "@/actions/admin";
import { useActionState } from "react";
import type { Labor } from "@/types";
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

function laborPrice(rate: number, hours: number) {
  return Math.round(rate * hours * 100) / 100;
}

export default function SubForm(params: {
  labor: Labor | null;
  sub_id: number;
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
}) {
  const data = params.labor;
  const sub_id = params.sub_id;
  const [open, setOpen] = useDialogOpen(params.control);
  const buttonAction = data ? "Save" : "Add labor";
  const [state, formAction] = useActionState(saveLabor, {
    error: null,
    success: false,
    labor: null,
  });
  const [description, setDescription] = useState(data?.description || "");
  const [hours, setHours] = useState(data?.hours || 0);
  const [rate, setRate] = useState(data?.rate || 0);
  const [price, setPrice] = useState(data?.price || 0);
  // Hours as last typed, for when the labor rate arrives after typing starts.
  const latestHours = useRef(hours);
  const isNew = !data;

  // Start new items at the shop's labor rate. Saved items keep their own rate
  // and price until someone changes them.
  useEffect(() => {
    if (!isNew) return;
    let active = true;

    const loadAdmin = async () => {
      try {
        const admin = await getadmin();
        if (active) {
          setRate(admin.labor_rate);
          setPrice(laborPrice(admin.labor_rate, latestHours.current));
        }
      } catch (error) {
        console.error("Failed to load admin:", error);
      }
    };

    loadAdmin();

    return () => {
      active = false;
    };
  }, [isNew]);

  // The price is recalculated only here, when the rate or hours are edited, so
  // opening a saved item never changes it.
  function changeRate(next: number) {
    setRate(next);
    setPrice(laborPrice(next, hours));
  }

  function changeHours(next: number) {
    latestHours.current = next;
    setHours(next);
    setPrice(laborPrice(rate, next));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!params.control && (
        <DialogTrigger
          render={
            <Button variant='outline' size='sm'>
              Add labor
              <Plus data-icon='inline-end' aria-hidden='true' />
            </Button>
          }
        />
      )}
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {data ? "Edit labor item" : "New labor item"}
          </DialogTitle>
        </DialogHeader>
        <form
          action={formAction}
          onSubmit={() => setOpen(false)}
          className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {data && <input type='hidden' name='id' value={data.id} />}
          <input type='hidden' name='sub_estimate_id' value={sub_id} />
          <FieldGroup>
            <Field>
              <Label htmlFor='description'>Description</Label>
              <Input
                type='text'
                name='description'
                placeholder='Description...'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor='rate'>Labor Rate</Label>
              <Input
                type='number'
                step='any'
                name='rate'
                placeholder='Labor Rate...'
                value={rate}
                onChange={(e) => changeRate(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor='hours'>Labor Hours</Label>
              <Input
                type='number'
                step={0.1}
                name='hours'
                placeholder='Labor Hours...'
                value={hours}
                onChange={(e) => changeHours(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor='price'>Price</Label>
              <Input
                type='number'
                name='price'
                step={0.01}
                placeholder='Price...'
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </Field>
          </FieldGroup>
          {state.error && (
            <p className='text-sm text-destructive sm:col-span-2'>
              {state.error}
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
