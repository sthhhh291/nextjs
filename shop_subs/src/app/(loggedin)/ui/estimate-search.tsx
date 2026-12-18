"use client";

import {
  searchEstimates,
  type EstimateSearchPage,
  type EstimateSearchTerms,
} from "@/actions/estimate";
import { useState, useTransition } from "react";
import Link from "next/link";
import { formatDate, parseDay } from "@/lib/utils";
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
import EstimateForm from "./estimate-form";

const fields: { name: keyof EstimateSearchTerms; label: string }[] = [
  { name: "customer", label: "Customer" },
  { name: "car", label: "Vehicle" },
  { name: "job", label: "Job description" },
  { name: "labor", label: "Labor" },
  { name: "parts", label: "Parts" },
  { name: "oil", label: "Oil" },
];

type Results = EstimateSearchPage & {
  /** The search the results are for, reused when changing pages. */
  terms: EstimateSearchTerms;
};

export default function EstimateSearch() {
  // null until the first search.
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const estimates = results?.items ?? [];

  const search = (terms: EstimateSearchTerms, page: number) => {
    setError(null);
    startTransition(async () => {
      try {
        const data = await searchEstimates(terms, page);
        setResults({ ...data, terms });
      } catch (error) {
        console.error("Error fetching estimates:", error);
        setError("Couldn't search estimates. Try again.");
      }
    });
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const term = (name: keyof EstimateSearchTerms) =>
      String(formData.get(name) ?? "").trim();
    search(
      {
        customer: term("customer"),
        car: term("car"),
        job: term("job"),
        labor: term("labor"),
        parts: term("parts"),
        oil: term("oil"),
      },
      1,
    );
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
            onPageChange={(page) => search(results.terms, page)}
          />
        )}
        <div className='grid gap-2 sm:grid-cols-2' aria-busy={isPending}>
          {estimates.map((estimate) => (
            <Button
              key={estimate.id}
              variant='outline'
              className='h-auto justify-between gap-3 py-2 text-left'
              nativeButton={false}
              render={<Link href={`/estimates/${estimate.id}`} />}>
              <span className='grid min-w-0 gap-0.5'>
                <span className='truncate font-medium'>
                  {estimate.car?.trim() || "No vehicle"}
                </span>
                <span className='truncate text-xs font-normal text-muted-foreground'>
                  {[
                    estimate.customer?.trim() || "Unknown customer",
                    formatDate(parseDay(estimate.date)),
                  ].join(" · ")}
                </span>
                <span className='truncate text-xs font-normal text-muted-foreground'>
                  {estimate.estimate_type === "repair_order" ?
                    "Repair order"
                  : "Estimate"}
                  {` · ${estimate.hours} h · #${estimate.id}`}
                </span>
                {estimate.private_notes?.trim() && (
                  <span className='line-clamp-2 text-xs font-normal whitespace-pre-wrap'>
                    {estimate.private_notes}
                  </span>
                )}
              </span>
              <ChevronRight data-icon='inline-end' aria-hidden='true' />
            </Button>
          ))}
          {estimates.length === 0 && (
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              {results ?
                "No estimates found."
              : "Search results will appear here."}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
