"use client";
import { saveOil } from "@/actions/oil";
import { startTransition, useActionState } from "react";
import type { Part } from "@/types";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { FieldGroup, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Save, SquarePen } from "lucide-react";

export default function SubForm(params: { oil: Part | null; sub_id: number }) {
  const data = params.oil;
  const sub_id = params.sub_id;
  const [open, setOpen] = useState(false);
  const buttonAction = data ? "Save" : "Add oil";
  const [state, formAction] = useActionState(saveOil, {
    error: null,
    success: false,
    oil: data || null,
  });
  // const [description, setDescription] = useState(data?.description || "");
  // const [manufacturer, setManufacturer] = useState(data?.manufacturer || "");
  // const [part_number, setpartNumber] = useState(data?.part_number || "");
  // const [quantity, setQuantity] = useState(data?.quantity || 0);
  // const [cost, setCost] = useState(data?.cost || 0);
  // const [list, setList] = useState(data?.list || 0);
  // const [price, setPrice] = useState(data?.price || 0);

  // useEffect(() => {
  //   if (!isPending && state.success) {
  //     startTransition(() => setOpen(false));
  //   }
  // }, [isPending, state.success]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={data ? "ghost" : "default"}
            size={data ? "sm" : "default"}
            aria-label={data ? "Edit oil item" : undefined}>
            {data ? "Edit" : "Add oil"}
            {data ?
              <SquarePen data-icon='inline-end' aria-hidden='true' />
            : <Plus data-icon='inline-end' aria-hidden='true' />}
          </Button>
        }
      />
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{data ? "Edit oil item" : "New oil item"}</DialogTitle>
        </DialogHeader>
        <form
          action={formAction}
          onSubmit={() => setOpen(false)}
          className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {data && <input type='hidden' name='id' value={data.id} />}
          <input type='hidden' name='sub_estimate_id' value={sub_id} />
          <FieldGroup>
            <Field>
              <Label htmlFor='description'>Description</Label>
              <Input
                type='text'
                name='description'
                placeholder='Description...'
                defaultValue={data?.description || ""}
                // value={description}
                // onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor='manufacturer'>Manufacturer Number</Label>
              <Input
                type='text'
                name='manufacturer'
                placeholder='Manufacturer Number...'
                defaultValue={data?.manufacturer || ""}
                // value={manufacturer}
                // onChange={(e) => setManufacturer(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor='part_number'>Part Number</Label>
              <Input
                type='text'
                name='part_number'
                placeholder='Part Number...'
                defaultValue={data?.part_number || ""}
                // value={part_number}
                // onChange={(e) => setpartNumber(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor='quantity'>Quantity</Label>
              <Input
                type='number'
                step={1}
                name='quantity'
                placeholder='Quantity...'
                defaultValue={data?.quantity || 1}
                // value={quantity}
                // onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor='cost'>Oil Cost</Label>
              <Input
                type='number'
                step={0.01}
                name='cost'
                placeholder='Oil Cost...'
                defaultValue={data?.cost || 0}
                // value={cost}
                // onChange={(e) => setCost(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor='list'>List Price</Label>
              <Input
                type='number'
                name='list'
                step={0.01}
                placeholder='Price...'
                defaultValue={data?.list || 0}
                // value={list}
                // onChange={(e) => setList(Number(e.target.value))}
              />
            </Field>
            <Field>
              <Label htmlFor='price'>Price</Label>
              <Input
                type='number'
                name='price'
                step={0.01}
                placeholder='Price...'
                defaultValue={data?.price || 0}
                // value={price}
                // onChange={(e) => setPrice(Number(e.target.value))}
              />
            </Field>
          </FieldGroup>
          {state.error && (
            <p className='text-sm text-destructive sm:col-span-2'>
              {state.error}
            </p>
          )}
          <SubmitButton className='sm:col-span-2' icon={data ? <Save /> : <Plus />}>
            {buttonAction}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
