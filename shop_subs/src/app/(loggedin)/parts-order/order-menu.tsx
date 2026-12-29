"use client";

import { deletePartsOrder } from "@/actions/parts-order";
import RecordMenu from "@/components/record-menu";
import type { PartsOrder } from "@/types";
import OrderForm from "./order-form";

export default function OrderMenu({ order }: { order: PartsOrder }) {
  const name = order.description || order.part_no || "this order";
  return (
    <RecordMenu
      name={name}
      editTitle='Edit order'
      form={(close) => <OrderForm order={order} onSaved={close} />}
      deleteTitle='Delete this order?'
      deleteDescription={`${name} will be deleted. This can't be undone.`}
      onDelete={() => deletePartsOrder(order.id)}
    />
  );
}
