"use client";

import { useSearchAddress } from "@/lib/use-search-address";
import Link from "next/link";
import type { Customer } from "@/types";
import CustomerForm from "./customer-form";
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

export type CustomerResults = {
  items: Customer[];
  page: number;
  pages: number;
  total: number;
};

export default function CustomerSearch({
  terms,
  results,
  error,
}: {
  terms: { name: string };
  /** null before the first search, or when it failed. */
  results: CustomerResults | null;
  error: string | null;
}) {
  const { isPending, typed, type, search, goToPage } = useSearchAddress(
    "/customers",
    terms,
  );
  const custList = results?.items ?? [];

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    search();
  };

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1'>
            <CardTitle>Customer search</CardTitle>
            <CardDescription>
              Find an existing record or add a customer.
            </CardDescription>
          </div>
          <CustomerForm customer={null} />
        </div>
      </CardHeader>
      <CardContent className='space-y-4 pt-5'>
        <form
          onSubmit={handleSearch}
          className='flex flex-col gap-2 sm:flex-row'>
          <Input
            type='text'
            name='name'
            value={typed.name}
            onChange={(event) => type("name", event.target.value)}
            aria-label='Search customers'
            placeholder='Name or customer ID'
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
            noun='customer'
            disabled={isPending}
            onPageChange={goToPage}
          />
        )}
        <div
          className='grid gap-2 sm:grid-cols-2'
          aria-busy={isPending}>
          {custList.map((customer: Customer) => (
            <Button
              key={customer.id}
              variant='outline'
              className='h-auto justify-between py-2 text-left'
              nativeButton={false}
              render={<Link href={`/customers/${customer.id}`} />}>
              {customer.first_name} {customer.last_name}
              <ChevronRight data-icon='inline-end' aria-hidden='true' />
            </Button>
          ))}
          {custList.length === 0 && !error && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              {results ?
                "No customers found. Try searching by name or customer ID."
              : "Search by name or customer ID."}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
