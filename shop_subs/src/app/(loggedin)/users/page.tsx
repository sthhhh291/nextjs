import type { Metadata } from "next";
import { getSignedInUsername, getUsers } from "@/actions/users";
import { NewUserForm, UserRow } from "../ui/users-form";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const [users, you] = await Promise.all([getUsers(), getSignedInUsername()]);
  return (
    <section className='mx-auto max-w-5xl space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Users</h1>
        <p className='text-sm text-muted-foreground'>
          Manage login access and administrator permissions.
        </p>
      </header>
      <div className='space-y-3'>
        <h2 className='text-base font-semibold'>Add user</h2>
        <NewUserForm />
      </div>
      <div className='space-y-3'>
        <h2 className='text-base font-semibold'>User accounts</h2>
        <div className='grid gap-3'>
          {users.map((user) => (
            <UserRow key={user.id} user={user} isYou={user.username === you} />
          ))}
        </div>
      </div>
    </section>
  );
}
