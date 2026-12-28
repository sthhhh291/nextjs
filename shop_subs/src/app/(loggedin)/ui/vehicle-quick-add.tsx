"use client";

import { quickAddCar } from "@/actions/quick-add";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CarCustomer, Customer } from "@/types";
import { Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import CustomerComboBox from "./customer-combobox";
import { FormError } from "@/components/form-error";

const phoneTypes = [
  { value: "mobile", label: "Mobile" },
  { value: "home", label: "Home" },
  { value: "work", label: "Work" },
];

type PhoneRow = { key: number; type: string; number: string };

// Add a vehicle while booking an estimate, either for an existing customer
// (`mode='car'`) or together with a brand-new customer and their phone
// numbers (`mode='customer'`). Calls `onCreated` with the new vehicle.
export default function VehicleQuickAdd({
  mode,
  onCreated,
}: {
  mode: "car" | "customer";
  onCreated: (car: CarCustomer) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  // A new customer that was saved even though its vehicle failed: retries
  // reuse it instead of creating the customer twice.
  const [savedCustomer, setSavedCustomer] = useState<Customer | null>(null);
  const [phones, setPhones] = useState<PhoneRow[]>([
    { key: 0, type: "mobile", number: "" },
  ]);
  const uid = useId();
  const fieldId = (name: string) => `${uid}-${name}`;

  function reset() {
    setError(null);
    setCustomer(null);
    setSavedCustomer(null);
    setPhones([{ key: 0, type: "mobile", number: "" }]);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) reset();
  }

  async function submit(formData: FormData) {
    setError(null);
    const result = await quickAddCar(formData);
    if (result.car) {
      onCreated(result.car);
      handleOpenChange(false);
      return;
    }
    if (mode === "customer" && result.customer) setSavedCustomer(result.customer);
    setError(result.error ?? "Something went wrong.");
  }

  function updatePhone(key: number, patch: Partial<PhoneRow>) {
    setPhones((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  // In car mode the customer picker submits `customer_id` itself.
  const ownerId = mode === "customer" ? savedCustomer?.id : undefined;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type='button' variant='outline' size='sm'>
            {mode === "car" ? "Add vehicle" : "New customer"}
            <Plus data-icon='inline-end' aria-hidden='true' />
          </Button>
        }
      />
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {mode === "car" ?
              "Add a vehicle for a customer"
            : "New customer and vehicle"}
          </DialogTitle>
        </DialogHeader>
        <form action={submit} className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {ownerId && <input type='hidden' name='customer_id' value={ownerId} />}

          {mode === "car" ?
            <Field className='sm:col-span-2'>
              <Label>Customer</Label>
              <CustomerComboBox onValueChange={setCustomer} />
              {customer && (
                <>
                  <input type='hidden' name='first_name' value={customer.first_name} />
                  <input type='hidden' name='last_name' value={customer.last_name} />
                </>
              )}
            </Field>
          : savedCustomer ?
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              {savedCustomer.first_name} {savedCustomer.last_name} was saved.
              Fix the vehicle details below and try again.
              <input type='hidden' name='first_name' value={savedCustomer.first_name} />
              <input type='hidden' name='last_name' value={savedCustomer.last_name} />
            </p>
          : <>
              <FieldGroup>
                <FieldSet>
                  <FieldLegend>Customer</FieldLegend>
                  <Field>
                    <Label htmlFor={fieldId("first_name")}>First name</Label>
                    <Input id={fieldId("first_name")} name='first_name' />
                  </Field>
                  <Field>
                    <Label htmlFor={fieldId("last_name")}>Last name</Label>
                    <Input id={fieldId("last_name")} name='last_name' />
                  </Field>
                  <Field>
                    <Label htmlFor={fieldId("customer_notes")}>Notes</Label>
                    <Textarea id={fieldId("customer_notes")} name='customer_notes' />
                  </Field>
                </FieldSet>
              </FieldGroup>
              <FieldGroup>
                <FieldSet>
                  <FieldLegend>Phone numbers</FieldLegend>
                  {phones.map((phone, index) => (
                    <div key={phone.key} className='flex items-end gap-2'>
                      <Field className='w-28 shrink-0'>
                        <Label className='sr-only'>Phone type</Label>
                        <Select
                          items={phoneTypes}
                          name='phone_type'
                          value={phone.type}
                          onValueChange={(value) =>
                            updatePhone(phone.key, { type: value ?? "mobile" })
                          }>
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {phoneTypes.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <Label
                          htmlFor={fieldId(`phone-${phone.key}`)}
                          className='sr-only'>
                          Phone number {index + 1}
                        </Label>
                        <Input
                          id={fieldId(`phone-${phone.key}`)}
                          name='phone_number'
                          type='tel'
                          placeholder='number...'
                          value={phone.number}
                          onChange={(e) =>
                            updatePhone(phone.key, { number: e.target.value })
                          }
                        />
                      </Field>
                      {phones.length > 1 && (
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          aria-label={`Remove phone number ${index + 1}`}
                          onClick={() =>
                            setPhones((rows) =>
                              rows.filter((row) => row.key !== phone.key),
                            )
                          }>
                          <Trash2 aria-hidden='true' />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='w-fit'
                    onClick={() =>
                      setPhones((rows) => [
                        ...rows,
                        {
                          key: Math.max(...rows.map((row) => row.key)) + 1,
                          type: "mobile",
                          number: "",
                        },
                      ])
                    }>
                    Add phone
                    <Plus data-icon='inline-end' aria-hidden='true' />
                  </Button>
                </FieldSet>
              </FieldGroup>
            </>
          }

          <FieldGroup>
            <FieldSet>
              <FieldLegend>Vehicle</FieldLegend>
              <Field>
                <Label htmlFor={fieldId("year")}>Year</Label>
                <Input
                  id={fieldId("year")}
                  type='number'
                  name='year'
                  min='1900'
                  max={new Date().getFullYear() + 1}
                  step='1'
                  defaultValue={new Date().getFullYear() - 5}
                />
              </Field>
              <Field>
                <Label htmlFor={fieldId("make")}>Make</Label>
                <Input id={fieldId("make")} name='make' required />
              </Field>
              <Field>
                <Label htmlFor={fieldId("car_model")}>Model</Label>
                <Input id={fieldId("car_model")} name='car_model' required />
              </Field>
              <Field>
                <Label htmlFor={fieldId("engine")}>Engine</Label>
                <Input id={fieldId("engine")} name='engine' />
              </Field>
            </FieldSet>
          </FieldGroup>
          <FieldGroup>
            <Field>
              <Label htmlFor={fieldId("vin")}>VIN</Label>
              <Input id={fieldId("vin")} name='vin' />
            </Field>
            <Field>
              <Label htmlFor={fieldId("color")}>Color</Label>
              <Input id={fieldId("color")} name='color' />
            </Field>
            <Field>
              <Label htmlFor={fieldId("license")}>License plate</Label>
              <Input id={fieldId("license")} name='license' />
            </Field>
            <Field>
              <Label htmlFor={fieldId("car_notes")}>Vehicle notes</Label>
              <Textarea id={fieldId("car_notes")} name='car_notes' />
            </Field>
          </FieldGroup>

          <FormError error={error} className='sm:col-span-2' />
          <SubmitButton
            className='sm:col-span-2'
            icon={<Plus />}
            disabled={mode === "car" && !customer}>
            {mode === "car" ? "Add vehicle" : "Add customer and vehicle"}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
