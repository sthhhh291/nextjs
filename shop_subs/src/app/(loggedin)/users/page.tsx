import type { Metadata } from "next";
import { getSignedInUsername, getUsers } from "@/actions/users";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NewUserForm } from "../ui/users-form";
import UsersTable from "./users-table";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const [users, you] = await Promise.all([getUsers(), getSignedInUsername()]);
  return (
    <section className='mx-auto grid max-w-5xl gap-6'>
      <header className='grid gap-1'>
        <h1 className='text-2xl font-semibold'>Users</h1>
        <p className='text-sm text-muted-foreground'>
          Who can sign in, and who is an administrator.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Accounts</h2>
          </CardTitle>
          <CardDescription>
            {`${users.length} ${users.length === 1 ? "account" : "accounts"}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UsersTable users={users} you={you} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Add user</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <NewUserForm />
        </CardContent>
      </Card>
    </section>
  );
}
