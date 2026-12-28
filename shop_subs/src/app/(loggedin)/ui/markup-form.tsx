"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { saveMarkup, deleteMarkup } from "@/actions/markup";
import { startTransition, useActionState, useId } from "react";
import type { Markup } from "@/types";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Card } from "@/components/ui/card";
import { Plus, Save } from "lucide-react";
export default function MarkupForm(params: { markup: Markup | null }) {
  const fieldId = useId();
  const data = params.markup;
  const [amount, setAmount] = useState(data?.amount ?? "");
  const [markup_factor, setMarkupFactor] = useState(data?.markup_factor ?? "");
  const [state, formAction] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveMarkup>>, form: FormData) => {
      const result = await saveMarkup(prev, form);
      // Ready for the next rule, so pressing the button again can't add the
      // same one twice.
      if (result.success && !data) {
        startTransition(() => {
          setAmount("");
          setMarkupFactor("");
        });
      }
      return result;
    },
    { error: null, success: false, markup: null },
  );

  const buttonAction = data ? "Save" : "Add markup";

  return (
    <Card>
      <form action={formAction} className='p-4 sm:p-5'>
        {data && <input type='hidden' name='id' value={data.id} />}
        {state.error && (
          <p role='alert' className='mb-4 text-sm text-destructive'>
            {state.error}
          </p>
        )}
        {state.success && (
          <p role='status' className='mb-4 text-sm text-muted-foreground'>
            {data ? "Saved." : "Markup added."}
          </p>
        )}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <Field>
            <Label htmlFor={`${fieldId}-amount`}>Amount</Label>
            <Input
              id={`${fieldId}-amount`}
              type='text'
              inputMode='decimal'
              name='amount'
              placeholder='100'
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-markup_factor`}>Markup Factor</Label>
            <Input
              id={`${fieldId}-markup_factor`}
              type='text'
              name='markup_factor'
              placeholder='1.5'
              value={markup_factor}
              onChange={(e) => setMarkupFactor(e.target.value)}
            />
          </Field>
          <Field>
            <Label aria-hidden='true' className='invisible'>
              Action
            </Label>
            <SubmitButton className='w-full' icon={data ? <Save /> : <Plus />}>
              {buttonAction}
            </SubmitButton>
          </Field>
          {data && (
            <Field>
              <Label className='invisible'>Delete</Label>
              <ConfirmDeleteButton
                className='w-full'
                title='Delete this markup?'
                onConfirm={() => deleteMarkup(data.id)}
              />
            </Field>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}
