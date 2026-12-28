"use client";

import { savePartsOrder } from "@/actions/parts-order";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { PartsOrder } from "@/types";
import { Plus, Save } from "lucide-react";
import {
  startTransition,
  useActionState,
  useId,
  useRef,
  useState,
} from "react";

// Fields for a parts order. With no `order` it adds one, then goes blank and
// returns to the first field, ready for the next.
export default function OrderForm({
  order = null,
  onSaved,
}: {
  order?: PartsOrder | null;
  onSaved?: () => void;
}) {
  const id = useId();
  const firstField = useRef<HTMLInputElement>(null);
  // Controlled, so a failed save keeps what was typed.
  const [description, setDescription] = useState(order?.description ?? "");
  const [mfrNo, setMfrNo] = useState(order?.mfr_no ?? "");
  const [partNo, setPartNo] = useState(order?.part_no ?? "");
  const [price, setPrice] = useState(
    order ? Number(order.price).toFixed(2) : "",
  );
  const [state, formAction] = useActionState(
    async (prev: { success: boolean; error: string | null }, data: FormData) => {
      try {
        const result = await savePartsOrder(prev, data);
        if (result.success) {
          startTransition(() => {
            if (!order) {
              setDescription("");
              setMfrNo("");
              setPartNo("");
              setPrice("");
              firstField.current?.focus();
            }
            onSaved?.();
          });
        }
        return result;
      } catch {
        return {
          success: false,
          error: "Couldn't save. Check your connection and try again.",
        };
      }
    },
    { success: false, error: null },
  );

  return (
    <form
      action={formAction}
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        !order && "lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end",
      )}>
      {order && <input type='hidden' name='id' value={order.id} />}
      <Field>
        <Label htmlFor={`${id}-description`}>Description</Label>
        <Input
          ref={firstField}
          id={`${id}-description`}
          name='description'
          autoComplete='off'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-mfr`}>Manufacturer number</Label>
        <Input
          id={`${id}-mfr`}
          name='mfr_no'
          autoComplete='off'
          value={mfrNo}
          onChange={(e) => setMfrNo(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-part`}>Part number</Label>
        <Input
          id={`${id}-part`}
          name='part_no'
          autoComplete='off'
          value={partNo}
          onChange={(e) => setPartNo(e.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-price`}>Price</Label>
        <Input
          id={`${id}-price`}
          name='price'
          inputMode='decimal'
          autoComplete='off'
          placeholder='0.00'
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </Field>
      {state.error && (
        <p
          role='alert'
          className={cn(
            "text-sm text-destructive sm:col-span-2",
            !order && "lg:order-last lg:col-span-full",
          )}>
          {state.error}
        </p>
      )}
      <SubmitButton
        className={cn("sm:col-span-2", !order && "lg:col-span-1")}
        icon={order ? <Save /> : <Plus />}>
        {order ? "Save" : "Add order"}
      </SubmitButton>
    </form>
  );
}
