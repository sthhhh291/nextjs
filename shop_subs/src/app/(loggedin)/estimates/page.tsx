import type { Metadata } from "next";
import EstimateSearch from "@/app/(loggedin)/ui/estimate-search";

export const metadata: Metadata = { title: "Estimates" };

export default function EstimatesPage() {
  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Estimates</h1>
        <p className='text-sm text-muted-foreground'>
          Search estimates and repair orders by customer, vehicle, or the work
          done.
        </p>
      </header>
      <EstimateSearch />
    </section>
  );
}
