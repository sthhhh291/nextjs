"use client";

import { changeCarOwner } from "@/actions/car";
import type { DialogControl } from "@/components/dialog-menu";
import { SubmitButton } from "@/components/submit-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import type { Car, Customer } from "@/types";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import CustomerComboBox from "./customer-combobox";
import { FormError } from "@/components/form-error";

// Move a vehicle to a different customer. Its estimates go with it.
export default function ChangeOwnerDialog({
  car,
  control,
}: {
  car: Car;
  control: DialogControl;
}) {
  const router = useRouter();
  const [owner, setOwner] = useState<Customer | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    control.onOpenChange(next);
    if (!next) {
      setOwner(null);
      setError(null);
    }
  }

  async function submit() {
    if (!owner) return;
    setError(null);
    const result = await changeCarOwner(car.id, car.customer_id, owner.id);
    if (!result.success) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    handleOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={control.open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change owner</DialogTitle>
          <DialogDescription>
            Move the {car.year} {car.make} {car.car_model} to another customer.
            Its estimates move with it.
          </DialogDescription>
        </DialogHeader>
        <form action={submit} className='grid gap-4'>
          <Field>
            <Label>New owner</Label>
            <CustomerComboBox name='new_customer_id' onValueChange={setOwner} />
          </Field>
          {owner?.id === car.customer_id && (
            <p className='text-sm text-muted-foreground'>
              This customer already owns the vehicle.
            </p>
          )}
          <FormError error={error} />
          <SubmitButton
            icon={<Save />}
            disabled={!owner || owner.id === car.customer_id}>
            Save owner
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
