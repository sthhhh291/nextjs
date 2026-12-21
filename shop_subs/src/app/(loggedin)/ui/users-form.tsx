"use client";

import {
  createUser,
  deleteUser,
  resetUserPassword,
  type UserResult,
} from "@/actions/users";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { User } from "@/types";
import { KeyRound, Plus } from "lucide-react";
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

// The dialog's form. Mounted each time the dialog opens, so it starts blank.
function ResetPasswordFields({
  username,
  onDone,
}: {
  username: string;
  onDone: () => void;
}) {
  const id = useId();
  const [state, formAction] = useActionState(
    async (prev: UserResult, data: FormData) => {
      const result = await resetUserPassword(prev, data);
      if (result.success) onDone();
      return result;
    },
    blank,
  );
  return (
    <form action={formAction} className='grid gap-4'>
      <input type='hidden' name='username' value={username} />
      <Field>
        <Label htmlFor={`${id}-password`}>New password</Label>
        <Input
          id={`${id}-password`}
          type='password'
          name='new_password'
          autoComplete='new-password'
          required
          autoFocus
        />
      </Field>
      {state.error && (
        <p role='alert' className='text-sm text-destructive'>
          {state.error}
        </p>
      )}
      <SubmitButton icon={<KeyRound />}>Reset password</SubmitButton>
    </form>
  );
}

function ResetPasswordButton({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className='flex items-center gap-3'>
      {done && (
        <p role='status' className='text-sm text-muted-foreground'>
          Password reset.
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setDone(false);
        }}>
        <DialogTrigger render={<Button variant='outline' />}>
          Reset password
          <KeyRound data-icon='inline-end' />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password for {username}</DialogTitle>
            <DialogDescription>
              They&apos;ll use this password the next time they sign in.
            </DialogDescription>
          </DialogHeader>
          {open && (
            <ResetPasswordFields
              username={username}
              onDone={() => {
                setOpen(false);
                setDone(true);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// An existing user: who they are, what they can do, and the changes the API
// allows (a new password, or deleting them).
export function UserRow({ user, isYou }: { user: User; isYou: boolean }) {
  return (
    <Card className='flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5'>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='font-medium wrap-anywhere'>{user.username}</span>
        {isYou && <span className='text-sm text-muted-foreground'>(you)</span>}
        {user.is_admin && (
          <span className='rounded-full border px-2 py-0.5 text-xs'>Admin</span>
        )}
        {!user.is_active && (
          <span className='rounded-full border px-2 py-0.5 text-xs text-muted-foreground'>
            Inactive
          </span>
        )}
      </div>
      <div className='flex flex-wrap items-center justify-end gap-2'>
        <ResetPasswordButton username={user.username} />
        <ConfirmDeleteButton
          title={`Delete ${user.username}?`}
          description="They won't be able to sign in. This can't be undone."
          blockedReason={
            isYou ? "You can't delete the account you're signed in with." : (
              undefined
            )
          }
          onConfirm={() => deleteUser(user.username)}
        />
      </div>
    </Card>
  );
}
