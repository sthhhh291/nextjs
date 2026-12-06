import Form from "next/form";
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
  return (
    <div className='flex min-h-screen items-center justify-center px-4 py-8'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle className='text-xl'>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <Form action={login}>
            <input type='hidden' name='redirectTo' value={redirectTo ?? "/"} />
            <FieldGroup>
              <Field>
                <Label htmlFor='username'>Username</Label>
                <Input
                  id='username'
                  type='text'
                  name='username'
                  autoComplete='username'
                  required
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
              <SubmitButton
                className='w-full'
                icon={<LogIn />}
                pendingLabel='Signing in...'>
                Sign in
              </SubmitButton>
            </FieldGroup>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
