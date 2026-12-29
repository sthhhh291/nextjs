"use client";

import { saveMarkup } from "@/actions/markup";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Markup } from "@/types";
import { Plus, Save } from "lucide-react";
import { startTransition, useActionState, useId, useState } from "react";

// Fields for a markup rule. With no `markup` it adds one, then goes blank,
// ready for the next.
export default function MarkupForm({
  markup,
  onSaved,
}: {
  markup: Markup | null;
  onSaved?: () => void;
}) {
  const fieldId = useId();
  // Controlled, so a failed save keeps what was typed.
  const [amount, setAmount] = useState(markup?.amount.toString() ?? "");
  const [factor, setFactor] = useState(markup?.markup_factor.toString() ?? "");
  const [state, formAction] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveMarkup>>, form: FormData) => {
      const result = await saveMarkup(prev, form);
      if (result.success) {
        startTransition(() => {
          // Blank again, so pressing the button twice can't add the same
          // rule twice.
          if (!markup) {
            setAmount("");
            setFactor("");
          }
          onSaved?.();
        });
      }
      return result;
    },
    { error: null, success: false, markup: null },
  );

  return (
    <form
      action={formAction}
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        !markup && "lg:grid-cols-[1fr_1fr_auto] lg:items-end",
      )}>
      {markup && <input type='hidden' name='id' value={markup.id} />}
      <Field>
        <Label htmlFor={`${fieldId}-amount`}>Part cost</Label>
        <Input
          id={`${fieldId}-amount`}
          name='amount'
          inputMode='decimal'
          autoComplete='off'
          placeholder='100'
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${fieldId}-markup_factor`}>Markup factor</Label>
        <Input
          id={`${fieldId}-markup_factor`}
          name='markup_factor'
          inputMode='decimal'
          autoComplete='off'
          placeholder='1.5'
          value={factor}
          onChange={(e) => setFactor(e.target.value)}
        />
      </Field>
      <FormError
        error={state.error}
        className={cn(
          "sm:col-span-2",
          !markup && "lg:order-last lg:col-span-full",
        )}
      />
      <SubmitButton
        className={cn("sm:col-span-2", !markup && "lg:col-span-1")}
        icon={markup ? <Save /> : <Plus />}>
        {markup ? "Save" : "Add rule"}
      </SubmitButton>
      {!markup && state.success && (
        <p
          role='status'
          className='order-last col-span-full text-sm text-muted-foreground'>
          Rule added.
        </p>
      )}
    </form>
  );
}
