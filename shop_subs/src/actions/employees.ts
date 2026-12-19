"use server";

import { Employee } from "@/types";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

// employees section
// get all employees with pagination and optional search term
export const getEmployees = async () => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/employees`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch employees:", res.statusText);
    throw new Error("Failed to fetch employees");
  }
  const data = await res.json();
  return data;
};

// get a single employee by id
export const getEmployeeById = async (id: number) => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid customer ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/employees/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch employee:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch employee (${res.status})`);
  }

  return res.json();
};

type EmployeeResult = {
  error: string | null;
  success: boolean;
  employee: Employee | null;
};

const failed = (error: string): EmployeeResult => ({
  error,
  success: false,
  employee: null,
});

// Reads the form into the types the API expects (it rejects an empty string
// as a number). `salary` is undefined when left blank.
function parseEmployee(formData: FormData) {
  const customer_id = Number(formData.get("customer_id"));
  if (!Number.isInteger(customer_id) || customer_id < 1) {
    return { error: "Pick a person." } as const;
  }
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Enter a title." } as const;

  // Allow "$52,000" as well as "52000".
  const rawSalary = String(formData.get("salary") ?? "").replace(/[$,\s]/g, "");
  const salary = rawSalary === "" ? undefined : Number(rawSalary);
  if (salary !== undefined && (!Number.isFinite(salary) || salary < 0)) {
    return { error: "Salary must be a number." } as const;
  }
  return { error: null, values: { customer_id, title, salary } } as const;
}

// The API's own reason for a failed request: `detail` is a message, or a list
// of invalid fields.
async function failureMessage(res: Response, fallback: string) {
  const detail = await res
    .json()
    .then((body) => body?.detail)
    .catch(() => null);
  const reason =
    typeof detail === "string" ? detail
    : Array.isArray(detail) ?
      detail
        .map((item) => `${item?.loc?.at?.(-1) ?? "field"}: ${item?.msg}`)
        .join("; ")
    : res.statusText;
  return `${fallback} (${res.status})${reason ? `: ${reason}` : ""}`;
}

// create a new employee
export const createEmployee = async (
  formData: FormData,
): Promise<EmployeeResult> => {
  const parsed = parseEmployee(formData);
  if (parsed.error !== null) return failed(parsed.error);
  if (parsed.values.salary === undefined) return failed("Enter a salary.");

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/employees`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parsed.values),
  });
  if (!res.ok) {
    return failed(await failureMessage(res, "Could not add the employee"));
  }
  return { success: true, error: null, employee: await res.json() };
};

// update an employee. The API hides salaries from non-admins, so a blank
// salary is left out of the request instead of being sent as empty.
export const updateEmployee = async (
  formData: FormData,
): Promise<EmployeeResult> => {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) return failed("Invalid employee.");
  const parsed = parseEmployee(formData);
  if (parsed.error !== null) return failed(parsed.error);

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/employees/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parsed.values),
  });
  if (!res.ok) {
    return failed(await failureMessage(res, "Could not save the employee"));
  }
  return { success: true, error: null, employee: await res.json() };
};

// save employee form data (create or update)
export const saveEmployee = async (
  prevState: EmployeeResult,
  formData: FormData,
): Promise<EmployeeResult> => {
  const res = await (formData.get("id") ?
    updateEmployee(formData)
  : createEmployee(formData));
  if (res.success) {
    revalidatePath("/employees");
    if (res.employee) revalidatePath(`/customers/${res.employee.customer_id}`);
  }
  return res;
};

// delete a employee by id
export const deleteEmployee = async (
  id: number,
): Promise<
  { success: true; error: null } | { success: false; error: string }
> => {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error("Invalid employee ID");
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/employees/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to delete employee:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    return {
      success: false,
      error: `Failed to delete employee (${res.status}): ${res.statusText || "Unknown error"}`,
    };
  }
  revalidatePath("/employees");
  return { success: true, error: null };
};
