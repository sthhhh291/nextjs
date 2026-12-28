"use client";
import { keepTypedValues, useDialogError } from "@/lib/dialog-form";
import { saveCustomer } from "@/actions/customer";
import { startTransition, useActionState } from "react";
import type { Customer } from "@/types";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldGroup, FieldSet, Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { Plus, Save, SquarePen } from "lucide-react";

export default function CustomerForm(params: {
  customer: Customer | null;
  /** Show the Edit button as a full-size outlined button, for page headers. */
  outlined?: boolean;
}) {
  const data = params.customer;
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(saveCustomer, {
    error: null,
    success: false,
    customer: data || null,
  });
  // const [firstName, setFirstName] = useState(data?.first_name || "");
  // const [lastName, setLastName] = useState(data?.last_name || "");
  // const [notes, setNotes] = useState(data?.notes || "");
  const { error, clearError } = useDialogError(state);
  const buttonAction = data ? "Save" : "Add customer";

  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => setOpen(false));
    }
  }, [isPending, state.success]);

  function changeOpen(next: boolean) {
    if (next) clearError();
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            variant={
              !data ? "default"
              : params.outlined ?
                "outline"
              : "ghost"
            }
            size={data && !params.outlined ? "sm" : "default"}
            aria-label={data ? "Edit customer" : undefined}>
            {data ? "Edit" : "Add customer"}
            {data ?
              <SquarePen data-icon='inline-end' aria-hidden='true' />
            : <Plus data-icon='inline-end' aria-hidden='true' />}
          </Button>
        }
      />
      <DialogContent>
        {/* Remount when the saved record changes so the fields pick up the new
            defaults (Base UI warns if an uncontrolled default changes in place). */}
        <form
          key={JSON.stringify(data)}
          ref={keepTypedValues}
          action={formAction}
          className='grid gap-4'>
          {data && <input type='hidden' name='id' value={data.id} />}
          <DialogHeader>
            <DialogTitle>{data ? "Edit customer" : "New customer"}</DialogTitle>
            <FieldGroup>
              <FieldSet>
                <Field orientation='responsive'>
                  <Label htmlFor='first_name'>First Name</Label>
                  <Input
                    id='first_name'
                    name='first_name'
                    defaultValue={data?.first_name || ""}
                    // onChange={(e) => setFirstName(e.target.value)}
                  />
                </Field>
                <Field orientation='responsive'>
                  <Label htmlFor='last_name'>Last Name</Label>
                  <Input
                    id='last_name'
                    name='last_name'
                    defaultValue={data?.last_name || ""}
                    // onChange={(e) => setLastName(e.target.value)}
                  />
                </Field>
                <Field orientation='responsive'>
                  <Label htmlFor='notes'>Notes</Label>
                  <Textarea
                    id='notes'
                    name='notes'
                    defaultValue={data?.notes || ""}
                    // onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>
              </FieldSet>
            </FieldGroup>
          </DialogHeader>
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
          <SubmitButton icon={data ? <Save /> : <Plus />}>
            {buttonAction}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
