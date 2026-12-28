"use client";
import { keepTypedValues, useDialogError } from "@/lib/dialog-form";
import { saveSubEstimate } from "@/actions/sub-estimate";
import { useId, startTransition, useActionState } from "react";
import type { Sub_estimate } from "@/types";
import { useEffect } from "react";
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
import { Plus, Save } from "lucide-react";
import { FieldGroup, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SubForm(params: {
  sub: Sub_estimate | null;
  estimate_id: number;
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
}) {
  const fieldId = useId();
  const data = params.sub;
  const estimate_id = params.estimate_id;
  const [open, setOpen] = useDialogOpen(params.control);
  const buttonAction = data ? "Save" : "Add service";
  const [state, formAction, isPending] = useActionState(saveSubEstimate, {
    error: null,
    success: false,
    sub: null,
  });
  const { error, clearError } = useDialogError(state);

  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => setOpen(false));
    }
  }, [isPending, state.success, setOpen]);

  function changeOpen(next: boolean) {
    if (next) clearError();
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {!params.control && (
        <DialogTrigger
          render={
            <Button>
              Add service
              <Plus data-icon='inline-end' aria-hidden='true' />
            </Button>
          }
        />
      )}
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{data ? "Edit service" : "New service"}</DialogTitle>
        </DialogHeader>
        {/* Remount when the saved record changes so the fields pick up the new
            defaults (Base UI warns if an uncontrolled default changes in place). */}
        <form
          key={JSON.stringify(data)}
          ref={keepTypedValues}
          action={formAction}
          className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {data && <input type='hidden' name='id' value={data.id} />}
          {data && (
            <input
              type='hidden'
              name='is_active'
              value={String(data.is_active ?? true)}
            />
          )}
          <input type='hidden' name='estimate_id' value={estimate_id} />
          <FieldGroup>
            <Field>
              <Label htmlFor={`${fieldId}-description`}>Description</Label>
              <Input
                id={`${fieldId}-description`}
                type='text'
                name='description'
                placeholder='Description...'
                defaultValue={data?.description ?? ""}
                // onChange={(e) => setDescription(e.target.value)}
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
