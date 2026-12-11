"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

import { searchVehicles, type VehicleOption } from "@/actions/car";
import { useEffect, useRef, useState } from "react";

// "Unit 12 · 2006 Dodge Charger" when the fleet number is known.
function optionTitle(option: VehicleOption) {
  const fleet = option.fleet_number?.trim();
  const label = option.car.trim();
  return fleet ? `Unit ${fleet} · ${label}` : label;
}

// Search vehicles by customer name, year/make/model, or both at once (e.g.
// "police explorer"), and submit the chosen vehicle's id under `name`.
export default function CarComboBox({
  name = "car_id",
  id,
  value,
  onValueChange,
}: {
  name?: string;
  id?: string;
  /** Selected vehicle, when the parent controls the selection. */
  value?: VehicleOption | null;
  onValueChange?: (car: VehicleOption | null) => void;
}) {
  const [cars, setCars] = useState<VehicleOption[]>([]);
  const requestId = useRef(0);
  const searchTimeout = useRef<number | undefined>(undefined);

  async function search(term: string) {
    const currentRequestId = ++requestId.current;
    try {
      // Mixed searches like "police explorer" are handled on the server.
      const results = await searchVehicles(term);
      if (currentRequestId !== requestId.current) return;
      setCars(results);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => search(""), 0);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(searchTimeout.current);
    };
  }, []);

  function handleSearch(term: string) {
    window.clearTimeout(searchTimeout.current);
    searchTimeout.current = window.setTimeout(() => search(term.trim()), 250);
  }

  // Keep a selected vehicle listed even if the last search didn't return it
  // (e.g. one that was just created).
  const items =
    value && !cars.some((car) => car.id === value.id) ? [value, ...cars] : cars;

  return (
    <Combobox<VehicleOption>
      items={items}
      name={name}
      {...(value !== undefined ? { value } : {})}
      onValueChange={onValueChange}
      itemToStringLabel={(car) =>
        `${optionTitle(car)} — ${car.customer.trim()}`
      }
      itemToStringValue={(car) => String(car.id)}
      isItemEqualToValue={(item, value) => item.id === value.id}
      filter={null}
      onInputValueChange={handleSearch}>
      <ComboboxInput
        id={id}
        className='w-full'
        placeholder='Customer, vehicle, or both (e.g. police explorer)'
      />
      <ComboboxContent>
        <ComboboxEmpty>No vehicles found.</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item.id} value={item}>
              <span className='truncate'>{optionTitle(item)}</span>
              <span className='ml-auto truncate text-xs text-muted-foreground'>
                {item.customer.trim()}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
