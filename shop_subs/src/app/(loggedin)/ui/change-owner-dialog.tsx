"use client";

import { changeCarOwner } from "@/actions/car";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import type { Car, Customer } from "@/types";
import { Save, UserPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import CustomerComboBox from "./customer-combobox";

// Move a vehicle to a different customer. Its estimates go with it.
export default function ChangeOwnerDialog({ car }: { car: Car }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState<Customer | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    setOpen(next);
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant='ghost' size='sm'>
            Change owner
            <UserPen data-icon='inline-end' aria-hidden='true' />
          </Button>
        }
      />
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
          {error && <p className='text-sm text-destructive'>{error}</p>}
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
