"use client";

import { searchCarsWithDetails, type CarSearchPage } from "@/actions/car";
import { useState, useTransition } from "react";
import Link from "next/link";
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
import { ChevronRight, LoaderCircle, Search } from "lucide-react";

type Results = CarSearchPage & {
  /** The search the results are for, reused when changing pages. */
  customerTerm: string;
  carTerm: string;
};

export default function CarSearch() {
  // null until the first search.
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const carList = results?.rows ?? [];

  const search = (customerTerm: string, carTerm: string, page: number) => {
    setError(null);
    startTransition(async () => {
      try {
        const data = await searchCarsWithDetails(customerTerm, carTerm, page);
        setResults({ ...data, customerTerm, carTerm });
      } catch (error) {
        console.error("Error fetching cars:", error);
        setError("Couldn't search vehicles. Try again.");
      }
    });
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    search(
      String(formData.get("customerId") ?? "").trim(),
      String(formData.get("carId") ?? "").trim(),
      1,
    );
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
            name='customerId'
            aria-label='Search Customers'
            placeholder='Search Customers'
          />
          <Input
            type='text'
            name='carId'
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
            onPageChange={(page) =>
              search(results.customerTerm, results.carTerm, page)
            }
          />
        )}
        <div
          className='grid gap-2 sm:grid-cols-2'
          aria-busy={isPending}>
          {carList.map(({ item, car }) => {
            const details = car ? vehicleDetails(car) : "";
            return (
              <Button
                key={item.id}
                variant='outline'
                className='h-auto justify-between gap-3 py-2 text-left'
                nativeButton={false}
                render={<Link href={`/cars/${item.id}`} />}>
                <span className='grid min-w-0 gap-0.5'>
                  <span className='truncate font-medium'>
                    {car ? vehicleTitle(car) : item.car}
                  </span>
                  <span className='truncate text-xs font-normal text-muted-foreground'>
                    {[item.customer, details].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <ChevronRight data-icon='inline-end' aria-hidden='true' />
              </Button>
            );
          })}
          {carList.length === 0 && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              {results ? "No vehicles found." : "Search results will appear here."}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
