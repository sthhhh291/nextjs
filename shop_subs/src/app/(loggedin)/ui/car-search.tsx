"use client";

import { searchCarsWithDetails } from "@/actions/car";
import { useState, useTransition } from "react";
import Link from "next/link";
import type { Car, CarCustomer } from "@/types";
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
import { ChevronRight, LoaderCircle, Search } from "lucide-react";

export default function CarSearch() {
  const [carList, setCarList] = useState<
    { item: CarCustomer; car: Car | null }[]
  >([]);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const carId = formData.get("carId") as string;
    const customerId = formData.get("customerId") as string;
    startTransition(async () => {
      try {
        setCarList(await searchCarsWithDetails(customerId, carId));
      } catch (error) {
        console.error("Error fetching cars:", error);
      }
    });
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
        <div className='grid gap-2 sm:grid-cols-2'>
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
              Search results will appear here.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
