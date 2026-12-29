"use client";

import { saveEmployee } from "@/actions/employees";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Customer, Employee } from "@/types";
import { Plus, Save } from "lucide-react";
import { startTransition, useActionState, useId, useState } from "react";
import CustomerComboBox from "./customer-combobox";

// Fields for an employee. With no `employee` it adds one, then goes blank,
// ready for the next.
export default function EmployeeForm({
  employee,
  onSaved,
}: {
  employee: Employee | null;
  onSaved?: () => void;
}) {
  const fieldId = useId();
  const [person] = useState<Customer | null>(
    employee && {
      id: employee.customer_id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      notes: "",
      phones: [],
      emails: [],
      addresses: [],
    },
  );
  // Controlled, so a failed save keeps what was typed.
  const [title, setTitle] = useState(employee?.title ?? "");
  const [salary, setSalary] = useState(employee?.salary?.toString() ?? "");
  // A new key empties the person picker, which keeps its own value.
  const [pickerKey, setPickerKey] = useState(0);
  const [state, formAction] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveEmployee>>, form: FormData) => {
      const result = await saveEmployee(prev, form);
      if (result.success) {
        startTransition(() => {
          // Blank again, so pressing the button twice can't add the same
          // employee twice.
          if (!employee) {
            setTitle("");
            setSalary("");
            setPickerKey((key) => key + 1);
          }
          onSaved?.();
        });
      }
      return result;
    },
    { error: null, success: false, employee: null },
  );

  return (
    <form
      action={formAction}
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        !employee && "lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end",
      )}>
      {employee && <input type='hidden' name='id' value={employee.id} />}
      <Field className={cn(employee && "sm:col-span-2")}>
        <Label htmlFor={`${fieldId}-person`}>Person</Label>
        <CustomerComboBox
          key={pickerKey}
          id={`${fieldId}-person`}
          defaultCustomer={person}
        />
      </Field>
      <Field>
        <Label htmlFor={`${fieldId}-title`}>Title</Label>
        <Input
          id={`${fieldId}-title`}
          name='title'
          autoComplete='off'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${fieldId}-salary`}>Salary</Label>
        <Input
          id={`${fieldId}-salary`}
          name='salary'
          inputMode='decimal'
          autoComplete='off'
          value={salary}
          onChange={(e) => setSalary(e.target.value)}
        />
      </Field>
      <FormError
        error={state.error}
        className={cn(
          "sm:col-span-2",
          !employee && "lg:order-last lg:col-span-full",
        )}
      />
      <SubmitButton
        className={cn(employee ? "sm:col-span-2" : "self-end")}
        icon={employee ? <Save /> : <Plus />}>
        {employee ? "Save" : "Add employee"}
      </SubmitButton>
      {!employee && state.success && (
        <p
          role='status'
          className='order-last col-span-full text-sm text-muted-foreground'>
          Employee added.
        </p>
      )}
    </form>
  );
}
