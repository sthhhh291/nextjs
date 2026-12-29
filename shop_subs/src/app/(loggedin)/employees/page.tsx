import type { Metadata } from "next";
import { getEmployees } from "@/actions/employees";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Employee } from "@/types";
import EmployeeForm from "../ui/employee-form";
import EmployeesTable from "./employees-table";

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage() {
  const employees: Employee[] = await getEmployees();
  return (
    <section className='mx-auto grid max-w-5xl gap-6'>
      <header className='grid gap-1'>
        <h1 className='text-2xl font-semibold'>Employees</h1>
        <p className='text-sm text-muted-foreground'>
          Who works here, with their titles and salaries.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Employees</h2>
          </CardTitle>
          <CardDescription>
            {`${employees.length} ${employees.length === 1 ? "person" : "people"}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmployeesTable employees={employees} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Add employee</h2>
          </CardTitle>
          <CardDescription>
            Not in the list of people? Add them as a customer first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmployeeForm employee={null} />
        </CardContent>
      </Card>
    </section>
  );
}
