import { cookies } from "next/headers";
import { getCarById, searchVehicles } from "@/actions/car";
import { getCustomerById, getCustomers } from "@/actions/customer";
import { getEstimateById } from "@/actions/estimate";
import { estimateTypeLabel } from "@/lib/estimate";
import { formatDate, parseDay } from "@/lib/utils";
import { vehicleTitle } from "@/lib/vehicle";
import type { Car, Customer, Phone } from "@/types";

const baseUrl = process.env.API_ADDRESS || "http://localhost:3000";

export type QuickResult = { href: string; title: string; detail: string };
export type QuickGroup = {
  name: string;
  items: QuickResult[];
  /** There were more matches than are listed. */
  more: boolean;
};

const SHOWN = 6;
// The largest id the API's database can hold.
const MAX_ID = 2147483647;

const fullName = (customer: Pick<Customer, "first_name" | "last_name">) =>
  [customer.first_name, customer.last_name]
    .map((name) => name?.trim())
    .filter(Boolean)
    .join(" ");

function group(name: string, items: QuickResult[]): QuickGroup {
  return { name, items: items.slice(0, SHOWN), more: items.length > SHOWN };
}

async function findEstimate(term: string): Promise<QuickResult[]> {
  const match = /^#?(\d{1,10})$/.exec(term);
  const id = Number(match?.[1]);
  if (!match || id < 1 || id > MAX_ID) return [];
  const estimate = await getEstimateById(id);
  if (!estimate) return [];
  // The estimate is worth showing even when its vehicle can't be loaded.
  const car = await getCarById(estimate.car_id).catch(() => null);
  const customer =
    car && (await getCustomerById(car.customer_id).catch(() => null));
  return [
    {
      href: `/estimates/${id}`,
      title: `${estimateTypeLabel(estimate.estimate_type)} #${id}`,
      detail: [
        car && vehicleTitle(car),
        customer && fullName(customer),
        formatDate(parseDay(estimate.date)),
      ]
        .filter(Boolean)
        .join(" · "),
    },
  ];
}

// The API matches a name as typed, so "smith john" or "smith, john" is looked
// up by its longest word and then narrowed to names with every word.
async function findCustomers(term: string): Promise<Customer[]> {
  const search = async (text: string, size: number): Promise<Customer[]> =>
    (await getCustomers(1, size, text)).items ?? [];
  const found = await search(term, SHOWN + 1);
  const words = term.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (found.length > 0 || words.length < 2) return found;
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a));
  return (await search(longest, 100)).filter((customer) => {
    const name = fullName(customer).toLowerCase();
    return words.every((word) => name.includes(word));
  });
}

// The API can't search phone numbers, so this reads the list and compares
// digits only: "555-1234" finds "(618) 555 1234".
async function findByPhone(term: string): Promise<QuickResult[]> {
  let digits = term.replace(/\D/g, "");
  if (!/^[\d\s().+-]+$/.test(term) || digits.length < 4) return [];
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);

  const accessToken = (await cookies()).get("access_token")?.value;
  const res = await fetch(`${baseUrl}/phones/`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch phones (${res.status})`);
  const phones: Phone[] = await res.json();

  const byCustomer = new Map<number, Phone>();
  for (const phone of phones) {
    if (
      phone.number?.replace(/\D/g, "").includes(digits) &&
      !byCustomer.has(phone.customer_id)
    ) {
      byCustomer.set(phone.customer_id, phone);
    }
  }
  const results = await Promise.all(
    [...byCustomer.values()].slice(0, SHOWN + 1).map(async (phone) => {
      const customer = await getCustomerById(phone.customer_id);
      return (
        customer && {
          href: `/customers/${phone.customer_id}`,
          title: fullName(customer) || `Customer #${phone.customer_id}`,
          detail: phone.number,
        }
      );
    }),
  );
  return results.filter((result) => result !== null);
}

const plain = (value: string | null | undefined) =>
  (value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

// How many matches for a unit, plate or VIN get their full record looked up.
const LOOKUPS = 40;

// Vehicles for any mix of words. A single word with a digit may be a unit,
// plate or VIN: the vehicle whose own number it is comes first, and the result
// says which number matched.
async function findVehicles(term: string): Promise<QuickResult[]> {
  const words = term
    .replace(/[#,]/g, " ")
    .replace(/^\s*(unit|plate|vin)\s+(?=\S)/i, "")
    .trim();
  const vehicles = await searchVehicles(words);
  const number = plain(words);
  const details = new Map<number, Car>();
  if (/^\S*\d\S*$/.test(words)) {
    await Promise.all(
      vehicles.slice(0, LOOKUPS).map(async ({ id }) => {
        const car = await getCarById(id).catch(() => null);
        if (car) details.set(id, car);
      }),
    );
  }
  return vehicles
    .map((vehicle) => {
      const car = details.get(vehicle.id);
      const unit = (car ?? vehicle).fleet_number?.trim();
      const isExact =
        !!number &&
        [car?.fleet_number, car?.license, car?.vin].some(
          (value) => plain(value) === number,
        );
      const matched =
        !car || !number ? null
        : plain(car.license).includes(number) ? `Plate ${car.license?.trim()}`
        : plain(car.vin).includes(number) ? `VIN ${car.vin?.trim()}`
        : null;
      return {
        isExact,
        result: {
          href: `/cars/${vehicle.id}`,
          title: unit ? `Unit ${unit} · ${vehicle.car}` : vehicle.car,
          detail: [vehicle.customer, matched].filter(Boolean).join(" · "),
        },
      };
    })
    .sort((a, b) => Number(b.isExact) - Number(a.isExact))
    .map(({ result }) => result);
}

// Everything the menu's search box finds for `term`: an estimate by number,
// customers by name or phone, and vehicles. Groups with no matches are left out.
export async function quickSearch(term: string): Promise<QuickGroup[]> {
  const [estimates, customers, phones, vehicles] = await Promise.all([
    findEstimate(term),
    findCustomers(term),
    findByPhone(term),
    findVehicles(term),
  ]);
  return [
    group("Estimates", estimates),
    group(
      "Customers",
      customers.map((customer) => ({
        href: `/customers/${customer.id}`,
        title: fullName(customer) || `Customer #${customer.id}`,
        detail: "",
      })),
    ),
    group("Phone numbers", phones),
    group("Vehicles", vehicles),
  ].filter(({ items }) => items.length > 0);
}
