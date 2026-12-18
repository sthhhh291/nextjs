"use client";

import { deleteCustomer } from "@/actions/customer";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import type { DialogControl } from "@/components/dialog-menu";
import type { Customer } from "@/types";
import { useRouter } from "next/navigation";

// Delete a customer after confirming. Refuses while the customer still has
// vehicles, so their vehicles and estimate history aren't lost by accident:
// those have to be deleted (or moved) first.
export default function DeleteCustomerButton({
  customer,
  vehicleCount,
  control,
}: {
  customer: Customer;
  vehicleCount: number;
  control: DialogControl;
}) {
  const router = useRouter();
  const name = `${customer.first_name} ${customer.last_name}`.trim();

  return (
    <ConfirmDeleteButton
      control={control}
      title={`Delete ${name || "this customer"}?`}
      description="This removes the customer and their phone numbers, emails and addresses. It can't be undone."
      confirmLabel='Delete customer'
      blockedReason={
        vehicleCount > 0 ?
          `This customer still has ${vehicleCount === 1 ? "a vehicle" : `${vehicleCount} vehicles`}. Delete or move ${vehicleCount === 1 ? "it" : "them"} first.`
        : undefined
      }
      onConfirm={() => deleteCustomer(customer.id)}
      onDeleted={() => router.push("/customers")}
    />
  );
}
