"use client";
import { saveUser, deleteUser } from "@/actions/users";
import { useActionState } from "react";
import type { User } from "@/types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Card } from "@/components/ui/card";
import { Plus, Save, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
export default function UserForm(params: { user: User | null }) {
  const data = params.user;
  const [state, formAction] = useActionState(saveUser, {
    error: null,
    success: false,
    markup: null,
  });
  const [username, setUsername] = useState(data?.username || "");
  const [password, setPassword] = useState("");
  const [is_admin, setIsAdmin] = useState(Boolean(data?.is_admin));
  const [is_active, setIsActive] = useState(Boolean(data?.is_active ?? true));

  const buttonAction = data ? "Save" : "Add user";

  async function handleDelete(id: number) {
    const conf = confirm("Are you sure you want to delete users?");
    if (conf) {
      await deleteUser(id);
    }
  }

  return (
    <Card>
      <form action={formAction} className='p-4 sm:p-5'>
        {data && <input type='hidden' name='id' value={data.id} />}
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5'>
          <Field>
            <Label htmlFor='username'>Username</Label>
            <Input
              type='text'
              name='username'
              placeholder='Username...'
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          {!data && (
            <Field>
              <Label htmlFor='password'>password</Label>
              <Input
                type='password'
                name='password'
                placeholder='Password...'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
          )}
          <Field orientation='horizontal' className='h-8 self-end'>
            <Checkbox
              id={`is_admin-${data?.id ?? "new"}`}
              name='is_admin'
              checked={is_admin}
              onCheckedChange={(next) => setIsAdmin(Boolean(next))}
              value={String(is_admin)}
            />
            <Label htmlFor={`is_admin-${data?.id ?? "new"}`}>Admin</Label>
            {/* <Input
              type='text'
              name='is_admin'
              placeholder='Admin?...'
              value={is_admin}
              onChange={(e) => setIsAdmin(e.target.value)}
            /> */}
          </Field>
          <Field orientation='horizontal' className='h-8 self-end'>
            <Checkbox
              id={`is_active-${data?.id ?? "new"}`}
              name='is_active'
              checked={is_active}
              onCheckedChange={(next) => setIsActive(Boolean(next))}
              value={String(is_active)}
            />
            <Label htmlFor={`is_active-${data?.id ?? "new"}`}>Active</Label>
          </Field>
          {/* <Field>
            <Label htmlFor='shop_fees_limit'>shop_fees_limit</Label>
            <Input
              type='text'
              name='shop_fees_limit'
              placeholder='Shop fees upper limit...'
              value={shop_fees_limit}
              onChange={(e) => setShopFeesLimit(e.target.value)}
            />
          </Field> */}
          <Field>
            <Label aria-hidden='true' className='invisible'>
              Action
            </Label>
            <SubmitButton className='w-full' icon={data ? <Save /> : <Plus />}>
              {buttonAction}
            </SubmitButton>
          </Field>
          {state.error && (
            <p role='alert' className='col-span-full text-sm text-destructive'>
              {state.error}
            </p>
          )}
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
