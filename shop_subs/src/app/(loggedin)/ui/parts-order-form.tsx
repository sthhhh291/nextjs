"use client";
import { savePartsOrder, deletePartsOrder } from "@/actions/parts-order";
import { useActionState } from "react";
import type { PartsOrder } from "@/types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { CopyButton } from "@/components/copy-button";
import { Label } from "@/components/ui/label";

import { Card } from "@/components/ui/card";
import { Plus, Save, Trash2 } from "lucide-react";
export default function PartsOrderForm(params: { order: PartsOrder | null }) {
  const data = params.order;
  const [state, formAction] = useActionState(savePartsOrder, {
    error: null,
    success: false,
    parts_order: null,
  });
  const [mfr_no, setMfr_no] = useState(data?.mfr_no || "");
  const [part_no, setPartNo] = useState(data?.part_no || "");
  const [description, setDescription] = useState(data?.description || "");
  const [price, setPrice] = useState(data?.price || "");

  const buttonAction = data ? "Save" : "Add order";
  const partNoId = `part_no-${data?.id ?? "new"}`;

  async function handleDelete(id: number) {
    const conf = confirm("Are you sure you want to delete order?");
    if (conf) {
      await deletePartsOrder(id);
    }
  }

  return (
    <Card>
      <form action={formAction} className='p-4 sm:p-5'>
        {data && <input type='hidden' name='id' value={data.id} />}
        {state.error && (
          <p role='alert' className='mb-4 text-sm text-destructive'>
            {state.error}
          </p>
        )}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6'>
          <Field>
            <Label htmlFor='description'>Description</Label>
            <Input
              type='text'
              name='description'
              placeholder='Description...'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor='mfr_no'>Manufacturer Number</Label>
            <Input
              type='text'
              name='mfr_no'
              placeholder='Manufacturer Number...'
              value={mfr_no}
              onChange={(e) => setMfr_no(e.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor={partNoId}>Part Number</Label>
            <InputGroup>
              <InputGroupInput
                id={partNoId}
                type='text'
                name='part_no'
                placeholder='Part Number...'
                value={part_no}
                onChange={(e) => setPartNo(e.target.value)}
              />
              {part_no && (
                <InputGroupAddon align='inline-end'>
                  <CopyButton
                    value={part_no}
                    label='Copy part number'
                    iconOnly
                  />
                </InputGroupAddon>
              )}
            </InputGroup>
          </Field>
          <Field>
            <Label htmlFor='price'>Price</Label>
            <Input
              type='text'
              name='price'
              placeholder='Price...'
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Field>
          <Field>
            <Label aria-hidden='true' className='invisible'>
              Action
            </Label>
            <SubmitButton className='w-full' icon={data ? <Save /> : <Plus />}>
              {buttonAction}
            </SubmitButton>
          </Field>
          {data && (
            <Field>
              <Label className='invisible'>Delete</Label>
              <Button
                type='button'
                variant='destructive'
                className='w-full'
                onClick={() => handleDelete(data.id)}>
                Delete
                <Trash2 data-icon='inline-end' aria-hidden='true' />
              </Button>
            </Field>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}
