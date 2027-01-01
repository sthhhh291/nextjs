import type { Metadata } from "next";
import { RememberOpened } from "@/components/recent-records";
import {
  getCustomerById,
  getCustomerPhones,
  getCustomerEmails,
  getCustomerAddresses,
  getCustomerCars,
  getCustomerEstimates,
  getCustomerTotals,
} from "@/actions/customer";
import type { Customer, Phone, Email, Address, Car } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ContactCard from "@/app/(loggedin)/ui/contact-card";
import CustomerHeader from "@/app/(loggedin)/ui/customer-header";
import CustomerVehicles from "@/app/(loggedin)/ui/customer-vehicles";
import {
  RecentWork,
  YearTotals,
} from "@/app/(loggedin)/ui/customer-history";
import { Bar, CardLoading } from "@/components/detail-page-loading";
import { shopToday } from "@/lib/income";
import { recordOrNotFound } from "@/lib/record-or-not-found";
import { addDays, format, parseISO, subYears } from "date-fns";
import { Suspense, type ReactNode } from "react";

// The page itself reports a record that can't be loaded.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  const customer: Customer | null = await getCustomerById(id).catch(() => null);
  const name =
    customer && `${customer.first_name} ${customer.last_name}`.trim();
  return { title: name || "Customer" };
}

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customerId = Number(id);
  const customerPromise = getCustomerById(customerId);
  const phonesPromise: Promise<Phone[]> = getCustomerPhones(customerId);
  const emailsPromise: Promise<Email[]> = getCustomerEmails(customerId);
  const addressesPromise: Promise<Address[]> = getCustomerAddresses(customerId);
  const carsPromise: Promise<Car[]> = getCustomerCars(customerId);

  // The last 12 months, up to and including today.
  const today = shopToday();
  const yearBegin = format(
    addDays(subYears(parseISO(today), 1), 1),
    "yyyy-MM-dd",
  );
  const estimatesPromise = getCustomerEstimates(customerId);
  const totalsPromise = getCustomerTotals(customerId, yearBegin, today);

  const customer = await recordOrNotFound(customerPromise, [
    phonesPromise,
    emailsPromise,
    addressesPromise,
    carsPromise,
  ]);

  // Each part shows as soon as its own data is there.
  return (
    <section className='space-y-6'>
      <RememberOpened kind='customers' id={customer.id} />
      <Suspense fallback={<HeaderLoading customer={customer} />}>
        <Loaded parts={[phonesPromise, carsPromise]}>
          {([phones, cars]) => (
            <CustomerHeader
              customer={customer}
              phones={phones}
              vehicleCount={cars.length}
            />
          )}
        </Loaded>
      </Suspense>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6'>
        <div className='grid min-w-0 gap-4 lg:gap-6'>
          <Suspense fallback={<CardLoading title='Vehicles' />}>
            <Loaded parts={[carsPromise]}>
              {([cars]) => (
                <CustomerVehicles cars={cars} customerId={customer.id} />
              )}
            </Loaded>
          </Suspense>
          <Suspense fallback={<CardLoading title='Recent work' />}>
            <Loaded parts={[estimatesPromise, carsPromise]}>
              {([estimates, cars]) => (
                <RecentWork estimates={estimates} cars={cars} />
              )}
            </Loaded>
          </Suspense>
        </div>
        <aside className='grid min-w-0 gap-4 lg:sticky lg:top-6'>
          <Suspense fallback={<CardLoading title='Contact' />}>
            <Loaded parts={[phonesPromise, emailsPromise, addressesPromise]}>
              {([phones, emails, addresses]) => (
                <ContactCard
                  customerId={customer.id}
                  phones={phones}
                  emails={emails}
                  addresses={addresses}
                />
              )}
            </Loaded>
          </Suspense>
          {customer.notes?.trim() && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className='whitespace-pre-wrap'>{customer.notes}</p>
              </CardContent>
            </Card>
          )}
          <Suspense fallback={<CardLoading title='Last 12 months by vehicle' />}>
            <Loaded parts={[totalsPromise, carsPromise]}>
              {([totals, cars]) => (
                <YearTotals totals={totals} cars={cars} begin={yearBegin} />
              )}
            </Loaded>
          </Suspense>
        </aside>
      </div>
    </section>
  );
}

// Waits for the data a part of the page needs, then shows that part.
async function Loaded<T extends unknown[]>({
  parts,
  children,
}: {
  parts: { [K in keyof T]: Promise<T[K]> };
  children: (data: T) => ReactNode;
}) {
  return children((await Promise.all(parts)) as T);
}

// The title while the phone number and vehicle count are loading.
function HeaderLoading({ customer }: { customer: Customer }) {
  return (
    <header className='space-y-2'>
      <h1 className='text-2xl font-semibold wrap-break-word'>
        {`${customer.first_name} ${customer.last_name}`.trim() ||
          "Unnamed customer"}
      </h1>
      <Bar className='w-40' />
    </header>
  );
}
