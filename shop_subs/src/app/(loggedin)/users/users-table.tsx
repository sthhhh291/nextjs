"use client";

import { deleteUser } from "@/actions/users";
import RecordMenu from "@/components/record-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { User } from "@/types";
import { EditUserForm } from "../ui/users-form";

export default function UsersTable({
  users,
  you,
}: {
  users: User[];
  /** The username of whoever is signed in. */
  you: string | null;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Username</TableHead>
          <TableHead>Access</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const isYou = user.username === you;
          return (
            <TableRow key={user.id}>
              <TableCell className='whitespace-normal wrap-anywhere'>
                <span className='font-medium'>{user.username}</span>
                {isYou && <span className='text-muted-foreground'> (you)</span>}
              </TableCell>
              <TableCell>
                {user.is_admin ? "Admin" : "Standard"}
                {!user.is_active && (
                  <span className='text-muted-foreground'>, inactive</span>
                )}
              </TableCell>
              <TableCell className='w-0'>
                <RecordMenu
                  name={user.username}
                  editTitle={`Edit ${user.username}`}
                  form={(close) => (
                    <EditUserForm user={user} isYou={isYou} onSaved={close} />
                  )}
                  deleteTitle={`Delete ${user.username}?`}
                  deleteDescription="They won't be able to sign in. This can't be undone."
                  deleteBlockedReason={
                    isYou ?
                      "You can't delete the account you're signed in with."
                    : undefined
                  }
                  onDelete={() =>
                    deleteUser({ id: user.id, username: user.username })
                  }
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
