"use client";

import type { CarSearchPage } from "@/actions/car";
import { useSearchAddress } from "@/lib/use-search-address";
import { vehicleDetails, vehicleTitle } from "@/lib/vehicle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Pager from "@/components/pager";
import { VehicleLink } from "./record-links";
import { LoaderCircle, Search } from "lucide-react";
import type { ReactNode } from "react";

export default function CarSearch({
  terms,
  results,
  error,
  recent,
}: {
  terms: { customer: string; vehicle: string };
  /** null before the first search, or when it failed. */
  results: CarSearchPage | null;
  error: string | null;
  /** Shown before the first search. */
  recent: ReactNode;
}) {
  const { isPending, typed, type, search, goToPage } = useSearchAddress(
    "/cars",
    terms,
  );
  const carList = results?.rows ?? [];

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    search();
  };

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <div className='space-y-1'>
          <CardTitle>Vehicle search</CardTitle>
          <CardDescription>
            Search by customer, year, make, or model.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className='space-y-4 pt-5'>
        <form
          onSubmit={handleSearch}
          className='flex flex-col gap-2 sm:flex-row'>
          <Input
            type='text'
            name='customer'
            value={typed.customer}
            onChange={(event) => type("customer", event.target.value)}
            aria-label='Search Customers'
            placeholder='Search Customers'
          />
          <Input
            type='text'
            name='vehicle'
            value={typed.vehicle}
            onChange={(event) => type("vehicle", event.target.value)}
            aria-label='Search vehicles'
            placeholder='Search Cars'
          />
          <Button type='submit' className='sm:w-auto' disabled={isPending}>
            {isPending ? "Searching..." : "Search"}
            {isPending ?
              <LoaderCircle
                data-icon='inline-end'
                className='animate-spin'
                aria-hidden='true'
              />
            : <Search data-icon='inline-end' aria-hidden='true' />}
          </Button>
        </form>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        {results && (
          <Pager
            page={results.page}
            pages={results.pages}
            total={results.total}
            noun='vehicle'
            disabled={isPending}
            onPageChange={goToPage}
          />
        )}
        <div
          className='grid gap-2 empty:hidden sm:grid-cols-2'
          aria-busy={isPending}>
          {carList.map(({ item, car }) => (
            <VehicleLink
              key={item.id}
              id={item.id}
              title={car ? vehicleTitle(car) : item.car}
              facts={[item.customer, car && vehicleDetails(car)]}
            />
          ))}
          {results && carList.length === 0 && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              No vehicles found.
            </p>
          )}
        </div>
        {!results && !error && recent}
      </CardContent>
    </Card>
  );
}
