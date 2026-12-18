"use client";

import { deleteCar } from "@/actions/car";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu from "@/components/dialog-menu";
import { vehicleTitle } from "@/lib/vehicle";
import type { Car, Customer } from "@/types";
import { Trash2, UserPen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CarForm from "./car-form";
import ChangeOwnerDialog from "./change-owner-dialog";
import EstimateForm from "./estimate-form";

// Title bar of the vehicle page, with the actions on the vehicle.
export default function CarHeader({
  car,
  customer,
  estimateCount,
}: {
  car: Car;
  customer: Customer;
  estimateCount: number;
}) {
  const router = useRouter();
  const estimates =
    estimateCount === 1 ? "1 estimate" : `${estimateCount} estimates`;

  return (
    <header className='flex flex-wrap items-start justify-between gap-4'>
      <div className='min-w-0 space-y-1'>
        <h1 className='text-2xl font-semibold wrap-break-word'>
          {vehicleTitle(car)}
        </h1>
        <p className='text-sm text-muted-foreground'>
          <Link
            href={`/customers/${customer.id}`}
            className='underline-offset-4 hover:underline'>
            {customer.first_name} {customer.last_name}
          </Link>
          {` · ${estimates}`}
        </p>
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <EstimateForm estimate={null} car_id={car.id} />
        <CarForm car={car} customer_id={car.customer_id} outlined />
        <DialogMenu
          label='More vehicle actions'
          size='icon'
          variant='outline'
          items={[
            {
              label: "Change owner",
              icon: <UserPen />,
              dialog: (control) => (
                <ChangeOwnerDialog car={car} control={control} />
              ),
            },
            {
              label: "Delete vehicle",
              icon: <Trash2 />,
              destructive: true,
              dialog: (control) => (
                <ConfirmDeleteButton
                  control={control}
                  title={`Delete ${vehicleTitle(car)}?`}
                  description={
                    estimateCount > 0 ?
                      `This also deletes its ${estimates}, including all services, labor, parts and oil. This can't be undone.`
                    : undefined
                  }
                  confirmLabel='Delete vehicle'
                  onConfirm={() => deleteCar(car.id, car.customer_id)}
                  // This page no longer exists, so go back to the owner.
                  onDeleted={() => router.push(`/customers/${car.customer_id}`)}
                />
              ),
            },
          ]}
        />
      </div>
    </header>
  );
}
