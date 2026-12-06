"use client";
import { saveAddress } from "@/actions/address";
import { startTransition, useActionState } from "react";
import type { Address } from "@/types";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldGroup, FieldSet, Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { Plus, Save, SquarePen } from "lucide-react";

export default function AddressForm(params: {
  address: Address | null;
  customer_id: number;
}) {
  const data = params.address;
  const id = params.address?.id;
  const customer_id = params.customer_id;
  const [state, formAction, isPending] = useActionState(saveAddress, {
    error: null,
    success: false,
    address: null,
  });
  const [street, setStreet] = useState(data?.street || "");
  const [city, setCity] = useState(data?.city || "");
  const [stateAd, setStateAd] = useState(data?.state || "");
  const [zip_code, setZipCode] = useState(data?.zip_code || "");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => setOpen(false));
    }
  }, [isPending, state.success]);
  const buttonAction = data ? "Save" : "Add address";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={data ? "ghost" : "default"}
            size={data ? "sm" : "default"}
            aria-label={data ? "Edit address" : undefined}>
            {data ? "Edit" : "Add address"}
            {data ?
              <SquarePen data-icon='inline-end' aria-hidden='true' />
            : <Plus data-icon='inline-end' aria-hidden='true' />}
          </Button>
        }
      />
      <DialogContent>
        <form action={formAction}>
          <DialogHeader className='mb-5'>
            <DialogTitle>{data ? "Edit address" : "New address"}</DialogTitle>
          </DialogHeader>
          {data && <input type='hidden' name='id' value={id} />}
          <input type='hidden' name='customer_id' value={customer_id} />
          <FieldGroup>
            <FieldSet>
              <Field orientation='responsive'>
                <Label htmlFor='street'>street</Label>
                <Input
                  id='street'
                  name='street'
                  placeholder='street...'
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                />
              </Field>
              <Field orientation='responsive'>
                <Label htmlFor='city'>City</Label>
                <Input
                  id='city'
                  name='city'
                  placeholder='City...'
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </Field>
              <Field orientation='responsive'>
                <Label htmlFor='state'>state</Label>
                <Input
                  id='state'
                  name='state'
                  placeholder='state...'
                  value={stateAd}
                  onChange={(e) => setStateAd(e.target.value)}
                />
              </Field>
              <Field orientation='responsive'>
                <Label htmlFor='zip_code'>zip_code</Label>
                <Input
                  id='zip_code'
                  name='zip_code'
                  placeholder='zip_code...'
                  value={zip_code}
                  onChange={(e) => setZipCode(e.target.value)}
                />
              </Field>
              <SubmitButton icon={data ? <Save /> : <Plus />}>
                {buttonAction}
              </SubmitButton>
            </FieldSet>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
