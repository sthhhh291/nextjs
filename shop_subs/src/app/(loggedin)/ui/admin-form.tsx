"use client";
import { saveAdmin } from "@/actions/admin";
import { useId, useActionState } from "react";
import type { Admin } from "@/types";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Plus, Save } from "lucide-react";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Card } from "@/components/ui/card";
import { FormError } from "@/components/form-error";
export default function AdminForm(params: { admin: Admin | null }) {
  const fieldId = useId();
  const data = params.admin;
  const [state, formAction] = useActionState(saveAdmin, {
    error: null,
    success: false,
    admin: null,
  });
  const [tax_rate, setTaxRate] = useState(data?.tax_rate ?? "");
  const [labor_rate, setLaborRate] = useState(data?.labor_rate ?? "");
  const [shop_fees_percent, setShopFeesPercent] = useState(
    data?.shop_fees_percent ?? "",
  );
  const [shop_fees_limit, setShopFeesLimit] = useState(
    data?.shop_fees_limit ?? "",
  );

  const [daily_capacity_hours, setDailyCapacity] = useState(
    data?.daily_capacity_hours ?? "",
  );

  const buttonAction = data ? "Save" : "Create settings";

  return (
    <Card>
      <form action={formAction} className='p-4 sm:p-5'>
        {data && <input type='hidden' name='id' value={data.id} />}
        <FormError error={state.error} className='mb-4' />
        {state.success && (
          <p role='status' className='mb-4 text-sm text-muted-foreground'>
            Saved.
          </p>
        )}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <Field>
            <Label htmlFor={`${fieldId}-tax_rate`}>Tax Rate</Label>
            <Input
              id={`${fieldId}-tax_rate`}
              type='text'
              inputMode='decimal'
              name='tax_rate'
              placeholder='Tax Rate...'
              value={tax_rate}
              onChange={(e) => setTaxRate(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-labor_rate`}>Labor Rate</Label>
            <Input
              id={`${fieldId}-labor_rate`}
              type='text'
              name='labor_rate'
              placeholder='Labor Rate...'
              value={labor_rate}
              onChange={(e) => setLaborRate(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-shop_fees_percent`}>Shop Fees Percent</Label>
            <Input
              id={`${fieldId}-shop_fees_percent`}
              type='text'
              name='shop_fees_percent'
              placeholder='Shop Fees Percent...'
              value={shop_fees_percent}
              onChange={(e) => setShopFeesPercent(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-shop_fees_limit`}>Shop Fees Limit</Label>
            <Input
              id={`${fieldId}-shop_fees_limit`}
              type='text'
              name='shop_fees_limit'
              placeholder='Shop fees upper limit...'
              value={shop_fees_limit}
              onChange={(e) => setShopFeesLimit(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-daily_capacity_hours`}>
              Daily capacity (hours)
            </Label>
            <Input
              id={`${fieldId}-daily_capacity_hours`}
              type='text'
              inputMode='decimal'
              name='daily_capacity_hours'
              // The API can change the hours but not clear them.
              required={typeof data?.daily_capacity_hours === "number"}
              placeholder='Productive hours a day...'
              value={daily_capacity_hours}
              onChange={(e) => setDailyCapacity(e.target.value)}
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
        </FieldSet>
      </form>
    </Card>
  );
}
