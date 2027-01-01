"use server";

import type { Car, CarCustomer, YearTotals } from "@/types";
import {
  deleteFromApi,
  sendToApi,
  typedNumber,
  type DeleteResult,
} from "@/lib/api-save";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

const readCar = (formData: FormData) => {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    customer_id: formData.get("customer_id"),
    year: typedNumber(formData.get("year")),
    make: text("make"),
    car_model: text("car_model"),
    engine: text("engine"),
    vin: text("vin"),
    license: text("license"),
    fleet_number: text("fleet_number").trim(),
    color: text("color"),
    notes: text("notes"),
  };
};

// cars section
// get all cars with pagination and optional search term. The API takes the
// page size as both `size` and `pageSize` and pages by `pageSize`, so send both.
export const getCars = async (
  page: number = 1,
  size: number = 20,
  customerTerm: string = "",
  carTerm: string = "",
) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(
    `${baseUrl}/cars?page=${page}&size=${size}&pageSize=${size}&customerTerm=${encodeURIComponent(customerTerm)}&carTerm=${encodeURIComponent(carTerm)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (!res.ok) {
    console.error("Failed to fetch cars:", res.statusText);
    throw new Error("Failed to fetch cars");
  }
  return res.json();
};

// get a single car by id
// Null when it doesn't exist.
export const getCarById = async (id: number): Promise<Car | null> => {
  if (!Number.isInteger(id) || id < 1) return null;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${baseUrl}/cars/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to fetch car:", {
      status: res.status,
      statusText: res.statusText,
      body: errorBody,
    });
    throw new Error(`Failed to fetch car (${res.status})`);
  }

  return res.json();
};

// create a new car
export const createCar = async (formData: FormData) => {
  const fields = readCar(formData);
  if (!Number.isInteger(fields.year)) {
    return { success: false, error: "Enter the year, such as 2019.", car: null };
  }
  const { data, ...result } = await sendToApi<Car>("POST", "/cars", fields);
  return { ...result, car: data };
};

// update car for a customer
export const updateCar = async (formData: FormData) => {
  const fields = readCar(formData);
  if (!Number.isInteger(fields.year)) {
    return { success: false, error: "Enter the year, such as 2019.", car: null };
  }
  const { data, ...result } = await sendToApi<Car>("PUT", `/cars/${formData.get("id")}`, fields);
  return { ...result, car: data };
};

// save car form data (create or update)
export const saveCar = async (
  prevState: { error: string | null; success: boolean; car: Car | null },
  formData: FormData,
) => {
  const id = formData.get("id") || null;
  if (id) {
    const res = await updateCar(formData);
    if (res.success && res.car) {
      revalidatePath(`/customers/${res.car.customer_id}`);
      revalidatePath(`/cars/${id}`);
    }
    return res;
  } else {
    const res = await createCar(formData);
    if (res.success && res.car) {
      revalidatePath(`/customers/${res.car.customer_id}`);
    }
    return res;
  }
};

// delete a car by id. The car's own page isn't revalidated: it no longer
// exists.
export const deleteCar = async (
  id: number,
  customerId: number,
): Promise<DeleteResult> => {
  const result = await deleteFromApi(`/cars/${id}`);
  if (!result.success) return result;
  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/cars");
  return result;
};

// get estimates by car id
export const getEstimatesByCarId = async (carId: number) => {
  if (!Number.isInteger(carId) || carId < 1) {
    throw new Error("Invalid car ID");
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const res = await fetch(`${baseUrl}/cars/${carId}/estimates`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    console.error("Failed to fetch estimates:", res.statusText);
    throw new Error("Failed to fetch estimates");
  }
  return res.json();
};

// What a vehicle came to per calendar year and estimate type. Null when it
// can't be loaded, so the rest of the vehicle page still works.
export const getCarYearTotals = async (
  carId: number,
): Promise<YearTotals[] | null> => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  try {
    const res = await fetch(`${baseUrl}/cars/${carId}/totals`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`The API answered ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error(`Failed to load the totals of vehicle ${carId}:`, error);
    return null;
  }
};

