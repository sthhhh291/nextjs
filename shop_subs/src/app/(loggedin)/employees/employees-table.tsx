"use client";

import { deleteEmployee } from "@/actions/employees";
import RecordMenu from "@/components/record-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import type { Employee } from "@/types";
import Link from "next/link";
import EmployeeForm from "../ui/employee-form";

export default function EmployeesTable({ employees }: { employees: Employee[] }) {
  if (employees.length === 0) {
    return <p className='text-sm text-muted-foreground'>No employees yet.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className='hidden sm:table-cell'>Title</TableHead>
          <TableHead className='text-right'>Salary</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employees.map((employee) => {
          const name = `${employee.first_name} ${employee.last_name}`.trim();
          return (
            <TableRow key={employee.id}>
              <TableCell className='whitespace-normal wrap-anywhere'>
                <Link
                  href={`/customers/${employee.customer_id}`}
                  className='font-medium hover:underline'>
                  {name || "No name"}
                </Link>
                <span className='block text-xs text-muted-foreground sm:hidden'>
                  {employee.title}
                </span>
              </TableCell>
              <TableCell className='hidden sm:table-cell'>
                {employee.title}
              </TableCell>
              <TableCell className='text-right tabular-nums'>
                {/* The API leaves salaries out for anyone but admins. */}
                {employee.salary === null ?
                  <span className='text-muted-foreground'>Hidden</span>
                : formatCurrency(employee.salary)}
              </TableCell>
              <TableCell className='w-0'>
                <RecordMenu
                  name={name || "this employee"}
                  editTitle='Edit employee'
                  form={(close) => (
                    <EmployeeForm employee={employee} onSaved={close} />
                  )}
                  deleteTitle={`Delete ${name || "this employee"}?`}
                  deleteDescription="This removes them as an employee. It can't be undone."
                  onDelete={() => deleteEmployee(employee.id)}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
