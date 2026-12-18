"use client";

import DialogMenu from "@/components/dialog-menu";
import type { Customer, Phone } from "@/types";
import { Trash2 } from "lucide-react";
import CustomerForm from "./customer-form";
import DeleteCustomerButton from "./delete-customer-button";

// Title bar of the customer page, with the actions on the customer.
export default function CustomerHeader({
  customer,
  phones,
  vehicleCount,
}: {
  customer: Customer;
  phones: Phone[];
  vehicleCount: number;
}) {
  const name = `${customer.first_name} ${customer.last_name}`.trim();
  const facts = [
    phones[0]?.number,
    vehicleCount === 1 ? "1 vehicle" : `${vehicleCount} vehicles`,
  ].filter(Boolean);

  return (
    <header className='flex flex-wrap items-start justify-between gap-4'>
      <div className='min-w-0 space-y-1'>
        <h1 className='text-2xl font-semibold wrap-break-word'>
          {name || "Unnamed customer"}
        </h1>
        <p className='text-sm text-muted-foreground'>{facts.join(" · ")}</p>
      </div>
      <div className='flex items-center gap-2'>
        <CustomerForm customer={customer} outlined />
        <DialogMenu
          label='More customer actions'
          size='icon'
          variant='outline'
          items={[
            {
              label: "Delete customer",
              icon: <Trash2 />,
              destructive: true,
              dialog: (control) => (
                <DeleteCustomerButton
                  customer={customer}
                  vehicleCount={vehicleCount}
                  control={control}
                />
              ),
            },
          ]}
        />
      </div>
    </header>
  );
}
