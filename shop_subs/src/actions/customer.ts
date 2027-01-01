"use server";

import type { CarTotals, Customer, CustomerEstimate } from "@/types";
import {
  deleteFromApi,
  sendToApi,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readCustomer = (formData: FormData) => ({
  first_name: String(formData.get("first_name") ?? "").trim(),
  last_name: String(formData.get("last_name") ?? "").trim(),
  notes: String(formData.get("notes") ?? ""),
});

// create customer
export const createCustomer = async (formData: FormData) => {
  const fields = readCustomer(formData);
  if (!fields.first_name && !fields.last_name) {
    return { success: false, error: "Enter a name.", customer: null };
  }
  const { data, ...result } = await sendToApi<Customer>("POST", "/customers", fields);
  return { ...result, customer: data };
};

//   update customer
export const updateCustomer = async (formData: FormData) => {
  const fields = readCustomer(formData);
  if (!fields.first_name && !fields.last_name) {
    return { success: false, error: "Enter a name.", customer: null };
  }
  const { data, ...result } = await sendToApi<Customer>("PUT", `/customers/${formData.get("id")}`, fields);
  return { ...result, customer: data };
};

//save customer form data (create or update)
export const saveCustomer = async (
  prevState: {
    error: string | null;
    success: boolean;
    customer: Customer | null;
  },
  formData: FormData,
) => {
  const id = formData.get("id") as string | null;
  if (id) {
    const res = await updateCustomer(formData);
    if (res.success) {
      revalidatePath(`/customers/${id}`);
    }
    return res;
  } else {
    const res = await createCustomer(formData);
    if (res.success) {
      redirect(`/customers/${res.customer?.id}`);
    }
    return res;
  }
};

// search for customers with pagination and optional search term
export const getCustomers = async (
  page: number = 1,
  size: number = 20,
  searchTerm: string = "",
) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(
    // The API's page size parameter is page_size; size is sent too, as the
    // API also declares it.
    `${baseUrl}/customers?page=${page}&size=${size}&page_size=${size}&searchTerm=${encodeURIComponent(searchTerm)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (!res.ok) {
    console.error("Failed to fetch customers:", res.statusText);
    throw new Error("Failed to fetch customers");
  }
  const data = await res.json();
  return data;
};

// get a single customer by id
// Null when it doesn't exist.
export const getCustomerById = async (id: number): Promise<Customer | null> => {
  if (!Number.isInteger(id) || id < 1) return null;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/customers/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch customer:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch customer (${res.status})`);
  }

  return res.json();
};

// get customer phones by customer id
export const getCustomerPhones = async (customerId: number) => {
  if (!Number.isInteger(customerId) || customerId < 1) {
    throw new Error("Invalid customer ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/customers/${customerId}/phones`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch customer phones:", res.statusText);
    throw new Error("Failed to fetch customer phones");
  }
  return res.json();
};

// get customer addresses by customer id
export const getCustomerAddresses = async (customerId: number) => {
  if (!Number.isInteger(customerId) || customerId < 1) {
    throw new Error("Invalid customer ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/customers/${customerId}/addresses`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch customer addresses:", res.statusText);
    throw new Error("Failed to fetch customer addresses");
  }
  return res.json();
};

// get customer emails by customer id
export const getCustomerEmails = async (customerId: number) => {
  if (!Number.isInteger(customerId) || customerId < 1) {
    throw new Error("Invalid customer ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/customers/${customerId}/emails`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch customer emails:", res.statusText);
    throw new Error("Failed to fetch customer emails");
  }
  return res.json();
};

// get customer cars by customer id
export const getCustomerCars = async (customerId: number) => {
  if (!Number.isInteger(customerId) || customerId < 1) {
    throw new Error("Invalid customer ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/customers/${customerId}/cars`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch customer cars:", res.statusText);
    throw new Error("Failed to fetch customer cars");
  }
  return res.json();
};

// Part of a customer's history. Null when it can't be loaded, so the rest of
// the customer page still works.
const getHistory = async <T>(customerId: number, path: string) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  try {
    const res = await fetch(`${baseUrl}/customers/${customerId}/${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`The API answered ${res.status}`);
    return (await res.json()) as T;
  } catch (error) {
    console.error(`Failed to load customer ${customerId} ${path}:`, error);
    return null;
  }
};

// The newest estimates and repair orders across all the customer's vehicles.
export const getCustomerEstimates = async (
  customerId: number,
  limit: number = 10,
) => getHistory<CustomerEstimate[]>(customerId, `estimates?limit=${limit}`);

// What each of the customer's vehicles came to, per estimate type. Both days
// ("2026-01-31") are included.
export const getCustomerTotals = async (
  customerId: number,
  begin: string,
  end: string,
) =>
  getHistory<CarTotals[]>(
    customerId,
    `totals?${new URLSearchParams({ begin, end })}`,
  );

// delete a customer by id.
export const deleteCustomer = async (id: number): Promise<DeleteResult> => {
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid customer ID." };
  }
  const result = await deleteFromApi(`/customers/${id}`);
  if (!result.success) return result;
  revalidatePath("/customers");
  return result;
};
