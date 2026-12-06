"use client";
import { saveEmployee, deleteEmployee } from "@/actions/employees";
import { useActionState } from "react";
import type { Employee } from "@/types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CustomerComboBox from "./customer-combobox";
import { Card } from "@/components/ui/card";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
export default function EmployeeForm(params: { employee: Employee | null }) {
  const data = params.employee;
  const [state, formAction] = useActionState(saveEmployee, {
    error: null,
    success: false,
    employee: null,
  });
  const [title, setTitle] = useState(data?.title || "");
  const [salary, setSalary] = useState(data?.salary || "");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const buttonAction = data ? "Save" : "Add employee";

  async function handleDelete(id: number) {
    const conf = confirm("Are you sure you want to delete employee?");
    if (conf) {
      setDeleteError(null);
      setIsDeleting(true);
      try {
        const result = await deleteEmployee(id);
        if (!result.success) {
          setDeleteError(result.error);
        }
      } catch (error) {
        console.error("Failed to delete employee:", error);
        setDeleteError(
          error instanceof Error ?
            error.message
          : "Failed to delete employee. Please try again.",
        );
      } finally {
        setIsDeleting(false);
      }
    }
  }

  // useEffect(() => {
  //   if (!isPending && state.success) {
  //     setOpen(false);
  //   }
  // }, [isPending, state.success]);

  return (
    <Card>
      <form action={formAction} className='p-4 sm:p-5'>
        {data && <input type='hidden' name='id' value={data.id} />}
        {state.error && (
          <p role='alert' className='mb-4 text-sm text-destructive'>
            {state.error}
          </p>
        )}
        {deleteError && (
          <p role='alert' className='mb-4 text-sm text-destructive'>
            {deleteError}
          </p>
        )}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5'>
          <Field>
            <Label htmlFor='Customer'>Pick a Person</Label>
            <CustomerComboBox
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
            <Label htmlFor='title'>Title</Label>
            <Input
              type='text'
              name='title'
              placeholder='Title...'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor='salary'>Salary</Label>
            <Input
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
              <Button
                type='button'
                variant='destructive'
                className='w-full'
                disabled={isDeleting}
                onClick={() => handleDelete(data.id)}>
                {isDeleting ? "Deleting..." : "Delete"}
                {isDeleting ?
                  <LoaderCircle
                    data-icon='inline-end'
                    className='animate-spin'
                    aria-hidden='true'
                  />
                : <Trash2 data-icon='inline-end' aria-hidden='true' />}
              </Button>
            </Field>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}
