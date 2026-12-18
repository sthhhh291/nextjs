"use client";

import { deleteEstimate } from "@/actions/estimate";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu from "@/components/dialog-menu";
import { Button } from "@/components/ui/button";
import { estimateTypeLabel } from "@/lib/estimate";
import { formatDate, parseDay } from "@/lib/utils";
import { vehicleTitle } from "@/lib/vehicle";
import type { Car, Customer, Employee, Estimate } from "@/types";
import { CarFront, Printer, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ChangeVehicleDialog from "./change-vehicle-dialog";
import EstimateForm from "./estimate-form";

// Title bar of the estimate page: what the estimate is for, and the actions
// on the estimate as a whole.
export default function EstimateHeader({
  estimate,
  car,
  customer,
  employees,
}: {
  estimate: Estimate;
  car: Car;
  customer: Customer;
  employees: Employee[];
}) {
  const router = useRouter();
  const employee = employees.find(({ id }) => id === estimate.employee_id);
  const facts = [
    `#${estimate.id}`,
    `${customer.first_name} ${customer.last_name}`,
    formatDate(parseDay(estimate.date)),
    employee ? `${employee.first_name} ${employee.last_name}` : "Unassigned",
    `${estimate.hours} h`,
  ];

  return (
    <header className='flex flex-wrap items-start justify-between gap-4'>
      <div className='min-w-0 space-y-1'>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
          <h1 className='text-2xl font-semibold'>{vehicleTitle(car)}</h1>
          <span className='rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground'>
            {estimateTypeLabel(estimate.estimate_type)}
          </span>
        </div>
        <p className='text-sm text-muted-foreground'>{facts.join(" · ")}</p>
      </div>
      <div className='flex items-center gap-2'>
        <EstimateForm
          estimate={estimate}
          car_id={estimate.car_id}
          employees={employees.length > 0 ? employees : undefined}
          outlined
        />
        <Button
          variant='outline'
          nativeButton={false}
          render={<Link href={`/print/${estimate.id}`} target='_blank' />}>
          Print
          <Printer data-icon='inline-end' aria-hidden='true' />
        </Button>
        <DialogMenu
          label='More estimate actions'
          size='icon'
          variant='outline'
          items={[
            {
              label: "Change vehicle",
              icon: <CarFront />,
              dialog: (control) => (
                <ChangeVehicleDialog estimate={estimate} control={control} />
              ),
            },
            {
              label: "Delete estimate",
              icon: <Trash2 />,
              destructive: true,
              dialog: (control) => (
                <ConfirmDeleteButton
                  control={control}
                  title={`Delete estimate #${estimate.id}?`}
                  description="This also deletes its services, labor, parts and oil. It can't be undone."
                  confirmLabel='Delete estimate'
                  onConfirm={() => deleteEstimate(estimate.id, estimate.car_id)}
                  // This page no longer exists, so go back to the vehicle.
                  onDeleted={() => router.push(`/cars/${estimate.car_id}`)}
                />
              ),
            },
          ]}
        />
      </div>
    </header>
  );
}
