"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

import { getCars } from "@/actions/car";
import { useEffect, useRef, useState } from "react";
import type { CarCustomer } from "@/types";

// Search vehicles by customer name or by year/make/model, and submit the
// chosen vehicle's id under `name`.
export default function CarComboBox({
  name = "car_id",
  id,
  value,
  onValueChange,
}: {
  name?: string;
  id?: string;
  /** Selected vehicle, when the parent controls the selection. */
  value?: CarCustomer | null;
  onValueChange?: (car: CarCustomer | null) => void;
}) {
  const [cars, setCars] = useState<CarCustomer[]>([]);
  const requestId = useRef(0);
  const searchTimeout = useRef<number | undefined>(undefined);

  async function search(term: string) {
    const currentRequestId = ++requestId.current;
    try {
      // The API searches customer and vehicle separately; run both and merge.
      const [byCustomer, byCar] = await Promise.all([
        getCars(1, 20, term, ""),
        term ? getCars(1, 20, "", term) : Promise.resolve({ items: [] }),
      ]);
      if (currentRequestId !== requestId.current) return;
      const merged = new Map<number, CarCustomer>();
      for (const car of [...byCustomer.items, ...byCar.items]) {
        merged.set(car.id, car);
      }
      setCars([...merged.values()]);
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
    <Combobox<CarCustomer>
      items={items}
      name={name}
      {...(value !== undefined ? { value } : {})}
      onValueChange={onValueChange}
      itemToStringLabel={(car) => `${car.car} — ${car.customer}`}
      itemToStringValue={(car) => String(car.id)}
      isItemEqualToValue={(item, value) => item.id === value.id}
      filter={null}
      onInputValueChange={handleSearch}>
      <ComboboxInput
        id={id}
        className='w-full'
        placeholder='Search customer or vehicle...'
      />
      <ComboboxContent>
        <ComboboxEmpty>No vehicles found.</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item.id} value={item}>
              <span className='truncate'>{item.car}</span>
              <span className='ml-auto truncate text-xs text-muted-foreground'>
                {item.customer}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
