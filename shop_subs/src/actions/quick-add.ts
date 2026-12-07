"use server";

import type { CarCustomer, Customer } from "@/types";
import { revalidatePath } from "next/cache";
import { createCar } from "./car";
import { createCustomer } from "./customer";
import { createPhone } from "./phone";

export type QuickAddResult = {
  error: string | null;
  /** The new vehicle, shaped like a car search result so it can be selected. */
  car: CarCustomer | null;
  /**
   * The customer the vehicle belongs to. Set even when adding the vehicle
   * failed after a new customer was saved, so a retry reuses that customer
   * instead of creating a duplicate.
   */
  customer: Customer | null;
};

const CAR_FIELDS = [
  "year",
  "make",
  "car_model",
  "engine",
  "vin",
  "license",
  "color",
] as const;

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

// Add a vehicle while booking an estimate. With `customer_id` the vehicle goes
// to that existing customer; without it a new customer (with any phone
// numbers given as matching `phone_type`/`phone_number` pairs) is created
// first. Returns the new vehicle so the estimate form can select it.
export const quickAddCar = async (formData: FormData): Promise<QuickAddResult> => {
  if (!text(formData, "make") || !text(formData, "car_model")) {
    return { error: "Enter the vehicle's make and model.", car: null, customer: null };
  }

  let customer: Customer | null = null;
  const existingId = Number(text(formData, "customer_id"));

  if (Number.isInteger(existingId) && existingId > 0) {
    customer = {
      id: existingId,
      first_name: text(formData, "first_name"),
      last_name: text(formData, "last_name"),
    } as Customer;
  } else {
    const first_name = text(formData, "first_name");
    const last_name = text(formData, "last_name");
    if (!first_name && !last_name) {
      return { error: "Enter the customer's name.", car: null, customer: null };
    }

    const customerData = new FormData();
    customerData.set("first_name", first_name);
    customerData.set("last_name", last_name);
    customerData.set("notes", text(formData, "customer_notes"));
    const created = await createCustomer(customerData);
    if (!created.success || !created.customer) {
      return {
        error: created.error ?? "Failed to create customer",
        car: null,
        customer: null,
      };
    }
    customer = created.customer as Customer;

    const types = formData.getAll("phone_type").map(String);
    const numbers = formData.getAll("phone_number").map((n) => String(n).trim());
    const phoneErrors: string[] = [];
    for (const [i, number] of numbers.entries()) {
      if (!number) continue;
      const phoneData = new FormData();
      phoneData.set("customer_id", String(customer.id));
      phoneData.set("type", types[i] || "mobile");
      phoneData.set("number", number);
      const phone = await createPhone(phoneData);
      if (!phone.success) phoneErrors.push(number);
    }
    revalidatePath("/customers");
    if (phoneErrors.length) {
      // Keep going: the vehicle matters more for booking than the phone.
      console.error("Failed to save phone numbers:", phoneErrors);
    }
  }

  const carData = new FormData();
  carData.set("customer_id", String(customer.id));
  for (const key of CAR_FIELDS) carData.set(key, text(formData, key));
  carData.set("notes", text(formData, "car_notes"));
  const createdCar = await createCar(carData);
  if (!createdCar.success || !createdCar.car) {
    return {
      error: `Customer saved, but the vehicle could not be added: ${createdCar.error ?? "unknown error"}`,
      car: null,
      customer,
    };
  }

  revalidatePath(`/customers/${customer.id}`);
  revalidatePath("/cars");
  const car = createdCar.car;
  return {
    error: null,
    customer,
    car: {
      id: car.id,
      customer_id: customer.id,
      car: [car.year, car.make, car.car_model].filter(Boolean).join(" "),
      customer: [customer.first_name, customer.last_name].filter(Boolean).join(" "),
    },
  };
};
