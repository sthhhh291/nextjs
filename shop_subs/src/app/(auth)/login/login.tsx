"use client";

import { useActionState, useState } from "react";
import { LogIn } from "lucide-react";
import { login } from "@/actions/auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";

export default function Login({ redirectTo }: { redirectTo?: string }) {
  const [state, formAction] = useActionState(login, { error: null });
  // Controlled, so a failed sign-in keeps the username.
  const [username, setUsername] = useState("");

  return (
    <div className='flex min-h-screen items-center justify-center px-4 py-8'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle className='text-xl'>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction}>
            <input type='hidden' name='redirectTo' value={redirectTo ?? "/schedule"} />
            <FieldGroup>
              <Field>
                <Label htmlFor='username'>Username</Label>
                <Input
                  id='username'
                  type='text'
                  name='username'
                  autoComplete='username'
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </Field>
              <Field>
                <Label htmlFor='password'>Password</Label>
                <Input
                  id='password'
                  type='password'
                  name='password'
                  autoComplete='current-password'
                  required
                />
              </Field>
              {state.error && (
                <p role='alert' className='text-sm text-destructive'>
                  {state.error}
                </p>
              )}
              <SubmitButton
                className='w-full'
                icon={<LogIn />}
                pendingLabel='Signing in...'>
                Sign in
              </SubmitButton>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
