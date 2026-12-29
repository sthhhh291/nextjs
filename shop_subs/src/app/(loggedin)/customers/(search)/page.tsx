import type { Metadata } from "next";
import { getCustomers } from "@/actions/customer";
import CustomerSearch, {
  type CustomerResults,
} from "@/app/(loggedin)/ui/customer-search";
import { recentlyOpened } from "@/app/(loggedin)/ui/recently-opened";
import { readSearch, type PageSearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  const { terms, page, searched } = readSearch(await searchParams, ["name"]);
  let results: CustomerResults | null = null;
  let error: string | null = null;
  if (searched) {
    try {
      const data = await getCustomers(page, 20, terms.name);
      const items = data.items ?? [];
      results = {
        items,
        page: Number(data.page) || page,
        pages: Number(data.pages) || 1,
        total: Number(data.total) || items.length,
      };
    } catch {
      error = "Couldn't search customers. Try again.";
    }
  }

  const recent =
    searched ? null : (
      await recentlyOpened("customers", "Search by name or customer ID.")
    );

  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Customers</h1>
        <p className='text-sm text-muted-foreground'>
          Search customer records and manage their vehicles and contact details.
        </p>
      </header>
      <CustomerSearch
        terms={terms}
        results={results}
        error={error}
        recent={recent}
      />
    </section>
  );
}
