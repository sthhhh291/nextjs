import type { Metadata } from "next";
import { searchCarsWithDetails, type CarSearchPage } from "@/actions/car";
import CarSearch from "@/app/(loggedin)/ui/car-search";
import VinDecoder from "@/app/(loggedin)/ui/vin-decoder";
import { recentlyOpened } from "@/app/(loggedin)/ui/recently-opened";
import { readSearch, type PageSearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Vehicles" };

export default async function CarsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const { terms, page, searched } = readSearch(await searchParams, [
    "customer",
    "vehicle",
  ]);
  let results: CarSearchPage | null = null;
  let error: string | null = null;
  if (searched) {
    try {
      results = await searchCarsWithDetails(terms.customer, terms.vehicle, page);
    } catch {
      error = "Couldn't search vehicles. Try again.";
    }
  }

  const recent =
    searched ? null : (
      await recentlyOpened("cars", "Vehicles you open will be listed here.")
    );

  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Vehicles</h1>
        <p className='text-sm text-muted-foreground'>
          Search vehicles by customer, year, make, model, plate, VIN, or unit.
        </p>
      </header>
      <CarSearch
        terms={terms}
        results={results}
        error={error}
        recent={recent}
      />
      <VinDecoder />
    </section>
  );
}
