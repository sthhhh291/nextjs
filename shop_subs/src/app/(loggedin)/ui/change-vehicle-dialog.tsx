"use client";

import { changeEstimateCar } from "@/actions/estimate";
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
import type { CarCustomer, Estimate } from "@/types";
import { CarFront, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import CarComboBox from "./car-combobox";
import VehicleQuickAdd from "./vehicle-quick-add";

// Move an estimate to a different vehicle, picked from the list or added on
// the spot (for an existing customer or a new one).
export default function ChangeVehicleDialog({
  estimate,
}: {
  estimate: Estimate;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [car, setCar] = useState<CarCustomer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const sameCar = car?.id === estimate.car_id;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setCar(null);
      setError(null);
    }
  }

  async function submit() {
    if (!car) return;
    setError(null);
    const result = await changeEstimateCar(estimate.id, estimate.car_id, car.id);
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
            Change vehicle
            <CarFront data-icon='inline-end' aria-hidden='true' />
          </Button>
        }
      />
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Change vehicle</DialogTitle>
          <DialogDescription>
            Move estimate #{estimate.id} to another vehicle. Its services,
            labor, parts and oil move with it.
          </DialogDescription>
        </DialogHeader>
        <form action={submit} className='grid gap-4'>
          <Field>
            <Label htmlFor={inputId}>New vehicle</Label>
            <CarComboBox
              id={inputId}
              name='new_car_id'
              value={car}
              onValueChange={setCar}
            />
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-xs text-muted-foreground'>Not listed?</span>
              <VehicleQuickAdd mode='car' onCreated={setCar} />
              <VehicleQuickAdd mode='customer' onCreated={setCar} />
            </div>
          </Field>
          {sameCar && (
            <p className='text-sm text-muted-foreground'>
              The estimate is already on this vehicle.
            </p>
          )}
          {error && <p className='text-sm text-destructive'>{error}</p>}
          <SubmitButton icon={<Save />} disabled={!car || sameCar}>
            Save vehicle
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
