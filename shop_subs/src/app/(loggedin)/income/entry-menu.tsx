"use client";

import { deleteIncome } from "@/actions/income";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu from "@/components/dialog-menu";
import { formatCurrency } from "@/lib/utils";
import type { Income } from "@/types";
import { SquarePen, Trash2 } from "lucide-react";
import IncomeForm from "./income-form";

export default function EntryMenu({
  entry,
  paymentTypes,
}: {
  entry: Income;
  paymentTypes: string[];
}) {
  const name = `${formatCurrency(Math.abs(entry.amount))} ${entry.amount < 0 ? "to" : "from"} ${entry.payee}`;
  return (
    <DialogMenu
      label={`Actions for ${name}`}
      items={[
        {
          label: "Edit",
          icon: <SquarePen />,
          dialog: (control) => (
            <IncomeForm
              entry={entry}
              defaultDate={entry.date.slice(0, 10)}
              paymentTypes={paymentTypes}
              control={control}
            />
          ),
        },
        {
          label: "Delete",
          icon: <Trash2 />,
          destructive: true,
          dialog: (control) => (
            <ConfirmDeleteButton
              control={control}
              title='Delete this entry?'
              description={`${name} will be deleted. This can't be undone.`}
              onConfirm={() => deleteIncome(entry.id)}
            />
          ),
        },
      ]}
    />
  );
}