// Set just the fleet number of a vehicle, for editing a whole fleet from the
// customer page. The update endpoint takes the full vehicle, so the current
// record is fetched first and only fleet_number is changed.
export const updateFleetNumber = async (
  prevState: { error: string | null; success: boolean },
  formData: FormData,
): Promise<{ error: string | null; success: boolean }> => {
  const id = Number(formData.get("id"));
  const fleet_number = String(formData.get("fleet_number") ?? "").trim();
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: "Invalid vehicle." };
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    return { success: false, error: SIGN_IN_AGAIN };
  }

  let car: Car | null;
  try {
    car = await getCarById(id);
  } catch {
    return { success: false, error: "Could not load the vehicle." };
  }
  if (!car) {
    return { success: false, error: "This vehicle no longer exists." };
  }

  const res = await fetch(`${baseUrl}/cars/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      year: car.year,
      make: car.make,
      car_model: car.car_model,
      engine: car.engine,
      vin: car.vin,
      license: car.license,
      fleet_number,
      color: car.color,
      notes: car.notes,
      customer_id: car.customer_id,
    }),
  });
  if (!res.ok) {
    return {
      success: false,
      error: `Could not save the fleet number (${res.status}).`,
    };
  }
  revalidatePath(`/customers/${car.customer_id}`);
  revalidatePath(`/cars/${id}`);
  return { success: true, error: null };
};

// Vehicle search with each result's full record, so the results can show
// plate, VIN and fleet number. The search endpoint only returns a label.
export type CarSearchPage = {
  rows: { item: CarCustomer; car: Car | null }[];
  page: number;
  pages: number;
  total: number;
};

// One page of vehicle search results, each with its full record (for fleet
// number, plate and VIN).
export const searchCarsWithDetails = async (
  customerTerm: string,
  carTerm: string,
  page: number = 1,
  size: number = 20,
): Promise<CarSearchPage> => {
  const data = await getCars(page, size, customerTerm, carTerm);
  const items: CarCustomer[] = data.items ?? [];
  const rows = await Promise.all(
    items.map(async (item) => ({
      item,
      car: await getCarById(item.id).catch(() => null),
    })),
  );
  return {
    rows,
    page: Number(data.page) || page,
    pages: Number(data.pages) || 1,
    total: Number(data.total) || rows.length,
  };
};

// A vehicle picker result. fleet_number is filled in when the vehicle's full
// record was looked up (see searchVehicles).
export type VehicleOption = CarCustomer & { fleet_number?: string | null };

// How many closely matching vehicles get their full record looked up.
const DETAIL_LOOKUPS = 40;

// Vehicle picker search. The API matches a customer term and a vehicle term
// (both together when both are given), so for a mixed search like
// "police explorer" or "charger 12 pontoon" every pair of words is tried as
// customer + vehicle, which the API narrows down itself. Each word and the
// whole phrase are also searched on their own. A result is kept only if every
// word appears in its vehicle or customer name, so word order doesn't matter.
// The API's label leaves out fleet number, plate and VIN, so the pair results
// also get their full record looked up: a word can then match those too
// ("police explorer 33" finds Unit 33), and the picker can show the unit.
export const searchVehicles = async (
  term: string,
): Promise<VehicleOption[]> => {
  const words = term.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  const fetchItems = (customerTerm: string, carTerm: string, size: number) =>
    getCars(1, size, customerTerm, carTerm)
      .then((data) => (data.items ?? []) as CarCustomer[])
      .catch(() => [] as CarCustomer[]);

  if (words.length <= 1) {
    const [byCustomer, byCar] = await Promise.all([
      fetchItems(words[0] ?? "", "", 50),
      words[0] ? fetchItems("", words[0], 50) : Promise.resolve([]),
    ]);
    return dedupe([...byCustomer, ...byCar]);
  }

  const pairs: Promise<CarCustomer[]>[] = [];
  for (const customerWord of words) {
    for (const carWord of words) {
      if (customerWord !== carWord) {
        pairs.push(fetchItems(customerWord, carWord, 50));
      }
    }
  }
  const whole = words.join(" ");
  const others: Promise<CarCustomer[]>[] = [
    fetchItems(whole, "", 20),
    fetchItems("", whole, 20),
    ...words.flatMap((word) => [
      fetchItems(word, "", 100),
      fetchItems("", word, 100),
    ]),
  ];
  const [pairResults, otherResults] = await Promise.all([
    Promise.all(pairs),
    Promise.all(others),
  ]);

  const compact = (value: string) =>
    value.toLowerCase().replace(/[\s#-]+/g, "");
  const matchesAll = (fields: (string | null | undefined)[]) => {
    const text = fields.filter(Boolean).join(" ").toLowerCase();
    const textCompact = compact(text);
    return words.every((word) => {
      const lower = word.toLowerCase();
      return text.includes(lower) || textCompact.includes(compact(lower));
    });
  };

  const pairItems = dedupe(pairResults.flat()).slice(0, DETAIL_LOOKUPS);
  const details = new Map<number, Car>();
  await Promise.all(
    pairItems.map(async (item) => {
      const car = await getCarById(item.id).catch(() => null);
      if (car) details.set(item.id, car);
    }),
  );

  // Results from the pair searches are the most specific, so list them first.
  return dedupe([...pairItems, ...otherResults.flat()])
    .map((item): VehicleOption => {
      const car = details.get(item.id);
      return car ? { ...item, fleet_number: car.fleet_number } : item;
    })
    .filter((item) => {
      const car = details.get(item.id);
      return matchesAll([
        item.car,
        item.customer,
        car?.fleet_number,
        car?.license,
        car?.vin,
        car?.color,
      ]);
    })
    .slice(0, 50);
};

function dedupe<T extends { id: number }>(items: T[]): T[] {
  const byId = new Map<number, T>();
  for (const item of items) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

// move a car to a different customer (owner). Returns an error message
// instead of throwing, because Next.js hides thrown server action errors.
export const changeCarOwner = async (
  carId: number,
  fromCustomerId: number,
  toCustomerId: number,
): Promise<{ success: boolean; error: string | null }> => {
  if (!Number.isInteger(carId) || carId < 1) {
    return { success: false, error: "Invalid vehicle ID" };
  }
  if (!Number.isInteger(toCustomerId) || toCustomerId < 1) {
    return { success: false, error: "Choose the new owner." };
  }
  if (toCustomerId === fromCustomerId) {
    return { success: false, error: "That customer already owns this vehicle." };
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    return { success: false, error: SIGN_IN_AGAIN };
  }

  const res = await fetch(`${baseUrl}/cars/${carId}/update_customer`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ customer_id: toCustomerId }),
  });
  if (res.status === 401) return { success: false, error: SIGN_IN_AGAIN };
  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Failed to change car owner:", {
      status: res.status,
      body: errorBody,
    });
    return {
      success: false,
      error: `Could not change the owner (${res.status}).`,
    };
  }
  revalidatePath(`/cars/${carId}`);
  revalidatePath(`/customers/${fromCustomerId}`);
  revalidatePath(`/customers/${toCustomerId}`);
  revalidatePath("/cars");
  revalidatePath("/estimates/[id]", "page");
  revalidatePath("/schedule");
  return { success: true, error: null };
};
