"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import CarForm from "./car-form";
import ChangeOwnerDialog from "./change-owner-dialog";
import { Car } from "@/types";
import { vehicleTitle } from "@/lib/vehicle";
import { deleteCar } from "@/actions/car";
import { CopyButton } from "@/components/copy-button";

export default function CarLine(params: { car: Car }) {
  const car = params.car;
  const customer_id = car.customer_id as number;
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <p className='text-base font-medium text-foreground'>
          {vehicleTitle(car)}
        </p>
        <div className='flex items-center gap-1'>
          <CarForm car={car} customer_id={customer_id} />
          <ChangeOwnerDialog car={car} />
          <ConfirmDeleteButton
          size='sm'
          aria-label='Delete vehicle'
          title='Delete this vehicle?'
          onConfirm={() => deleteCar(car.id, customer_id)}
        />
        </div>
      </div>
      <dl className='grid gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-2'>
        <div>
          <dt className='text-xs text-muted-foreground'>Engine</dt>
          <dd className='mt-1 text-foreground'>{car.engine || "—"}</dd>
        </div>
        <div>
          <dt className='text-xs text-muted-foreground'>VIN</dt>
          <dd className='mt-1 flex min-w-0 items-center gap-1.5 text-sm text-foreground'>
            <span className='min-w-0 break-all'>{car.vin || "—"}</span>
            {car.vin && (
              <CopyButton value={car.vin} label='Copy VIN' className='shrink-0' />
            )}
          </dd>
        </div>
        <div>
          <dt className='text-xs text-muted-foreground'>License plate</dt>
          <dd className='mt-1 text-foreground'>{car.license || "—"}</dd>
        </div>
        <div>
          <dt className='text-xs text-muted-foreground'>Color</dt>
          <dd className='mt-1 text-foreground'>{car.color || "—"}</dd>
        </div>
        <div>
          <dt className='text-xs text-muted-foreground'>Fleet number</dt>
          <dd className='mt-1 text-foreground'>{car.fleet_number || "—"}</dd>
        </div>
        {car.notes && (
          <div className='sm:col-span-2'>
            <dt className='text-xs text-muted-foreground'>Notes</dt>
            <dd className='mt-1 whitespace-pre-wrap text-foreground'>
              {car.notes}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
