import type { Car } from "@/types";

// "2021 Chevrolet Tahoe", or "Unit 112 · 2021 Chevrolet Tahoe" for fleet
// vehicles, so identical fleet vehicles can be told apart at a glance.
export function vehicleTitle(
  car: Pick<Car, "year" | "make" | "car_model" | "fleet_number">,
): string {
  const name = [car.year, car.make, car.car_model].filter(Boolean).join(" ");
  const fleet = car.fleet_number?.trim();
  return fleet ? `Unit ${fleet} · ${name}` : name;
}

// The details that tell otherwise identical vehicles apart: plate, the end of
// the VIN, and color. Missing values are left out.
export function vehicleDetails(
  car: Pick<Car, "license" | "vin" | "color">,
): string {
  const vin = car.vin?.trim();
  return [
    car.license?.trim() && `Plate ${car.license.trim()}`,
    vin && `VIN …${vin.slice(-6)}`,
    car.color?.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
}

function compact(value: string) {
  return value.toLowerCase().replace(/[\s-]+/g, "");
}

// True when every word of `query` appears somewhere in the vehicle's fields.
// Spaces and dashes are ignored, so "abc 123" finds plate "ABC-123".
export function matchesVehicle(car: Car, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = [
    car.fleet_number,
    car.year,
    car.make,
    car.car_model,
    car.engine,
    car.license,
    car.vin,
    car.color,
    car.notes,
  ]
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ")
    .toLowerCase();
  const textCompact = compact(text);
  return words.every(
    (word) => text.includes(word) || textCompact.includes(compact(word)),
  );
}

export type VehicleSort = "fleet" | "newest" | "plate" | "make";

export const vehicleSortLabels: Record<VehicleSort, string> = {
  fleet: "Fleet number",
  newest: "Newest first",
  plate: "License plate",
  make: "Make and model",
};

const byText = (a: string | undefined | null, b: string | undefined | null) => {
  // Blank values go last; numbers inside text sort naturally (2 before 10).
  if (!a?.trim()) return b?.trim() ? 1 : 0;
  if (!b?.trim()) return -1;
  return a.trim().localeCompare(b.trim(), undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

export function sortVehicles(cars: Car[], sort: VehicleSort): Car[] {
  const sorted = [...cars];
  const makeModel = (car: Car) => `${car.make} ${car.car_model}`;
  sorted.sort((a, b) => {
    switch (sort) {
      case "fleet":
        return byText(a.fleet_number, b.fleet_number) || b.year - a.year;
      case "newest":
        return b.year - a.year || byText(makeModel(a), makeModel(b));
      case "plate":
        return byText(a.license, b.license);
      case "make":
        return byText(makeModel(a), makeModel(b)) || b.year - a.year;
    }
  });
  return sorted;
}
