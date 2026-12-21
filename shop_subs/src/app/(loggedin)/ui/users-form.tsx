"use client";

import {
  createUser,
  deleteUser,
  updateUser,
  type UserResult,
} from "@/actions/users";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { SubmitButton } from "@/components/submit-button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { User } from "@/types";
import { Plus, Save } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";

const blank: UserResult = { success: false, error: null };

// Adds a user. Clears itself after a user is added.
export function NewUserForm() {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(
    async (prev: UserResult, data: FormData) => {
      const result = await createUser(prev, data);
      if (result.success) form.current?.reset();
      return result;
    },
    blank,
  );

  return (
    <Card>
      <form ref={form} action={formAction} className='p-4 sm:p-5'>
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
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
          <Field className='self-end'>
            <SubmitButton className='w-full' icon={<Plus />}>
              Add user
            </SubmitButton>
          </Field>
          {state.error && (
            <p role='alert' className='col-span-full text-sm text-destructive'>
              {state.error}
            </p>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}

// An existing user, editable in place. The password field is only filled in
// to change it.
export function UserRow({ user, isYou }: { user: User; isYou: boolean }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState(false);
  const [state, formAction] = useActionState(
    async (prev: UserResult, data: FormData) => {
      setSaved(false);
      const result = await updateUser(prev, data);
      if (result.success) {
        const password = form.current?.elements.namedItem("password");
        if (password instanceof HTMLInputElement) password.value = "";
        setSaved(true);
      }
      return result;
    },
    blank,
  );
  // Controlled, so a failed save keeps what was typed.
  const [username, setUsername] = useState(user.username);
  const [isAdmin, setIsAdmin] = useState(user.is_admin);

  return (
    <Card>
      <form ref={form} action={formAction} className='p-4 sm:p-5'>
        <input type='hidden' name='id' value={user.id} />
        <input type='hidden' name='current_username' value={user.username} />
        <FieldSet className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto]'>
          <Field>
            <Label htmlFor={`${id}-username`}>
              Username
              {isYou && (
                <span className='font-normal text-muted-foreground'>
                  (you)
                </span>
              )}
              {!user.is_active && (
                <span className='rounded-full border px-2 py-0.5 text-xs font-normal text-muted-foreground'>
                  Inactive
                </span>
              )}
            </Label>
            <Input
              id={`${id}-username`}
              name='username'
              autoComplete='off'
              required
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setSaved(false);
              }}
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
              onChange={() => setSaved(false)}
            />
          </Field>
          <Field orientation='horizontal' className='h-8 self-end'>
            <Checkbox
              id={`${id}-admin`}
              name='is_admin'
              checked={isAdmin}
              disabled={isYou}
              onCheckedChange={(next) => {
                setIsAdmin(Boolean(next));
                setSaved(false);
              }}
            />
            {/* A disabled checkbox isn't sent, so keep your own admin access. */}
            {isYou && <input type='hidden' name='is_admin' value='on' />}
            <Label htmlFor={`${id}-admin`}>Admin</Label>
          </Field>
          <div className='flex gap-2 self-end'>
            <SubmitButton className='flex-1' icon={<Save />}>
              Save
            </SubmitButton>
            <ConfirmDeleteButton
              className='flex-1'
              title={`Delete ${user.username}?`}
              description="They won't be able to sign in. This can't be undone."
              blockedReason={
                isYou ?
                  "You can't delete the account you're signed in with."
                : undefined
              }
              onConfirm={() =>
                deleteUser({ id: user.id, username: user.username })
              }
            />
          </div>
          {state.error && (
            <p role='alert' className='col-span-full text-sm text-destructive'>
              {state.error}
            </p>
          )}
          {saved && !state.error && (
            <p role='status' className='col-span-full text-sm text-muted-foreground'>
              Saved.
            </p>
          )}
        </FieldSet>
      </form>
    </Card>
  );
}
