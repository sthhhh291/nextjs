"use client";

import { createUser, updateUser, type UserResult } from "@/actions/users";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { keepTypedValues } from "@/lib/dialog-form";
import type { User } from "@/types";
import { Plus, Save } from "lucide-react";
import { startTransition, useActionState, useId, useState } from "react";

const blank: UserResult = { success: false, error: null };

// Adds a user, then goes blank, ready for the next. A failed save keeps what
// was typed.
export function NewUserForm() {
  const id = useId();
  // A new key empties the form.
  const [formKey, setFormKey] = useState(0);
  const [state, formAction] = useActionState(
    async (prev: UserResult, data: FormData) => {
      const result = await createUser(prev, data);
      if (result.success) {
        startTransition(() => setFormKey((key) => key + 1));
      }
      return result;
    },
    blank,
  );

  return (
    <form
      key={formKey}
      ref={keepTypedValues}
      action={formAction}
      className='grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-end'>
      <Field>
        <Label htmlFor={`${id}-username`}>Username</Label>
        <Input
          id={`${id}-username`}
          name='username'
          autoComplete='off'
          required
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-password`}>Password</Label>
        <Input
          id={`${id}-password`}
          type='password'
          name='password'
          autoComplete='new-password'
          required
        />
      </Field>
      <Field orientation='horizontal' className='h-8 self-end'>
        <Checkbox id={`${id}-admin`} name='is_admin' />
        <Label htmlFor={`${id}-admin`}>Admin</Label>
      </Field>
      <FormError
        error={state.error}
        className='sm:col-span-2 lg:order-last lg:col-span-full'
      />
      <SubmitButton icon={<Plus />}>Add user</SubmitButton>
      {state.success && (
        <p
          role='status'
          className='order-last col-span-full text-sm text-muted-foreground'>
          User added.
        </p>
      )}
    </form>
  );
}

// Edits a user, in a dialog. The password is only filled in to change it.
export function EditUserForm({
  user,
  isYou,
  onSaved,
}: {
  user: User;
  isYou: boolean;
  onSaved: () => void;
}) {
  const id = useId();
  const [state, formAction] = useActionState(
    async (prev: UserResult, data: FormData) => {
      const result = await updateUser(prev, data);
      if (result.success) startTransition(onSaved);
      return result;
    },
    blank,
  );

  return (
    <form ref={keepTypedValues} action={formAction} className='grid gap-4'>
      <input type='hidden' name='id' value={user.id} />
      <input type='hidden' name='current_username' value={user.username} />
      <Field>
        <Label htmlFor={`${id}-username`}>Username</Label>
        <Input
          id={`${id}-username`}
          name='username'
          autoComplete='off'
          required
          defaultValue={user.username}
        />
      </Field>
      <Field>
        <Label htmlFor={`${id}-password`}>New password</Label>
        <Input
          id={`${id}-password`}
          type='password'
          name='password'
          autoComplete='new-password'
          placeholder='Leave blank to keep'
        />
      </Field>
      <Field orientation='horizontal'>
        <Checkbox
          id={`${id}-admin`}
          name='is_admin'
          defaultChecked={user.is_admin}
          disabled={isYou}
        />
        {/* A disabled checkbox isn't sent, so keep your own admin access. */}
        {isYou && <input type='hidden' name='is_admin' value='on' />}
        <Label htmlFor={`${id}-admin`}>
          Admin
          {isYou && (
            <span className='font-normal text-muted-foreground'>
              (you can&apos;t remove your own)
            </span>
          )}
        </Label>
      </Field>
      <FormError error={state.error} />
      <SubmitButton icon={<Save />}>Save</SubmitButton>
    </form>
  );
}
