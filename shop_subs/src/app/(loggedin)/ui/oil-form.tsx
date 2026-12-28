"use client";
import { saveOil } from "@/actions/oil";
import { useId, startTransition, useActionState, useState } from "react";
import type { Part } from "@/types";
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

// What was typed in the form, in the shape of a saved item.
function typedOil(formData: FormData): Part {
  const text = (name: string) => String(formData.get(name) ?? "");
  const number = (name: string) => Number(formData.get(name) ?? 0);
  return {
    id: number("id"),
    sub_estimate_id: number("sub_estimate_id"),
    description: text("description"),
    manufacturer: text("manufacturer"),
    part_number: text("part_number"),
    quantity: number("quantity"),
    cost: number("cost"),
    list: number("list"),
    price: number("price"),
  };
}

type SaveState = {
  error: string | null;
  success: boolean;
  oil: Part | null;
};

export default function SubForm(params: {
  oil: Part | null;
  sub_id: number;
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
}) {
  const fieldId = useId();
  const data = params.oil;
  const sub_id = params.sub_id;
  const [open, setOpen] = useDialogOpen(params.control);
  const buttonAction = data ? "Save" : "Add oil";
  const [state, formAction] = useActionState(
    async (prev: SaveState, formData: FormData): Promise<SaveState> => {
      let result: SaveState;
      try {
        result = await saveOil(prev, formData);
      } catch {
        result = {
          error: "Couldn't save. Check your connection and try again.",
          success: false,
          oil: null,
        };
      }
      // Stay open if the save failed, so the error can be read.
      if (!result.success) return { ...result, oil: typedOil(formData) };
      startTransition(() => setOpen(false));
      return result;
    },
    { error: null, success: false, oil: null },
  );
  // A result from before the dialog was last opened; its error is not shown.
  const [oldState, setOldState] = useState<typeof state>();
  const error = state === oldState ? null : state.error;
  // The form is cleared after every save, so a failed one refills it with what
  // was typed.
  const values = error ? state.oil : data;

  function changeOpen(next: boolean) {
    if (next) {
      setOldState(state);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {!params.control && (
        <DialogTrigger
          render={
            <Button variant='outline' size='sm'>
              Add oil
              <Plus data-icon='inline-end' aria-hidden='true' />
            </Button>
          }
        />
      )}
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{data ? "Edit oil item" : "New oil item"}</DialogTitle>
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
                defaultValue={values?.description || ""}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-manufacturer`}>Manufacturer Number</Label>
              <Input
                id={`${fieldId}-manufacturer`}
                type='text'
                name='manufacturer'
                placeholder='Manufacturer Number...'
                defaultValue={values?.manufacturer || ""}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-part_number`}>Part Number</Label>
              <Input
                id={`${fieldId}-part_number`}
                type='text'
                name='part_number'
                placeholder='Part Number...'
                defaultValue={values?.part_number || ""}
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
                defaultValue={values?.quantity ?? 1}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-cost`}>Oil Cost</Label>
              <Input
                id={`${fieldId}-cost`}
                type='number'
                step={0.01}
                name='cost'
                placeholder='Oil Cost...'
                defaultValue={values?.cost || 0}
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
                defaultValue={values?.list || 0}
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
                defaultValue={values?.price || 0}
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
