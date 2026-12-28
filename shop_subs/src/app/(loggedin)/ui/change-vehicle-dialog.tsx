"use client";

import { changeEstimateCar } from "@/actions/estimate";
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
import type { CarCustomer, Estimate } from "@/types";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { DialogControl } from "@/components/dialog-menu";
import CarComboBox from "./car-combobox";
import VehicleQuickAdd from "./vehicle-quick-add";
import { FormError } from "@/components/form-error";

// Move an estimate to a different vehicle, picked from the list or added on
// the spot (for an existing customer or a new one).
export default function ChangeVehicleDialog({
  estimate,
  control,
}: {
  estimate: Estimate;
  /** Opened from the estimate's "⋯" menu. */
  control: DialogControl;
}) {
  const router = useRouter();
  const [car, setCar] = useState<CarCustomer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const sameCar = car?.id === estimate.car_id;

  function handleOpenChange(next: boolean) {
    control.onOpenChange(next);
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
    <Dialog open={control.open} onOpenChange={handleOpenChange}>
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
          <FormError error={error} />
          <SubmitButton icon={<Save />} disabled={!car || sameCar}>
            Save vehicle
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
