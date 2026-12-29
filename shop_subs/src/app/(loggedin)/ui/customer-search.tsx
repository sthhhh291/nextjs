"use client";

import { useSearchAddress } from "@/lib/use-search-address";
import type { Customer } from "@/types";
import CustomerForm from "./customer-form";
import { CustomerLink } from "./record-links";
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
import { LoaderCircle, Search } from "lucide-react";
import type { ReactNode } from "react";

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
  recent,
}: {
  terms: { name: string };
  /** null before the first search, or when it failed. */
  results: CustomerResults | null;
  error: string | null;
  /** Shown before the first search. */
  recent: ReactNode;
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
          className='grid gap-2 empty:hidden sm:grid-cols-2'
          aria-busy={isPending}>
          {custList.map((customer: Customer) => (
            <CustomerLink
              key={customer.id}
              id={customer.id}
              name={`${customer.first_name} ${customer.last_name}`.trim()}
            />
          ))}
          {results && custList.length === 0 && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              No customers found. Try searching by name or customer ID.
            </p>
          )}
        </div>
        {!results && !error && recent}
      </CardContent>
    </Card>
  );
}
