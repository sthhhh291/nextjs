"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { saveMarkup, deleteMarkup } from "@/actions/markup";
import { useActionState } from "react";
import type { Markup } from "@/types";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Card } from "@/components/ui/card";
import { Plus, Save } from "lucide-react";
export default function MarkupForm(params: { markup: Markup | null }) {
  const data = params.markup;
  const [state, formAction] = useActionState(saveMarkup, {
    error: null,
    success: false,
    markup: null,
  });
  const [amount, setAmount] = useState(data?.amount ?? "");
  const [markup_factor, setMarkupFactor] = useState(data?.markup_factor ?? "");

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
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <Field>
            <Label htmlFor='amount'>Amount</Label>
            <Input
              type='text'
              inputMode='decimal'
              name='amount'
              placeholder='100'
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor='markup_factor'>Markup Factor</Label>
            <Input
              type='text'
              name='markup_factor'
              placeholder='1.5'
              value={markup_factor}
              onChange={(e) => setMarkupFactor(e.target.value)}
            />
          </Field>
          {/* <Field>
            <Label htmlFor='shop_fees_percent'>shop_fees_percent</Label>
            <Input
              type='text'
              name='shop_fees_percent'
              placeholder='model...'
              value={shop_fees_percent}
              onChange={(e) => setShopFeesPercent(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor='shop_fees_limit'>shop_fees_limit</Label>
            <Input
              type='text'
              name='shop_fees_limit'
              placeholder='Shop fees upper limit...'
              value={shop_fees_limit}
              onChange={(e) => setShopFeesLimit(e.target.value)}
            />
          </Field> */}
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
