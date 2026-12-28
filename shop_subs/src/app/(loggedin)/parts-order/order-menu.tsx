"use client";

import { deletePartsOrder } from "@/actions/parts-order";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu, { type DialogControl } from "@/components/dialog-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PartsOrder } from "@/types";
import { SquarePen, Trash2 } from "lucide-react";
import OrderForm from "./order-form";

function EditOrderDialog({
  order,
  control,
}: {
  order: PartsOrder;
  control: DialogControl;
}) {
  return (
    <Dialog open={control.open} onOpenChange={control.onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Edit order</DialogTitle>
        </DialogHeader>
        <OrderForm order={order} onSaved={() => control.onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

export default function OrderMenu({ order }: { order: PartsOrder }) {
  const name = order.description || order.part_no || "this order";
  return (
    <DialogMenu
      label={`Actions for ${name}`}
      items={[
        {
          label: "Edit",
          icon: <SquarePen />,
          dialog: (control) => (
            <EditOrderDialog order={order} control={control} />
          ),
        },
        {
          label: "Delete",
          icon: <Trash2 />,
          destructive: true,
          dialog: (control) => (
            <ConfirmDeleteButton
              control={control}
              title='Delete this order?'
              description={`${name} will be deleted. This can't be undone.`}
              onConfirm={() => deletePartsOrder(order.id)}
            />
          ),
        },
      ]}
    />
  );
}
