"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Save, SquarePen } from "lucide-react";
import { updateFleetNumber } from "@/actions/car";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  matchesVehicle,
  sortVehicles,
  vehicleDetails,
  vehicleSortLabels,
  vehicleTitle,
  type VehicleSort,
} from "@/lib/vehicle";
import type { Car } from "@/types";
import CarForm from "./car-form";

// Customers with more vehicles than this get the filter and sort controls.
const FILTER_THRESHOLD = 5;

const sortItems = (Object.keys(vehicleSortLabels) as VehicleSort[]).map(
  (value) => ({ value, label: vehicleSortLabels[value] }),
);

function VehicleText({ car }: { car: Car }) {
  const details = vehicleDetails(car);
  return (
    <span className='grid min-w-0 gap-0.5'>
      <span className='truncate font-medium'>{vehicleTitle(car)}</span>
      {details && (
        <span className='truncate text-xs font-normal text-muted-foreground'>
          {details}
        </span>
      )}
    </span>
  );
}

// One row while editing fleet numbers: press Enter or Save to store it.
function FleetNumberRow({ car }: { car: Car }) {
  const [state, formAction] = useActionState(updateFleetNumber, {
    success: false,
    error: null,
  });
  const inputId = `fleet-number-${car.id}`;
  // The field is uncontrolled, so its starting value must not change when a
  // save refreshes `car`; keep the value it had when the row first rendered.
  const [initialFleetNumber] = useState(car.fleet_number ?? "");

  return (
    <li className='grid gap-2 rounded-lg border p-3'>
      <VehicleText car={car} />
      <form action={formAction} className='flex items-center gap-2'>
        <input type='hidden' name='id' value={car.id} />
        <label htmlFor={inputId} className='sr-only'>
          Fleet number for {vehicleTitle(car)}
        </label>
        <Input
          id={inputId}
          name='fleet_number'
          defaultValue={initialFleetNumber}
          placeholder='Fleet number'
          autoComplete='off'
          className='min-w-0 flex-1'
        />
        <SubmitButton size='sm' icon={<Save />}>
          Save
        </SubmitButton>
      </form>
      {state.error && (
        <p role='alert' className='text-xs text-destructive'>
          {state.error}
        </p>
      )}
      {state.success && (
        <p className='flex items-center gap-1 text-xs text-muted-foreground'>
          Saved
          <Check className='size-3.5' aria-hidden='true' />
        </p>
      )}
    </li>
  );
}

export default function CustomerVehicles({
  cars,
  customerId,
}: {
  cars: Car[];
  customerId: number;
}) {
  const hasFleetNumbers = cars.some((car) => car.fleet_number?.trim());
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<VehicleSort>(
    hasFleetNumbers ? "fleet" : "newest",
  );
  // While editing fleet numbers the row order is frozen, so a row doesn't
  // jump away (under the fleet number sort) as soon as it is saved.
  const [editOrder, setEditOrder] = useState<number[] | null>(null);
  const editing = editOrder !== null;
  const showControls = cars.length > FILTER_THRESHOLD;

  const shown = useMemo(() => {
    const matching = cars.filter((car) => matchesVehicle(car, query));
    if (!editOrder) return sortVehicles(matching, sort);
    const position = new Map(editOrder.map((id, index) => [id, index]));
    return matching.sort(
      (a, b) =>
        (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity),
    );
  }, [cars, query, sort, editOrder]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vehicles</CardTitle>
        <CardDescription>
          {query ?
            `Showing ${shown.length} of ${cars.length}`
          : cars.length === 1 ?
            "1 vehicle"
          : `${cars.length} vehicles`}
        </CardDescription>
        <CardAction className='flex gap-2 max-sm:col-start-1 max-sm:col-end-3 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start'>
          {cars.length > 0 && (
            <Button
              variant='ghost'
              aria-pressed={editing}
              onClick={() =>
                setEditOrder(
                  editing ? null : (
                    sortVehicles(cars, sort).map((car) => car.id)
                  ),
                )
              }>
              {editing ? "Done" : "Fleet numbers"}
              {editing ?
                <Check data-icon='inline-end' aria-hidden='true' />
              : <SquarePen data-icon='inline-end' aria-hidden='true' />}
            </Button>
          )}
          <CarForm car={null} customer_id={customerId} />
        </CardAction>
      </CardHeader>
      <CardContent className='grid gap-3'>
        {showControls && (
          <div className='grid gap-2 sm:grid-cols-[minmax(0,1fr)_13rem]'>
            <label htmlFor='vehicle-filter' className='sr-only'>
              Filter vehicles
            </label>
            <Input
              id='vehicle-filter'
              type='search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Filter by unit, plate, VIN, color...'
              autoComplete='off'
            />
            <Select
              items={sortItems}
              value={sort}
              onValueChange={(value) => value && setSort(value as VehicleSort)}>
              <SelectTrigger aria-label='Sort vehicles' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    Sort: {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {cars.length === 0 && (
          <p className='text-sm text-muted-foreground'>No vehicles yet.</p>
        )}
        {cars.length > 0 && shown.length === 0 && (
          <p className='text-sm text-muted-foreground'>
            No vehicles match &ldquo;{query}&rdquo;.
          </p>
        )}
        <ul className='grid gap-2'>
          {shown.map((car) =>
            editing ?
              <FleetNumberRow key={car.id} car={car} />
            : <li key={car.id}>
                <Button
                  variant='outline'
                  className='h-auto w-full justify-between gap-3 py-2 text-left'
                  nativeButton={false}
                  render={<Link href={`/cars/${car.id}`} />}>
                  <VehicleText car={car} />
                  <ChevronRight data-icon='inline-end' aria-hidden='true' />
                </Button>
              </li>,
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
