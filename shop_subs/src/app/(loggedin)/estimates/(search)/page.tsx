import type { Metadata } from "next";
import { searchEstimates, type EstimateSearchPage } from "@/actions/estimate";
import EstimateSearch from "@/app/(loggedin)/ui/estimate-search";
import { recentlyOpened } from "@/app/(loggedin)/ui/recently-opened";
import { readSearch, type PageSearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Estimates" };

export default async function EstimatesPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const { terms, page, searched } = readSearch(await searchParams, [
    "customer",
    "car",
    "job",
    "labor",
    "parts",
    "oil",
  ]);
  let results: EstimateSearchPage | null = null;
  let error: string | null = null;
  if (searched) {
    try {
      results = await searchEstimates(terms, page);
    } catch {
      error = "Couldn't search estimates. Try again.";
    }
  }

  const recent =
    searched ? null : (
      await recentlyOpened("estimates", "Estimates you open will be listed here.")
    );

  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Estimates</h1>
        <p className='text-sm text-muted-foreground'>
          Search estimates and repair orders by customer, vehicle, or the work
          done.
        </p>
      </header>
      <EstimateSearch
        terms={terms}
        results={results}
        error={error}
        recent={recent}
      />
    </section>
  );
}
