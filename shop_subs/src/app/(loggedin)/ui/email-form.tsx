"use client";
import { saveEmail } from "@/actions/email";
import { startTransition, useActionState } from "react";
import type { Email } from "@/types";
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
import {
  FieldGroup,
  FieldSet,
  FieldLegend,
  Field,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { Plus, Save, SquarePen } from "lucide-react";

export default function EmailForm(params: {
  email: Email | null;
  customer_id: number;
}) {
  const data = params.email;
  const id = params.email?.id;
  const customer_id = params.customer_id;
  const [state, formAction, isPending] = useActionState(saveEmail, {
    error: null,
    success: false,
    email: null,
  });
  const [type, setType] = useState(data?.type || "");
  const [address, setAddress] = useState(data?.address || "");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => setOpen(false));
    }
  }, [isPending, state.success]);
  const buttonAction = data ? "Save" : "Add email";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={data ? "ghost" : "default"}
            size={data ? "sm" : "default"}
            aria-label={data ? "Edit email" : undefined}>
            {data ? "Edit" : "Add email"}
            {data ?
              <SquarePen data-icon='inline-end' aria-hidden='true' />
            : <Plus data-icon='inline-end' aria-hidden='true' />}
          </Button>
        }
      />
      <DialogContent>
        <form action={formAction}>
          <DialogHeader className='mb-5'>
            <DialogTitle>{data ? "Edit email" : "New email"}</DialogTitle>
          </DialogHeader>
          {data && <input type='hidden' name='id' value={id} />}
          <input type='hidden' name='customer_id' value={customer_id} />
          <FieldGroup>
            <FieldSet>
              <FieldLegend>Email Type</FieldLegend>
              <Field orientation='responsive'>
                <Select
                  name='type'
                  value={type}
                  onValueChange={(value) => setType(value ?? "")}>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select Type' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='home'>Home</SelectItem>
                    <SelectItem value='work'>Work</SelectItem>
                    <SelectItem value='mobile'>Mobile</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field orientation='responsive'>
                <Label htmlFor='address'>address</Label>
                <Input
                  id='address'
                  name='address'
                  placeholder='address...'
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
