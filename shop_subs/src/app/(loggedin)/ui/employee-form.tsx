"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { saveEmployee, deleteEmployee } from "@/actions/employees";
import { startTransition, useActionState, useId } from "react";
import type { Employee } from "@/types";
import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CustomerComboBox from "./customer-combobox";
import { Card } from "@/components/ui/card";
import { Plus, Save } from "lucide-react";
export default function EmployeeForm(params: { employee: Employee | null }) {
  const fieldId = useId();
  const data = params.employee;
  const [title, setTitle] = useState(data?.title || "");
  const [salary, setSalary] = useState(data?.salary?.toString() ?? "");
  // A new key empties the person picker, which keeps its own value.
  const [pickerKey, setPickerKey] = useState(0);
  const [state, formAction] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveEmployee>>, form: FormData) => {
      const result = await saveEmployee(prev, form);
      // Ready for the next employee, so pressing the button again can't add
      // the same one twice.
      if (result.success && !data) {
        startTransition(() => {
          setTitle("");
          setSalary("");
          setPickerKey((key) => key + 1);
        });
      }
      return result;
    },
    { error: null, success: false, employee: null },
  );

  const buttonAction = data ? "Save" : "Add employee";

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
            {data ? "Saved." : "Employee added."}
          </p>
        )}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5'>
          <Field>
            <Label htmlFor={`${fieldId}-Customer`}>Person</Label>
            <CustomerComboBox
              key={pickerKey}
              id={`${fieldId}-Customer`}
              defaultCustomer={
                data ?
                  {
                    id: data.customer_id,
                    first_name: data.first_name,
                    last_name: data.last_name,
                    notes: "",
                    phones: [],
                    emails: [],
                    addresses: [],
                  }
                : null
              }
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-title`}>Title</Label>
            <Input
              id={`${fieldId}-title`}
              type='text'
              name='title'
              placeholder='Title...'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={`${fieldId}-salary`}>Salary</Label>
            <Input
              id={`${fieldId}-salary`}
              type='text'
              name='salary'
              placeholder='Salary...'
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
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
                title='Delete this employee?'
                onConfirm={() => deleteEmployee(data.id)}
              />
            </Field>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}
