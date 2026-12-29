"use client";

import type { EstimateSearchPage, EstimateSearchTerms } from "@/actions/estimate";
import { useSearchAddress } from "@/lib/use-search-address";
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
import EstimateForm from "./estimate-form";
import { EstimateLink } from "./record-links";

const fields: { name: keyof EstimateSearchTerms; label: string }[] = [
  { name: "customer", label: "Customer" },
  { name: "car", label: "Vehicle" },
  { name: "job", label: "Job description" },
  { name: "labor", label: "Labor" },
  { name: "parts", label: "Parts" },
  { name: "oil", label: "Oil" },
];

export default function EstimateSearch({
  terms,
  results,
  error,
  recent,
}: {
  terms: EstimateSearchTerms;
  /** null before the first search, or when it failed. */
  results: EstimateSearchPage | null;
  error: string | null;
  /** Shown before the first search. */
  recent: ReactNode;
}) {
  const { isPending, typed, type, search, goToPage } = useSearchAddress(
    "/estimates",
    terms,
  );
  const estimates = results?.items ?? [];

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    search();
  };

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1'>
            <CardTitle>Estimate search</CardTitle>
            <CardDescription>
              Fill in any of the boxes, or leave them all blank to list every
              estimate.
            </CardDescription>
          </div>
          <EstimateForm estimate={null} car_id={null} />
        </div>
      </CardHeader>
      <CardContent className='space-y-4 pt-5'>
        <form onSubmit={handleSearch} className='grid gap-2 sm:grid-cols-3'>
          {fields.map(({ name, label }) => (
            <Input
              key={name}
              type='text'
              name={name}
              value={typed[name]}
              onChange={(event) => type(name, event.target.value)}
              aria-label={`Search by ${label.toLowerCase()}`}
              placeholder={label}
            />
          ))}
          <Button
            type='submit'
            className='sm:col-span-3 sm:justify-self-end'
            disabled={isPending}>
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
            noun='estimate'
            disabled={isPending}
            onPageChange={goToPage}
          />
        )}
        <div className='grid gap-2 empty:hidden sm:grid-cols-2' aria-busy={isPending}>
          {estimates.map((estimate) => (
            <EstimateLink
              key={estimate.id}
              estimate={estimate}
              car={estimate.car}
              customer={estimate.customer}
            />
          ))}
          {results && estimates.length === 0 && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              No estimates found.
            </p>
          )}
        </div>
        {!results && !error && recent}
      </CardContent>
    </Card>
  );
}
